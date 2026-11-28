# User journey correction — bass and ensemble practice

## Findings from the production review

- The training tab opened a generic setup screen and highlighted Free practice even for guided tasks.
- Four route buttons only exposed one predetermined task each, with disabled pattern and duration controls.
- The canonical drum lesson overview and checkpoint controls had been removed in the bass workspace.
- Drum accompaniment was hidden in an audio dialog and set to zero by default; bass accompaniment in drums was another hidden switch.
- The skill profile was removed and history alone did not communicate development.
- Existing browser tests explicitly asserted locked controls rather than checking the user's ability to plan a session.

## Acceptance of this correction

- Training direction opens the existing plan layout. All catalog material is selectable as starting focus; duration, baseline tempo and finger/pick technique are visible. Show actual score-derived attack/rest diagrams and stage durations before starting.
- Keep Training selected through preparation, execution and results. Explicit next stage, repeat, back to plan and resumable instrument-specific checkpoint. A completed stage with a self-rating can advance the lesson even if the rating is not clean; this is completion, not mastery. Advanced material is selectable without unlocking earlier tasks.
- Free practice preserves its own configuration. Only applicable controls are shown.
- In bass setup, drums are visible next to notation; select a musical accompaniment directly and turn it off directly. Volume is an audio setting, not the way to discover whether a band exists. Guided musical tasks select accompaniment automatically.
- In drum free practice, show bass backing next to notation and an explicit double-pedal task in the catalog. Audition kick and bass together. Keep measured and guided drum practice isolated until leakage-safe validation.
- Show honest per-stage self-assessment, separate from duration and history. Do not invent measured proficiency.
- Test navigation, plan choice, progression, resume, discoverability, audio and regression on both instruments. Subjective sound quality, pedagogy and rendered visual quality still require manual checks.

Implementation does not introduce another audio transport, app, or design system. Finger/pick cues and samples differ, but full separate technique curricula remain future work. No microphone assessment with accompaniment.

## Revised architecture and acceptance (RC30)

Training and free practice are distinct intents, not two catalogs of the same exercises.
- Bass and drums open independent free workspaces directly from the Free practice tab. No mandatory musical material or plan. Drum sticking notation is an optional rhythm guide; if mic analysis is enabled, timing is evaluated against the configured grid, not inferred hand technique.
- Training exposes a program of related drills and a separate single-exercise catalog. Catalog, setup, playing and results retain the Training tab. Single exercise settings must not overwrite free settings or a pending guided checkpoint.
- Backing belongs to the musical setup. Drum backing is independent of click volume. Bass backing remains available only with a supported meter/subdivision and without microphone analysis. Double pedal is a concrete task in the drum training catalog, not a free mode.
- Record actual session origin and accompaniment, preserving legacy records without inventing provenance. A free session manually stopped by the user is finished, not a failed exercise.
- Visual audit: capture training, plan, catalog, selectors, setup, free mode, sound/settings, performance, results, progress and drum calibration at 390 and 1440 px. Retain screenshots in CI artifact. Test document overflow, unique DOM IDs, uncaught errors and real sample loading. Manually review rendered screenshots and separately verify subjective audio and live hardware recognition.
