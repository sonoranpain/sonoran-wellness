import { pageMetadata } from "@/lib/site";
import { PracticeFilm } from "@/components/PracticeFilm";
import { ServicePage } from "@/components/ServicePage";
import { PhysicianFace } from "@/components/Brand";
import { EvidenceSource } from "@/components/EvidenceSource";
import { en } from "@/i18n/en";

const service = en.service;
export const metadata = pageMetadata("/stem-cell-therapy");

export default function StemCellTherapyPage() {
  return (
    <ServicePage path="/stem-cell-therapy" related={{ href: "#evidence", label: en.evidence.heading }}>
      <section className="facts" id="evidence" aria-labelledby="evidence-title">
        <h2 id="evidence-title">{en.evidence.heading}</h2>
        <div className="columns">
          <div>
            <p>{service.science} <strong>{service.limits}</strong> {service.diagnosis}</p>
            <EvidenceSource index={0} />
          </div>
          <div>
            <p><strong>{service.regulation}</strong> {service.harms}</p>
            <EvidenceSource index={1} />
          </div>
        </div>
      </section>

      <section className="panel" id="questions" aria-labelledby="questions-title">
        <div className="panel-head"><PhysicianFace /><h2 id="questions-title">{service.questionsHeading}</h2></div>
        <ol>{service.questions.map(question => <li key={question}><p>{question}</p></li>)}</ol>
        <PracticeFilm name="questions" consultationHref="#consultation" />
      </section>

      <section className="plain" id="visit" aria-labelledby="visit-title">
        <h2 id="visit-title">{service.visitHeading}</h2>
        <div>
          <p>{service.visit}</p><p>{service.cost}</p>
          <div className="related">
            <a className="text-link" href="/dr-ruchir-gupta">{en.home.meet}</a>
            <a className="text-link" href="/patient-guide">{service.prepare}</a>
          </div>
        </div>
      </section>
    </ServicePage>
  );
}
