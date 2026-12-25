"use client";

import Image from "next/image";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { profile } from "@/data/profile";
import { input } from "@/lib/stage";
import { CopyEmail } from "./ui/CopyEmail";
import { Magnetic } from "./ui/Magnetic";

const MINUTE = 60_000;
const everyMinute = (tick: () => void) => {
  // Looked at more often than it changes, so it is never most of a minute late.
  const timer = setInterval(tick, MINUTE / 6);
  return () => clearInterval(timer);
};
const thisMinute = () => Math.floor(Date.now() / MINUTE);

const inSurabaya = (options: Intl.DateTimeFormatOptions, minute: number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", ...options }).format(minute * MINUTE);

/**
 * Already addressed and stamped, so the only thing missing is the message.
 *
 * Nothing is sent from here: what is written on the card is handed to the
 * visitor's own mail app. While there is something on it, the flag on the post
 * box by the gate stands up.
 */
export function Postcard() {
  const [text, setText] = useState("");
  const written = text.trim();
  const field = useId();
  // Not known on the server, and not guessed at.
  const minute = useSyncExternalStore(everyMinute, thisMinute, () => null);
  const time = minute === null ? null : inSurabaya({ hour: "2-digit", minute: "2-digit" }, minute);
  const day = minute === null ? null : inSurabaya({ day: "numeric", month: "short", year: "numeric" }, minute);

  useEffect(() => {
    input.hovered = written ? "contact" : null;
    return () => {
      input.hovered = null;
    };
  }, [written]);

  return (
    <section aria-label="Email" className="postcard card-sheets">
      <div className="postcard-message">
        <label htmlFor={field} className="label">
          Write here
        </label>
        <textarea
          id={field}
          value={text}
          maxLength={1200}
          spellCheck
          aria-describedby={`${field}-how`}
          onChange={(e) => setText(e.target.value)}
          className="mt-1"
        />
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Magnetic>
            <a href={`mailto:${profile.email}${written ? `?body=${encodeURIComponent(written)}` : ""}`} className="button-solid">
              {written ? "Send to Zaky" : "Write to Zaky"}
            </a>
          </Magnetic>
          <CopyEmail email={profile.email} />
        </div>
        <p id={`${field}-how`} className="mt-4 text-[15px] text-muted">
          It opens in your own mail app. Nothing is sent from this page.
        </p>
      </div>

      <div className="postcard-address">
        <div className="flex justify-end">
          <div aria-hidden className="stamp">
            <span>
              <Image src="/world/stamp.webp" alt="" width={324} height={360} unoptimized />
            </span>
            <Postmark time={time} day={day} />
          </div>
        </div>

        <address className="postcard-lines font-display text-[clamp(1.2rem,5cqw,1.6rem)] not-italic leading-snug text-ink">
          <span>{profile.name}</span>
          <a
            href={`mailto:${profile.email}`}
            className="break-words text-[min(9.1cqw,2.7rem)] leading-tight transition-colors duration-300 hover:text-moss"
          >
            {profile.email}
          </a>
          <span>
            {profile.location}
            <span className="text-muted">{time && `, where it is ${time} now`}</span>
          </span>
        </address>
      </div>
    </section>
  );
}

/** Cancelled in Surabaya, at whatever time it is there. */
function Postmark({ time, day }: { time: string | null; day: string | null }) {
  const id = useId();
  return (
    <svg viewBox="0 0 240 104" className="postmark" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="52" cy="52" r="49" />
      <circle cx="52" cy="52" r="32" strokeWidth="1.1" />
      {[18, 34, 50, 66, 82].map((y) => (
        <path key={y} d={`M${106 - Math.abs(50 - y) * 0.16} ${y}c16-8 24-8 34 0s18 8 34 0 24-8 34 0 14 6 22 2`} strokeLinecap="round" />
      ))}
      <path id={`${id}t`} d="M14.5 52a37.500 37.500 0 0 1 75 0" stroke="none" />
      <path id={`${id}b`} d="M7.500 52a44.500 44.500 0 0 0 89 0" stroke="none" />
      <g fill="currentColor" stroke="none" fontFamily="var(--font-display)" textAnchor="middle">
        <text fontSize="11.500" letterSpacing="2.200">
          <textPath href={`#${id}t`} startOffset="50%">
            SURABAYA
          </textPath>
        </text>
        <text fontSize="9.500" letterSpacing="2">
          <textPath href={`#${id}b`} startOffset="50%">
            INDONESIA
          </textPath>
        </text>
        {time && (
          <>
            <text x="52" y="55" fontSize="18">
              {time}
            </text>
            <text x="52" y="67.500" fontSize="8.600" letterSpacing="0.500">
              {day}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
