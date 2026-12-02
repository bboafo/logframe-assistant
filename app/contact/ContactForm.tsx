"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Clock, Send, CheckCircle2, ArrowLeft, MessageSquare, AlertCircle } from "lucide-react";

export default function ContactForm({ contactEmail }: { contactEmail: string }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "General Inquiry",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to send message. Please try again.");
      }

      setSubmitted(true);
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMessage(error.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full space-y-8">
        
        {/* Navigation Link */}
        <Link
          href="/dashboard"
          className="text-slate-500 hover:text-slate-900 inline-flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <ArrowLeft size={16} /> Return to Northspark
        </Link>

        {/* Header */}
        <div>
          <span className="text-blue-600 font-semibold text-sm tracking-wide uppercase">
            Support & Inquiries
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
            Get in touch with us
          </h1>
          <p className="text-slate-600 mt-2 max-w-2xl text-base">
            Have questions about logframe generation, technical support, or partnership inquiries? Send a message and our team will get back to you.
          </p>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Contact Details Panel */}
          <div className="bg-slate-900 text-white rounded-2xl p-8 flex flex-col justify-between shadow-sm space-y-8">
            <div className="space-y-6">
              <h2 className="text-xl font-bold">Contact Information</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Reach out directly via email or submit the form. We review all incoming technical and organizational inquiries promptly.
              </p>

              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-slate-800 rounded-lg text-blue-400">
                    <Mail size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Direct Recipient</p>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-sm font-medium text-slate-200 hover:text-white transition-colors"
                    >
                      {contactEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-slate-800 rounded-lg text-emerald-400">
                    <Clock size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Response Time</p>
                    <p className="text-sm font-medium text-slate-200">Within 2–8 hours</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-slate-800 rounded-lg text-purple-400">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Live System</p>
                    <p className="text-sm font-medium text-slate-200">northspark.org</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-800/60 p-4 border border-slate-800 text-xs text-slate-400">
              For account credential issues, use the self-service reset available in account settings.
            </div>
          </div>

          {/* Form Panel */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            {submitted ? (
              <div className="py-16 text-center space-y-4">
                <div className="inline-flex p-3 bg-emerald-50 rounded-full text-emerald-600 mb-2">
                  <CheckCircle2 size={36} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Message Received</h3>
                <p className="text-slate-600 max-w-md mx-auto text-sm">
                  Thank you for reaching out. Your inquiry has been routed to our team at {contactEmail}, and we will follow up with you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({ name: "", email: "", subject: "General Inquiry", message: "" });
                  }}
                  className="mt-4 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {errorMessage && (
                  <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2" htmlFor="name">
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2" htmlFor="email">
                      Work Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      placeholder="jane@organization.org"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2" htmlFor="subject">
                    Subject / Category
                  </label>
                  <select
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none transition-all"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Logframe Engine Support">Logframe Generation / AI Engine Support</option>
                    <option value="Billing & Plans">Billing & Subscription Plans</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Partnership">Partnership & Organizational Access</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2" htmlFor="message">
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    placeholder="Describe your inquiry or the issue you are encountering..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none transition-all resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    "Sending message..."
                  ) : (
                    <>
                      <Send size={16} /> Send Message
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}