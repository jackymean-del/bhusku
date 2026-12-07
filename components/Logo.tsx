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
