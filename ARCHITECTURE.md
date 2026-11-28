# Studio architecture

## Approved direction vs current implementation

The sections below describe current architecture. New work follows [Product vision](docs/PRODUCT_VISION.md), [UX/UI standard](docs/UX_UI_STANDARD.md) and [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md). The target is one shared session lifecycle, musical event model and audio transport with independent metronome, bass and drum layers; preserve existing measured drum practice and migrate incrementally. The current separate bass controller is transitional, not a precedent for duplicating common behavior. The planned audio banks and guided bass programs are not yet shipped. Visual musical communication replaces unnecessary prose; settings use progressive disclosure and the canonical workspace.

The maintained UI is `index.html`. `legacy.html` is a compatibility redirect, not a second application. Historical React source remains in Git history (RC19).

## Composition and ownership

- `src/studio.js`: bootstrap, shared context, render dispatch, global events.
- `studio/practice-state.js`: exercise settings and restoration of free practice.
- `studio/training-focus.js`: training preferences, recommendation and plan generation.
- `studio/plan-journey.js`: active route, checkpoint, completion and diagnostic progression.
- `studio/navigation.js`: screen transitions and guide context; DOM presentation is separate from transition logic.
- `studio/setup-controller.js`: setup controls, notation preview, tempo UI and guided locks.
- `studio/training-controller.js`, `training-view.js`: training events and presentation.
- `studio/playback.js`: start, frame loop and stop. Audio engine remains in `audio.ts`.
- `studio/session-record.js`, `session-results.js`, `results-view.js`: evidence record, session persistence and result presentation.
- `studio/microphone.js`: microphone and calibration lifecycle.
- `studio/persistence.js`, `storage.js`: storage boundary, validation and backup format.
- `studio/progress.js`: progress filters and view.
- `studio/dialog.js`, `settings-dialogs.js`: modal focus and settings controls.

Domain algorithms (training, calibration, detection, scoring, analytics, recommendations) are independent of the studio controllers. Keep these algorithms free of DOM dependencies.

## Styles

The stylesheet entry preserves the existing ordered cascade. RC20 removes repeated identical declarations with matching selector and media context. Different-value overrides, media rules, keyframes and order-dependent rules remain where visual equivalence is not established. Do not flatten them mechanically.

## Regression checks

`npm test` validates domain algorithms and isolated controllers. `npm run build` checks TypeScript and production assets. `npm run test:e2e` runs training, practice, progress, layout and navigation suites against the production build. Legacy URL compatibility is included. CI publishes only after these checks pass. Physical microphone performance and subjective visual parity still require manual evaluation.

## Data compatibility

The existing localStorage keys and backup schema remain unchanged. The old React page no longer writes to the same storage keys through its own implementation.

## Bass practice

`bass.html` is a separate Vite entry behind the shared instrument selector in the global header. Instrument selection is persisted and the default entry restores the selected workspace. Bass has Training (self-rated exercise recommendation), Free Practice and Progress screens. `src/bass/catalog.js` defines tablature patterns and tempo suggestions; `clock.js` adapts the common `PulseEngine` to bass tablature (no microphone); audio scheduling, tempo changes, pause, click sounds and practice modes are shared; `studio.js` owns selection, self-rating and display. Bass sessions use `pulse.bass.history.v1` and do not affect drum history, microphone calibration or recommendations. Bass ratings are subjective and not verified timing evidence. The catalog supports standard EADG and BEADG tuning, preserving pitches for common exercises and adding six low-B patterns for five-string instruments. Instrument selection is stored in `pulse.bass.strings.v1`; history entries without a string count are treated as four-string records, and tempo suggestions are instrument-specific. Multi-bar patterns use per-bar accents. No pitch detection. Burst and morph are offered only for single-note rhythm patterns, with tablature rebuilt at subdivision changes; other modes support the full exercise catalog. Live controls reuse screen aids, with independent bass session data. Guided multi-stage plans and measured analytics are not yet available for bass.

The bass entry now mounts the canonical drum screen markup from `index.html` via `src/bass/workspace-template.js`. Both workspaces load `src/studio.css`, the common exercise library, modal focus controller, audio engine and screen aids. Bass-specific styles cover only tablature and subjective history; the former sidebar and standalone setup form are removed. Bass Training is still a single-exercise recommendation, not a multi-stage guided plan; the controller and instrument-specific progress model remain separate.
