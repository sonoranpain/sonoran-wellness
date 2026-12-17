# Consultation forms and video

## One request flow

Use a **phone callback** as the proposed first contact. Ask for a name and phone number, and let patients optionally share a preferred day and time for the call. The practice explains fees and availability before a patient decides to book. Confirm the receiving team and callback workflow before making a live form.

| Placement | Entry point | Form position |
| --- | --- | --- |
| Home | The hero button jumps to `#consultation`. | After the featured service and physician introduction |
| Stem Cell Therapy | A hero button jumps to `#consultation`. | After the evidence, risks, alternatives, and private-pay copy |
| Regenerative Medicine | The hero button jumps to `#consultation`. | At `#consultation` below Recover, Rebuild, and Rise |
| Dr. Gupta and Patient Guide | A CTA links to `/request-a-consultation`. | Use the dedicated page |
| Header and footer | The consultation link works from any page. | Use the dedicated page |
| Request a consultation | The form sits directly below the introductory copy. | At `#consultation` on the dedicated page |

## Exact form copy

| Element | Words to display |
| --- | --- |
| Embedded form heading | Request a consultation |
| Introduction | Leave your name and phone number. Our team will call to discuss appointment options and the fee for a private-pay visit. |
| Name label | Full name |
| Phone label | Phone number |
| Field note | Full name and phone number are required. |
| Callback day label | Preferred callback day (optional) |
| Callback day choices | No preference, Monday, Tuesday, Wednesday, Thursday, Friday |
| Callback time label | Preferred callback time (optional) |
| Callback time choices | No preference, Morning, Afternoon |
| Callback time note | Phoenix local time |
| Purpose line | By submitting, you’re asking Sonoran Pain and Wellness to call you about this request. Please save medical details for your visit. |
| Text link | Privacy |
| Submit | Request a consultation |
| Sending | Sending your request… |
| Name error | Enter your name. |
| Missing phone | Enter a phone number where we can reach you. |
| Invalid phone | Check the number, including the area code or country code. |
| Success heading | Request received |
| Success body | Thank you. Our team will call to discuss availability and fees. Your appointment is set once you agree on a date and time. |
| Delivery error | We couldn’t send your request. Your entries are still here. Please try again. |
| Retry | Try again |

Use persistent labels above the inputs and the appropriate name and telephone autocomplete attributes. Accept familiar phone formatting. Link field errors to their inputs, focus the first invalid field, and announce the result to assistive technology. Preserve values on a failed attempt and prevent duplicate sends while pending. Show the receipt only after the intake destination accepts the request. On the dedicated page, its H1 and introduction replace the repeated form heading and introduction.

The patient supplies scheduling contact details only. Use a link to the practice-approved privacy notice. Limit analytics to approved aggregate reporting. Keep names, phone numbers, and health-related details out of analytics and URLs. If measuring conversions, count an accepted request once. Distinguish it from a subsequently confirmed visit.

## Video briefs

These are original **proposed scripts for Dr. Gupta to review and record**. The timing is an editing target. Label a published video with its actual running time.

### A visit with Dr. Gupta

**Purpose and placement.** Proposed 30–45 second practice introduction on Home and the physician page. Open on Dr. Gupta facing the camera in his practice. Use a brief cutaway to the consultation setting, then return to him for the invitation. Close with the practice name and **Request a consultation** linking to `/request-a-consultation`.

**Proposed spoken copy**

> I’m Dr. Ruchir Gupta. When we meet, I want to know what pain has changed for you. Maybe it’s a walk you’ve shortened, or a flight of stairs you start thinking about before you get home. We’ll talk about what you’ve tried and what you’d like to do more comfortably. If you have questions about regenerative medicine, bring them. You can request a private-pay consultation with our team in North Phoenix.

**Poster and fallback.** Poster title **A visit with Dr. Gupta**. Use an approved still from the recording. Until the film is ready, offer **Meet Dr. Gupta** linking to the physician profile. On that profile, offer **Prepare for your visit** linking to the Patient Guide.

### Three questions about stem cell therapy

**Purpose and placement.** Proposed 45–60 second educational film on Stem Cell Therapy and the Patient Guide. Use Dr. Gupta on camera and three simple question cards. End on **Read the stem cell therapy guide** linking to `/stem-cell-therapy` from the Patient Guide. On the service page use **Request a consultation** linking to its form.

**Proposed spoken copy**

> If you’ve been reading about stem cell therapy for joint pain, bring three questions to your visit. First, what evidence is there for the exact product and my diagnosis? For common orthopedic conditions, the evidence of benefit is limited. Second, what are the risks and what does the FDA say about this use? Third, what other options could I consider, and what would each cost? Those questions are a good starting point for deciding what makes sense for you.

**Poster and fallback.** Poster title **Three questions about stem cell therapy**. Show the three questions as readable text on both pages. Keep the FDA link beside the evidence summary. [FDA patient information](https://www.fda.gov/vaccines-blood-biologics/consumers-biologics/important-patient-and-consumer-information-about-regenerative-medicine-therapies) · [AAOS patient guide](https://www.orthoinfo.org/treatment/nonsurgical-treatments/use-of-stem-cells-in-orthopaedics/)

## Playback and publication

Use click-to-play with native or equivalent keyboard controls, visible captions, and a transcript directly under the player. Supply a plain title and a descriptive play label. Record any essential on-screen explanation in the spoken track or a descriptive transcript. Use the final edited recording to prepare captions and transcript. Load third-party players only through the practice’s approved media and privacy setup. Preserve the text fallback and CTA when a video is unavailable.
