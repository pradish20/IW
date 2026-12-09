import React, { useState } from 'react';
import { Calendar, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { VERIFIED_EVENT_INFO } from '../data/defaultCatalog';
import { submitContactMessage } from '../services/iwService';

export function ContactPage() {
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState('sponsorship');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name,
        organization,
        email,
        inquiryType,
        message,
      });
      setSubmitted(true);
      setName('');
      setOrganization('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-[#12255f]">
              Contact Industry World
            </h1>
            <p className="text-sm sm:text-base text-[#5b6b82] leading-relaxed">
              Reach out to the Industry World organizer team regarding company profile
              verification, event cycle sponsorship commitments, or recruitment participation.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#1565d8] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12255f]">Organizer Email</p>
                <p className="text-[#5b6b82]">{VERIFIED_EVENT_INFO.contact.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
              <Phone className="w-4 h-4 text-[#1565d8] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12255f]">Organizer Telephone</p>
                <p className="text-[#5b6b82] font-mono tabular-nums">
                  {VERIFIED_EVENT_INFO.contact.phonePrimary} ·{' '}
                  {VERIFIED_EVENT_INFO.contact.phoneSecondary}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
              <MapPin className="w-4 h-4 text-[#e8242a] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12255f]">Verified Event Venue</p>
                <p className="text-[#5b6b82]">{VERIFIED_EVENT_INFO.contact.location}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
              <Calendar className="w-4 h-4 text-[#1565d8] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12255f]">Event Schedule</p>
                <p className="text-[#5b6b82]">
                  {VERIFIED_EVENT_INFO.event2027.dateLabel} ·{' '}
                  {VERIFIED_EVENT_INFO.event2027.timeLabel}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {submitted ? (
            <div className="space-y-4 py-6">
              <div className="flex items-center gap-2.5 text-emerald-700">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <h2 className="text-xl font-bold text-[#12255f]">Inquiry received</h2>
              </div>
              <p className="text-sm text-[#5b6b82] leading-relaxed">
                Your message has been saved for the Industry World organizer team.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 text-sm font-medium text-[#12255f] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <h2 className="text-xl font-bold text-[#12255f]">Send a message</h2>

              {error && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 text-red-900 text-sm rounded-md p-3.5"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#1b2a41] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1565d8]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-org" className="block text-sm font-medium text-[#1b2a41] mb-1.5">
                    Company or Organization
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Organization name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1565d8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#1b2a41] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1565d8]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-type" className="block text-sm font-medium text-[#1b2a41] mb-1.5">
                    Topic
                  </label>
                  <select
                    id="contact-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1565d8]"
                  >
                    <option value="sponsorship">Sponsorship &amp; Funding Tiers</option>
                    <option value="verification">Company Profile Verification</option>
                    <option value="job_seeker">Job Seeker &amp; Recruitment Partner</option>
                    <option value="general">General Organizer Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#1b2a41] mb-1.5">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your sponsorship inquiry, event cycle question, or verification request."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1565d8]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#e8242a] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Send Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
