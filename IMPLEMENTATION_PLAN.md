always use skill design antislop AI

# Local-Buddy four-week implementation plan

**Capacity is fixed at two developers for four weeks.** Build the riskiest end-to-end paths first. The proposed split gives Developer A the visitor interface, content integration and usability work; Developer B owns backend contracts, audio inference and vision training. Both collect licensed data, review changes, run field tests and prepare the demonstration.

## Milestones and exit criteria

| Week | Developer A | Developer B | Evidence required to exit |
| --- | --- | --- | --- |
| 1 · Prove feasibility | Wireframe the photo-to-card-to-Talk journey; test camera, microphone and both voices on a phone. Start the asset ledger and recruit reviewers and participants. | Inventory hardware; run CPU inference on sample inputs in both directions; measure combined memory. Prove phone-to-laptop HTTPS and draft contracts. | Device and connectivity results recorded. One captured audio turn reaches the laptop. API fixtures cover success, rejection and failure. Both developers approve the wireframes and record unresolved design questions. |
| 2 · Build a vertical slice | Implement planned screens against contract-matched mocks, populate both card structures, and verify one QR-to-contextual-Talk journey. | Train a three-class baseline with licensed data, starting at 350 originals. Connect real prediction and one spoken turn through transcription, translation and playback. | A real supported photo opens the correct card, an unrelated photo offers manual recovery, and a phone can complete a spoken turn. Label any remaining mock routes in development. Record actual dataset counts and cold/warm timings. |
| 3 · Complete both directions | Complete two sourced cards, 50 phrase pairs, checked audio, correction, cancel, clear and failure states. Run preliminary usability sessions. | Integrate both language directions, validate the threshold, exercise load and cleanup, and investigate device/voice failures. Seek 700 images, then 1,000 where licenses and time permit. | All [PRD journeys](PRD.md) run against real services on target devices. Both cards open by QR. Both speakers can recover from microphone failure. Freeze test data and candidate model before final evaluation. |
| 4 · Evaluate and demonstrate | Complete usability and site testing, review cultural material, record limitations and prepare the essay evidence. | Run held-out and challenge evaluations, integration and end-to-end checks, rehearse warm-up and network recovery. | Both developers review actual results, unresolved risks and licenses. Rehearse the working live demo and record the same flow as backup. Publish the repository only after stability and license review. |

If feasibility slips, preserve the two working journeys and manual recovery, report the achieved dataset tier, and defer optional Docker, GPU tuning or visual polish. Any proposed change to MVP scope needs team approval and a documentation update before implementation. AI coding assistance follows the owning document, uses small reviewed changes and records tests before a task is closed.

## Evaluation protocol

| Area | Procedure and evidence | Initial target or decision |
| --- | --- | --- |
| Dataset | Collect licensed online originals. Record ID, label, creator/source URL, license, attribution, duplicate group and split. Group near-duplicates and photo sequences before splitting 70/15/15 train/validation/test. Augment training only. | 350 baseline, 700 intermediate, 1,000 target. Final target mix is 300 Lawang Sewu, 300 canting activity and 400 unknown. Report actual per-class counts. |
| Recognition | Count precision, recall and F1 per class, macro F1, accuracy and confusion matrix. Tune from 0.80 on validation, then lock threshold. Test unfamiliar colonial buildings, canting alone, finished batik, stamping, blur and difficult angles. Keep field captures independent of training. | Accuracy ≥90%, macro F1 ≥0.85, false acceptance ≤10% of negative test images. Report the numerator and denominator and distinguish field results from held-out testing. |
| Speech and translation | Proposed evaluation set of 50 English and 50 Indonesian utterances with reference transcripts. Compute word error rate per language. Have bilingual reviewers assess meaning, politeness and cultural terms per direction. Include noise, empty audio and corrected text. | Translation adequate on ≥85% of assessed samples. Report sample composition and scoring rule. No WER threshold has been agreed. |
| Latency and playback | On the demo hardware, time photo confirmation to usable result and end of speech to translated output. Record playback start separately. Log cold/warm runs, network conditions and voice availability. | Scan ≤5 s. Talk ideally ≤5 s, upper target 10 s. Successful playback target ≥95% on target devices. |
| Usability and learning | Observe 5–10 participants scanning, recovering from rejection, finding etiquette, using a contextual phrase and exchanging a Talk turn. Record task completion, assistance and confusions. Use short pre/post cultural questions and report counts. | At least one accessible pilot location. Record the site and devices actually tested. Findings from one visit apply to that setting. |
| Integration and privacy | Unit-test mapping, language direction and validation. Integrate actual decoders and models. End-to-end test camera/upload, QR, recognition rejection, free speech, typing, cancel, correction, clear, disconnect and refresh. Inspect temporary storage and logs after failures. | Each core journey works on Chrome Android and Desktop. Document reproduced failures, fixes and retests. |

## Conflict audit

| Earlier position or tension | Governing decision |
| --- | --- |
| Interview 1 allowed 2–3 people and 1–2 months; a later draft proposed three specialties and 6–8 weeks. | Interview 7 fixes two people and four weeks. Specialties are responsibilities. Testing and demo preparation overlap feature work. |
| Original canting concept could refer to an isolated tool, a motif or a location. | Interviews 2–3 require visible canting use on cloth. Pekalongan is catalog context. Other subjects follow rejection/manual selection. |
| “Push-to-talk” left the gesture ambiguous. | Interview 4 specifies tap once to record, tap again to stop, with cancellation and a 15-second ceiling. |
| Initial dataset and performance figures could be read as release claims. | Use staged acquisition and measured outcomes. An achieved dataset tier or benchmark shortfall is disclosed in the demo evidence. |
| National ambition, complete functionality and a short local pilot. | Deliver both core features for two Central Java cards. National coverage remains future work. |
| Zero budget, online access and multiple model runtimes. | Use the team laptop for inference, test secure access and rehearse local operation. Vercel, GPU acceleration and a backend voice remain conditional. |
| Earlier database/cloud suggestions and a QR scanner interpretation. | Interview 2 selects static JSON and URL-based QR access. Interview 6 places JSON and MP3 assets with the frontend. |
| A primary visual reference exists but was unavailable. | Use [the interview baseline](FRONTEND_GUIDELINES.md) for wireframes and reconcile the actual DESIGN.md before final visual sign-off. |

## Open validation register

| Open item | Owner and closure evidence |
| --- | --- |
| Original PRD attachment and DESIGN.md | A collects both originals. Compare the PRD with the documented review and all seven interview answers. Record discrepancies and agreed visual decisions. |
| Competition deadline, rules and judging criteria | A verifies the organizer’s materials and aligns the rehearsal date. The four-week duration is the planning window. |
| Cultural accuracy, pronunciation and redistribution rights | A logs credible sources, reviewer comments, audio checks and per-asset licenses. Preserve Sample content status for unreviewed entries. |
| Dataset supply, splits and final threshold | B checks unique licensed counts, split isolation, locked threshold and independent evaluation. |
| Versions, devices, HTTPS and hosting | B records exact versions, model revisions and licenses, hardware, phone access and a repeatable warm-up run within budget. |
| Indonesian/English voices and optional backend TTS | Both test audio on each target device; document availability, fallback decision, license and measured cost/latency. |
| Field access, usability, bilingual ratings and performance | Both schedule sessions and attach actual counts and observations. Mark incomplete coverage and targets missed in the competition material. |
