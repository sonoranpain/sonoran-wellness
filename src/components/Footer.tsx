import { Brand } from "@/components/Brand";
import { Button } from "@/components/Button";
import { en } from "@/i18n/en";

export function Footer({ currentPath, hasForm }: { currentPath: string; hasForm: boolean }) {
  const groups = [
    { label: en.footer.care, links: en.nav.slice(0, 2) },
    { label: en.footer.patients, links: en.nav.slice(2) },
  ];
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-id"><Brand /><p>{en.footer.practice}<br />{en.location}</p></div>
          {groups.map(group => (
            <nav key={group.label} aria-label={group.label}>
              <p className="footer-label">{group.label}</p>
              {group.links.map(({ href, label }) => (
                <a key={href} href={href} aria-current={href === currentPath ? "page" : undefined}>{label}</a>
              ))}
            </nav>
          ))}
          <Button className="button-light" href="/request-a-consultation" aria-current={currentPath === "/request-a-consultation" ? "page" : undefined}>{en.consult}</Button>
        </div>
        <div className="footer-legal">
          <small>© {new Date().getUTCFullYear()} {en.siteName}</small>
          <a href="/privacy" aria-current={currentPath === "/privacy" ? "page" : undefined}
            target={hasForm ? "_blank" : undefined} rel={hasForm ? "noopener noreferrer" : undefined}
            title={hasForm ? en.newTab : undefined}>{en.form.privacy}</a>
        </div>
      </div>
    </footer>
  );
}
