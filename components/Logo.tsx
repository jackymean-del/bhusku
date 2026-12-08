/**
 * bhusku family mark - the U with the gold dot.
 *
 * Every bhusku app's name ends in U (schedU, formU, revU, execU, docU, edU),
 * so the shared mark is that U: one white stroke on the brand purple tile,
 * with a gold dot above its short right arm, the one warm accent in the
 * system. The same mark in every app.
 *
 * Small sizes get a heavier line so the U stays crisp at favicon scale.
 */
import type { CSSProperties } from 'react'

interface MarkProps {
  size?: number
  /** Draw the curl in once on mount. */
  animate?: boolean
  className?: string
  style?: CSSProperties
}

/** The U: the long left arm, the bowl, and the short right arm under the dot. */
export const CURL = 'M34.6 29.4 V55.2 A15.4 15.4 0 0 0 65.4 55.2 V45'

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
        <circle className="bm-knob" cx="65.4" cy="29.8" r="5.9" fill="#D4920E" />
      </svg>
    </span>
  )
}

/**
 * The drawn U that ends every name: about 30% taller than the lowercase
 * letters (72% of the font size against their 55%), just under capital height, a little narrower than a geometric U, sitting on the line with
 * the small dip round letters get, and the gold dot above its short arm.
 * Sized in em, so it follows the font size of the name it ends.
 */
export function UMark({ color = '#685DBC', dot = '#D4920E' }: { color?: string; dot?: string }) {
  return (
    <svg
      viewBox="0 0 57.6 72"
      aria-hidden="true"
      style={{ display: 'inline-block', width: '0.576em', height: '0.72em', verticalAlign: '-0.02em', marginLeft: '0.035em', overflow: 'visible' }}
    >
      <path d="M7.5 7.5 V43.2 A21.3 21.3 0 0 0 50.1 43.2 V29.1" fill="none" stroke={color} strokeWidth={15} strokeLinecap="round" />
      <circle cx="50.1" cy="8.1" r="7.5" fill={dot} />
    </svg>
  )
}

/**
 * A name as the logo: the letters, then the drawn U. bhusku is "bhusk",
 * each app its base ("sched", "form", ...). The name is what people see;
 * there is no separate symbol beside it.
 */
export function Wordmark({ base, className = '', color, dot, ink = '#13111E' }: { base: string; className?: string; color?: string; dot?: string; ink?: string }) {
  return (
    <span role="img" aria-label={base === 'bhusk' ? 'bhusku' : `${base}U`} className={`whitespace-nowrap font-extrabold leading-none tracking-[-0.02em] ${className}`} style={{ color: ink }}>
      {base}
      <UMark color={color} dot={dot} />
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
    <span className={`flex items-center ${hover ? 'bm-hover' : ''}`} data-animate={animate || undefined} style={{ fontSize: Math.round(size * 0.66) }}>
      <Wordmark base="bhusk" />
    </span>
  )
}
