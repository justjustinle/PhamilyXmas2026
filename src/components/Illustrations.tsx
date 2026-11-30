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

/** Decorated Christmas tree: star, three tiers, swagged garland, baubles, potted trunk. */
export function Tree({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 80 112" className={className} aria-hidden>
      <path
        d="M40 4.5l1.8 4.1 4.4.4-3.3 2.9 1 4.3L40 14l-3.9 2.2 1-4.3-3.3-2.9 4.4-.4z"
        className="star-twinkle"
        fill={brass}
        stroke={brass}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <g stroke={pine} strokeWidth="1.15" strokeLinejoin="round">
        <path d="M40 56 L11 93 Q25.5 88 40 90 Q54.5 88 69 93 Z" fill={paper} />
        <path d="M40 56 L11 93 Q25.5 88 40 90 Q54.5 88 69 93 Z" fill={pine} fillOpacity="0.08" />
        <path d="M40 36 L17 67 Q28.5 63 40 65 Q51.5 63 63 67 Z" fill={paper} />
        <path d="M40 36 L17 67 Q28.5 63 40 65 Q51.5 63 63 67 Z" fill={pine} fillOpacity="0.08" />
        <path d="M40 18 L23 44 Q31.5 41 40 43 Q48.5 41 57 44 Z" fill={paper} />
        <path d="M40 18 L23 44 Q31.5 41 40 43 Q48.5 41 57 44 Z" fill={pine} fillOpacity="0.08" />
      </g>
      <g stroke={brass} strokeWidth="0.9" fill="none" strokeDasharray="0.1 2.6" strokeLinecap="round">
        <path d="M28.5 38 Q40 46 51.5 38" />
        <path d="M23 59 Q40 70 57 59" />
        <path d="M17.5 83 Q40 95 62.5 83" />
      </g>
      <g fill={wine}>
        <circle cx="34" cy="47.5" r="2.3" />
        <circle cx="48" cy="54" r="2" />
        <circle cx="29" cy="74" r="2.3" />
        <circle cx="45" cy="78" r="2.2" />
        <circle cx="57" cy="72" r="1.9" />
        <circle cx="22" cy="88" r="2" />
      </g>
      <g fill={brass}>
        <circle cx="42" cy="33" r="1.6" />
        <circle cx="37" cy="62" r="1.6" />
        <circle cx="53" cy="86" r="1.7" />
      </g>
      <path d="M37 91v8h6v-8" {...line} />
      <path d="M29 99h22l-3 10H32z" {...line} fill={wine} fillOpacity="0.85" />
      <path d="M29 99h22" {...line} />
    </svg>
  );
}

/** Roast turkey on a platter with cranberries and a sprig of rosemary. */
export function Turkey({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 130 76" className={className} aria-hidden>
      <ellipse cx="64" cy="64" rx="60" ry="8.5" {...line} />
      <ellipse cx="64" cy="64" rx="50" ry="5.2" {...line} strokeWidth="0.6" opacity="0.6" />
      {/* bird */}
      <path
        d="M27 59 C22 40 40 21 66 21 C88 21 104 34 102 57 Z"
        fill={brass}
        fillOpacity="0.22"
        stroke={ink}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M40 34 C50 28 63 27 74 31" {...line} strokeWidth="0.8" opacity="0.7" />
      <path d="M36 45 C47 40 60 39 70 42" {...line} strokeWidth="0.8" opacity="0.5" />
      {/* drumsticks: plump legs with paper-frilled bone ends */}
      <path d="M80 31 C88 22 100 21 104 26 C106 30 98 37 88 41 C84 39 81 35 80 31 Z" fill={brass} fillOpacity="0.32" stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
      <path d="M86 42 C95 35 108 35 111 41 C112 46 102 50 92 51 C89 48 87 45 86 42 Z" fill={brass} fillOpacity="0.32" stroke={ink} strokeWidth="1.05" strokeLinejoin="round" />
      <path d="M103 25 L109 20 M110.5 42.5 L117 41" {...line} />
      <path d="M107.5 17.5 l2 1.2 l-.4 2.2 l2.3 .1 l.3 2.1" stroke={ink} strokeWidth="0.8" fill={paper} strokeLinejoin="round" />
      <path d="M116 38.4 l2.2 .9 l-.6 2.1 l2.2 .4 l0 2.1" stroke={ink} strokeWidth="0.8" fill={paper} strokeLinejoin="round" />
      {/* garnish */}
      <path d="M8 60 Q16 52 26 55" stroke={pine} strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M12 57l-1.5-3 M15.5 55.3l-1-3.2 M19 54.4l-.2-3.3 M22.5 54.3l.6-3.2 M13 58l2.8-1.6 M17 56l3-1.2 M21 55.2l3-.8" stroke={pine} strokeWidth="0.8" strokeLinecap="round" />
      <g fill={wine}>
        <circle cx="21" cy="61" r="2.1" />
        <circle cx="25.5" cy="62.5" r="1.8" />
        <circle cx="105" cy="60.5" r="2.1" />
        <circle cx="109.5" cy="62" r="1.8" />
        <circle cx="101" cy="62.4" r="1.6" />
      </g>
    </svg>
  );
}

