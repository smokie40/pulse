# PULSE Rhythm Assessment Model 2.0 — experimental policy

Scope: metronomic single-stream onset training, not musical aesthetics. Current microphone cannot infer sticking, instrument identity, limb independence, or true MIDI velocity. No claims of mastery from unverified data.

## Measurement
Reference t_i in seconds is the immutable scheduler grid. Observed a_j is a raw sample-clock onset. Corrected h_j = a_j - L/1000, where L is independently measured latency in ms. Never fit L to the player's performance. Loopback jitter is not the total timing error bound u: account for acoustic path geometry, onset detector delay, signal quality and hardware drift. If u is unavailable, scores are provisional. See Anglada-Tort et al. (2022), REPP, https://doi.org/10.3758/s13428-021-01722-2. A possible future upgrade is to record reference clicks and pad hits on the same input timeline to independently track changes in acoustic delay.

## Assignment
One-to-one, order-preserving, sparse dynamic programming. For each note, candidate window is 60% of each adjacent inter-onset interval, capped at 180 ms. At rhythm transitions use local left/right gap, not the global BPM. At edges use the nominal interval. Effective scoring interval d_i is the minimum of nominal, left and right gap. Score alignment by sum of (1+q_i); each unmatched event contributes zero. This is equivalent to minimizing unmatched event cost 1 each and matched pair cost 1-q_i. Candidate overlap is exposed as ambiguity. No unrestricted DTW/tempo warping. An entire beat shift in a periodic pattern may be observationally ambiguous; accents or independent instrument information are needed.

## Continuous score
d in ms; H(d)=min(55, .4d, sqrt(25^2 + (.14d)^2)) ms.
q(e,d)=2^(-(e/H(d))^2), symmetric. H is the half-credit deviation, not a perceptual threshold.
N expected, M matched, X extras. Coverage C=100 M/(N+X). Timing T=100 sum(q)/M. Overall S=100 sum(q)/(N+X)=C*T/100. Missing and extra notes each reduce score, with no double penalty for the same event. No notes => score undefined, no hits => timing undefined. No contribution from unobserved hand/foot labels. Constants are explicitly provisional; empirical teacher ratings and measured data must tune them. Legacy binary metrics remain separate.

## Diagnostic vector
Report mean and median signed bias, MAE, RMSE, P90 absolute error, centered SD, MAD, relative phase RMS; interval error only across consecutive expected AND observed matches, with pair coverage; drift slope in ms/s only after 12 matches and 8 s. For adjacent notes interval error equals difference of signed errors; constant phase offset does not penalize evenness. No second arbitrary weighting of those correlated quantities into S. Audible and silent groups provide separate conditional timing and coverage counts; subgroup extras and transition-specific diagnostics are future integration.

For known total bounded timing uncertainty u, conditional score range uses absolute errors max(0,|e|-u) and |e|+u, on FIXED alignment. It is not a statistical confidence interval and does not include false/missed detections or reassignment. Ambiguous candidate pairs, missing ground truth or high uncertainty keep status provisional. Status eligible-for-validation is not certification. Trial-specific score distributions, repeated sessions, independently labeled MIDI/acoustic onset ground truth, held-out player/device samples, blinded expert ratings and inter-rater reliability are required before choosing advancement gates. Do not mix v1 and v2 history or silently reuse 92/75% thresholds.

## Integration (not active in main)
Keep raw onset timestamps and immutable scheduled notes; use finalized notes only after maximum allowed late-hit and delivery delay. Live UI must use bounded incremental alignment with a stable prefix and reconcile against full alignment at stop. Fix early/end event boundaries and delayed worklet delivery. Preserve actual click onset/reference even in silent blocks. New versioned history fields, shadow evaluation in parallel with v1, compare per hit, not just overall scores. No automatic progression using v2 until validated. Real hardware testing required.

## Research grounding
- Repp (2005), review of tapping literature: https://pubmed.ncbi.nlm.nih.gov/16615317/
- van der Steen & Keller (2013), ADAM, phase and interval variability: https://pmc.ncbi.nlm.nih.gov/articles/PMC3677131/
- Fujii et al. (2011), professional drum-kit synchronization across tempi: https://doi.org/10.1525/mp.2011.28.5.491
- Hellmer & Madison (2015), systematic and residual microtiming: https://doi.org/10.1525/mp.2015.33.2.147
- mir_eval onset evaluation: https://mir-eval.readthedocs.io/stable/api/onset.html (matching, not a pedagogical grading norm)
- Senn et al. (2016), expert microtiming and groove: https://pmc.ncbi.nlm.nih.gov/articles/PMC5050221/
- REPP: https://doi.org/10.3758/s13428-021-01722-2

None of these sources defines the proposed kernel, policy constants, or skill thresholds. Those are design hypotheses, to be validated separately.

## RC28 integration
The prototype is now wired to the engine. Live assessment uses a rolling 30-second interval, with a 500 ms refresh and nearby context. End-of-session alignment is recomputed over all played notes and raw onsets. Skill, segment, and speed-block aggregates share the continuous kernel. Progression policy: pass coverage >=95%, conditional timing >=90%, phase RMS <=15%, interval RMS <=20%, adjacent interval coverage >=85%; reduce on coverage <85%, score <75%, phase RMS >30% or interval RMS >35%; otherwise repeat or unknown. These are provisional training targets, not validated mastery norms. Existing v1 records must remain archival, not comparable. Manual stop cannot guarantee delivery of the final delayed event; measured full-duration tests allow a drain interval. No fabricated uncertainty bound is inferred from loopback jitter.
