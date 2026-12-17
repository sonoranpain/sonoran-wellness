import { pageMetadata } from "@/lib/site";
import { PracticeSchema } from "@/components/PracticeSchema";
import { PracticeFilm } from "@/components/PracticeFilm";
import Image from "next/image";
import Link from "next/link";
import { FirstLightPage } from "@/components/FirstLightPage";
import { PhysicianFace } from "@/components/Brand";
import { Button } from "@/components/Button";
import { PauseMotion } from "@/components/PauseMotion";
import { EvidenceSource } from "@/components/EvidenceSource";
import { PathwayMotif } from "@/components/PathwayMotif";
import { en } from "@/i18n/en";

const home = en.home;
export const metadata = pageMetadata("/");

export default function HomePage() {
  return (
    <FirstLightPage>
      <PracticeSchema />
      <div className="opening">
        <div className="scene-frame" aria-hidden="true" />
        <section className="hero" id="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title" data-lines>{home.heading}</h1>
            <p>{home.intro}</p>
            <div className="actions">
              <Button className="button-light" href="#consultation">{en.consult}</Button>
              <Link className="text-link" href="/stem-cell-therapy">{home.explore}</Link>
            </div>
            <Link className="led-by" href="/dr-ruchir-gupta">
              <PhysicianFace />
              <span><strong>{home.ledBy}</strong> {home.ledByCopy}</span>
            </Link>
          </div>
          <div className="cell-slot" data-cell="dawn" aria-hidden="true" />
          <PauseMotion />
        </section>
        <section className="stem-cell" id="stem-cell" aria-labelledby="stem-title">
          <div className="cell-slot" data-cell="day" aria-hidden="true" />
          <div className="stem-copy">
            <h2 id="stem-title" data-lines>{home.featured}</h2>
            <p className="lead" data-arrive>{home.featuredCopy}</p>
            <Link className="text-link" href="/stem-cell-therapy" data-arrive>{home.guide}</Link>
            <div className="evidence">
              <h3 data-arrive>{en.evidence.heading}</h3>
              <div className="ruled" data-arrive="rules">
                <div><p>{en.evidence.limits}</p><EvidenceSource index={0} /></div>
                <div><p>{en.evidence.risks}</p><EvidenceSource index={1} /></div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="activity" id="care" aria-labelledby="care-title">
        <div className="activity-head">
          <h2 id="care-title" data-lines>{home.activity}</h2>
          <div className="activity-copy" data-arrive>
            <p>{home.activityCopy}</p>
            <Link href="/regenerative-medicine" className="text-link">{home.pathwaysLink}</Link>
          </div>
        </div>
        <div className="study">
          <div className="switch" role="group" aria-label="Choose an activity">
            {home.activities.map(({ id, label, description }) => (
              <button type="button" key={id} data-activity={id} data-label={description} aria-pressed={id === "stairs"}>{label}</button>
            ))}
          </div>
        </div>
        <div className="pathways" id="pathways">
          <p className="campaign" data-arrive>{home.campaign}</p>
          <ul data-arrive="group">
            {home.pathways.map(({ name, detail }) => (
              <li key={name}><PathwayMotif name={name} /><h3>{name}</h3><p>{detail}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="physician" id="physician" aria-labelledby="physician-title">
        <div className="portrait" data-arrive="portrait">
          <Image src="/images/dr-gupta-cutout.webp" width={1000} height={1000}
            sizes="(max-width: 42rem) 90vw, 480px" alt={home.portraitAlt} />
        </div>
        <div className="physician-copy">
          <h2 id="physician-title" data-lines>{home.physician}</h2>
          <p className="lead" data-arrive>{home.physicianCopy}</p>
          <PracticeFilm name="visit" consultationHref="/request-a-consultation" />
          <Link href="/dr-ruchir-gupta" className="text-link" data-arrive>{home.meet}</Link>
          <dl id="training" className="training ruled" data-arrive="rules">
            {home.training.map(({ label, detail }) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}
          </dl>
        </div>
      </section>
    </FirstLightPage>
  );
}
