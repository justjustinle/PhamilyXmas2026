/**
 * Hand-drawn holiday line art, in the same hand as the pine sprig and candle:
 * thin ink strokes with burgundy, brass and pine accents. Colours come from
 * the theme variables, so everything follows light/dark mode.
 */

const ink = 'var(--ink)';
const wine = 'var(--wine)';
const brass = 'var(--brass)';
const pine = 'var(--pine)';
const paper = 'var(--paper)';
const line = { stroke: ink, strokeWidth: 1.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

type Art = { className?: string };

/** Small course icons for the Menu list. */
export function CourseIcon({ course, className = '' }: { course: 'mains' | 'sides' | 'desserts' | 'drinks'; className?: string }) {
  if (course === 'mains')
    return (
      <svg viewBox="0 0 34 26" className={className} aria-hidden>
        <path d="M4 20 C3 11 10 5 18 5 C25 5 30 10 29 20 Z" fill={brass} fillOpacity="0.22" {...{ stroke: ink, strokeWidth: 1, strokeLinejoin: 'round' }} />
        <path d="M24 12 L30.5 8.5" {...line} />
        <circle cx="31.3" cy="8" r="1.4" fill={paper} stroke={ink} strokeWidth="0.9" />
        <path d="M2 21.5 h30" {...line} />
      </svg>
    );
  if (course === 'sides')
    return (
      // Roast potatoes piled in a roasting dish, with a sprig of rosemary.
      <svg viewBox="0 0 34 26" className={className} aria-hidden>
        <g fill={brass} fillOpacity="0.45" stroke={ink} strokeWidth="0.9" strokeLinejoin="round">
          <path d="M6.5 15.5 C6 11.5 9 10 11.5 10.6 C14 11.2 14.6 14 13.6 15.8 Z" />
          <path d="M19.8 15.8 C19 12.5 21.5 10.4 24.2 11 C26.8 11.6 27.6 14.2 26.8 15.8 Z" />
          <path d="M12.4 15.8 C11.8 10.5 15 8 18 8.6 C21 9.2 22 12.4 20.8 15.8 Z" />
        </g>
        <path d="M14.5 11 q1.2 -.8 2.4 -.4 M22.4 12.6 q1 -.5 1.9 0" stroke={paper} strokeWidth="0.9" strokeLinecap="round" fill="none" />
        <path d="M3.5 15.5 h27 l-2 6.5 h-23 z" fill={paper} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
        <path d="M2 15.5 h30" {...line} />
        <path d="M24 9.5 L30 4.5" stroke={pine} strokeWidth="0.9" strokeLinecap="round" />
        <path d="M25.5 8.2 l-.8 -1.6 M27 7 l-.8 -1.6 M28.5 5.7 l-.8 -1.5 M25.5 8.2 l1.6 .5 M27 7 l1.6 .5 M28.5 5.7 l1.5 .5" stroke={pine} strokeWidth="0.8" strokeLinecap="round" />
      </svg>
    );
  if (course === 'desserts')
    return (
      <svg viewBox="0 0 34 26" className={className} aria-hidden>
        <path d="M6 22 C6 12 10 8 17 8 C24 8 28 12 28 22 Z" fill={wine} fillOpacity="0.85" stroke={ink} strokeWidth="1" />
        <path d="M8 14 C10 10 13 8.3 17 8.3 C21 8.3 24 10 26 14 C24 15.5 23 13.5 21.5 15 C20 16.5 19 14 17 15.5 C15 17 14 14 12.5 15.3 C11 16.6 9.5 14.5 8 14 Z" fill={paper} stroke={ink} strokeWidth="0.8" />
        <path d="M17 8 C14 5 11 5.5 10 4 C12.5 3.5 15 3.5 17 8 Z M17 8 C20 5 23 5.5 24 4 C21.5 3.5 19 3.5 17 8 Z" fill={pine} />
        <circle cx="17" cy="6.5" r="1.5" fill={wine} />
        <path d="M3 23.5 h28" {...line} />
      </svg>
    );
  return (
    <svg viewBox="0 0 34 26" className={className} aria-hidden>
      <path d="M11 6 h12 c0 7 -2 10 -6 10.5 c-4 -.5 -6 -3.5 -6 -10.5 z" fill={wine} fillOpacity="0.85" />
      <path d="M9 3 h16 c0 10 -3 14.5 -8 15 c-5 -.5 -8 -5 -8 -15 z" {...line} />
      <path d="M17 18 v5 M12.5 24 h9" {...line} />
      <circle cx="24.5" cy="4" r="3.2" fill={brass} fillOpacity="0.3" stroke={brass} strokeWidth="0.8" />
    </svg>
  );
}

/** A section break: hairlines either side of a small illustration. */
export function Vignette({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-5 ${className}`} aria-hidden>
      <span className="h-px flex-1 bg-rule" />
      {children}
      <span className="h-px flex-1 bg-rule" />
    </div>
  );
}

/**
 * The full Christmas spread: roast turkey on its platter with a gravy boat,
 * roast potatoes, sprouts, cranberry sauce and rosemary sprigs on the table.
 */
export function Feast({ className = '' }: Art) {
  const potato = (x: number, y: number, r = 6) => (
    <ellipse
      cx={x}
      cy={y}
      rx={r}
      ry={r * 0.78}
      fill={brass}
      fillOpacity="0.38"
      stroke={ink}
      strokeWidth="0.9"
    />
  );
  return (
    <svg viewBox="0 46 260 84" className={className} aria-hidden>
      {/* table line */}
      <path d="M6 124 H254" stroke={ink} strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />

      {/* back left: dish of brussels sprouts */}
      <g transform="translate(-4 -8)">
        <path d="M18 86 h46 c-1.5 10 -10 15 -23 15 c-13 0 -21.5 -5 -23 -15 z" fill={paper} {...{ stroke: ink, strokeWidth: 1, strokeLinejoin: 'round' }} />
        {[
          [26, 83],
          [34, 80],
          [42, 82],
          [50, 79.5],
          [57, 83],
          [30, 78],
          [46, 77],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="4.2" fill={pine} fillOpacity="0.55" stroke={pine} strokeWidth="0.8" />
            <path d={`M${x - 2.2} ${y} q2.2 -2.6 4.4 0`} stroke={paper} strokeOpacity="0.7" strokeWidth="0.6" fill="none" />
          </g>
        ))}
        <path d="M18 86 h46" stroke={ink} strokeWidth="1" strokeLinecap="round" />
      </g>

      {/* back right: cranberry sauce ramekin with a spoon */}
      <g>
        <path d="M202 82 h38 c0 9 -6 14 -19 14 c-13 0 -19 -5 -19 -14 z" fill={paper} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
        <ellipse cx="221" cy="82" rx="19" ry="4" fill={wine} stroke={ink} strokeWidth="1" />
        <g fill={wine} stroke={ink} strokeWidth="0.5">
          <circle cx="214" cy="79.5" r="1.6" />
          <circle cx="226" cy="79" r="1.5" />
        </g>
        <path d="M232 80 L246 62" stroke={ink} strokeWidth="1.1" strokeLinecap="round" />
        <ellipse cx="247.5" cy="60" rx="2.6" ry="3.6" transform="rotate(38 247.5 60)" fill={paper} stroke={ink} strokeWidth="0.9" />
      </g>

      {/* centre: the turkey on its platter */}
      <g transform="translate(64 30)">
        <ellipse cx="64" cy="64" rx="60" ry="8.5" {...line} fill={paper} />
        <ellipse cx="64" cy="64" rx="50" ry="5.2" {...line} strokeWidth="0.6" opacity="0.6" />
        <path d="M27 59 C22 40 40 21 66 21 C88 21 104 34 102 57 Z" fill={brass} fillOpacity="0.22" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M40 34 C50 28 63 27 74 31" {...line} strokeWidth="0.8" opacity="0.7" />
        <path d="M36 45 C47 40 60 39 70 42" {...line} strokeWidth="0.8" opacity="0.5" />
        <path d="M80 31 C88 22 100 21 104 26 C106 30 98 37 88 41 C84 39 81 35 80 31 Z" fill={brass} fillOpacity="0.32" stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
        <path d="M86 42 C95 35 108 35 111 41 C112 46 102 50 92 51 C89 48 87 45 86 42 Z" fill={brass} fillOpacity="0.32" stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
        <path d="M103 25 L109 20 M110.5 42.5 L117 41" {...line} />
        <path d="M107.5 17.5 l2 1.2 l-.4 2.2 l2.3 .1 l.3 2.1" stroke={ink} strokeWidth="0.8" fill={paper} strokeLinejoin="round" />
        <path d="M116 38.4 l2.2 .9 l-.6 2.1 l2.2 .4 l0 2.1" stroke={ink} strokeWidth="0.8" fill={paper} strokeLinejoin="round" />
        {/* garnish around the bird */}
        <path d="M10 60 Q18 52 28 55" stroke={pine} strokeWidth="1" fill="none" strokeLinecap="round" />
        <path d="M14 57l-1.5-3 M17.5 55.3l-1-3.2 M21 54.4l-.2-3.3 M24.5 54.3l.6-3.2" stroke={pine} strokeWidth="0.8" strokeLinecap="round" />
        <g fill={wine}>
          <circle cx="22" cy="61" r="2.1" />
          <circle cx="26.5" cy="62.5" r="1.8" />
          <circle cx="104" cy="60.5" r="2.1" />
          <circle cx="108.5" cy="62" r="1.8" />
        </g>
      </g>

      {/* front left: gravy boat on its saucer */}
      <g>
        <ellipse cx="44" cy="121" rx="34" ry="4" fill={paper} stroke={ink} strokeWidth="1" />
        <path d="M18 104 C20 116 32 119 44 119 C58 119 66 113 70 102 L80 96 C72 96 68 98 64 100 Z" fill={paper} stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
        <path d="M20 104 C34 100 52 100 66 101" fill="none" stroke={ink} strokeWidth="0.9" />
        <path d="M21 104.3 C34 101.6 52 101.6 65 102.3 C60 104.6 30 105.6 21 104.3 Z" fill={brass} fillOpacity="0.75" />
        <path d="M18 106 C8 104 8 94 16 96" fill="none" stroke={ink} strokeWidth="1.05" strokeLinecap="round" />
        <path d="M76 98 C77 102 76.5 106 75.5 108" stroke={brass} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      </g>

      {/* front right: bowl of roast potatoes */}
      <g>
        <path d="M176 104 h58 c-2 12 -13 18 -29 18 c-16 0 -27 -6 -29 -18 z" fill={paper} stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
        {potato(186, 101, 6.2)}
        {potato(198, 99, 6.8)}
        {potato(211, 100.5, 6.4)}
        {potato(223, 101.5, 6)}
        {potato(192, 94.5, 5.6)}
        {potato(205, 93, 6)}
        {potato(217, 95, 5.4)}
        <path d="M176 104 h58" stroke={ink} strokeWidth="1.05" strokeLinecap="round" />
        <path d="M200 90 l-2 -4 M204 89.5 l0 -4.2 M208 90 l2 -3.8" stroke={pine} strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* rosemary along the table */}
      <path d="M92 118 Q110 112 128 116" stroke={pine} strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M97 116l-1-3 M102 114.6l-.6-3.2 M107 113.8l0-3.2 M112 113.6l.6-3.1 M117 114l1-3 M99 117l2.5-2 M104 115.6l2.8-1.6 M109 114.8l3-1.2 M114 114.6l3-.8" stroke={pine} strokeWidth="0.75" strokeLinecap="round" />
      <path d="M138 117 Q152 113 166 117" stroke={pine} strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M142 115.6l-.6-3 M147 114.6l0-3.2 M152 114.3l.6-3 M157 114.6l1-2.9" stroke={pine} strokeWidth="0.75" strokeLinecap="round" />
      <g fill={wine}>
        <circle cx="130.5" cy="117.5" r="1.9" />
        <circle cx="134.5" cy="118.5" r="1.7" />
        <circle cx="132.5" cy="114.8" r="1.5" />
      </g>
    </svg>
  );
}

/** One running elf, feet at the origin, facing right, carrying a present. */
function Elf({ box, ribbon, hat }: { box: string; ribbon: string; hat: string }) {
  return (
    <g className="elf-hop">
      {/* legs swing from the hip */}
      <path className="elf-leg elf-leg-a" d="M-2 -12 L-2 -1 L1 -1" {...line} />
      <path className="elf-leg elf-leg-b" d="M2 -12 L2 -1 L5 -1" {...line} />
      {/* tunic with a brass belt */}
      <path d="M-7 -11 L-5 -23 Q0 -25 5 -23 L7 -11 Q0 -9 -7 -11 Z" fill={pine} fillOpacity="0.28" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M-6 -15 Q0 -13.5 6 -15" stroke={brass} strokeWidth="1.2" fill="none" />
      {/* head, pointy ear, rosy cheek */}
      <path d="M-5.6 -30 L-9 -32.5 L-5.2 -27.6" {...line} fill={paper} />
      <circle cx="0" cy="-29.5" r="5.4" fill={paper} stroke={ink} strokeWidth="1.1" />
      <circle cx="2.4" cy="-30.4" r="0.7" fill={ink} />
      <circle cx="2.6" cy="-27.6" r="1.2" fill={wine} fillOpacity="0.35" />
      {/* floppy hat with a bobble */}
      <path d="M-6 -32 Q0 -36 6 -32 Q5 -40 -1 -43 Q7 -44 12 -40 Q4 -42 -6 -32 Z" fill={hat} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-6.4 -32 Q0 -35.6 6.4 -32" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.18" />
      <circle cx="12.4" cy="-39.8" r="1.8" fill={brass} />
      {/* arm and the present */}
      <path d="M1 -21 L8 -18" {...line} />
      <rect x="6" y="-25" width="11" height="9.5" rx="0.6" fill={box} stroke={ink} strokeWidth="1" />
      <path d="M11.5 -25 V-15.5 M6 -20.2 H17" stroke={ribbon} strokeWidth="1.2" />
      <path d="M11.5 -25 Q8.5 -28.5 9.6 -25 M11.5 -25 Q14.5 -28.5 13.4 -25" stroke={ribbon} strokeWidth="1" fill="none" />
    </g>
  );
}

/**
 * Loading scene for AI waits: elves dash across the workshop floor
 * delivering presents to a growing pile.
 */
export function ElvesAtWork({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 240 96" className={className} aria-hidden>
      <path d="M8 86 H232" stroke="var(--rule)" strokeWidth="1" />
      {/* the pile */}
      <g transform="translate(196 86)">
        <rect x="-16" y="-14" width="17" height="14" rx="0.6" fill={wine} fillOpacity="0.85" stroke={ink} strokeWidth="1" />
        <path d="M-7.5 -14 V0" stroke={brass} strokeWidth="1.3" />
        <rect x="2" y="-11" width="14" height="11" rx="0.6" fill={pine} fillOpacity="0.3" stroke={ink} strokeWidth="1" />
        <path d="M2 -5.5 H16 M9 -11 V0" stroke={wine} strokeWidth="1.1" />
        <g className="pile-bump">
          <rect x="-9" y="-25" width="13" height="11" rx="0.6" fill={brass} fillOpacity="0.4" stroke={ink} strokeWidth="1" />
          <path d="M-2.5 -25 V-14" stroke={wine} strokeWidth="1.1" />
          <path d="M-2.5 -25 Q-6 -29 -4.6 -25 M-2.5 -25 Q1 -29 -0.4 -25" stroke={wine} strokeWidth="1" fill="none" />
        </g>
      </g>
      {/* twinkles above the pile */}
      <g fill={brass}>
        <path className="star-twinkle" d="M214 44l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" />
        <path className="star-twinkle" style={{ animationDelay: '-1.6s' }} d="M180 50l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" />
      </g>
      <g transform="translate(70 86)">
        <g className="elf-run">
          <Elf box={wine} ribbon={brass} hat={pine} />
        </g>
      </g>
      <g transform="translate(120 86)">
        <g className="elf-run" style={{ animationDelay: '-1.4s' }}>
          <Elf box={brass} ribbon={wine} hat={wine} />
        </g>
      </g>
    </svg>
  );
}

/** A place setting from above: plate, fork on the left, knife on the right, and a napkin tied with a bow. */
export function PlaceSetting({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 120 72" className={className} aria-hidden>
      {/* fork */}
      <path d="M17 8 V19 Q17 25 22 25 Q27 25 27 19 V8" {...line} />
      <path d="M20.3 8 V19 M23.7 8 V19" {...line} strokeWidth="0.9" />
      <rect x="20.6" y="25" width="2.8" height="38" rx="1.4" fill={paper} stroke={ink} strokeWidth="1" />
      {/* knife */}
      <path d="M98 7 C103.5 11 104 22 101.8 31 H97 V7 Z" fill={paper} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <rect x="96.8" y="31" width="5" height="32" rx="2.5" fill={brass} fillOpacity="0.35" stroke={ink} strokeWidth="1" />
      {/* plate */}
      <circle cx="60" cy="36" r="28" fill={paper} stroke={ink} strokeWidth="1.1" />
      <circle cx="60" cy="36" r="20.5" fill="none" stroke={ink} strokeWidth="0.6" opacity="0.45" />
      <path d="M38 22 Q42 16 49 13" stroke={brass} strokeWidth="0.7" strokeDasharray="0.1 2.4" strokeLinecap="round" fill="none" />
      {/* rolled napkin, tied with a bow and a sprig of rosemary */}
      <path d="M40 42 L46 27" stroke={pine} strokeWidth="0.9" strokeLinecap="round" />
      <path d="M41.2 39 l-2.2 -0.6 M42.4 36 l-2.3 -0.4 M43.6 33 l-2.2 -0.3 M44.8 30 l-2 -0.2 M41.2 39 l1.8 1.3 M42.4 36 l2 1.2 M43.6 33 l2 1.1 M44.8 30 l1.8 1" stroke={pine} strokeWidth="0.7" strokeLinecap="round" />
      <rect x="40" y="31" width="40" height="11" rx="5.5" fill={wine} fillOpacity="0.85" stroke={ink} strokeWidth="1" />
      <path d="M47 32 Q46 36.5 47 41 M53 31.6 Q52.2 36.5 53 41.4 M67 31.6 Q67.8 36.5 67 41.4" stroke={paper} strokeOpacity="0.3" strokeWidth="0.7" fill="none" />
      <ellipse cx="74.5" cy="36.5" rx="3.6" ry="5.5" fill={wine} stroke={ink} strokeWidth="0.8" />
      <path d="M74.5 36.5 m-1.4 0 a1.4 2.2 0 1 1 2.8 0 a2.4 3.6 0 1 1 -4.8 0" stroke={paper} strokeOpacity="0.45" strokeWidth="0.6" fill="none" />
      <rect x="58.6" y="31" width="2.8" height="11" fill={brass} />
      <path d="M60 32 C55 26.5 49.5 27.5 50.5 32 C51.5 36 56 35 60 32 Z" fill={brass} stroke={ink} strokeWidth="0.6" strokeLinejoin="round" />
      <path d="M60 32 C65 26.5 70.5 27.5 69.5 32 C68.5 36 64 35 60 32 Z" fill={brass} stroke={ink} strokeWidth="0.6" strokeLinejoin="round" />
      <path d="M59 33 L55.5 41 M61 33 L64.5 41" stroke={brass} strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="60" cy="32" r="1.9" fill={brass} stroke={ink} strokeWidth="0.6" />
      {/* holly on the rim */}
      <path d="M78 14 C81 11 85 12 86 9 C88 12 86 16 82 17 C80 17 79 16 78 14 Z" fill={pine} />
      <g fill={wine}>
        <circle cx="77.5" cy="16.5" r="1.4" />
        <circle cx="80" cy="18" r="1.4" />
      </g>
    </svg>
  );
}

/** One elf walking right, feet at the origin. `children` are drawn on top (props held in front). */
function WalkingElf({ tunic, hat, arms, children }: { tunic: string; hat: string; arms: string; children?: React.ReactNode }) {
  return (
    <g>
      {/* legs and pointy shoes */}
      <path d="M-2 -12 L-5 -2 M2 -12 L4 -2" {...line} />
      <path d="M-8 -2.6 Q-5 -4 -2.5 -2.4 L-2.5 -0.4 H-7.5 Q-9.5 -0.6 -9.8 -3.2 Z" fill={wine} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M1.5 -2.4 Q4.5 -4 6.5 -2.6 Q8.5 -3.2 9.4 -4.6 Q9.6 -0.8 7 -0.4 H1.5 Z" fill={wine} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
      {/* tunic, belt, collar */}
      <path d="M-7 -11 L-5 -23 Q0 -25 5 -23 L7 -11 Q0 -9 -7 -11 Z" fill={tunic} fillOpacity="0.85" stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-6 -15 Q0 -13.5 6 -15" stroke={ink} strokeWidth="1.2" fill="none" />
      <path d="M-5.5 -23.5 L-3.6 -20.6 L-1.8 -23.2 L0 -20.4 L1.8 -23.2 L3.6 -20.6 L5.5 -23.5 Q0 -25.5 -5.5 -23.5 Z" fill={brass} stroke={ink} strokeWidth="0.6" strokeLinejoin="round" />
      <path d={arms} {...line} />
      {/* head, pointy ear, rosy cheek */}
      <path d="M-5.6 -30 L-9 -32.5 L-5.2 -27.6" {...line} fill={paper} />
      <circle cx="0" cy="-29.5" r="5.4" fill={paper} stroke={ink} strokeWidth="1.1" />
      <circle cx="2.4" cy="-30.4" r="0.7" fill={ink} />
      <path d="M1.6 -27.6 q1.2 0.9 2.4 0" {...line} strokeWidth="0.7" />
      <circle cx="-1" cy="-28" r="1.2" fill={wine} fillOpacity="0.3" />
      {/* floppy hat with a bobble */}
      <path d="M-6 -32 Q0 -36 6 -32 Q5 -40 -1 -43 Q7 -44 12 -40 Q4 -42 -6 -32 Z" fill={hat} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-6.4 -32 Q0 -35.6 6.4 -32" stroke={brass} strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <circle cx="12.4" cy="-39.8" r="1.8" fill={brass} stroke={ink} strokeWidth="0.5" />
      {children}
    </g>
  );
}

/** Four elves getting the party ready: a lantern, the guest list scroll, a stack of presents, and the garland. */
export function ElvesParade({ className = '' }: Art) {
  return (
    <svg viewBox="0 18 236 62" className={className} aria-hidden>
      {/* lantern */}
      <g transform="translate(26 76)">
        <WalkingElf tunic={wine} hat={wine} arms="M1 -21 L9 -25 M-1 -21 L-6 -16">
          <path d="M9 -25 V-22.5" {...line} strokeWidth="0.8" />
          <path d="M6 -22.5 L9 -25.2 L12 -22.5 Z" fill={brass} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
          <rect x="6.6" y="-22.5" width="4.8" height="7" rx="0.6" fill={paper} stroke={ink} strokeWidth="0.8" />
          <ellipse cx="9" cy="-18.6" rx="1" ry="1.8" fill={brass} />
          <path d="M14 -21 h1.8 M14 -17 h1.8 M3.6 -19 h1.4" stroke={brass} strokeWidth="0.7" strokeLinecap="round" />
        </WalkingElf>
      </g>
      {/* the scroll (the guest list) */}
      <g transform="translate(80 76)">
        <WalkingElf tunic={brass} hat={pine} arms="M1 -21 L7 -22.5 M-1 -21 L5 -19">
          <path d="M6 -25 H14 Q13 -12 19 -3.5 H32 Q34.5 -1.8 32 0 H17 Q8 -10 6 -25 Z" fill={paper} stroke={ink} strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="4.6" y="-27" width="10.8" height="2.6" rx="1.3" fill={paper} stroke={ink} strokeWidth="0.9" />
          <path d="M8.4 -21.5 q1 -0.8 2 0 t2 0 M9 -17.5 q1 -0.8 2 0 t2 0 M10.6 -13.5 q1 -0.8 2 0 t2 0 M13 -9.5 q1 -0.8 2 0 t2 0 M19 -2 q1 -0.8 2 0 t2 0 t2 0 t2 0" stroke={brass} strokeWidth="0.7" fill="none" strokeLinecap="round" />
        </WalkingElf>
      </g>
      {/* presents */}
      <g transform="translate(140 76)">
        <WalkingElf tunic={pine} hat={wine} arms="M1 -21 L6 -18.5 M-1 -21 L5 -16">
          <rect x="5" y="-21" width="12" height="7.5" rx="0.6" fill={paper} stroke={ink} strokeWidth="0.9" />
          <path d="M11 -21 V-13.5 M5 -17.2 H17" stroke={wine} strokeWidth="1" />
          <rect x="6" y="-27.5" width="10" height="6.5" rx="0.6" fill={brass} fillOpacity="0.5" stroke={ink} strokeWidth="0.9" />
          <path d="M11 -27.5 V-21" stroke={wine} strokeWidth="1" />
          <rect x="7.4" y="-33" width="7.2" height="5.5" rx="0.6" fill={wine} fillOpacity="0.85" stroke={ink} strokeWidth="0.9" />
          <path d="M11 -33 V-27.5" stroke={brass} strokeWidth="1" />
          <path d="M11 -33 Q8 -36.5 9 -33 M11 -33 Q14 -36.5 13 -33" stroke={brass} strokeWidth="0.9" fill="none" />
          <path d="M20 -31 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8 z" fill={wine} />
        </WalkingElf>
      </g>
      {/* hanging the garland, arms up */}
      <g transform="translate(200 76)">
        <WalkingElf tunic={pine} hat={brass} arms="M-3 -22 L-7 -35 M3 -22 L7 -37" />
        <path d="M-30 -48 Q-18 -34 -7 -36 Q0 -38.5 7 -38 Q20 -36 30 -50" stroke={ink} strokeWidth="0.8" fill="none" />
        <g stroke={pine} strokeWidth="0.8" strokeLinecap="round">
          <path d="M-27 -45 l-2.5 1.5 M-27 -45 l1 -2.8 M-22 -40.5 l-2 2.2 M-22 -40.5 l1.8 -2.4 M22 -40 l2 2.3 M22 -40 l-1.6 -2.5 M27 -45.5 l2.6 1.2 M27 -45.5 l-1 -2.8" />
        </g>
        <g fill={brass}>
          <path d="M-16 -33 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8 z" />
          <path d="M15 -33.2 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8 z" />
        </g>
        <path d="M-16 -36.2 V-33 M15 -36.6 V-33.2" stroke={ink} strokeWidth="0.5" />
        <g fill={wine}>
          <circle cx="-11" cy="-35.6" r="1" />
          <circle cx="11" cy="-37.4" r="1" />
        </g>
      </g>
    </svg>
  );
}

/** Two brass bells tied with a burgundy bow, on a pine swag with holly and hanging stars. */
export function Bells({ className = '' }: Art) {
  // Points along the swag (a quadratic curve), for the needles, holly and stars.
  const at = (t: number) => {
    const u = 1 - t;
    return { x: u * u * 6 + 2 * u * t * 80 + t * t * 154, y: u * u * 12 + 2 * u * t * 34 + t * t * 12 };
  };
  const needles = Array.from({ length: 24 }, (_, i) => at(0.02 + i * 0.04));
  const bell = (x: number, tilt: number) => (
    <g transform={`translate(${x} 38) rotate(${tilt})`}>
      <path d="M-9 8 C-9 -1 -7 -10 0 -11 C7 -10 9 -1 9 8 C11 9 11 11 9 11 H-9 C-11 11 -11 9 -9 8 Z" fill={brass} fillOpacity="0.6" stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-5 -4 Q-6 2 -6 7" stroke={paper} strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" fill="none" />
      <path d="M-9 8 H9" stroke={ink} strokeWidth="0.6" opacity="0.6" />
      <circle cx="0" cy="12.6" r="2" fill={ink} opacity="0.8" />
      <path d="M0 -11 V-13" {...line} />
    </g>
  );
  return (
    <svg viewBox="0 0 160 62" className={className} aria-hidden>
      {/* pine swag */}
      <path d="M6 12 Q80 34 154 12" stroke={ink} strokeWidth="0.8" fill="none" />
      <g stroke={pine} strokeWidth="0.7" strokeLinecap="round">
        {needles.map((p, i) => (
          <path key={i} d={`M${p.x} ${p.y} l-2.4 -2.8 M${p.x} ${p.y} l-2.4 2.6 M${p.x + 1.6} ${p.y} l-1.8 -2.2 M${p.x + 1.6} ${p.y} l-1.8 2`} />
        ))}
      </g>
      {/* holly and berries */}
      {[0.2, 0.8].map((t) => {
        const p = at(t);
        return (
          <g key={t}>
            <path d={`M${p.x} ${p.y} C${p.x - 3} ${p.y - 5} ${p.x - 8} ${p.y - 4} ${p.x - 9} ${p.y - 8} C${p.x - 4} ${p.y - 9} ${p.x} ${p.y - 6} ${p.x} ${p.y} Z`} fill={pine} />
            <path d={`M${p.x} ${p.y} C${p.x + 3} ${p.y - 5} ${p.x + 8} ${p.y - 4} ${p.x + 9} ${p.y - 8} C${p.x + 4} ${p.y - 9} ${p.x} ${p.y - 6} ${p.x} ${p.y} Z`} fill={pine} />
            <g fill={wine}>
              <circle cx={p.x - 1.4} cy={p.y - 1.2} r="1.4" />
              <circle cx={p.x + 1.4} cy={p.y - 1.2} r="1.4" />
              <circle cx={p.x} cy={p.y - 3.2} r="1.4" />
            </g>
          </g>
        );
      })}
      {/* hanging stars */}
      {[0.1, 0.32, 0.68, 0.9].map((t, i) => {
        const p = at(t);
        const drop = i % 2 ? 9 : 13;
        const y = p.y + drop;
        return (
          <g key={t}>
            <path d={`M${p.x} ${p.y} V${y - 2.6}`} stroke={ink} strokeWidth="0.5" />
            <path
              d={`M${p.x} ${y - 3} l1 2 2.2 0.3 -1.6 1.5 0.4 2.2 -2 -1.1 -2 1.1 0.4 -2.2 -1.6 -1.5 2.2 -0.3 z`}
              fill={brass}
              stroke={ink}
              strokeWidth="0.4"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
      {/* the bells, then the bow on top */}
      {bell(72, 12)}
      {bell(88, -12)}
      <path d="M80 24 C74 17 66 18 67 23 C68 28 75 27 80 24 Z" fill={wine} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M80 24 C86 17 94 18 93 23 C92 28 85 27 80 24 Z" fill={wine} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M79 25 L75 32 M81 25 L85 32" stroke={wine} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="80" cy="24" r="2" fill={wine} stroke={ink} strokeWidth="0.6" />
    </svg>
  );
}
