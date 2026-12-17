# First Light: homepage and service page mockups

Open `index.html` (homepage) or `stem-cell-therapy.html` (service page) in a browser. They need no build step or server, and nothing here is part of the Next.js site.

**The idea.** A living cell rises as the sun over a Sonoran ridge. Scrolling turns it into the subject of the stem cell section. It joins the two halves of the client's brochure, desert light and cell science, in one image.

| File | Holds |
| --- | --- |
| `assets/home.css` | Homepage layout, plus the type, header, form, footer, and reveals both pages use |
| `assets/service.css`, `assets/service.js` | Service page template, loaded after `home.css`, and its page bar |
| `assets/tokens.css` | Copy of `docs/brand/tokens.css` |
| `assets/cell.js` | The cell: light marched through cytoplasm and chromatin, under a membrane with its own relief |
| `assets/land.js` | The mountains and desert plants |
| `assets/scene.js` | Sky, timing, and the move from dawn to day, drawn live in WebGL2 |
| `assets/motion.js` | The stairs and golf motion study on the homepage |
| `assets/divide.js` | The dividing stem cells in the stem cell page's opening, drawn live in WebGL2 |
| `assets/knee.js`, `assets/knee.webp` | A spare moving scene, not in use |
| `assets/joint.js` | The line-drawn knee in version 1 |
| `assets/page.js` | Header, heading reveals, notes on unbuilt pages, and the simulated form |
| `assets/Dr.-Ruchir-Gupta.webp`, `assets/gupta-bio.md` | Supplied headshot and bio, unchanged |
| `assets/dr-gupta-cutout.webp`, `assets/portrait-desert.webp` | The headshot with its white background removed, and the backdrop behind it |
| `assets/dawn.webp`, `assets/cell-day.webp`, `assets/ridge-day.webp`, `assets/limb.webp`, `assets/joint.webp`, `assets/divide.webp` | Stills rendered from the live drawings |

Add `?demo=retry` to the address to see the form's failed request and retry.

The stills replace the live scene when a visitor prefers reduced motion, or when WebGL2 or JavaScript is unavailable. Render them again if the scene changes.

## Service page template

Every service page uses the same six blocks in this order. The copy comes from the page's brief in `docs/pages/`.

| Block | Stem Cell Therapy | Regenerative Medicine (not built) |
| --- | --- | --- |
| `.intro` | Dark frame with the logo cut-out, over a cluster of dividing stem cells | Same frame with its own moving drawing |
| `.page-bar` | Stem Cell Therapy: Evidence, Questions, Your visit | Regenerative Medicine, with its own sections |
| `.facts` | What the evidence says | The featured stem cell therapy link |
| `.panel` | Three questions to bring to Dr. Gupta, with his photo as a small round icon | The three pathways, at equal weight. The brief asks for a sand panel here. |
| `.plain` | What to expect, private pay, related links | A plan that considers the rest of your care |
| `.consultation` | The shared form | The same form |

**How it relates to the homepage.** Both open with the dark frame, logo cut-out, and white navigation. The homepage has the desert and a single cell as the sun, and changes as you scroll. A service page has one moving scene of its own on near black. Below the opening it is light and has no scroll animation.

**How visitors tell service pages apart.** Each one has its own drawing in the opening, and the page bar keeps the service name and current section in view. On phones the bar shows the service name and the consultation button.

**Motion.** One cell is always dividing at the front of the cluster: the chromosomes line up, the spindle draws them apart, and the cell pinches in two. Older cells drift away and change color, for the page's line "Stem cells can develop into specialized cells." The scene shows no joint and no repair, because the page makes no claim about results. There is a pause button, and it stops when it leaves the screen. Visitors who prefer reduced motion see one still frame. `assets/divide.webp` replaces it without WebGL2 or JavaScript.

**Spare scene.** `assets/knee.js` draws a bending knee for the same frame, made for an earlier version of this page. To use it on another service page, load it in place of `divide.js`, change the canvas id to `knee`, and use `assets/knee.webp` as the still.

The approved film of the three questions goes under the heading in `.panel`. The questions stay on the page as text.

`stem-cell-therapy-v1.html` is the first version, with the close-up cell and the night-to-day scroll. It was set aside for looking too much like the homepage, and is kept for comparison. Delete it with `assets/service-v1.css`, `assets/joint.js`, `assets/limb.webp`, and `assets/joint.webp` when it is no longer needed.

## Departures from the brand guidelines

- **Type.** Mona Sans replaces Georgia and system-ui, at larger sizes. Both rejected mockups used Georgia. Mona Sans is open licensed and stored locally.
- **Hero.** The brief pairs the introduction with a portrait of Dr. Gupta. The cell leads, with a small portrait and a line naming him beneath the buttons. The full portrait is in the physician section. The stem cell page has no portrait in the opening. His photo is a small icon beside the three questions.

## To confirm with Dr. Gupta

`RULES.md` asks him to verify the exact wording of any expanded credential.

- Fellowship: "Chronic pain management, Mayo Clinic Alix School of Medicine, Arizona"
- Residency: "Anesthesiology, New York Medical College, St. Vincent's Hospital"
- Medical degree: "Upstate Medical University, Syracuse"
- "More than 20 peer-reviewed publications and two medical textbooks"
- The five current society memberships

Left out of the page, though the bio mentions them:

- **Board certification.** The bio describes it in the past tense, so his current status needs checking.
- **Super Concentrated Plasma, bone marrow concentrate, IV infusion, and herbal methods.** These are treatment claims that need his approval and supporting material.
- **"Highest quality," "cutting-edge," and "top institutions."** These are promotional claims.

## Needed before launch

- Dr. Gupta's review of the stem cell page, especially the evidence and FDA paragraphs
- The film of the three questions
- The original headshot file. The supplied one is 500 × 500 pixels, which looks soft on large high-density screens.
- A vector master of the cactus-and-mountains logo. This version is lifted from the brochure image.
- The practice's intake destination and privacy notice for the form

The cell, desert, knee, and moving figure are illustrations. They do not depict a Sonoran product, laboratory, or patient.
