/**
 * bhusku parent-brand constants + business identity.
 *
 * The BUSINESS.* fields below feed the legal/policy pages and Razorpay
 * onboarding. Keep them matching the proprietor's KYC details.
 */
export const SITE_URL = 'https://bhusku.com'
export const APP_URL = 'https://app.schedu.bhusku.com'
export const SCHEDU_URL = 'https://schedu.bhusku.com'
export const FORMU_URL = 'https://formu.bhusku.com'
export const REVU_URL = 'https://revu.bhusku.com'
export const EXECU_URL = 'https://execu.bhusku.com'

export const BRAND = {
  name: 'bhusku',
  tagline: 'Heavy on craft. Full of energy.',
  email: 'hello@bhusku.com',
  // What search results and link previews show for the homepage.
  seoTitle: 'bhusku - Timetable, Forms, Report Card and Daily Planner Apps',
  seoDescription:
    'schedU timetable generator, formU online form builder with approvals, revU report cards and results, and execU daily work planner, for schools, colleges and organizations.',
}

// Business identity shown on the site and policy pages. By the owner's choice
// the site names only the bhusku business and its email - no personal name or
// phone number.
export const BUSINESS = {
  email: 'hello@bhusku.com',
  jurisdiction: 'Sambalpur, Odisha', // courts of this place govern disputes
  // Kept in sync with schedU's plans (schedu.bhusku.com/pricing, the app's
  // subscription page and the backend billing config). Pro is priced per
  // block of proStaffPerUnit staff; Enterprise starts above enterpriseAbove.
  freeStaff: 20,
  proStaffPerUnit: 40,
  proMonthlyINR: 333,
  proYearlyINR: 3333,
  enterpriseAbove: 200,
  // Paid features stay on this many days after a cancelled plan's billing
  // period ends, before the account moves to Free.
  graceDays: 7,
}

// Every product, in the order the homepage shows them. `base` is the wordmark
// before its capital U. Taglines follow each product's own site.
export type Product = {
  name: string
  base: string
  status: 'live' | 'soon'
  tagline: string
  blurb: string
  features: string[]
  href?: string
  // Where a signed-in bhusku account opens the app itself.
  appHref?: string
}

export const PRODUCTS: Product[] = [
  {
    name: 'schedU',
    base: 'sched',
    status: 'live',
    tagline: 'Built with human intelligence, not black-box AI.',
    blurb:
      'A real timetable isn’t a guess. schedU is the lived experience of building real schedules - the rules, the edge cases, the fairness - planned, turned into transparent logic, and implemented so you can see exactly why every decision was made. Predictable, explainable, and yours to override.',
    features: ['Clash-free timetables', 'Cover & substitutions', 'Live view of the day', 'Syllabus tracking'],
    href: SCHEDU_URL,
    appHref: 'https://app.schedu.bhusku.com/dashboard',
  },
  {
    name: 'formU',
    base: 'form',
    status: 'live',
    tagline: 'Dynamic forms. Effortless workflows.',
    blurb:
      'Build forms for admissions, requests and feedback, collect what you need, send each submission through the right approvals and manage every response in one place.',
    features: ['Form builder', 'Approval workflows', 'Every submission in one place'],
    href: FORMU_URL,
    appHref: 'https://formu.bhusku.com/continue',
  },
  {
    name: 'revU',
    base: 'rev',
    status: 'live',
    tagline: 'Assessment and progress reports, in your words.',
    blurb:
      'revU records every mark exactly, keeps absent and exempt apart from zero, and turns them into results and progress reports families understand - in each institution’s own words.',
    features: ['Exact marks', 'Absent & exempt kept apart', 'Progress reports'],
    href: REVU_URL,
    appHref: 'https://app.revu.bhusku.com/',
  },
  {
    name: 'execU',
    base: 'exec',
    status: 'live',
    tagline: 'A daily work planner for teams.',
    blurb:
      'Plan the day, update progress, flag what is blocked and carry unfinished work forward, while the whole team sees where everything stands.',
    features: ['Plan the day', 'Flag blockers', 'Carry work forward'],
    href: EXECU_URL,
    appHref: 'https://app.execu.bhusku.com/',
  },
  {
    name: 'docU',
    base: 'doc',
    status: 'soon',
    tagline: 'Your documents, organised and under control.',
    blurb:
      'A document workspace where nothing is seen without permission, access can expire on a set date, and sharing points to one copy instead of many.',
    features: ['Permission first', 'Time-locked access', 'One copy, shared safely'],
  },
]

// The edU pack: every bhusku product for an institution, on one subscription.
// Regular prices, plus the inaugural offer shown as the price to pay now. The
// offer percentages compare like with like: offer yearly against regular
// yearly, offer monthly against regular monthly.
export const EDU_PACK = {
  name: 'edU',
  yearlyINR: 12333,
  monthlyINR: 1333,
  offerYearlyINR: 7333,
  offerMonthlyINR: 733,
  // First day of the inaugural offer (the day its prices went live).
  offerStarts: '2026-12-03',
  // Last day of the inaugural offer. Move it to extend the offer.
  offerEnds: '2027-01-30',
}
export const EDU_OFFER_ENDS_LABEL = new Date(EDU_PACK.offerEnds + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
// For search results and Google's summaries: the pack price, with the offer
// while it lasts (worked out at build time; rebuild after the offer ends).
export const EDU_OFFER_ON = new Date() <= new Date(EDU_PACK.offerEnds + 'T23:59:59+05:30')
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
export const EDU_PRICE_LINE = EDU_OFFER_ON
  ? `Every app in one edU pack: New Year offer ${inr(EDU_PACK.offerYearlyINR)} a year or ${inr(EDU_PACK.offerMonthlyINR)} a month until ${new Date(EDU_PACK.offerEnds + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (regular ${inr(EDU_PACK.yearlyINR)} a year).`
  : `Every app in one edU pack: ${inr(EDU_PACK.yearlyINR)} a year or ${inr(EDU_PACK.monthlyINR)} a month.`
export const SEO_DESCRIPTION = `${BRAND.seoDescription} ${EDU_PRICE_LINE}`
const pctOff = (regular: number, offer: number) => Math.floor(((regular - offer) / regular) * 100)
export const EDU_OFFER_YEARLY_SAVING_INR = EDU_PACK.yearlyINR - EDU_PACK.offerYearlyINR
export const EDU_OFFER_YEARLY_PCT = pctOff(EDU_PACK.yearlyINR, EDU_PACK.offerYearlyINR)
export const EDU_OFFER_MONTHLY_PCT = pctOff(EDU_PACK.monthlyINR, EDU_PACK.offerMonthlyINR)

// Human-readable "last updated" dates for the policy pages. Update the one
// for a page whenever its wording changes.
export const POLICY_UPDATED = {
  terms: '3 December 2026',
  privacy: '20 July 2026',
  refunds: '3 December 2026',
  delivery: '16 November 2026',
}

// One bhusku account (Clerk, clerk.bhusku.com) signs in to every app. The key
// is public; NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY overrides it for local work,
// since the production key only runs on bhusku.com and its subdomains.
export const CLERK_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsuYmh1c2t1LmNvbSQ'
