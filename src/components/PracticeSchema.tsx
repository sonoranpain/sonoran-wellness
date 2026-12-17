import { en } from "@/i18n/en";
import { absoluteUrl } from "@/lib/site";

export function PracticeSchema({ physician = false }: { physician?: boolean }) {
  const practice = absoluteUrl("/#practice");
  const graph = physician ? [{
    "@type": "Person", "@id": absoluteUrl("/dr-ruchir-gupta#physician"), name: en.physicianName,
    url: absoluteUrl("/dr-ruchir-gupta"), image: absoluteUrl("/images/dr-gupta-cutout.webp"), worksFor: { "@id": practice },
  }] : [
    { "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"), name: en.siteName, publisher: { "@id": practice } },
    { "@type": "Organization", "@id": practice, name: en.siteName, url: absoluteUrl("/"),
      logo: absoluteUrl("/images/sonoran-lockup.webp"), areaServed: ["North Phoenix, Arizona", "Scottsdale, Arizona"] },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}
