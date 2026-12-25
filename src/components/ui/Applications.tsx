const INK = "#22200e";
const LINE = "#ddd6c8";
const MARK = "#8a5a22";

/** Lines of writing too small to read, one bar for each. */
const lines = (y: number, widths: number[]) =>
  widths.map((w, i) => <rect key={i} x={34} y={y + i * 13} width={w} height={5} rx={2.5} fill={LINE} />);

function Sheet({ turn, children }: { turn: number; children?: React.ReactNode }) {
  return (
    <g transform={`rotate(${turn} 150 392)`}>
      <rect x={3} y={4} width={294} height={388} rx={3} fill="#6b5a3f" opacity={0.13} />
      <rect width={294} height={388} rx={3} fill="#fffdf8" stroke="#e3ddd3" />
      {children}
    </g>
  );
}

/** A field the parser found: marked on the page, named in the margin. */
function Field({ y, height, name }: { y: number; height: number; name: string }) {
  return (
    <>
      <rect x={26} y={y} width={150} height={height} rx={3} fill={MARK} opacity={0.13} />
      <path d={`M182 ${y + 2}h7v${height - 4}h-7M189 ${y + height / 2}h9`} fill="none" stroke={MARK} strokeWidth={1.4} />
      <text x={203} y={y + height / 2 + 5} fontSize={18} fill={MARK} fontStyle="italic" fontFamily="var(--font-display)">
        {name}
      </text>
    </>
  );
}

/**
 * What the CV analyzer looks at and what it takes away from it. The tool itself
 * runs on a server that is not ours to picture.
 */
export function Applications() {
  return (
    <svg viewBox="0 0 294 388" aria-hidden className="block h-full w-full overflow-visible">
      <Sheet turn={-5.5} />
      <Sheet turn={3.6} />
      <Sheet turn={-1}>
        <rect x={34} y={34} width={122} height={11} rx={2} fill={INK} opacity={0.82} />
        <rect x={34} y={53} width={78} height={5} rx={2.5} fill="#cbc3b5" />
        <Field y={82} height={106} name="experience" />
        {lines(92, [54])}
        {lines(108, [128, 116, 132, 98, 124, 70])}
        <Field y={206} height={62} name="education" />
        {lines(216, [48])}
        {lines(232, [120, 92, 62])}
        <Field y={286} height={54} name="skills" />
        {lines(296, [40])}
        {[0, 1, 2].map((i) => (
          <rect key={i} x={34 + i * 44} y={312} width={38} height={16} rx={8} fill="none" stroke="#cbc3b5" strokeWidth={1.4} />
        ))}
      </Sheet>
    </svg>
  );
}
