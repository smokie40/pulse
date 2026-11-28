#!/usr/bin/env python3
"""Prepare the small real-recording bank for the six reference tasks.
Fetch individual samples from pinned upstream revisions, not gigabyte archives.
No upstream SFZ program is executed. Only explicit sample mapping is used.
"""
import argparse, concurrent.futures, hashlib, json, math, os, re, subprocess, tempfile
from array import array
from pathlib import Path, PurePosixPath
from urllib.parse import quote
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent

def fetch(source, path):
    path = path.replace("\\", "/")
    if path.startswith("../"):
        path = path[3:]
    if PurePosixPath(path).is_absolute() or ".." in PurePosixPath(path).parts:
        raise ValueError("Invalid upstream path: " + path)
    repo, rev = source["repository"], source["revision"]
    suffix = f"{repo}/{rev}/{quote(path, safe='/')}"
    def read(url):
        with urlopen(Request(url, headers={"User-Agent": "Pulse-soundbank-builder/1"}), timeout=90) as response:
            data = response.read(32 * 1024 * 1024 + 1)
        if len(data) > 32 * 1024 * 1024:
            raise ValueError("Oversized upstream file")
        return data
    data = read("https://raw.githubusercontent.com/" + suffix)
    if data.startswith(b"version https://git-lfs.github.com/spec/v1"):
        oid = re.search(rb"oid sha256:([0-9a-f]{64})", data).group(1).decode()
        data = read("https://media.githubusercontent.com/media/" + suffix)
        if hashlib.sha256(data).hexdigest() != oid:
            raise ValueError("LFS checksum mismatch")
    return data

def regions(text):
    """Parse the subset actually present in the pinned center bass/drum maps."""
    text = re.sub(r"//[^\n]*", "", text)
    inherited = {"global": {}, "master": {}, "group": {}}
    for tag, body in re.findall(r"<(\w+)>([^<]*)", text):
        ops = dict((k, v.strip()) for k, v in re.findall(r"(\w+)=([^=\r\n]+?)(?=\s+\w+=|\r|\n|$)", body))
        if tag in inherited:
            inherited[tag] = ops
            if tag == "global":
                inherited["master"] = {}; inherited["group"] = {}
            elif tag == "master":
                inherited["group"] = {}
        if tag == "region":
            yield {**inherited["global"], **inherited["master"], **inherited["group"], **ops}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def bass_jobs(config):
    for bank in config["banks"]:
        for layer in bank["maps"]:
            rows = list(regions(fetch(config, layer["path"]).decode("utf-8-sig")))
            for midi in config["notes"]:
                mapped = midi + config["sfzPitchOffset"]
                exact = [r for r in rows if int(r.get("pitch_keycenter", -1)) == mapped and int(r.get("lokey", -1)) <= mapped <= int(r.get("hikey", -1))]
                exact.sort(key=lambda r: int(r.get("seq_position", 1)))
                if len(exact) < 2:
                    raise ValueError(f"No two exact samples for {bank['id']} MIDI {midi}")
                for variant, row in enumerate(exact[:2]):
                    yield config, bank["id"], row["sample"], {"rootMidi": midi, "minVelocity":layer["min"], "maxVelocity":layer["max"], "variant":variant}, layer["path"]

def drum_jobs(config):
    rows = list(regions(fetch(config, config["map"]).decode("utf-8-sig")))
    for voice in config["voices"]:
        for layer in config["layers"]:
            pool = [r for r in rows if int(r.get("key", -1)) == voice["key"] and int(r.get("lovel", 0)) <= layer["probe"] <= int(r.get("hivel", 127))]
            distinct = list(dict.fromkeys(r["sample"] for r in pool))
            if len(distinct) < 2:
                raise ValueError("Missing drum variations: " + str(voice))
            for variant, sample in enumerate(distinct[:2]):
                meta = {"voice":voice["voice"], "minVelocity":layer["min"], "maxVelocity":layer["max"], "variant":variant}
                if "side" in voice: meta["side"] = voice["side"]
                yield config, "muldjord", sample, meta, config["map"]

