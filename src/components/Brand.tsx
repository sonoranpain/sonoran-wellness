import Image from "next/image";
import Link from "next/link";
import { en } from "@/i18n/en";

export function Brand({ header = false }: { header?: boolean }) {
  return (
    <Link className="brand" href="/" aria-label={en.homeLabel}>
      <Image src="/images/sonoran-lockup.webp" width={666} height={329}
        alt="" sizes="(max-width: 52rem) 168px, 196px" loading={header ? "eager" : "lazy"} />
    </Link>
  );
}

export function PhysicianFace() {
  return (
    <span className="face">
      <Image src="/images/dr-gupta-cutout.webp" width={1000} height={1000} sizes="160px" alt="" />
    </span>
  );
}
