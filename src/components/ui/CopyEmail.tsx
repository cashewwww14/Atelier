"use client";

import { useEffect, useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(t);
  }, [state]);

  const said = state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : "";

  return (
    <>
      <button
        className="button-line min-w-[10.5rem] justify-center"
        onClick={() => {
          navigator.clipboard.writeText(email).then(
            () => setState("copied"),
            () => setState("failed"),
          );
        }}
      >
        {said || "Copy address"}
      </button>
      {/* Beside the button, not in it: a live region inside takes away its name. */}
      <span role="status" className="sr-only">
        {said}
      </span>
    </>
  );
}
