import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandChrome } from '@/components/BrandChrome'
import { Wordmark } from '@/components/Logo'
import { HeroNet } from '@/components/HeroNet'
import { HeroSlides } from '@/components/HeroSlides'
import { Reveal } from '@/components/Reveal'
import { HOME_REDIRECT_SCRIPT, SignedInToAccount } from '@/components/account/NavAccount'
import { BRAND, PRODUCTS, BUSINESS, SCHEDU_URL, EDU_PACK, EDU_OFFER_YEARLY_SAVING_INR, EDU_OFFER_YEARLY_PCT, EDU_OFFER_MONTHLY_PCT, EDU_OFFER_ENDS_LABEL, EDU_OFFER_ON, EDU_PRICE_LINE, type Product } from '@/lib/site'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

// Who makes the products, for search engines: the business, its site and its
// apps. Each app's own site describes itself as a SoftwareApplication.
const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://bhusku.com/#org',
      name: 'bhusku',
      url: 'https://bhusku.com',
      logo: 'https://bhusku.com/apple-icon.png',
      email: 'hello@bhusku.com',
      slogan: 'Heavy on craft. Full of energy.',
      brand: ['schedU', 'formU', 'revU', 'execU'].map(name => ({ '@type': 'Brand', name })),
      // Payments are final (see /refunds), so returns aren't offered. Google reads
      // this one policy for every product on the site.
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
      },
    },
    {
      '@type': 'Product',
      '@id': 'https://bhusku.com/#edu-pack',
      name: 'edU pack',
      description: `Every bhusku app (schedU, formU, revU, execU and every new app as it launches) for one institution on one subscription. ${EDU_PRICE_LINE}`,
      // The share image (served as PNG, see public/_headers). Google needs a
      // picture before it shows the pack in shopping results.
      image: ['https://bhusku.com/opengraph-image'],
      brand: { '@type': 'Brand', name: 'bhusku' },
      url: 'https://bhusku.com/#edu-pack',
      offers: (EDU_OFFER_ON
        ? [['Yearly, New Year offer', EDU_PACK.offerYearlyINR], ['Monthly, New Year offer', EDU_PACK.offerMonthlyINR]]
        : [['Yearly', EDU_PACK.yearlyINR], ['Monthly', EDU_PACK.monthlyINR]]
      ).map(([name, price]) => ({
        '@type': 'Offer',
        name,
        price,
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: 'https://bhusku.com/#edu-pack',
        ...(EDU_OFFER_ON ? { validFrom: EDU_PACK.offerStarts, priceValidUntil: EDU_PACK.offerEnds } : {}),
        // Nothing is shipped (see /delivery): the plan switches on once payment
        // is confirmed, so delivery is free and takes no days.
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' },
            transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' },
          },
        },
      })),
    },
    { '@type': 'WebSite', '@id': 'https://bhusku.com/#site', name: 'bhusku', url: 'https://bhusku.com', publisher: { '@id': 'https://bhusku.com/#org' } },
  ],
}

// Hero headline, split for the staggered word-reveal.
const HERO_WORDS = [
  { t: 'Calm,', accent: true }, { t: 'capable', accent: true }, { t: 'software' },
  { t: 'for' }, { t: 'the' }, { t: 'work' }, { t: 'people' }, { t: 'actually' }, { t: 'do.' },
]

// How we work. Each says something the rest of the page doesn't.
const PRINCIPLES = [
  { n: '01', title: 'Start from the real day', body: 'Before we design a screen, we learn how the job is really done - the messy timetables, the last-minute changes, the rules nobody wrote down.' },
  { n: '02', title: 'Remove before we add', body: 'Every screen has to earn its place. Anything that doesn’t help, we leave out.' },
  { n: '03', title: 'Say it straight', body: 'No dark patterns and no features announced before they work. If something isn’t ready, we say so.' },
]

const EYEBROW = 'mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A95BC]'
const H2 = 'text-[clamp(25px,3.5vw,36px)] font-bold leading-[1.15] tracking-[-0.7px] text-[#13111E]'
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

// A product's wordmark: its name with the capital U in the brand purple.
function ProductName({ p, className = '' }: { p: Pick<Product, 'base'>; className?: string }) {
  return (
    <Wordmark base={p.base} className={className} />
  )
}

