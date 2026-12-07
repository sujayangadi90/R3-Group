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
            Effective Date: December 2026 &middot; R3 Group Real Estate Advisory
          </p>
        </div>

        {/* Policy Content */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-8 md:p-10 space-y-8 text-gray-700 leading-relaxed text-[15px]">
          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">1. Overview</h2>
            <p>
              R3 Group Real Estate Advisory (&ldquo;R3 Group&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
              &ldquo;us&rdquo;) respects your privacy and is committed to protecting the personal
              information you share with us through our website (<code>r3group.co.in</code>),
              advisory consultations, and advertising lead forms on platforms including Facebook
              and Instagram.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              2. Information We Collect
            </h2>
            <p className="mb-3">
              When you submit an enquiry, schedule a site visit, list a property, or respond to
              our Lead Ads on Facebook or Instagram, we may collect:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600">
              <li>Full name</li>
              <li>Phone number and WhatsApp contact details</li>
              <li>Email address</li>
              <li>Property preferences, budget, location interest, and enquiry notes</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              3. How We Use Your Information
            </h2>
            <ul className="list-disc pl-6 space-y-1.5 text-gray-600">
              <li>To respond to your property enquiries and schedule private viewings or consultations.</li>
              <li>To share curated property portfolios, pricing, and project updates relevant to your request.</li>
              <li>To maintain internal advisory records and improve our client service experience.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              4. Data Confidentiality &amp; Sharing
            </h2>
            <p>
              We do not sell, rent, or trade your personal information to third parties. Your
              details are accessed only by authorized R3 Group advisory personnel and, where
              explicitly required to fulfill your property request, relevant developer or
              transaction partners under confidentiality obligations.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-charcoal mb-3">
              5. Data Retention &amp; Deletion Requests
            </h2>
            <p>
              We retain your enquiry details only for as long as necessary to provide advisory
              services or comply with applicable legal requirements. You may request access to,
              correction of, or deletion of your personal data at any time by contacting us at{' '}
              <a
                href="mailto:Info@r3group.co.in"
                className="text-gold font-medium hover:underline"
              >
                Info@r3group.co.in
              </a>
              .
            </p>
          </section>

          <section className="pt-4 border-t border-gray-100">
            <h2 className="font-serif text-2xl text-charcoal mb-4">6. Contact Us</h2>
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
