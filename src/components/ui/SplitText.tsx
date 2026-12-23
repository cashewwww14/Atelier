import type { CSSProperties } from "react";

/**
 * A line of display type that rises out of its own baseline, word by word (or
 * letter by letter). CSS only: it runs on the compositor, and the finished
 * state is simply the text.
 *
 * Assistive tech gets the string once, whole, instead of a list of fragments.
 */
export function SplitText({
  text,
  by = "word",
  play = true,
  delay = 0,
  step = by === "word" ? 70 : 26,
}: {
  text: string;
  by?: "word" | "letter";
  /** Holds the letters below the line until true. */
  play?: boolean;
  delay?: number;
  step?: number;
}) {
  const words = text.split(" ");
  let n = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="split" data-play={play || undefined}>
        {words.map((word, w) => (
          <span key={w}>
            <span className="split-word">
              {(by === "word" ? [word] : [...word]).map((part, i) => (
                <span
                  key={i}
                  className="split-part"
                  style={{ "--d": `${delay + n++ * step}ms` } as CSSProperties}
                >
                  {part}
                </span>
              ))}
            </span>
            {w < words.length - 1 && " "}
          </span>
        ))}
      </span>
    </>
  );
}
