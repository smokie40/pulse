# Repett RC30 — acceptance report

The functional candidate was checked at commit `3b9eb38fe0f0830c30dac4cdda13421e9c190238` in [GitHub Actions run 125](https://github.com/smokie40/pulse/actions/runs/46320746752). The subsequent release-preparation commit only sets the version to 1.0.0-rc.30 and records acceptance evidence; its build must also pass before deployment. This report does not claim that RC30 is already deployed.

## Verified results

| Check | Result |
| --- | --- |
| Unit tests | 235/235, 53 suites |
| Build / TypeScript | Passed |
| Chromium regression | 191/191 |
| WebKit compatibility | 6/6 |
| Firefox compatibility | 6/6 |
| Main screenshot audit | 448 PNG files and 448 JSON geometry reports |
| Compatibility screenshots | 30 WebKit, 30 Firefox |
| Document horizontal overflow | 0 among recorded document geometry reports (1 CSS px tolerance) |
| Landscape count-in occlusion | 18/18 |
| Landscape pulse visibility | 18/18 |

Artifacts: [Chromium](https://github.com/smokie40/pulse/actions/runs/46320746752/artifacts/15334131075), [WebKit](https://github.com/smokie40/pulse/actions/runs/46320746752/artifacts/15334220324), [Firefox](https://github.com/smokie40/pulse/actions/runs/46320746752/artifacts/15332794949). GitHub artifact retention is limited; these links are evidence for the specified run, not permanent hosting.

## Changes covered by the RC30 work

- Shared header, control geometry, chevrons, typography, recommendation and guided preparation.
- Explicit instrument selection and retained free-practice preferences; distinct training, exercise and free-practice navigation.
- Back/Forward, modal Escape and focus restoration, confirmation before interrupting active execution; saved checkpoints.
- Separate accompaniment enable state and level; relevant sound controls, material selection, musical context and consistent transport.
- Common live tempo/time layout, sticky transport on narrow/short screens, count-in visibility, free pulse visibility and responsive notation scrolling.
- Free-practice result actions; period totals, activity, history filters, earlier records and explicit separation of bass self-rating from measured results.
- Russian and English; drums, 4-string bass and 5-string bass; CSS viewport widths 320, 390, 768, 1024, 1280, 1440 and 1920, plus 568×320, 844×390 and 720×450.
- Manual comparison of selected actual Chromium, WebKit and Firefox renders, including the smallest landscape viewports. The entire screenshot set is available for further review.

## Scope and outstanding checks

The cross-engine compatibility suite is a focused smoke suite, not a full duplication of the Chromium regression suite. Firefox uses a PulseAudio null sink on CI to provide a working audio clock; this does not validate hardware output quality. CSS viewport reduction models reflow at increased zoom; physical browser zoom, a physical iPhone/Safari, Android hardware, real microphone accuracy, and instrument sound quality have not been separately validated by this audit. The existing experimental analysis is not a validated measurement of musical mastery. Bass history remains local and capped at 200 sessions. The official channel URL has not been supplied; do not invent a destination.

Release gate: successful checks on the final version commit; then merge the reviewed PR and let the existing Pages workflow build, test and publish. Verify the deployed version separately.
