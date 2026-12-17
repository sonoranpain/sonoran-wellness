import { FirstLightPage } from "@/components/FirstLightPage";
import { privacyNotice } from "@/lib/intake-config";
import { pageMetadata } from "@/lib/site";
import { en } from "@/i18n/en";

export const metadata = pageMetadata("/privacy");
const copy = en.privacyPage;

export default function PrivacyPage() {
  const notice = privacyNotice();
  return (
    <FirstLightPage path="/privacy">
      <article className="patient-page privacy-page">
        <header className="patient-intro"><h1>{copy.title}</h1><p>{copy.intro}</p></header>
        <section className="notice" aria-labelledby="notice-title">
          <h2 id="notice-title">{copy.heading}</h2>
          {notice.published ? <>
            {notice.effective && <p className="note">{copy.effective} {notice.effective}</p>}
            {notice.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            {notice.external && <p><a className="text-link is-outside" href={notice.external}>{copy.read}</a></p>}
            {notice.contact && <><h3>{copy.contact}</h3><p>{notice.contact}</p></>}
          </> : <p>{copy.pending}</p>}
        </section>
      </article>
    </FirstLightPage>
  );
}
