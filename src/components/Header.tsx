import Link from "next/link";
import { Button } from "@/components/Button";
import { en } from "@/i18n/en";

export function Header() {
  return (
    <header className="site-header">
      <Button className="site-header__skip-link" href="#main-content">
        {en.skipToContent}
      </Button>
      <div className="site-container">
        <Link className="site-header__home" href="/">
          {en.siteName}
        </Link>
      </div>
    </header>
  );
}
