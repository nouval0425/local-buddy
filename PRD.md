# Local-Buddy product requirements

**Planning baseline · Two developers · Four weeks · Rp0 budget**

The Central Java pilot is a functional demonstration for an essay competition. The judging narrative follows one visit from recognition to cultural learning to conversation. National expansion is a future direction. Visitors need internet access and can start without an account.

Local-Buddy helps an English-speaking visitor understand a cultural subject and speak with an Indonesian host about it. The pilot joins two tasks in one visit. A visitor can identify a supported subject, learn its meaning and etiquette, then open a two-way conversation with relevant phrases already available. A local speaker can answer in Indonesian on the same device.

## Pilot scope

| Subject | Recognition boundary | Cultural Detail |
| --- | --- | --- |
| Lawang Sewu, Semarang | A recognizable exterior of the building | Historical heritage, card ID `lawang-sewu` |
| Traditional batik making, Pekalongan catalog context | A hand using a canting on cloth, with the activity clearly visible | Living heritage, card ID `batik-making` |
| Unknown or uncertain | Other landmarks, textiles alone, ambiguous scenes or a supported class below the calibrated threshold | Explain the pilot scope and offer another photo or the catalog |

The batik classifier recognizes a visible activity. A prediction gives no evidence of the photographer’s location, the artisan’s identity or a textile’s provenance.

## Functional requirements and acceptance

| ID | Visitor outcome | Observable acceptance |
| --- | --- | --- |
| P1 | Start a visit | Show a one-screen introduction on the first visit to Home. Continue to Home opens the guide. Explore and Talk are both reachable. About explains purpose, AI limits, privacy and sources. |
| P2 | Identify a subject deliberately | Camera capture and file upload both lead to a preview. Only **Analyze Photo** submits it. An accepted image opens the matching detail. Rejection preserves a manual route. |
| P3 | Learn without a successful scan | Each catalog entry and its QR link open the same detail. Both cards contain Story, Cultural Meaning, Etiquette, Phrases and Sources, plus checked English narration. |
| P4 | Use a relevant expression | Curate 50 EN/ID phrases, comprising 20 general, 15 Lawang Sewu and 15 batik phrases. A selection reveals the translation and plays checked Indonesian pronunciation. |
| P5 | Hold a free conversation | On one device, alternate English and Indonesian turns. Show original and translated text, play the translation, support replay, source correction and typed input. Each recording ends within 15 seconds. |
| P6 | Control conversation data | Keep history only while Talk is active. Confirm manual clearing. Release media after processing and exclude conversation content from logs. |

## Content and evidence

Each card needs credible, attributable sources for its story, interpretation and etiquette. Seek review from a site manager, artisan or relevant informant where available. Record exactly which material they reviewed and when. Keep unreviewed material marked **Sample content**. Check narration against the text and phrase audio against its Indonesian transcription. Source attribution and permission to redistribute an asset are separate checks.

The feasibility targets, field visit and user evaluation are specified in [the delivery plan](IMPLEMENTATION_PLAN.md). Performance figures describe intended experiments. Publish measured outcomes with sample counts, hardware, conditions and limitations.

## Authority and source coverage

The [shared planning conversation](https://chatgpt.com/share/6b1501b2-8148-83ec-a05f-67da8040d988) contains all seven interview responses and the original PRD review, including the catalog-location distinction. The uploaded PRD itself is masked in the share. Coverage of that document follows the review and quoted requirements; a line-by-line comparison awaits the source file. Interviews 1 and 2 set purpose and scope, 3 sets vision and data, 4 sets bilingual audio, 5 sets UX, 6 sets architecture, and 7 sets delivery. The latest explicit team answers govern conflicts. Proposed contract details and test procedures in this pack give the team a working baseline pending review.

## Document map

| Decision | Owner document |
| --- | --- |
| Scope, user outcomes and acceptance | This PRD |
| Navigation, screen states and recovery | [Application flow](APP_FLOW.md) |
| Technology choices and feasibility | [Technology stack](TECH_STACK.md) |
| Visual and interaction implementation | [Frontend guidelines](FRONTEND_GUIDELINES.md) |
| Data boundaries and service contracts | [Backend structure](BACKEND_STRUCTURE.md) |
| Ownership, sequence, conflict audit and outstanding validation | [Implementation plan](IMPLEMENTATION_PLAN.md) |