function ProductCard({ p }: { p: Product }) {
  const live = p.status === 'live'
  const body = (
    <div className={`flex h-full flex-col rounded-[18px] border bg-white p-7 transition-all ${live ? 'bm-hover border-[#E8E4FF] hover:border-[#D2C9FF]' : 'border-dashed border-[#E0D9F5] bg-white/60'}`}>
      <div className="flex items-center gap-3">
        <ProductName p={p} className="text-[20px]" />
        {live ? (
          <span className="rounded-full bg-[#EDFBF3] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#16A34A]">Live</span>
        ) : (
          <span className="rounded-full bg-[#FFF6E5] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#B7791F]">Coming soon</span>
        )}
        {live && (
          <span className="ml-auto shrink-0 text-[14px] font-bold text-[#4B5275] transition-colors group-hover:text-[#7C6FE0]">Visit →</span>
        )}
      </div>
      <h3 className="mt-4 text-[clamp(17px,2vw,20px)] font-bold leading-[1.3] tracking-[-0.3px] text-[#13111E]">{p.tagline}</h3>
      <p className="mt-2.5 text-[14px] leading-[1.75] text-[#4B5275]">{p.blurb}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {p.features.map(f => (
          <span key={f} className="rounded-full border border-[#ECE7FF] bg-[#FBFAFF] px-3 py-1 text-[11.5px] font-medium text-[#6B6398]">{f}</span>
        ))}
      </div>
    </div>
  )
  return p.href ? (
    <a href={p.href} className="group block h-full no-underline">{body}</a>
  ) : (
    <div className="h-full">{body}</div>
  )
}

