'use client'

/**
 * HeroSlides - the homepage hero as a small slideshow. Slides sit on top of
 * each other in one grid cell, so the hero keeps the height of its tallest
 * slide and nothing jumps when they change. It moves on by itself every few
 * seconds, pauses while hovered or focused, and stays put for people who ask
 * for reduced motion.
 */
import { useEffect, useState, type ReactNode } from 'react'

const INTERVAL_MS = 7000

export function HeroSlides({ slides, labels }: { slides: ReactNode[]; labels: string[] }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || slides.length < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setActive(i => (i + 1) % slides.length), INTERVAL_MS)
    return () => clearTimeout(t)
  }, [active, paused, slides.length])

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="grid">
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={labels[i]}
            aria-hidden={i !== active}
            inert={i !== active}
            className={`[grid-area:1/1] transition-all duration-700 ease-out ${
              i === active ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-4 opacity-0'
            }`}
          >
            {slide}
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center gap-2">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Show ${label}`}
            aria-current={i === active}
            className={`h-2 rounded-full transition-all ${i === active ? 'w-8 bg-[#7C6FE0]' : 'w-2 bg-[#D9D3F5] hover:bg-[#B9AEF0]'}`}
          />
        ))}
      </div>
    </div>
  )
}
