import type { Metadata } from 'next'
import { PolicyShell, Section } from '@/components/Policy'
import { BUSINESS, BRAND, SCHEDU_URL, EDU_PACK, EDU_OFFER_ENDS_LABEL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'The terms governing use of bhusku products and services.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <PolicyShell
      updated="terms"
      title="Terms & Conditions"
      intro={`These Terms & Conditions ("Terms") govern your use of the websites and software products operated by bhusku ("we", "us"), including schedU, formU, revU, execU and the edU pack. By creating an account or using our products, you agree to these Terms.`}
    >
      <Section heading="1. Who we are">
        <p>
          These products are operated by <strong>bhusku</strong>, based in {BUSINESS.jurisdiction}, India. You can reach us at{' '}
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.
        </p>
      </Section>

      <Section heading="2. Your account">
        <p>
          You are responsible for the accuracy of the information you provide and for keeping your login credentials secure.
          You must be authorised to act for any institution or organisation you add to a product. You are responsible for all
          activity under your account.
        </p>
      </Section>

      <Section heading="3. Acceptable use">
        <ul>
          <li>Do not use the products for any unlawful purpose or to infringe others&rsquo; rights.</li>
          <li>Do not attempt to disrupt, reverse-engineer, or gain unauthorised access to our systems.</li>
          <li>Do not upload content you do not have the right to use, or that is unlawful or harmful.</li>
        </ul>
        <p>We may suspend or terminate accounts that breach these Terms.</p>
      </Section>

      <Section heading="4. Plans, billing & taxes">
        <p>
          Our products are free to start. Optional paid plans (for example, schedU <strong>Pro</strong>, priced by staff from{' '}
          <strong>₹{BUSINESS.proYearlyINR.toLocaleString('en-IN')}/year</strong> or <strong>₹{BUSINESS.proMonthlyINR}/month</strong> for up to{' '}
          {BUSINESS.proStaffPerUnit} staff)
          are billed in Indian Rupees through our payment processor, <strong>Razorpay</strong>. Prices are shown at checkout and on the
          product&rsquo;s <a href={`${SCHEDU_URL}/pricing`}>pricing page</a>. Subscriptions renew automatically until cancelled.
          You can cancel anytime; paid features continue until the end of the current billing period and for{' '}
          {BUSINESS.graceDays} days after it. Payments are final and
          non-refundable, as our <a href="/refunds">Cancellation &amp; Refund Policy</a> sets out. Applicable taxes may be added as required by law.
        </p>
        <p>
          The <strong>edU pack</strong> is one subscription that unlocks the paid features of every bhusku app, bought at{' '}
          <a href="/account">bhusku.com/account</a> by a person or for an institution, at{' '}
          <strong>₹{EDU_PACK.yearlyINR.toLocaleString('en-IN')}/year</strong> or <strong>₹{EDU_PACK.monthlyINR.toLocaleString('en-IN')}/month</strong>.
          Subscriptions started on or before {EDU_OFFER_ENDS_LABEL} (or a later date we announce) are at the New Year offer price of{' '}
          <strong>₹{EDU_PACK.offerYearlyINR.toLocaleString('en-IN')}/year</strong> or <strong>₹{EDU_PACK.offerMonthlyINR}/month</strong>, and renew
          at that price for as long as they continue. Apps we launch later are added to the pack at no extra cost. An institution&rsquo;s
          pack covers the members its owner adds on the account page. Each bhusku account gets one free 7-day trial of the whole pack, with no payment
          details asked; when it ends the account is on the Free plan, with nothing deleted. The edU pack follows the same renewal, cancellation and
          no-refund terms as other paid plans.
        </p>
      </Section>

      <Section heading="5. Your content & data">
        <p>
          You retain ownership of the data and content you put into our products. You grant us a limited licence to store and
          process it solely to provide and improve the service. How we handle personal data is described in our{' '}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </Section>

      <Section heading="6. Intellectual property">
        <p>
          The products, including their software, design, and the bhusku and schedU names and marks, are owned by us and
          protected by law. These Terms do not grant you any rights in them beyond the right to use the products as intended.
        </p>
      </Section>

      <Section heading="7. Availability & changes">
        <p>
          We work hard to keep the products available and reliable, but we provide them on an &ldquo;as is&rdquo; and
          &ldquo;as available&rdquo; basis without warranties of any kind. We may add, change, or discontinue features, and we
          may update these Terms; material changes will be reflected by the &ldquo;last updated&rdquo; date above.
        </p>
      </Section>

      <Section heading="8. Limitation of liability">
        <p>
          To the maximum extent permitted by law, {BRAND.name} will not be liable for any indirect, incidental, or consequential
          damages, or for loss of data or profits. Our total liability for any claim relating to the products will not exceed the
          amount you paid us for the product in the twelve months before the claim.
        </p>
      </Section>

      <Section heading="9. Governing law">
        <p>
          These Terms are governed by the laws of India. Any disputes are subject to the exclusive jurisdiction of the courts at{' '}
          <strong>{BUSINESS.jurisdiction}</strong>.
        </p>
      </Section>

      <Section heading="10. Contact">
        <p>
          Questions about these Terms? Email <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.
        </p>
      </Section>
    </PolicyShell>
  )
}
