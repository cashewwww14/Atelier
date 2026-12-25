/** The flag beside the path in the scene, drawn flat. */
export function Flag({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 52" className={`h-[3.25rem] w-10 overflow-visible ${className}`}>
      <ellipse cx="12" cy="49.5" rx="9" ry="2.4" fill="#7d6c53" opacity="0.28" />
      <path d="M12 5.5V49" stroke="#6d5138" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="4.6" r="2.3" fill="#6d5138" />
      <path d="M13.2 8.5c6-2.6 9 2.6 15 .9 3-.8 5.6.4 9.6 3.9-5.4 1.2-7.8 1-10.8 2.6-5.2 2.8-8.2-.6-13.8 2.8z" fill="#a1482f" />
    </svg>
  );
}