export default function Home() {
  return (
    <BrandChrome>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA) }} />
      <script dangerouslySetInnerHTML={{ __html: HOME_REDIRECT_SCRIPT }} />
      <SignedInToAccount />
      {/* ── Hero - first section after the nav ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF9F5] to-white px-6 pb-24 pt-[72px] sm:px-12">
        <div className="mx-auto max-w-[1180px]">
          <HeroSlides
            labels={['bhusku', 'edU pack']}
            durations={[5000, 9000]}
            slides={[
            <div className="mx-auto grid max-w-[1180px] items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="max-w-[640px]">
                <span
                  className="reveal-fade inline-block rounded-full border border-[#ECE6DC] bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A8A5E]"
                  style={{ animationDelay: '80ms' }}
                >
                  Tech &amp; creative studio
                </span>
                <h1 className="mt-6 text-[clamp(36px,5.4vw,62px)] font-extrabold leading-[1.04] tracking-[-1.6px] text-[#13111E]">
                  <span className="sr-only">Calm, capable software for the work people actually do.</span>
                  <span aria-hidden="true">
                    {HERO_WORDS.map((w, i) => (
                      <span key={i} className="reveal-word mr-[0.26em]" style={{ animationDelay: `${140 + i * 55}ms` }}>
                        <span className={w.accent ? 'text-[#7C6FE0]' : ''}>{w.t}</span>
                      </span>
                    ))}
                  </span>
                </h1>
                <p
                  className="reveal-fade mt-6 max-w-[540px] text-[16.5px] leading-[1.75] text-[#4B5275]"
                  style={{ animationDelay: '640ms' }}
                >
                  We sweat the details until the tools disappear and the work gets easier. schedU, formU, revU
                  and execU help institutions and teams run timetables, forms, results and the working day.
                </p>
                <div className="reveal-fade mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: '740ms' }}>
                  <a href="#products" className="no-underline">
                    <button className="rounded-[10px] bg-[#13111E] px-6 py-[13px] text-[14px] font-bold text-white">
                      Explore our apps →
                    </button>
                  </a>
                  <Link href="/contact" className="no-underline">
                    <button className="rounded-[10px] border border-[#E8E4FF] bg-white px-6 py-[13px] text-[14px] font-bold text-[#4B5275] transition-colors hover:border-[#7C6FE0] hover:text-[#7C6FE0]">
                      Get in touch
                    </button>
                  </Link>
                </div>
              </div>

              <div className="reveal-fade hidden lg:block" style={{ animationDelay: '320ms' }}>
                <HeroNet />
              </div>
            </div>,
            <div className="mx-auto grid max-w-[1180px] items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="max-w-[640px]">
                <span className="inline-block rounded-full bg-[#13111E] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                  New Year offer · ed<span className="text-[#B3A9FF]">U</span> pack
                </span>
                <h2 className="mt-6 text-[clamp(36px,5.4vw,62px)] font-extrabold leading-[1.04] tracking-[-1.6px] text-[#13111E]">
                  Every bhusku app. <span className="text-[#7C6FE0]">One pack.</span>
                </h2>
                <p className="mt-6 max-w-[540px] text-[16.5px] leading-[1.75] text-[#4B5275]">
                  schedU, formU, revU and execU for your whole institution on one subscription. Every new app joins the pack as it launches, at no extra cost.
                </p>
                <div className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-2">
                  <span className="text-[40px] font-black leading-none tracking-[-1px] text-[#13111E]">{inr(EDU_PACK.offerYearlyINR)}</span>
                  <span className="text-[15px] text-[#4B5275]">/year</span>
                  <s className="text-[15px] text-[#9A95BC]">{inr(EDU_PACK.yearlyINR)}</s>
                  <span className="rounded-full bg-[#D4920E] px-3 py-1 text-[12px] font-bold uppercase tracking-wide text-[#13111E]">
                    Save {EDU_OFFER_YEARLY_PCT}%
                  </span>
                </div>
                <div className="mt-2 text-[13.5px] text-[#6B6785]">
                  or {inr(EDU_PACK.offerMonthlyINR)}/month <s className="text-[#9A95BC]">{inr(EDU_PACK.monthlyINR)}</s>
                  <span className="ml-2 font-semibold text-[#B7791F]">· Offer ends {EDU_OFFER_ENDS_LABEL}</span>
                </div>
                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <Link href="/sign-up" className="no-underline">
                    <button className="rounded-[10px] bg-[#13111E] px-6 py-[13px] text-[14px] font-bold text-white">
                      Start 7-day free trial →
                    </button>
                  </Link>
                  <a href="#edu-pack" className="no-underline">
                    <button className="rounded-[10px] border border-[#E8E4FF] bg-white px-6 py-[13px] text-[14px] font-bold text-[#4B5275] transition-colors hover:border-[#7C6FE0] hover:text-[#7C6FE0]">
                      See the edU pack
                    </button>
                  </a>
                </div>
              </div>

              <div className="hidden lg:block">
                <div className="relative mx-auto max-w-[440px] rounded-[26px] bg-[#13111E] p-7 shadow-[0_30px_80px_-30px_rgba(76,62,180,0.55)]">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#7C6FE0]/40 blur-3xl" />
                  <div className="relative flex items-center justify-between">
                    <span className="text-[24px] font-black tracking-[-0.5px] text-white">ed<span className="text-[#B3A9FF]">U</span> pack</span>
                    <span className="rounded-full bg-[#D4920E] px-2.5 py-0.5 text-[11px] font-bold text-[#13111E]">−{EDU_OFFER_YEARLY_PCT}%</span>
                  </div>
                  <div className="relative mt-5 grid grid-cols-2 gap-3">
                    {PRODUCTS.map(p => (
                      <div key={p.name} className={`flex items-center gap-2.5 rounded-[14px] px-3.5 py-3 ${p.status === 'live' ? 'bg-white/[0.08]' : 'border border-dashed border-white/20'}`}>
                        <div className="leading-tight">
                          <Wordmark base={p.base} className="text-[16px]" ink="#FFFFFF" color="#B3A9FF" />
                          <div className={`text-[10.5px] font-semibold uppercase tracking-wide ${p.status === 'live' ? 'text-[#6EE7A0]' : 'text-[#E8B54A]'}`}>
                            {p.status === 'live' ? 'Live' : 'Coming soon'}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center gap-2.5 rounded-[14px] border border-dashed border-[#B3A9FF]/50 px-3.5 py-3">
                      <span className="grid h-[26px] w-[26px] place-items-center rounded-[8px] bg-[#7C6FE0] text-[18px] font-bold leading-none text-white">+</span>
                      <div className="leading-tight">
                        <div className="text-[14px] font-bold text-white">More apps</div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#B3A9FF]">No extra cost</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            ]}
          />
        </div>
      </section>

      {/* ── Who we are ── */}
      <section id="about" className="border-t border-[#F3F0EA] bg-white px-6 py-24 sm:px-12">
        <div className="mx-auto max-w-[1080px]">
          <Reveal>
            <p className={EYEBROW}>Who we are</p>
            <h2 className={`max-w-[760px] ${H2}`}>
              We’d rather ship tools that truly work than tools that almost do.
            </h2>
            <p className="mt-5 max-w-[620px] text-[15.5px] leading-[1.8] text-[#4B5275]">
              bhusku is small, founder-led and independent. With no investors to answer to, the people
              writing the software make the calls - and stay close to the people who use it.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.title} delay={i * 90}>
                <div className="h-full rounded-[16px] border border-[#EFEBFF] bg-[#FCFBFF] px-[22px] py-6 transition-colors hover:border-[#DED6FF]">
                  <span className="font-mono text-[12px] font-medium text-[#C6A24A]">{p.n}</span>
                  <h3 className="mt-3 text-[15.5px] font-bold text-[#13111E]">{p.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-[1.7] text-[#4B5275]">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── What we build ── */}
      <section id="products" className="border-t border-[#F3F0EA] bg-[#FAF9F5] px-6 py-24 sm:px-12">
        <div className="mx-auto max-w-[1080px]">
          <Reveal>
            <p className={EYEBROW}>What we build</p>
            <h2 className={H2}>Our products</h2>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {PRODUCTS.map((p, i) => (
              <Reveal key={p.name} delay={(i % 2) * 80}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing: the edU pack first, then schedU on its own ── */}
      <section id="pricing" className="border-t border-[#F3F0EA] bg-white px-6 py-24 sm:px-12">
        <div className="mx-auto max-w-[1080px]">
          <Reveal>
            <p className={EYEBROW}>What we charge for</p>
            <h2 className={H2}>One pack for the whole institution</h2>
          </Reveal>

          <Reveal delay={90}>
            <div id="edu-pack" className="relative mt-10 scroll-mt-24 overflow-hidden rounded-[22px] bg-[#13111E] p-7 text-white sm:p-10">
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#7C6FE0]/30 blur-3xl" />
              <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[30px] font-black tracking-[-0.6px]">
                      ed<span className="text-[#B3A9FF]">U</span> pack
                    </span>
                    <span className="rounded-full bg-[#D4920E] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#13111E]">
                      New Year offer · Save {EDU_OFFER_YEARLY_PCT}%
                    </span>
                  </div>
                  <p className="mt-3 max-w-[460px] text-[15px] leading-[1.75] text-[#C4C0E8]">
                    Every bhusku app for your institution on one subscription, with one bill and one place to manage it. Apps we launch later are included at no extra cost.
                  </p>
                  <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {PRODUCTS.map(p => (
                      <li key={p.name} className="flex items-center gap-2.5 text-[14.5px]">
                        <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${p.status === 'live' ? 'bg-[#16A34A] text-white' : 'border border-[#5B5680] text-[#B3A9FF]'}`}>
                          {p.status === 'live' ? '✓' : '+'}
                        </span>
                        <span className="font-bold">{p.base}<span className="text-[#B3A9FF]">U</span></span>
                        {p.status === 'soon' && (
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#E8B54A]">Coming soon</span>
                        )}
                      </li>
                    ))}
                    <li className="flex items-center gap-2.5 text-[14.5px]">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#7C6FE0] text-[13px] font-bold leading-none text-white">+</span>
                      <span className="font-bold">More apps</span>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-[#B3A9FF]">No extra cost</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-[18px] border border-white/10 bg-white/[0.06] p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B3A9FF]">Yearly · New Year offer</span>
                    <span className="rounded-full bg-[#16A34A]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#6EE7A0]">
                      Save {inr(EDU_OFFER_YEARLY_SAVING_INR)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="text-[42px] font-black leading-none tracking-[-1px]">{inr(EDU_PACK.offerYearlyINR)}</span>
                    <span className="text-[14px] text-[#C4C0E8]">/year</span>
                  </div>
                  <div className="mt-2 text-[13.5px] text-[#9A95BC]">
                    <s>{inr(EDU_PACK.yearlyINR)}</s> · {EDU_OFFER_YEARLY_PCT}% off
                  </div>
                  <div className="mt-5 border-t border-white/10 pt-5">
                    <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B3A9FF]">Monthly · New Year offer</span>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                      <span className="text-[24px] font-extrabold">{inr(EDU_PACK.offerMonthlyINR)}</span>
                      <span className="text-[13.5px] text-[#C4C0E8]">/month</span>
                      <span className="text-[13.5px] text-[#9A95BC]"><s>{inr(EDU_PACK.monthlyINR)}</s> · {EDU_OFFER_MONTHLY_PCT}% off</span>
                    </div>
                  </div>
                  <Link href="/account" className="mt-6 block no-underline">
                    <button className="w-full rounded-[10px] bg-white px-6 py-[13px] text-[14px] font-bold text-[#13111E]">
                      Get the edU pack
                    </button>
                  </Link>
                  <Link href="/sign-up" className="mt-2.5 block text-center text-[13px] font-bold text-[#B3A9FF] no-underline hover:text-white">
                    or start a 7-day free trial, no payment details
                  </Link>
                  <p className="mt-3 text-center text-[12px] text-[#9A95BC]">New Year offer ends {EDU_OFFER_ENDS_LABEL}. Regular price {inr(EDU_PACK.yearlyINR)}/year or {inr(EDU_PACK.monthlyINR)}/month. Billed in INR via Razorpay. New apps join the pack as they launch, at no extra cost.</p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="rounded-[18px] border border-[#E8E4FF] bg-white p-7">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#16A34A]">7-day free trial</p>
                <h3 className="mt-2 text-[20px] font-bold text-[#13111E]">Everything, free for a week</h3>
                <p className="mt-2 text-[14.5px] leading-[1.75] text-[#4B5275]">
                  Create your bhusku account and every app opens at full features for 7 days, with no payment details. When it ends
                  you move to Free, with nothing deleted.
                </p>
                <Link href="/sign-up" className="mt-5 inline-block no-underline">
                  <button className="rounded-[10px] bg-[#13111E] px-5 py-3 text-[14px] font-bold text-white">Start free trial</button>
                </Link>
              </div>
              <div className="rounded-[18px] border border-[#EFEBFF] bg-[#FCFBFF] p-7">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#9A95BC]">Free, for ever</p>
                <h3 className="mt-2 text-[20px] font-bold text-[#13111E]">The essentials of each app</h3>
                <ul className="mt-3 space-y-2 text-[14px] leading-[1.6] text-[#4B5275]">
                  <li><strong className="text-[#13111E]">schedU:</strong> clash-free timetables for up to {BUSINESS.freeStaff} staff, every view, Excel and PDF.</li>
                  <li><strong className="text-[#13111E]">formU:</strong> forms and responses. Approvals, record imports and reports need the pack.</li>
                  <li><strong className="text-[#13111E]">revU:</strong> marks entry and results. Progress reports, analysis, holistic progress and re-exams need the pack.</li>
                  <li><strong className="text-[#13111E]">execU:</strong> planning your own day. Follow-ups, team views and MIS sharing need the pack.</li>
                </ul>
                <p className="mt-4 text-[13px] leading-[1.7] text-[#6B6785]">
                  Only need timetables? schedU Pro alone is {inr(BUSINESS.proYearlyINR)}/year or {inr(BUSINESS.proMonthlyINR)}/month per{' '}
                  {BUSINESS.proStaffPerUnit} staff (<a href={`${SCHEDU_URL}/pricing`} className="font-semibold text-[#7C6FE0] no-underline">schedU pricing</a>).
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Contact CTA ── */}
      <section className="bg-[#13111E] px-6 py-20 sm:px-12">
        <Reveal className="mx-auto max-w-[620px] text-center">
          <h2 className="mx-auto max-w-[560px] text-[clamp(24px,3.5vw,32px)] font-bold leading-[1.25] tracking-[-0.5px] text-white">
            Working on something we should build?
          </h2>
          <p className="mx-auto mt-3 max-w-[460px] text-[14.5px] leading-[1.7] text-[#C4C0E8]">
            Partnerships, feedback, or just curious - we read every message.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/contact" className="no-underline">
              <button className="rounded-[10px] bg-white px-6 py-[13px] text-[14px] font-bold text-[#13111E]">
                Contact bhusku
              </button>
            </Link>
            <a href={`mailto:${BRAND.email}`} className="text-[13.5px] font-semibold text-[#C4C0E8] no-underline transition-colors hover:text-white">
              {BRAND.email}
            </a>
          </div>
        </Reveal>
      </section>
    </BrandChrome>
  )
}
