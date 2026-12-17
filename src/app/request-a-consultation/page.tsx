import Link from "next/link";
import { FirstLightPage } from "@/components/FirstLightPage";
import { Consultation } from "@/components/Consultation";
import { intakeAvailable } from "@/lib/intake-config";
import { pageMetadata } from "@/lib/site";
import { en } from "@/i18n/en";

export const metadata = pageMetadata("/request-a-consultation");
const copy = en.consultationPage;

export default function ConsultationPage() {
  return (
    <FirstLightPage path="/request-a-consultation">
      <article className="patient-page callback-page">
        <header className="patient-intro">
          <h1 id="consultation-title">{en.consult}</h1>
          <p>{copy.intro}</p>
        </header>
        <div className="callback-columns">
          <Consultation dedicated available={intakeAvailable()} />
          <aside className="visit-details" aria-labelledby="next-title">
            <h2 id="next-title">{copy.nextHeading}</h2><p>{copy.next}</p>
            <h2>{copy.locationHeading}</h2><p>{copy.location}</p>
            <Link className="text-link" href="/patient-guide">{en.service.prepare}</Link>
          </aside>
        </div>
      </article>
    </FirstLightPage>
  );
}
