# Local-Buddy frontend

Developer A follows [IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md). Run commands from frontend with Node 26 and npm 11 (tested versions).

```sh
npm ci
npm run dev
```

In development, open http://localhost:3000 with the backend running on http://127.0.0.1:8000. Check /api/v1/status on the backend for model readiness. An explicit NEXT_PUBLIC_API_URL overrides the development default.

For simulation, set `NEXT_PUBLIC_API_URL=` in .env.development.local and restart the dev server. Production builds with no API URL also use simulation. Scan lets you choose a fixture outcome and Talk returns a fixed greeting for each direction. Media stays in the browser. Speech synthesis can use a network voice.

For live mode, set NEXT_PUBLIC_API_URL in .env.local to the backend origin without /api/v1 before starting or building. Follow [backend setup](../backend/README.md) for HTTPS, readiness and allowed origins. Use HTTPS on the phone. Check the selected microphone, voice availability and backend model status before a demo. Failed requests never switch to fixtures.

## Review

```sh
npm run typecheck
npm run lint
npm run build
node contract.cjs
npm run start
```

Run `npm test` from another terminal with the simulation build on port 3000 and Google Chrome installed. This uses fake media, a denied permission stub and mobile viewports. Set SNAP=1 on Windows for screenshots in TEMP. Contract checks use a stubbed fetch and compare fixtures with Developer B. Test a real phone separately, including keyboard, playback, QR access, network interruption, denied permissions, exit during processing and duration measured at the decoder. The recording timer requests stop at 14.9 seconds to leave scheduling margin. Browser suspension may delay callbacks. The backend independently enforces 15 seconds.

## Stitch decisions and asset ledger · 2026-12-15

All five design/*/code.html exports inform app routes. Home and Explore share navigation, Scan follows discover_with_ai, both culture routes share the Lawang layout, and Talk keeps the ceramic illustration. About moves from a modal to a route. Home leads to Explore. The bookmark is outside MVP. Talk replaces fabricated turns with an empty session, uses two microphone actions and keeps typed direction separate. The app uses full-document links between sessions to discard local state.

The original 390 px column, 20 px gutters, 24 px sections, shadows, rounded dock, location badges and layered green hero preserve Stitch hierarchy. Flexible height replaces 884 px. Controls are at least 44 px. The dock moves above content from 768 px. Short viewports allow the composer to scroll. Local Tailwind tokens use #FAF9F7, #16241F and #904D00. Mulish replaces Plus Jakarta Sans. Playfair Display anchors titles and Spline Sans Mono marks metadata. See public/*-LICENSE.txt for SIL OFL fonts and Apache 2.0 Material Symbols.

| Files in public | Origin and disposition |
| --- | --- |
| talk1.png | Extracted from Talk HTML. Redistribution permission pending. |
| home1.png, discover1.png, explore1.png, explore2.png | Temporary OpenAI-generated 3D illustrations based on export descriptions. Original reference URLs in sources.json returned Google sign-in HTML. Replace with approved originals and check cultural accuracy before release. |

Story drafts link to Semarang City and UNESCO in app/cards.json. UNESCO retrieval required JavaScript. Verify the batik text and suggested visitor etiquette with local reviewers. All 20 general and 15 pairs per subject are samples. Browser speech is provisional for narration and phrases. Checked MP3s, pronunciation review, illustration permissions and field evidence remain open. Do not publish before review.

## Browser integration with FastAPI

Scan and Talk read GET /api/v1/status when a backend origin is set. Each language direction needs its own translation model. Recording also needs transcription. Check again retries the status request without submitting a photo or losing a draft. The catalog and sample phrases remain available independently.

Use three PowerShell terminals from the repository root. Install backend test requirements per the backend guide. Start the frontend in the first terminal.

```powershell
Set-Location frontend
$env:NEXT_PUBLIC_API_URL='http://127.0.0.1:8100'
npm.cmd run dev -- -H 127.0.0.1 -p 3100
```

In the second terminal, run the real backend with an empty model directory for the unconfigured test. Use a fresh terminal so the temporary model path only affects this test.

```powershell
$env:LOCAL_BUDDY_ORIGINS='http://127.0.0.1:3100'
$env:LOCAL_BUDDY_MODEL_ROOT=Join-Path $env:TEMP ([guid]::NewGuid().ToString())
.venv/Scripts/python.exe -B -m uvicorn backend.main:app --host 127.0.0.1 --port 8100 --no-access-log --no-proxy-headers
```

In the third terminal run `Set-Location frontend` and `node integration.mjs --unconfigured`. Allow the development server to finish its first compilation. This checks that unavailable models block uploads, a failed status request offers a retry, and the typed draft survives.

Stop Uvicorn in the second terminal and run `.venv/Scripts/python.exe -B -m frontend.fixture_server`. Then run `node integration.mjs` in the third terminal. This test uses the same FastAPI application factory with fixed inference responses. Chrome captures virtual media. The backend decodes the actual WebM data and prints only language and decoded duration for the audio check. The test server binds to loopback and must stay out of deployment. Stop both local servers when done. Run the production simulation build in a terminal without NEXT_PUBLIC_API_URL.
