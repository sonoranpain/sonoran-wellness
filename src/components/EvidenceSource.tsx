import { en } from "@/i18n/en";

export function EvidenceSource({ index }: { index: 0 | 1 }) {
  const { href, label } = en.evidence.sources[index];
  return <a className="text-link is-outside" href={href}>{label}</a>;
}
