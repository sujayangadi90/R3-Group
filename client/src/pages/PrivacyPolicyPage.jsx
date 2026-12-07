import React from 'react';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';

export const PrivacyPolicyPage = () => {
  return (
    <div className="bg-cream min-h-screen pt-28 pb-20">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="mb-10 border-b border-gray-200 pb-8">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
            <ShieldCheck className="w-4 h-4" />
            Legal &amp; Compliance
          </div>
          <h1 className="font-serif text-4xl md:text-5xl text-charcoal mb-3">
            Privacy Policy
          </h1>
          <p className="text-sm text-gray-500">
            Last Updated: December 7, 2026 &middot; R3 Group Real Estate Advisory
          </p>
        </div>

        {/* Policy Content */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-8 md:p-10 space-y-8 text-gray-700 leading-relaxed text-[15px]">
          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              1. Introduction &amp; Scope
            </h2>
            <p className="mb-3">
              R3 Group Real Estate Advisory (&ldquo;R3 Group&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
              &ldquo;us&rdquo;) is committed to safeguarding the privacy and confidentiality of the
              personal information entrusted to us. This Privacy Policy explains how we collect,
              use, store, disclose, and protect your personal information when you visit our
              website (<code>https://r3group.co.in</code>), interact with our digital
              advertisements and Lead Ads on Meta platforms (Facebook and Instagram), communicate
              with us via phone, email, or WhatsApp, or engage our real estate advisory services.
            </p>
            <p>
              By accessing our website or submitting your details through any of our forms or
              third-party advertising channels, you consent to the practices described in this
              Privacy Policy.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              2. Information We Collect
            </h2>
            <p className="mb-3">
              We may collect personal and non-personal information in the following ways:
            </p>
            <h3 className="font-semibold text-charcoal mb-2">
              a) Information You Provide Directly
            </h3>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600 mb-4">
              <li>
                <strong>Contact Details:</strong> Full name, phone number, WhatsApp number, and
                email address.
              </li>
              <li>
                <strong>Enquiry &amp; Property Preferences:</strong> Preferred location, budget
                range, property type (apartments, villas, penthouses, plots, commercial
                floorplates), preferred site visit dates/times, and any notes you submit.
              </li>
              <li>
                <strong>Seller &amp; Channel Partner Details:</strong> Property specifications,
                expected valuation, ownership/brokerage details, and supporting documents
                submitted through our Sell Property or Channel Partner forms.
              </li>
            </ul>
            <h3 className="font-semibold text-charcoal mb-2">
              b) Information Collected from Social Media &amp; Advertising Platforms
            </h3>
            <p className="mb-4 text-gray-600">
              When you submit a Lead Ad form on Facebook or Instagram, we receive the contact
              details and questionnaire responses you choose to share, along with campaign and
              advertisement identifiers so our advisory team can respond to your specific
              property interest.
            </p>
            <h3 className="font-semibold text-charcoal mb-2">
              c) Automatically Collected Technical Information
            </h3>
            <p className="text-gray-600">
              When you browse our website, our servers and analytics tools may automatically log
              standard technical data such as your IP address, browser type, device type,
              referring URLs, pages visited, and timestamps to ensure security, diagnose
              technical issues, and improve site performance.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              3. How We Use Your Information
            </h2>
            <p className="mb-3">We use the information we collect to:</p>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600">
              <li>
                Respond promptly to your enquiries, arrange private viewings or site visits, and
                provide tailored real estate advisory services.
              </li>
              <li>
                Share property brochures, floor plans, pricing availability, and curated
                investment opportunities matching your stated preferences.
              </li>
              <li>
                Evaluate, verify, and market properties listed with us by property owners or
                channel partners.
              </li>
              <li>
                Communicate with you via phone call, SMS, WhatsApp, or email regarding your
                active enquiries and scheduled appointments.
              </li>
              <li>
                Maintain internal CRM records, prevent duplicate or fraudulent submissions, and
                comply with applicable legal and RERA regulatory obligations.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              4. Cookies &amp; Tracking Technologies
            </h2>
            <p>
              Our website may use essential cookies, local storage, and analytics or
              advertising pixels (such as Meta Pixel or Google Analytics) to remember user
              preferences, measure campaign effectiveness, and understand website traffic. You
              can manage or disable cookies at any time through your browser settings; however,
              disabling certain cookies may affect site functionality.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              5. Data Sharing &amp; Disclosure
            </h2>
            <p className="mb-3">
              We do <strong>not</strong> sell, rent, or trade your personal data to third-party
              marketers. We may share your information only in the following limited
              circumstances:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600">
              <li>
                <strong>Internal Advisory Team:</strong> Authorized R3 Group advisors and sales
                representatives assigned to assist with your enquiry.
              </li>
              <li>
                <strong>Developers &amp; Transaction Partners:</strong> Relevant real estate
                developers or legal/transaction partners strictly as needed to coordinate site
                visits, bookings, or property dispositions you have requested.
              </li>
              <li>
                <strong>Service Providers:</strong> Trusted hosting, database, and communication
                infrastructure providers operating under confidentiality and security
                obligations.
              </li>
              <li>
                <strong>Legal Compliance:</strong> Where required by law, court order, or
                regulatory authority (including RERA compliance).
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              6. Data Security &amp; Retention
            </h2>
            <p className="mb-3">
              We implement appropriate technical and organizational safeguards—including HTTPS
              encryption in transit, authenticated access controls, and webhook signature
              verification—to protect your personal information against unauthorized access,
              alteration, disclosure, or destruction.
            </p>
            <p>
              We retain your personal data only for as long as necessary to fulfill the advisory
              purposes outlined in this policy, resolve disputes, and meet statutory or
              regulatory record-keeping requirements.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              7. Your Rights &amp; Data Deletion Requests
            </h2>
            <p className="mb-3">
              Subject to applicable law, you have the right to:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600 mb-3">
              <li>Request access to the personal information we hold about you.</li>
              <li>Request correction of inaccurate or incomplete contact details.</li>
              <li>
                Opt out of promotional communications or withdraw consent at any time.
              </li>
              <li>
                Request deletion of your personal data from our records (including data
                submitted via Facebook or Instagram Lead Ads).
              </li>
            </ul>
            <p>
              To exercise any of these rights or submit a data deletion request, please email us
              at{' '}
              <a
                href="mailto:Info@r3group.co.in"
                className="text-gold font-medium hover:underline"
              >
                Info@r3group.co.in
              </a>{' '}
              with the subject line <em>&ldquo;Privacy / Data Request&rdquo;</em> along with the
              name, phone number, or email address associated with your enquiry. We will verify
              and process your request promptly.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              8. Third-Party Links &amp; Children&apos;s Privacy
            </h2>
            <p className="mb-3">
              Our website may contain links to external sites or social media platforms whose
              privacy practices differ from ours. We encourage you to review the privacy
              policies of any third-party websites you visit.
            </p>
            <p>
              Our services are intended for adults (18 years and older). We do not knowingly
              collect personal information from minors.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              9. Changes to This Privacy Policy
            </h2>
            <p>
              We may update this Privacy Policy periodically to reflect changes in our business
              practices, technology, or legal requirements. Any updates will be posted on this
              page with a revised &ldquo;Last Updated&rdquo; date.
            </p>
          </section>

          <section className="pt-4 border-t border-gray-100">
            <h2 className="font-serif text-2xl text-charcoal mb-4">
              10. Contact &amp; Grievance Officer
            </h2>
            <div className="space-y-2.5 text-sm text-gray-600">
              <p className="font-semibold text-charcoal">
                R3 Group Real Estate Advisory (RERA: A51900018442)
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>
                  Wasa plaza, 2nd floor, Doddanekkundi, near Srikrishna temple, Karthik Nagar,
                  Marathahalli, Bangalore - 560037
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <a href="tel:+918867579595" className="hover:text-charcoal">
                  +91 88675 79595
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <a href="mailto:Info@r3group.co.in" className="hover:text-charcoal">
                  Info@r3group.co.in
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
