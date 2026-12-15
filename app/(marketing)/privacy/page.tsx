import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | FarmConnect",
  description:
    "Privacy Policy and Data Protection commitment for FarmConnect agricultural marketplace.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="py-8 sm:py-12 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-brand-border shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-green uppercase tracking-wider">
            Legal & Compliance
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight mt-1 mb-2">
            Privacy Policy
          </h1>
          <p className="text-xs text-brand-muted">
            Last Updated: December 2026 • Compliant with Information Technology Act (2000) &amp; Digital Personal Data Protection Act
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-dark">1. Information We Collect</h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            FarmConnect collects personal details required to connect farmers directly with buyers: name, contact email address, optional phone number, farm location or delivery address, order records, and crop harvest data. We do not store payment card credentials or bank PINs.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-dark">2. How Your Data Is Used &amp; Shared</h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            Data is used exclusively to facilitate agricultural discovery, process orders, display proximity on localized farm maps, and verify authentic farmer credentials. We do not sell personal user records or load third-party ad trackers. Infrastructure providers we share strictly necessary data with include Neon PostgreSQL (database hosting), Cloudinary (uploaded farm and produce images), and Google OAuth (when you choose Google Sign-In).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-dark">3. Cookies &amp; Data Retention</h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            We use essential HTTP-only session cookies with HMAC-SHA256 signatures to keep you signed in securely (up to 7 days, invalidated immediately upon logout). Account and order records are retained only as long as your account remains active or as required by applicable tax/commerce regulations, after which they are permanently deleted upon account deletion.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-dark">4. User Rights &amp; Account Deletion</h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            You can inspect, update, or permanently delete your account, listings, and uploaded images at any time directly from your account Settings / Profile page, or by contacting our support desk.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-dark">5. Contact &amp; Grievance Officer</h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            For privacy inquiries, data deletion requests, or security reports, contact us at:{" "}
            <span className="font-semibold text-brand-dark">support@farmconnect.in</span>.
          </p>
        </section>
      </div>
    </div>
  );
}
