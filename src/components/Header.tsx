import { Brand } from "@/components/Brand";
import { Button } from "@/components/Button";
import { en } from "@/i18n/en";

export function Header({ currentPath, compact = false }: { currentPath: string; compact?: boolean }) {
  const navigation = [en.homeLink, ...en.nav].map(({ href, label }) => (
    <a key={href} href={href} aria-current={href === currentPath ? "page" : undefined}>
      {label}
    </a>
  ));
  const consult = <Button href="/request-a-consultation" aria-current={currentPath === "/request-a-consultation" ? "page" : undefined}>{en.consult}</Button>;
  return (
    <>
      <a className="skip-link" href="#main">{en.skipToContent}</a>
      <header className={compact ? "site-header is-compact is-bar" : "site-header"}>
        <Brand header />
        <nav className="desktop-nav" aria-label="Main navigation">{navigation}{consult}</nav>
        <details className="mobile-menu">
          <summary>
            <span className="menu-icon" aria-hidden="true" />
            <span className="menu-label">{en.menu}</span>
            <span className="menu-close-label">{en.closeMenu}</span>
          </summary>
          <nav aria-label="Mobile navigation">
            <Button href="/request-a-consultation" className="menu-consult" aria-label={en.consult}
              aria-current={currentPath === "/request-a-consultation" ? "page" : undefined}>
              <span className="menu-place">{en.location}</span>
              <span className="menu-consult-label">{en.consult}</span>
            </Button>
            <div className="menu-pages">{navigation}</div>
          </nav>
        </details>
      </header>
    </>
  );
}
