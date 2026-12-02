import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { FaqItem } from '../types';

export function AboutPage() {
  const { settings, navigate } = useStore();
  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#6E6B65]">About DesignSphere</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#141413] text-balance">
            {settings.about_headline || 'Every Design Tells a Story.'}
          </h1>
          <div className="text-base text-[#4A4843] leading-relaxed space-y-4 whitespace-pre-line">
            {settings.about_body ||
              'DesignSphere is an independent global graphic T-shirt studio celebrating original English typography, expressive illustrations, and wearable art.'}
          </div>
          <div className="pt-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="h-12 px-7 bg-[#141413] text-[#FAF9F6] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              Explore the Collection <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 aspect-[16/11] bg-[#EAE6DD] border border-[#E6E2DA] overflow-hidden">
          <img
            src={settings.brand_story_image || '/src/assets/images/brand_story_studio_1796136373220.jpg'}
            alt="DesignSphere studio silkscreen and typography workshop"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="pt-12 border-t border-[#E6E2DA] grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
          <p className="font-mono text-xs text-[#6E6B65]">01</p>
          <h2 className="font-display text-xl font-semibold text-[#141413]">Original Concepts Only</h2>
          <p className="text-sm text-[#4A4843] leading-relaxed">
            Every graphic, phrase, and illustration is drafted in-house or commissioned exclusively from independent visual artists.
          </p>
        </div>
        <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
          <p className="font-mono text-xs text-[#6E6B65]">02</p>
          <h2 className="font-display text-xl font-semibold text-[#141413]">Heavyweight Organic Canvas</h2>
          <p className="text-sm text-[#4A4843] leading-relaxed">
            We cut our tees from 240 GSM combed ring-spun organic cotton with structured collars that keep their silhouette.
          </p>
        </div>
        <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
          <p className="font-mono text-xs text-[#6E6B65]">03</p>
          <h2 className="font-display text-xl font-semibold text-[#141413]">Water-Based Eco Printing</h2>
          <p className="text-sm text-[#4A4843] leading-relaxed">
            Breathable, non-toxic water-based inks absorb cleanly into the cotton fibers for museum-grade detail and longevity.
          </p>
        </div>
      </section>
    </main>
  );
}

export function ContactPage() {
  const { settings, navigate, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website_honeypot: honeypot }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not send message.', 'error');
        return;
      }
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('Message sent to DesignSphere studio.', 'success');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Get in Touch</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">Contact Studio</h1>
            <p className="text-sm text-[#4A4843] mt-2 leading-relaxed">
              Questions about sizing, international shipping, wholesale collaborations, or an existing order? Reach out anytime.
            </p>
          </div>

          <div className="space-y-3 text-sm text-[#4A4843] pt-2">
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#141413]" /> {settings.contact_email || 'studio@designsphere.store'}
            </p>
            {settings.contact_phone && (
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#141413]" /> {settings.contact_phone}
              </p>
            )}
            {settings.contact_address && (
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#141413]" /> {settings.contact_address}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E6E2DA]">
            <button type="button" onClick={() => navigate('/faq')} className="text-xs font-semibold text-[#141413] underline cursor-pointer">
              Browse Frequently Asked Questions
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 bg-white border border-[#E6E2DA] space-y-4">
          {sent && (
            <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs">
              Thank you — your message has been logged for our support team.
            </div>
          )}
          {/* Hidden spam honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4843] mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A4843] mb-1">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-11 px-3.5 border border-[#D5D0C7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A4843] mb-1">Message *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 border border-[#D5D0C7] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="h-11 px-7 bg-[#141413] text-[#FAF9F6] text-xs font-semibold tracking-wide cursor-pointer"
          >
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </main>
  );
}

export function FaqPage() {
  const { settings, navigate } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(settings.faqs_json || '[]');
  } catch {
    faqs = [];
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-10">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">Help Center</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">Frequently Asked Questions</h1>
      </div>

      <div className="divide-y divide-[#E6E2DA] border-t border-b border-[#E6E2DA]">
        {faqs.map((item) => {
          const open = openId === item.id;
          return (
            <div key={item.id} className="py-4">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : item.id)}
                className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-widest text-[#6E6B65]">{item.category}</span>
                  <p className="text-base font-semibold text-[#141413] mt-0.5">{item.question}</p>
                </div>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <p className="pt-3 text-sm text-[#4A4843] leading-relaxed">{item.answer}</p>}
            </div>
          );
        })}
      </div>

      <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#141413]">Still have a question about sizing or an order?</p>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-5 py-2.5 bg-[#141413] text-[#FAF9F6] text-xs font-medium cursor-pointer self-start"
        >
          Contact Support
        </button>
      </div>
    </main>
  );
}

export function PolicyPage({ type }: { type: 'shipping' | 'returns' | 'privacy' | 'terms' }) {
  const { settings } = useStore();
  const map = {
    shipping: { title: 'Shipping Policy', body: settings.shipping_policy },
    returns: { title: 'Return & Refund Policy', body: settings.return_policy },
    privacy: { title: 'Privacy Policy', body: settings.privacy_policy },
    terms: { title: 'Terms of Service', body: settings.terms_of_service },
  };
  const doc = map[type];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[#6E6B65]">DesignSphere Legal &amp; Studio Policies</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">{doc.title}</h1>
      </div>
      <div className="p-8 bg-white border border-[#E6E2DA] text-sm text-[#4A4843] leading-relaxed whitespace-pre-line">
        {doc.body}
      </div>
    </main>
  );
}
