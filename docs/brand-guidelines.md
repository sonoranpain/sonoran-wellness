# Sonoran Pain and Wellness brand and style kit

Use the **cactus-and-mountains brochure identity** for the proposed website. A patient should see the name of the practice, understand that a physician will discuss their options, and know how to request that conversation. [Visual style kit](brand/style-kit.html) · [Reusable CSS tokens](brand/tokens.css)

## Logo and artwork

| Supplied asset | What it contains | Design use |
| --- | --- | --- |
| [Vitality Reclaimed Regenerative Care, panel 1](Vitality%20Reclaimed%20Regenerative%20Care-1.png) | A copper mountain ridge and tall cactus over a dark serif SONORAN wordmark, with PAIN AND WELLNESS in spaced capitals. | **Selected visual reference.** Use the top-left lockup for internal layouts. The style kit shows this exact image detail. |
| [Sonoran Regenerative Wellness, panel 2](Sonoran%20Regenerative%20Wellness%20Brochure-2.png) | A related cactus lockup, warmer sunset imagery, and the Recover, Rebuild, and Rise names. The illustrated ridge and lettering differ slightly from panel 1. | Secondary reference for photography, cream surfaces, and campaign language. Use one consistent lockup across the website. |
| [Supplied Illustrator logo](Sonoran%20Pain%20Wellness%20Logo%20%281%29.ai) | A horizontal red/coral gradient, abstract cross-like mark, vertical divider, and black SONORAN PAIN & WELLNESS wordmark. Its vector gradient includes red `#ED1C24` and black. | Retain as a distinct client source. The selected brochure mark needs its own web master. |
| [Client SEO content](Sonoran_Pain_and_Wellness_SEO_Content.docx) | Physician-led care, North Phoenix service area, private pay, care pathways, and patient questions. | Source for practice facts and patient vocabulary. |

**Placement.** Keep the cactus, ridge, wordmark, and descriptor together in their original proportions. Use a quiet, light ground. Leave at least the cap height of the PAIN AND WELLNESS line clear on each side. Start near 196 CSS px wide in a desktop header and 168px on mobile. Check the descriptor at actual size. Move adjacent navigation into the menu before reducing the lockup further.

**Asset handoff.** Both brochures are 1536 × 1024 raster panels. Their lockups sit on textured grounds. The preview windows the first panel at its native ratio. Request the matching transparent vector or high-resolution export for the live header. Preserve its lettering and gradients. Use the accessible home-link name **Sonoran Pain and Wellness home**.

## Color specifications

Samples below are exact RGB pixels in the supplied PNGs, interpreted as sRGB for the web. Coordinates are measured from the top-left of the original panel. Print shading produces many neighboring values. These are working website swatches.

| Token | Hex | Origin | Use |
| --- | --- | --- | --- |
| `--spw-terracotta` | `#952B08` | Panel 1, cactus at (298, 46) | Primary action, links, compact emphasis |
| `--spw-copper` | `#DE711E` | Panel 1, ridge at (210, 42) | Short rules, diagram detail, illustration accents |
| `--spw-ink` | `#1B1F1F` | Panel 1, descriptor at (56, 170) | Headings, body text, focus ring |
| `--spw-sand` | `#FBEEE0` | Panel 1, paper at (679, 618) | Introductory panels and consultation band |
| `--spw-paper` | `#FDF7F2` | Panel 2, paper at (390, 201) | Main reading surface |
| `--spw-white` | `#FFFFFF` | Neutral | Form fields and primary button lettering |
| `--spw-terracotta-hover` | `#742307` | Web interaction shade | Hover and active state |
| `--spw-muted` | `#57514C` | Web text shade | Supporting copy, metadata |
| `--spw-field-border` | `#807368` | Web control shade | Field boundaries |
| `--spw-rule` | `#DBCDBE` | Web divider | Decorative section boundaries |

Use solid surfaces behind long text. A short copper rule can recall the brochure’s horizon. Reserve solid terracotta for actions and links so the next step stays easy to find.

**Measured contrast.** White on terracotta is **7.99:1** and white on its hover shade is **10.57:1**. Ink on paper is **15.66:1**. Muted text on sand is **6.85:1**. Terracotta links on sand are **7.01:1**. The field border against white is **4.60:1**. White on copper is **3.24:1**, so use copper for decoration and use terracotta for controls with small white labels. Underline text links and use a visible ink focus outline with a light offset. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Typography and composition

Use the foundation’s **Georgia** for editorial headings and **system-ui** for paragraphs, controls, and navigation. This echoes the serif/sans pairing in the brochure without requiring a font download. The logo lettering stays in the artwork. Set headings in sentence case. Reserve italic serif for a short campaign line such as *Vitality Reclaimed™*.

| Role | Mobile → desktop | Treatment |
| --- | --- | --- |
| H1 | 40 → 64px | Georgia regular, line height 1.08 |
| H2 | 28 → 42px | Georgia regular, line height 1.15 |
| H3 | 22 → 26px | Georgia regular, line height 1.25 |
| Body / introduction | 18 / 20px | System sans regular, line height 1.6 |
| Navigation, labels, notes | 16px | System sans, 1.5 line height. Semibold for controls. |

Use a 72rem page container with 66ch reading columns. Give mobile edges 16px and grow to 48px on desktop. Use the 4, 8, 16, 24, and 32px spacing steps within components and 48–88px between sections. Start with one column. Pair text and a portrait when each column has room to breathe. Use a 6px corner radius on buttons and fields. Give controls a minimum 48px height and an explicit focus state.

## Photography, motion, and video

- Make Dr. Gupta the identifiable person on Home, the service pages, and his profile. Prefer an authorized eye-level portrait and an actual consultation scene with soft window light. Leave negative space on the text side and retain his face and hands in mobile crops.
- The brochure’s desert light, rock tones, and saguaros can locate the practice in Arizona. Use a landscape sparingly as a section break. Keep text on a separate solid surface.
- Use everyday activities as context for a question about pain. Avoid before-and-after framing. The brochure’s test tubes and cell imagery are art direction for education and supply no evidence about a Sonoran product or laboratory.
- Put a real title, recorded duration, captions, and a transcript with each video. Show a play control once media is available. Use a written introduction in its place during production. [Placement and scripts](forms-and-video.md#video-briefs)

## Voice and message

Address the reader as **you**. Describe what they can ask, decide, or bring. Use **Dr. Ruchir Gupta** at the first introduction on each page. State private-pay costs as a topic to discuss before booking. Explain a scientific term in ordinary language the first time it matters.

| Situation | Sample language |
| --- | --- |
| A patient weighing the visit | “If joint pain is changing how you spend your day, bring your questions to Dr. Ruchir Gupta.” |
| Someone looking for certainty about stem cells | “What evidence applies to my diagnosis, and what questions are still open?” |
| A patient with a concrete goal | “Tell Dr. Gupta what you want to do more comfortably, whether that’s taking the stairs or walking the back nine.” |
| A visitor ready to act | **Request a consultation** |

Use the plain practice name for the site. *Vitality Reclaimed™* can introduce the care pathways or close a practice film. Let a patient’s goals carry the emotional message. Publishable draft copy, including headings and metadata, lives in the [route briefs](sitemap.md#routes).
