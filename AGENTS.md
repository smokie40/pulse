# Pulse repository instructions

Before changing product behavior, architecture, musical exercises or UI, read:
- [Product vision](docs/PRODUCT_VISION.md)
- [UX/UI standard](docs/UX_UI_STANDARD.md)
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md)
- [Current architecture](ARCHITECTURE.md)

## Non-negotiable requirements

- Visualization is our language. Replace redundant prose with meaningful musical notation, rhythm diagrams or evidence-based graphics. No decorative illustrations, text-heavy screens, redundant panels or unnecessary settings.
- Preserve the canonical Pulse interface and common controls across drums, four-string and five-string bass. Instrument selection changes the entire workspace. Do not introduce separate UI designs or duplicate common lifecycle code.
- Free practice and guided training are distinct scenarios. Every exercise needs an explicit purpose, compatible modes, correct musical data and a meaningful success criterion. Do not equate BPM with mastery.
- Use one timing transport for metronome, bass and drums; separate target part, reference and accompaniment. Prefer actual licensed instrument samples. Do not imply nonexistent articulation or measurement.
- Preserve working drum features, history and calibration. Separate instrument histories and measured evidence from self-reports. Do not count reference listening as practice. Do not allow accompaniment leakage to become measured user hits.
- Refactor incrementally. Keep responsibilities in focused modules, no giant controllers or wholesale rewrites.
- Run unit tests, production build and browser regression tests for relevant changes. Inspect real rendered layouts for UI work and listen to actual audio for sound work. Check deployed SHA separately. Report what remains unverified.

These are development requirements. Follow the approved roadmap; update it only for concrete findings, not repetitive theoretical redesign.
