import { en } from "@/i18n/en";

export function PauseMotion() {
  return (
    <button className="pause" type="button" id="pause-motion">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path className="bars" d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" />
        <path className="play" d="M4 2l9.5 6L4 14z" />
      </svg>
      <span>{en.pause}</span>
    </button>
  );
}
