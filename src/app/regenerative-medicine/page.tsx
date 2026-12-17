import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { PhysicianFace } from "@/components/Brand";
import { PathwayMotif } from "@/components/PathwayMotif";
import { ServicePage } from "@/components/ServicePage";
import { en } from "@/i18n/en";

const copy = en.regenerative;
export const metadata = pageMetadata("/regenerative-medicine");

export default function RegenerativeMedicinePage() {
  return (
    <ServicePage
      path="/regenerative-medicine"
      related={{ href: "/stem-cell-therapy", label: en.home.explore }}
      physician={<div className="service-physician"><PhysicianFace /><span>{copy.physician}</span></div>}
    >
      <section className="facts plain" id="stem-cell-therapy" aria-labelledby="stem-cell-title">
        <h2 id="stem-cell-title">{copy.featured}</h2>
        <div>
          <p>{copy.featuredCopy}</p>
          <div className="related">
            <Link className="text-link" href="/stem-cell-therapy">{en.home.guide}</Link>
            <a className="text-link is-outside" href={copy.source.href}>{copy.source.label}</a>
          </div>
        </div>
      </section>

      <section className="pathways service-pathways" id="pathways" aria-labelledby="pathways-title">
        <p className="campaign">{en.home.campaign}</p>
        <h2 id="pathways-title">{copy.pathwaysHeading}</h2>
        <ul>
          {copy.pathways.map(({ name, detail }) => (
            <li key={name}>
              <PathwayMotif name={name} />
              <h3>{name}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="plain" id="your-care" aria-labelledby="care-title">
        <h2 id="care-title">{copy.careHeading}</h2>
        <div>
          <p>{copy.care}</p>
          <div className="related"><a className="text-link" href="/dr-ruchir-gupta">{en.home.meet}</a></div>
        </div>
      </section>
    </ServicePage>
  );
}
