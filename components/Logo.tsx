/**
 * bhusku family mark - the curl.
 *
 * A lowercase b drawn in one hand-made line: the stem comes down, sweeps
 * round into the bowl and curls back in on itself. One line, no lifts,
 * the way a person writes it. White on the brand purple tile.
 *
 * Small sizes get a heavier line so the curl stays open at favicon scale.
 */
import type { CSSProperties } from 'react'

interface MarkProps {
  size?: number
  /** Draw the curl in once on mount. */
  animate?: boolean
  className?: string
  style?: CSSProperties
}

/** The curl: stem, bowl, and the line turning back inside it. */
export const CURL = 'M31 21 C28.5 39 28 56 33.5 67 C39 77.5 48.5 80.5 56.5 80.5 C68.5 80.5 76.5 70.5 76.5 56.1 C76.5 43 70 33.6 61.5 33.6 C54.5 33.6 49.5 39.9 49.5 48.4 C49.5 53.6 51 57.4 53.5 61.1'

export function BhuskuMark({ size = 34, animate = false, className = '', style }: MarkProps) {
  return (
    <span
      className={`bm-tile ${className}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28), ...style }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className={animate ? 'bm-animate' : undefined}>
        <path
          className="bm-u"
          d={CURL}
          pathLength={100}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={size < 24 ? 13 : size < 48 ? 11.5 : 10.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/**
 * "husku", drawn by hand in the curl's own line: same weight, round ends,
 * and the slight lean of the b's stem. Coordinates share the curl's units:
 * ascender line 21, x-height 36, baseline 80.5.
 */
// Each letter with its nudge left from the drawn position: tight, even spacing.
const HUSKU: [number, string][] = [
  [-3, 'M100.5 21 C99.5 40 99.5 60 100.5 80.5 M100.5 56 C100.5 43 108.5 36 119 36 C130 36 136.5 43 136.5 54 V80.5'], // h
  [-8.5, 'M162.5 36 V59 C162.5 72 170.5 80.5 180.5 80.5 C191 80.5 198.5 72 198.5 59 V36'], // u
  [-13, 'M251 41 C248 37.5 243 36 238 36 C230 36 224.5 40 224.5 46.5 C224.5 53 230.5 55.5 238 57.5 C246 59.5 252 62.5 252 69.5 C252 76.5 246 80.5 237.5 80.5 C231 80.5 225.5 78.5 222.5 74.5'], // s
  [-18.5, 'M277.5 21 C276.5 40 276.5 60 277.5 80.5 M308.5 36 C299.5 44 290.5 52 282.5 59 M291.5 51.5 C297.5 60 303.5 70 310 80.5'], // k
  [-23.5, 'M334 36 V59 C334 72 342 80.5 352 80.5 C362.5 80.5 370 72 370 59 V36'], // u
]

/**
 * The wordmark: "bhusku" with the curl as its b and the rest drawn in the
 * same hand, so the name is the logo. The b is drawn larger, as the mark. `size` is the cap size in px (about a
 * font size); with `animate` the b writes itself in and the letters follow.
 */
export function BhuskuWordmark({ size = 23, animate = false, color = '#13111E' }: { size?: number; animate?: boolean; color?: string }) {
  const h = (size * 0.75 * 90) / 77 // viewBox height 90
  return (
    <svg
      viewBox="18 0 347.5 90"
      height={h}
      width={(h * 347.5) / 90}
      role="img"
      aria-label="bhusku"
      className={animate ? 'bm-animate' : undefined}
      style={{ color, overflow: 'visible', display: 'block' }}
    >
      <g fill="none" stroke="currentColor" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round">
        {/* The b leads: larger and heavier than the letters, on the same baseline. */}
        <path className="bm-u" d={CURL} pathLength={100} transform="translate(-5.04 -14.49) scale(1.18)" />
        <g className="bm-w" strokeWidth={13.5}>
          {HUSKU.map(([dx, d]) => (
            <path key={d} d={d} transform={`translate(${10 + dx} 0)`} />
          ))}
        </g>
      </g>
    </svg>
  )
}

/** Mark + "bhusku" wordmark lockup. `hover` lifts the tile a little. */
export function BhuskuLockup({
  size = 32,
  animate = false,
  hover = false,
}: { size?: number; animate?: boolean; hover?: boolean }) {
  return (
    <span className={`flex items-center gap-2.5 ${hover ? 'bm-hover' : ''}`}>
      <BhuskuMark size={size} animate={animate} />
      <span className="text-[19px] font-extrabold lowercase tracking-[-0.4px] text-[#13111E]">
        bhusku
      </span>
    </span>
  )
}
