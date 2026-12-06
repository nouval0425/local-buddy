# Local-Buddy frontend guidelines

**Design reference pending.** The team identified `DESIGN.md` as its primary visual reference. Its contents were unavailable during planning. Use the interview decisions below for wireframes. Before final styling, compare the supplied reference with these rules, record differences and agree on changes. Exact colors, spacing, breakpoints and component dimensions remain provisional.

## Visual baseline

| Element | Application |
| --- | --- |
| Modern Cultural Heritage, light mode | Use Warm Ivory for reading surfaces, Forest Green for primary actions and text where readable, Terracotta for secondary emphasis, and Heritage Gold sparingly as an accent. Verify each foreground/background pair. |
| Typography | Playfair Display for editorial and cultural headings. Plus Jakarta Sans for interface labels, body text and bilingual conversation. Allow long translations and enlarged text to wrap. |
| Photography | Use licensed, attributable images of the actual landmark and craft activity. Keep catalog location and attribution visible. Use cultural motifs sparingly around text. |
| Motion | Use light transitions for feedback. Respect reduced-motion preferences. Communicate recording, processing and outcome through text as well as motion or color. |

## Layout and components

Use a single-column mobile layout with Home, Explore and Talk in the bottom navigation. Use top navigation on desktop. Keep About secondary. Cultural Detail is a single reading column with the section order in [application flow](APP_FLOW.md). Keep sources and validation status readable on small screens.

Use reusable navigation, culture cards, media preview, recording controls, conversation bubbles, phrase rows, audio controls, status messages and confirmation dialogs. Give every icon-only action an accessible name. Use visible keyboard focus and labelled controls. Aim for at least 44 × 44 px touch targets as a wireframe baseline. Provide text for every spoken result.

Anchor both Talk microphones above the mobile navigation and safe area. Reserve space below the conversation so the last turn and correction controls remain reachable when the keyboard opens. Label each speaker and language direction. Show a visible timer and Stop/Cancel while recording. Use English interface copy and Indonesian instructions for the local speaker, for example “Ketuk untuk mulai” and “Ketuk lagi untuk selesai.”

## State and feedback

Keep pending photos and recordings in memory. Store a card’s stable ID in the URL and validate it before choosing contextual phrases. Invalid context falls back to general Talk. Keep history scoped to the active Talk page. Use one playback controller so a narration, phrase or translation can be interrupted cleanly. Clear playback and media resources on departure.

The scan preview precedes submission. Show one busy state per request and never display the confidence score in visitor UI. Give unknown results a manual catalog route. Preserve the visitor’s typed text when translation fails. Show **Sample content** for unreviewed cards or phrases. A suggestion opens its translation and checked audio; only an explicit action starts a live recording.

## Design sign-off

Produce wireframes for Home, Explore, preview, rejection, Cultural Detail, Talk and About. Walk through camera denial, slow service, missing voice, clear confirmation and a long translated turn. Agree on the design system before implementing final components. Record approved visual tokens after reconciling the missing reference; test contrast, focus order, touch reach and reading flow on both target browsers.
