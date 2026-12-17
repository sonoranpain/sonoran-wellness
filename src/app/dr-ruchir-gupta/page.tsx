import { pageMetadata } from "@/lib/site";
import { PracticeSchema } from "@/components/PracticeSchema";
import { PracticeFilm } from "@/components/PracticeFilm";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/Button";
import { FirstLightPage } from "@/components/FirstLightPage";
import { en } from "@/i18n/en";

const copy = en.profile;
export const metadata = pageMetadata("/dr-ruchir-gupta");

export default function PhysicianProfilePage() {
  return (
    <FirstLightPage path="/dr-ruchir-gupta">
      <PracticeSchema physician />
      <article className="physician-profile" aria-labelledby="profile-title">
        <header className="profile-opening">
          <h1 id="profile-title">{copy.title}</h1>
          <div className="profile-portrait">
            <Image src="/images/dr-gupta-cutout.webp" alt={en.home.portraitAlt}
              width={1000} height={1000} sizes="(max-width: 48rem) 85vw, 460px" preload />
          </div>
          <div className="profile-intro">
            <p className="lead">{copy.intro}</p>
            <Button className="button-light" href="/request-a-consultation">{en.consult}</Button>
          </div>
        </header>

        <section className="profile-section" aria-labelledby="background-title">
          <h2 id="background-title">{copy.backgroundHeading}</h2>
          <p>{copy.background}</p>
        </section>

        <section className="profile-section profile-visit" aria-labelledby="visit-title">
          <h2 id="visit-title">{copy.visitHeading}</h2>
          <div>
            <p>{copy.visit}</p>
            <PracticeFilm name="visit" consultationHref="/request-a-consultation" />
            <div className="profile-links">
              <Link className="text-link" href="/stem-cell-therapy">{en.home.explore}</Link>
              <a className="text-link" href="/patient-guide">{en.service.prepare}</a>
            </div>
          </div>
        </section>

        <section className="profile-invitation" aria-labelledby="invitation-title">
          <h2 id="invitation-title">{copy.invitationHeading}</h2>
          <p>{copy.invitation}</p>
          <Button href="/request-a-consultation">{en.consult}</Button>
        </section>
      </article>
    </FirstLightPage>
  );
}