/** Christmas pudding with white icing and a holly sprig, on a little plate. */
export function Pudding({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 80 70" className={className} aria-hidden>
      <ellipse cx="40" cy="61" rx="32" ry="5" {...line} />
      <path d="M12 57 C12 30 24 20 40 20 C56 20 68 30 68 57 Z" fill={wine} fillOpacity="0.88" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
      <path
        d="M16.5 36 C20 26 30 20.5 40 20.5 C50 20.5 60 26 63.5 36 C60 39 58.5 34 55.5 37.5 C52.5 41 50.5 35.5 47 38.5 C44 41.5 42 35.5 38.5 39 C35 42 33.5 35.5 30 38.5 C26.5 41.5 25 35.5 21.5 38.5 C19 40.5 18 37 16.5 36 Z"
        fill={paper}
        stroke={ink}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <g fill={brass} opacity="0.85">
        <circle cx="24" cy="48" r="1" />
        <circle cx="33" cy="52" r="1" />
        <circle cx="46" cy="47" r="1" />
        <circle cx="56" cy="51" r="1" />
        <circle cx="40" cy="55" r="0.9" />
      </g>
      <path d="M40 20 C33 13 26 14 24 11 C29 10 35 9 40 20 Z" fill={pine} stroke={pine} strokeWidth="0.6" />
      <path d="M40 20 C47 13 54 14 56 11 C51 10 45 9 40 20 Z" fill={pine} stroke={pine} strokeWidth="0.6" />
      <g fill={wine} stroke={ink} strokeWidth="0.5">
        <circle cx="38" cy="17.5" r="2.4" />
        <circle cx="42.5" cy="17" r="2.4" />
        <circle cx="40.3" cy="13.6" r="2.4" />
      </g>
    </svg>
  );
}

/** A goblet of mulled wine with an orange slice, star anise and cinnamon stick. */
export function MulledWine({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 70 80" className={className} aria-hidden>
      <path d="M20 22 h30 c0 18 -6 26 -15 27 c-9 -1 -15 -9 -15 -27 z" fill={wine} fillOpacity="0.85" />
      <path d="M16 12 h38 c0 25 -8 37 -19 38 c-11 -1 -19 -13 -19 -38 z" {...line} />
      <path d="M35 50 v18 M24 71 Q35 66 46 71" {...line} />
      <path d="M20 22 h30" stroke={paper} strokeOpacity="0.5" strokeWidth="0.8" />
      {/* orange slice on the rim */}
      <circle cx="50" cy="13" r="8" fill={brass} fillOpacity="0.25" stroke={brass} strokeWidth="1" />
      <circle cx="50" cy="13" r="5.6" fill="none" stroke={brass} strokeWidth="0.6" />
      <path d="M50 7.4 V18.6 M44.4 13 H55.6 M46 9 L54 17 M54 9 L46 17" stroke={brass} strokeWidth="0.5" />
      {/* cinnamon stick */}
      <path d="M26 4 L32 26" stroke={ink} strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
      <path d="M26 4 L32 26" stroke={brass} strokeWidth="0.8" strokeLinecap="round" />
      {/* star anise */}
      <path
        d="M22 31 l1.2 -3.4 1.2 3.4 3.4 -1.2 -2.2 2.8 2.2 2.8 -3.4 -1.2 -1.2 3.4 -1.2 -3.4 -3.4 1.2 2.2 -2.8 -2.2 -2.8z"
        fill={brass}
        opacity="0.9"
      />
    </svg>
  );
}

/** Father Christmas, drawn simply: hat and bobble, curled moustache, scalloped beard. */
export function Santa({ className = '' }: Art) {
  return (
    <svg viewBox="0 0 90 96" className={className} aria-hidden>
      {/* hat */}
      <path d="M20 36 C22 16 40 6 58 10 C68 12 74 20 76 30 L70 34 C68 28 64 22 58 20 C64 26 66 32 66 36 Z" fill={wine} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <circle cx="74" cy="34" r="5" fill={paper} stroke={ink} strokeWidth="1" />
      <rect x="16" y="33" width="54" height="10" rx="5" fill={paper} stroke={ink} strokeWidth="1" />
      {/* face */}
      <path d="M22 43 C22 56 30 62 43 62 C56 62 64 56 64 43" fill={paper} stroke={ink} strokeWidth="1" />
      <path d="M33 50 q2.2 -2.2 4.4 0 M48.6 50 q2.2 -2.2 4.4 0" {...line} />
      <circle cx="29.5" cy="55" r="2.8" fill={wine} opacity="0.25" />
      <circle cx="56.5" cy="55" r="2.8" fill={wine} opacity="0.25" />
      {/* beard */}
      <path
        d="M20 50 C18 68 28 86 43 92 C58 86 68 68 66 50 C62 60 56 64 50 64 C47 61 39 61 36 64 C30 64 24 60 20 50 Z"
        fill={paper}
        stroke={ink}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M30 70 q3 4 6 0 q3 4 7 0 q3 4 7 0 q3 4 6 0 M34 80 q3 4 5 0 q3 4 5 0 q3 4 5 0" {...line} strokeWidth="0.8" opacity="0.7" />
      {/* moustache and nose */}
      <path d="M43 59 C37 53 27 54 24 60 C25 63 28 63.5 30 62 C34 65 40 64 43 59 C46 64 52 65 56 62 C58 63.5 61 63 62 60 C59 54 49 53 43 59 Z" fill={paper} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      <ellipse cx="43" cy="57" rx="3" ry="2.6" fill={wine} opacity="0.55" stroke={ink} strokeWidth="0.8" />
    </svg>
  );
}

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
