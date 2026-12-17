export type FilmName = "visit" | "questions";

type Recording = {
  title: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  captions: string;
  duration: string;
  transcript: string;
};

// Register each approved edit with its actual running time and matching English captions.
export const recordings: Partial<Record<FilmName, Recording>> = {};
