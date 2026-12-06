# Local-Buddy technology stack

Two developers maintain a client–server web application and one modular Python backend. The MVP uses existing team hardware and a zero-cost deployment path. Technology names record planning decisions. Exact versions and model revisions require a joint compatibility test on the demo laptop.

| Layer | Selected approach | Feasibility evidence to collect |
| --- | --- | --- |
| Web client | Next.js App Router, React, TypeScript, Tailwind CSS, custom reusable components. React Hooks own screen state; Context is available for shared state. | Verify navigation, direct QR links, camera and microphone on Chrome Android and Chrome Desktop. |
| Browser integration | Media capture for camera and microphone, MediaRecorder for audio, native fetch for REST, Web Speech Synthesis for dynamic translated speech. | Record actual capture MIME types, decoder compatibility, installed EN/ID voices, permission and playback behavior. |
| Static content | Structured JSON and checked MP3 assets with the frontend. Use a database-free catalog. | Load both cards with inference unavailable; check all source, phrase and audio references. |
| API | FastAPI and Uvicorn, one worker, bounded in-process inference concurrency. JSON for text and metadata, multipart for files. | Exercise busy, timeout and cleanup paths on the intended hardware. |
| Vision | MobileNetV2 transfer learning in TensorFlow/Keras. Train using Colab and local hardware; infer on the Python backend. | Match training and serving preprocessing. Record model revision, class order, calibration and held-out results. |
| Speech recognition | Faster-Whisper Base Multilingual on the backend. The selected microphone supplies the language. CPU INT8 is a benchmark candidate. | Measure both languages, noise sensitivity, cold/warm time and peak memory. |
| Translation | Two directional OPUS-MT models for English ↔ Indonesian. | Verify checkpoint availability, direction, licenses, compatible tokenizer/runtime and human-rated adequacy in each direction. |
| Audio output | Browser voice for free conversation; pre-generated English story MP3s and Indonesian phrase MP3s. | Verify intelligibility and voice availability on both targets. Select a backend TTS fallback only if needed and validated. |

## Environments and repository

- **frontend/** owns routes, interface components, typed API access, cultural records and publishable media. **backend/** owns validation, transient processing and model lifecycle. **ml/** owns dataset manifests, split rules, training configuration and evaluation. **docs/** holds the six planning files.
- Use native development first. Docker is optional after the MVP stabilizes. Python 3.11, Pydantic, Pillow, NumPy, CTranslate2, Transformers, SentencePiece, PyTorch and an audio decoder are integration candidates to verify together. Pin the successful versions and exact weight revisions after the feasibility run.
- Keep GitHub private during development. Work on feature branches, review pull requests into main, and keep large weights and raw datasets outside Git. Track provenance, licensing, artifact versions and reproduction instructions. Publication follows MVP stability and the license audit.

## Demo topology and decisions still open

The preferred demo serves the frontend online (Vercel is a candidate) and exposes the team laptop’s backend through a tested HTTPS route. Confirm current zero-cost terms, origin restrictions and phone access on the actual network. Record the endpoint setup and test microphone permission from the deployed origin. A fully local setup and a recording of the working system are contingency paths.

The reported machine has 8–16 GB RAM and a dedicated GPU. Record the actual CPU, RAM, GPU, VRAM and drivers. Establish CPU timings first. Compare GPU or mixed placement only on the same workload. Preload selected models once per worker and warm the required routes before the demo. Accept a device configuration after measuring the combined vision, speech and two translation models. Peak memory and repeatability matter alongside latency.
