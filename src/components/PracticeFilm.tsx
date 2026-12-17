import { recordings, type FilmName } from "@/i18n/films";
import { en } from "@/i18n/en";

export function PracticeFilm({ name, consultationHref }: { name: FilmName; consultationHref?: string }) {
  const film = recordings[name];
  if (!film) return null;
  return (
    <figure className="practice-film">
      <figcaption>{film.title} <span>({film.duration})</span></figcaption>
      <video controls playsInline preload="none" poster={film.poster} src={film.src}
        width={film.width} height={film.height} style={{ maxWidth: film.width }} aria-label={film.title}>
        <track kind="captions" srcLang="en" label="English" src={film.captions} default />
      </video>
      <details><summary>{en.transcript}</summary><p>{film.transcript}</p></details>
      {consultationHref && <a className="text-link" href={consultationHref}>{en.consult}</a>}
    </figure>
  );
}
