# Proposed sitemap and design handoff

Design six patient pages and one footer utility. The shortest path is **Home → Stem Cell Therapy → Request a consultation**. Someone arriving directly from search can read the evidence and request a call on the service page itself.

## Routes

| Navigation label | Route | What the visitor comes to do | Conversion |
| --- | --- | --- | --- |
| [Home](pages/home.md) | `/` | Understand the practice, its physician, and its focus | Hero link to the on-page form after the provider introduction |
| [Stem Cell Therapy](pages/stem-cell-therapy.md) | `/stem-cell-therapy` | Weigh the evidence, risks, alternatives, and questions to ask | Hero link and inline form after the evidence and cost discussion |
| [Regenerative Medicine](pages/regenerative-medicine.md) | `/regenerative-medicine` | Understand the field and the Recover, Rebuild, and Rise pathways | Link to the featured service and an inline form after the pathways |
| [Dr. Gupta](pages/dr-ruchir-gupta.md) | `/dr-ruchir-gupta` | Meet the physician and learn how he approaches a visit | CTA to the dedicated consultation page |
| [Patient Guide](pages/patient-guide.md) | `/patient-guide` | Prepare questions, watch an explainer, and understand fees | CTA after the practical FAQs to the consultation page |
| [Request a consultation](pages/request-a-consultation.md) | `/request-a-consultation` | Ask for a scheduling call from the North Phoenix practice | Dedicated form with an inline receipt |
| [Privacy](pages/privacy.md) | `/privacy` | Read the practice notice covering an inquiry | Utility reached from the form and footer |

## Navigation and page behavior

- The logo links to Home. Desktop navigation reads **Home**, **Stem Cell Therapy**, **Regenerative Medicine**, **Dr. Gupta**, **Patient Guide**, then the primary button **Request a consultation**. The header button goes to `/request-a-consultation`. At narrow widths, keep the logo and a labeled Menu button above the page. Put the consultation link first in the expanded menu, followed by Home and the other page links.
- In the body of Home and both service pages, **Request a consultation** links to `#consultation` on that page. Render the same callback form once per page. The consultation page opens with the form. Show success inline so the visitor keeps their reading position.
- Footer links repeat the two care pages, the physician, the patient guide, the consultation page, and Privacy. Identify the practice as **North Phoenix, Arizona**. The guide answers Scottsdale service-area questions.
- A visitor who wants to learn can follow **Stem Cell Therapy → Patient Guide → Consultation**. A visitor choosing a provider can follow **Home → Dr. Gupta → Consultation**. Videos have text equivalents so either path works before filming.
- Keep pathways on Regenerative Medicine, cost and preparation questions in the Patient Guide, and scheduling on the consultation page. The small site can serve these intents with a single level of navigation.

## How to use the reference site

MVHSI gives appointments a visible header action and pairs its homepage introduction with an inquiry form. Its physician profile has a direct route from About. Its resources bring Dr. Gupta’s videos and FAQs together. Carry those three choices into Sonoran with a single featured service, a single physician profile, and one short guide. Use Sonoran’s own brochure palette, layout, and copy. [MVHSI homepage](https://mountainviewheadacheandspine.com/) · [About](https://mountainviewheadacheandspine.com/about-us/) · [Resources](https://mountainviewheadacheandspine.com/resources/)

## Design references

Use the [visual kit](brand/style-kit.html) and [brand guidelines](brand-guidelines.md) for composition, the linked page briefs for paste-ready draft copy, and the [forms and video brief](forms-and-video.md) for shared interactions and scripts. The [website rules](../RULES.md) record which details the practice has supplied and which still need confirmation.
