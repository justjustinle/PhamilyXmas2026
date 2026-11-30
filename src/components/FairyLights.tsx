/** A string of twinkling fairy lights drooping across the top of the header. */
const BULB_COLORS = ['#F59E0B', '#EF4444', '#FDE68A', '#34D399', '#F59E0B', '#FCA5A5'];

export function FairyLights() {
  const width = 1200;
  const spans = 12; // number of droops
  const sag = 16;
  const top = 6;
  const seg = width / spans;

  let d = `M 0 ${top}`;
  for (let i = 0; i < spans; i++) {
    const x0 = i * seg;
    d += ` Q ${x0 + seg / 2} ${top + sag * 2} ${x0 + seg} ${top}`;
  }

  // Bulbs hang at 3 points along each droop.
  const bulbs: { x: number; y: number; c: string; delay: number }[] = [];
  let n = 0;
  for (let i = 0; i < spans; i++) {
    for (const t of [0.25, 0.5, 0.75]) {
      const x0 = i * seg;
      const x = x0 + seg * t;
      // Quadratic bezier y at t with control at (mid, top + 2*sag)
      const y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (top + sag * 2) + t * t * top;
      bulbs.push({ x, y, c: BULB_COLORS[n % BULB_COLORS.length], delay: (n * 0.37) % 2.4 });
      n++;
    }
  }

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-12 w-full"
      viewBox={`0 0 ${width} 48`}
      preserveAspectRatio="xMidYMin slice"
    >
      <defs>
        <radialGradient id="bulb-glow">
          <stop offset="0%" stopColor="white" stopOpacity="0.9" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={d} fill="none" stroke="#06150f" strokeWidth="1.6" opacity="0.9" />
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`}>
          <rect x="-2" y="0" width="4" height="4" rx="1" fill="#1f2f27" />
          <g className="bulb" style={{ animationDelay: `${b.delay}s`, color: b.c }}>
            <circle cx="0" cy="11" r="11" fill={b.c} opacity="0.28" className="bulb-halo" />
            <ellipse cx="0" cy="10" rx="4" ry="6" fill={b.c} />
            <ellipse cx="-1.4" cy="8" rx="1.2" ry="2" fill="white" opacity="0.6" />
          </g>
        </g>
      ))}
    </svg>
  );
}
