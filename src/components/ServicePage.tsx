import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { FirstLightPage, type ServicePath } from "@/components/FirstLightPage";
import { PauseMotion } from "@/components/PauseMotion";
import { en } from "@/i18n/en";

const copyByPath = {
  "/stem-cell-therapy": en.service,
  "/regenerative-medicine": en.regenerative,
};

type Props = {
  path: ServicePath;
  related: { href: string; label: string };
  physician?: ReactNode;
  children: ReactNode;
};

export function ServicePage({ path, related, physician, children }: Props) {
  const copy = copyByPath[path];
  const name = en.nav.find(link => link.href === path)?.label;
  return (
    <FirstLightPage path={path}>
      <section className="intro" aria-labelledby="page-title">
        <div className="intro-copy">
          <h1 id="page-title">{copy.heading}</h1>
          <div>
            {physician}
            <p>{copy.intro}</p>
            <div className="actions">
              <Button className="button-light" href="#consultation">{en.consult}</Button>
              <a className={related.href.startsWith("#") ? "text-link is-down" : "text-link"} href={related.href}>{related.label}</a>
            </div>
          </div>
        </div>
        <div className="scene-slot" role="img" aria-label={copy.scene} />
        <PauseMotion />
      </section>
      <div className="page-bar">
        <a className="page-name" href="#top">{name}</a>
        <nav aria-label="On this page">
          {copy.sections.map(({ id, label }) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <Button href="#consultation">{en.consult}</Button>
      </div>
      {children}
    </FirstLightPage>
  );
}
