# Local-Buddy application flow

The same two cultural cards serve camera, upload, catalog and QR entry. Card IDs follow [the service contract](BACKEND_STRUCTURE.md). The route paths below are proposed stable links for the prototype.

| Entry | Destination | What the visitor sees or does next |
| --- | --- | --- |
| Welcome and Home at `/` | Home, then Explore or Talk | First-time visitors see a short introduction. Continue to Home remembers the choice for one year in this browser. Direct links bypass the introduction. |
| Explore at `/explore` | Scan or catalog | Photograph a supported subject, upload an existing image, or choose one of two named cards. |
| Scan at `/scan` | Preview | Explain the two supported subjects. Request camera permission on demand. Offer upload if denied or unavailable. |
| Catalog or external QR | `/culture/lawang-sewu` or `/culture/batik-making` | Open the card directly, including on a fresh visit. An invalid ID offers the catalog. |
| Cultural Detail | `/talk?context=<card-id>` | Carry the card’s phrase context. Independent Talk entry uses general phrases. |
| About at `/about` | Sources and project information | Explain the Central Java pilot, AI recognition limits, temporary processing and review status. |

## Scan and cultural learning

1. Capture one image or choose a file. Show the exact preview with **Analyze Photo**, **Retake** or **Choose another photo**. Taking or selecting a photo alone sends nothing.
2. On confirmation, show progress and suppress repeat submissions. A supported, accepted result opens its card immediately. On an unknown or low-confidence result, explain what the pilot recognizes and offer retry or manual selection.
3. Invalid media returns to file selection. A network, busy or model error offers retry or the catalog. Keep that service failure distinct from an unrecognized image. Release abandoned previews and ignore a late result after navigation.
4. On the detail screen, read **Story → Cultural Meaning → Etiquette → Phrases → Sources** in one scroll. Offer English narration with play, stop and replay. Show the review label and catalog location alongside the content.
5. Select a phrase to reveal its English/Indonesian pair and play its recorded Indonesian pronunciation. **Open Talk** carries the card ID. The curated phrase remains available even if live translation is unavailable, provided the static assets can load.

## One conversation on a shared device

| State | Controls and transition |
| --- | --- |
| Ready | Two fixed controls identify the speaker. “Speak English” selects EN → ID. “Bicara Bahasa Indonesia” selects ID → EN. A typed message can start either direction. |
| Recording | First tap starts the selected mic and timer. Second tap stops and submits. Cancel discards the turn. At 15 seconds stop automatically and process. Disable the other mic during capture. |
| Processing | Show transcription and translation progress as available. Prevent duplicate turns. Empty audio or unintelligible speech prompts a retry or typed input. |
| Result | Show the original and translated text in a speaker-labelled bubble. Attempt playback in the target language and offer replay and stop. If autoplay fails, provide an explicit Play action. |
| Correction | Edit the original text and translate again in the same direction. Update the affected turn. A translation failure preserves the source and offers retry. |
| Playback unavailable | Keep translated text visible. Use the approved fallback if one has passed device and license checks. Otherwise explain the audio limitation. |
| Clear or leave | **Clear Conversation** opens a confirmation dialog. Cancel preserves the turns; confirm clears them. Leaving Talk or refreshing releases temporary history, stops playback and capture, and prevents late results from restoring a turn. |

A denied microphone, failed decoder or unavailable backend must lead to an actionable message. Typing bypasses recording and transcription; it still needs the translation backend. The MVP requires connectivity. A failed network request must never be presented as a translation.

## Walkthroughs for acceptance

- Open a printed QR on a fresh phone session, read etiquette, play a phrase, then start Talk in the matching context.
- Capture a supported exterior, inspect the preview, replace it, then analyze. Verify that only the confirmed image was sent.
- Submit an unrelated photo, choose a card manually, then open a general Talk session from navigation and check its phrase context.
- Alternate languages, cancel one recording, let another reach the limit, correct an original, replay the translation, cancel clearing, then confirm clearing. Repeat the exit test while a request is pending.