def probe_pitch(path, midi):
    # A low fundamental can be checked in a stable part of the pluck.
    raw = subprocess.check_output(["ffmpeg","-v","error","-ss","0.12","-i",str(path),"-t","0.6","-ac","1","-ar","6000","-f","s16le","-"])
    x = array("h"); x.frombytes(raw)
    if len(x) < 1200: raise ValueError("Bass sample too short for pitch verification")
    mean = sum(x) / len(x); x = [v - mean for v in x]
    expected = 440 * 2 ** ((midi - 69) / 12)
    period = 6000 / expected
    def corr(lag):
        a, b = x[:-lag], x[lag:]
        return sum(p*q for p,q in zip(a,b)) / max(1, math.sqrt(sum(p*p for p in a)*sum(q*q for q in b)))
    candidates = range(max(2, int(period*.94)), int(period*1.06)+2)
    lag = max(candidates, key=corr)
    hz = 6000 / lag
    cents = 1200 * math.log2(hz/expected)
    if corr(lag) < .65 or abs(cents) > 60:
        raise ValueError(f"Unexpected sample pitch: MIDI {midi}, {hz:.2f} Hz, corr={corr(lag):.2f}")
    # Guard octave-up recordings where a half-period repeats just as strongly.
    half = max(2, round(lag/2))
    if corr(half) > .94 and corr(half) >= corr(lag)-.015:
        raise ValueError("Possible octave ambiguity; listen/inspect before accepting")
    return round(hz, 3)

def encode(job, output, fmt):
    config, bank, upstream, meta, mapping = job
    sample = fetch(config, upstream)
    name = f"{meta.get('rootMidi', meta.get('voice'))}-{meta.get('side','center')}-{meta['minVelocity']}-{meta['variant']}.{fmt}"
    target = output / bank / name
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        local = Path(folder)/("original"+Path(upstream).suffix.lower()); local.write_bytes(sample)
        args = ["ffmpeg","-v","error","-nostdin","-y","-i",str(local),"-map_metadata","-1"]
        if fmt=="flac": args += ["-c:a","flac","-compression_level","8"]
        else: args += ["-c:a","libopus","-b:a","96k" if bank.startswith("bass") else "160k","-vbr","on"]
        subprocess.run(args+[str(target)],check=True)
        info = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=sample_rate,channels:format=duration","-of","json",str(target)]))
        stream = info["streams"][0]
        duration = float(info["format"]["duration"])
        if duration <= .04: raise ValueError("Unexpected short sample")
        result = {**meta,"path":f"{bank}/{name}","sourcePath":upstream.replace("\\","/"),"sourceMap":mapping,"sourceSha256":sha(sample),"sha256":sha(target.read_bytes()),"bytes":target.stat().st_size,"duration":duration,"channels":int(stream["channels"]),"sampleRate":int(stream["sample_rate"])}
        if "rootMidi" in meta:
            result["verifiedHz"]=probe_pitch(local,meta["rootMidi"])
        return bank, result

def main():
    parser=argparse.ArgumentParser(); parser.add_argument("--out",type=Path,required=True); parser.add_argument("--format",choices=["flac","opus"],default="flac"); parser.add_argument("--workers",type=int,default=6); args=parser.parse_args()
    sources=json.loads((HERE/"sources.json").read_text())
    output=args.out; output.mkdir(parents=True,exist_ok=True)
    jobs=list(bass_jobs(sources["bass"]))+list(drum_jobs(sources["drums"]))
    banks={}
    for source_id in ("bass","drums"):
        config=sources[source_id]
        license_data=fetch(config,config["licensePath"])
        (output/(source_id+"-LICENSE.txt")).write_bytes(license_data)
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,min(8,args.workers))) as pool:
        for bank,entry in pool.map(lambda job:encode(job,output,args.format),jobs):
            banks.setdefault(bank,[]).append(entry)
            print(bank,entry["path"],entry["bytes"],entry.get("verifiedHz",""),flush=True)
    manifest={"schema":1,"format":args.format,"banks":[]}
    for bank,entries in sorted(banks.items()):
        cfg=sources["bass" if bank.startswith("bass") else "drums"]
        manifest["banks"].append({"id":bank,"kind":"bass" if bank.startswith("bass") else "drum","license":cfg["license"],"author":cfg["author"],"attribution":cfg.get("attribution",cfg["author"]),"source":f"https://github.com/{cfg['repository']}/tree/{cfg['revision']}","entries":entries})
    (output/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    (output/"CREDITS.txt").write_text("Black And Blue Basses — Karoryfer Samples, CC0 1.0.\nMuldjordKit — Lars Muldjord, stereo adaptation by FreePats, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/.\nDrum samples provided by DrumGizmo.org.\nPulse selected and re-encoded recordings; velocity ranges are adapted for practice.\n")
    print("Prepared",sum(len(v) for v in banks.values()),"recordings;",sum(e["bytes"] for v in banks.values() for e in v),"bytes",flush=True)
if __name__=="__main__": main()
