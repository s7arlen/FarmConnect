import type { Metadata } from "next";
import { Mail, Phone, MapPin } from "lucide-react";
import { ContactForm } from "@/components/shared/ContactForm";

export const metadata: Metadata = {
  title: "Contact — FarmConnect",
};

export default function ContactPage() {
  return (
    <div className="w-full">
      <section className="section bg-brand-cream pt-8 sm:pt-12">
        <div className="container-page max-w-5xl">
          <div className="text-center mb-12">
            <h1 className="text-3xl sm:text-5xl font-bold text-brand-text mb-4">Get in Touch</h1>
            <p className="text-brand-muted max-w-xl mx-auto">
              Have a question or want to partner with FarmConnect? We&apos;d love to hear from you.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-white rounded-2xl border border-brand-border p-6 sm:p-8">
              <h2 className="text-xl font-bold text-brand-text mb-6">Send a Message</h2>
              <ContactForm />
            </div>
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-brand-text mb-4">Contact Information</h2>
                <div className="space-y-3">
                  {[
                    { icon: Mail, text: "support@farmconnect.in" },
                    { icon: Phone, text: "Mon–Sat, 8:00 AM – 6:00 PM IST (via Email / Support Form)" },
                    { icon: MapPin, text: "Mangalore, Dakshina Kannada, Karnataka" },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-3 text-brand-muted">
                      <div className="w-9 h-9 rounded-lg bg-brand-light flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-brand-green" />
                      </div>
                      <span className="text-sm">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
