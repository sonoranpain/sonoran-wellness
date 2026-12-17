import Link from "next/link";
import { Button } from "@/components/Button";
import { FirstLightPage } from "@/components/FirstLightPage";
import { PracticeFilm } from "@/components/PracticeFilm";
import { pageMetadata } from "@/lib/site";
import { en } from "@/i18n/en";

export const metadata = pageMetadata("/patient-guide");
const copy = en.guide;

export default function PatientGuidePage() {
  return (
    <FirstLightPage path="/patient-guide">
      <article className="patient-page guide-page">
        <header className="patient-intro">
          <h1>{copy.heading}</h1><p>{copy.intro}</p>
          <Button href="/request-a-consultation">{en.consult}</Button>
        </header>
        <div className="guide-columns">
          <nav className="guide-index" aria-label={en.onPage}>
            {copy.sections.map(({ id, label }) => <a key={id} href={`#${id}`}>{label}</a>)}
          </nav>
          <div className="guide-reading">
            <section id="before-your-visit">
              <h2>{copy.checklistHeading}</h2>
              <ul className="visit-list">{copy.checklist.map(item => <li key={item}>{item}</li>)}</ul>
              <p>{copy.records}</p>
            </section>
            <section className="guide-film" id="reading-guide">
              <h2>{copy.readingHeading}</h2><p>{copy.reading}</p>
              <PracticeFilm name="questions" />
              <Link className="text-link" href="/stem-cell-therapy">{en.home.guide}</Link>
            </section>
            <section id="common-questions">
              <h2>{copy.sections[2].label}</h2>
              {copy.groups.map(group => <div className="guide-group" key={group.heading}>
                <h3>{group.heading}</h3>
                {group.questions.map(({ question, answer }) => <div className="guide-answer" key={question}>
                  <h4>{question}</h4><p>{answer}</p>
                </div>)}
              </div>)}
              <Button href="/request-a-consultation">{en.consult}</Button>
            </section>
          </div>
        </div>
      </article>
    </FirstLightPage>
  );
}
