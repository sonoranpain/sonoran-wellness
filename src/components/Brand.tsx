import Image from "next/image";
import Link from "next/link";
import { en } from "@/i18n/en";

export function Brand({ header = false }: { header?: boolean }) {
  return (
    <Link className="brand" href="/" aria-label={en.homeLabel}>
      <Image src="/images/sonoran-logo.webp" width={1022} height={324}
        alt="" loading={header ? "eager" : "lazy"} unoptimized />
    </Link>
  );
}

export function PhysicianFace() {
  return (
    <span className="face">
      <Image src="/images/dr-gupta-cutout.webp" width={1000} height={1000} sizes="120px" alt="" />
    </span>
  );
}
