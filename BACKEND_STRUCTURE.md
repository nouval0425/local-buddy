# Local-Buddy backend structure and contracts

One FastAPI application owns vision, speech and translation. A model manager loads each configured model once per worker. Common media handling validates and decodes uploads. Separate service functions let the combined Talk route reuse the same transcription and translation logic as the individual routes. The frontend serves cultural content and static audio independently.

## Working API contract

Use this baseline for frontend mocks and backend integration. Freeze concrete limits, accepted audio containers, timeouts and error codes together after testing the demo devices. Language codes are `en` and `id`; the selected source determines the opposite target.

| Method and path | Request | Successful outcome |
| --- | --- | --- |
| GET `/health` | None | Process liveness. |
| GET `/api/v1/status` | None | Per-service readiness and model versions so a cold model can be distinguished from a failed service. |
| POST `/api/v1/vision/predict` | Multipart `image`, JPEG, PNG or WebP | `accepted`, `label`, nullable `culture_id` and `rejection_reason`, `inference_ms`, `model_version`. Confidence is for debugging only. |
| POST `/api/v1/talk/transcribe` | Multipart `audio`, `source_language` | `transcript`, source language and transcription duration. |
| POST `/api/v1/talk/translate` | JSON source `text` and `source_language` | `translated_text`, source and target languages, translation duration. Supports typed and corrected originals. |
| POST `/api/v1/talk/process` | Multipart `audio`, `source_language` | `transcript`, `translated_text`, both languages, `transcription_ms`, `translation_ms`, `total_processing_ms`. |
| POST `/api/v1/talk/synthesize` | Conditional contract, translated text and target language | Audio only if a backend fallback is selected, licensed and tested. The primary Talk path uses browser synthesis. |

For a positive top class at or above the calibrated threshold, map `lawang_sewu` to `lawang-sewu` and `batik_canting_activity` to `batik-making`. If the top class is `unknown` or a positive score falls below threshold, return a successful classification response with `accepted=false`, a null card ID and a rejection reason. An invalid file or unavailable model is a service error. Keep the model’s class order, preprocessing and threshold with its version.

## Failure and resource handling

Validate file contents, decoded dimensions or duration, allowed formats and nonempty payloads before inference. Enforce the 15-second recording limit server-side. Determine byte limits from target-device recordings. Reject unsupported directions and blank text. Bound admissions to the single worker; return a retryable busy result when capacity is exhausted. Never report readiness for a model that failed to load.

Use a stable error code and a short user-safe message. Distinguish invalid media, no speech, unsupported language, capacity and model failure. If translation fails after transcription, return the available original to the initiating client so it can retry the text route. Test how the frontend handles these responses against the actual backend.

Process user media in memory or request-scoped temporary files. Release buffers and delete files on success, failure, cancellation and timeout. Check for remnants after interrupted processing. Limit logs to technical metadata such as durations, error codes and model versions. Exclude media, transcripts, translations and request bodies, including from proxy and debug logs. Use HTTPS and restrict allowed browser origins to the approved frontend.

## Frontend-owned content records

| Record | Required information |
| --- | --- |
| Cultural card | Stable ID, English title, category, catalog location, description, story, cultural meaning, etiquette, phrase IDs, cover image, English narration MP3, sources, validation status and last review date. |
| Phrase | Unique ID, English, Indonesian, context (general or card ID), situation, Indonesian pronunciation audio ID and validation status. |
| Source and media attribution | Source URL or reference, author or provider, license or permission, asset reference, reviewer where applicable and date. |

Check that each QR resolves to its intended ID, every phrase/audio reference resolves, and the catalog contains exactly two pilot cards. Keep the image-training manifest separate from published cultural assets. Frontend content files and model artifacts have independent versions.
