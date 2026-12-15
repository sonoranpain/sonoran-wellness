import { en } from "@/i18n/en";

export default function HomePage() {
  return (
    <div className="site-home">
      <div className="site-container site-home__content">
        <h1>{en.siteName}</h1>
        <p>{en.siteDescription}</p>
      </div>
    </div>
  );
}
