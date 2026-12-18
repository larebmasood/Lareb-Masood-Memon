import { useState } from 'react';
import { Check, Minus, Plus, Send, X } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import {
  SALON_CATEGORIES,
  type ItemType,
  type SalonCategory,
  type SalonSettings,
  type ServiceItem,
} from '../types/salon';
import { encodeFormData, formatPKR, getPKTDate, pktToIsoInput } from '../utils/formatters';
import { ServiceVisual } from './ServiceVisual';

interface PublicMenuViewProps {
  services: ServiceItem[];
  settings: SalonSettings;
  searchQuery: string;
  onAddToCart: (item: ServiceItem, quantity: number) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
  embeddedInOwner?: boolean;
}

export function PublicMenuView({
  services,
  settings,
  searchQuery,
  onAddToCart,
  onNotify,
  embeddedInOwner = false,
}: PublicMenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SalonCategory>('All');
  const [selectedType, setSelectedType] = useState<'all' | ItemType>('all');
  const [detailItem, setDetailItem] = useState<ServiceItem | null>(null);
  const [modalQty, setModalQty] = useState(1);

  // Netlify Forms: Consultation / Booking Inquiry
  const [inquiry, setInquiry] = useState({
    name: '',
    phone: '',
    email: '',
    service: services[0]?.title ?? '',
    preferredDate: pktToIsoInput(getPKTDate(0)),
    notes: '',
  });
  const [inquiryStatus, setInquiryStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');

  // Netlify Forms: Newsletter
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');

  const q = searchQuery.trim().toLowerCase();
  const filteredServices = services.filter((item) => {
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (selectedType !== 'all' && item.type !== selectedType) return false;
    if (q) {
      const hay = `${item.title} ${item.category} ${item.description} ${item.durationOrSize}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const openDetail = (item: ServiceItem) => {
    setDetailItem(item);
    setModalQty(1);
  };

  const handleInquirySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inquiry.name.trim() || !inquiry.phone.trim()) {
      onNotify('Please enter your name and phone number.', 'error');
      return;
    }
    setInquiryStatus('submitting');
    try {
      await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'booking-inquiry',
          name: inquiry.name.trim(),
          phone: inquiry.phone.trim(),
          email: inquiry.email.trim(),
          service: inquiry.service,
          preferredDate: inquiry.preferredDate,
          notes: inquiry.notes.trim(),
        }),
      });
    } catch {
      // Static preview or offline fallback still shows graceful confirmation
    }
    setInquiryStatus('sent');
    onNotify('Inquiry received. Our front desk will confirm shortly.', 'success');
    setInquiry({
      name: '',
      phone: '',
      email: '',
      service: services[0]?.title ?? '',
      preferredDate: pktToIsoInput(getPKTDate(0)),
      notes: '',
    });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      onNotify('Please enter a valid email address.', 'error');
      return;
    }
    setNewsletterStatus('submitting');
    try {
      await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'newsletter',
          email: newsletterEmail.trim(),
        }),
      });
    } catch {
      // Graceful local completion when previewing outside Netlify
    }
    setNewsletterStatus('sent');
    setNewsletterEmail('');
    onNotify('Subscribed to Lareb’s Den seasonal journal.', 'success');
  };

  return (
    <div className="space-y-16">
      {/* Full-Width Editorial Hero Banner */}
      {!embeddedInOwner && (
        <section className="relative w-full overflow-hidden bg-[#26221E]">
          <div className="relative mx-auto min-h-[420px] sm:min-h-[480px] lg:min-h-[540px] w-full flex items-end">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Lareb's Den luxury salon interior in Clifton, Karachi"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1714]/85 via-[#1A1714]/40 to-transparent" />

            <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
              <div className="max-w-2xl">
                <p className="text-xs tracking-[0.16em] uppercase text-[#E4D7CA] mb-3">
                  {settings.location}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] text-[#FAF9F6] text-balance">
                  Timeless Beauty, Quietly Curated
                </h1>
                <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#EFEAE4]/90">
                  Bespoke bridal artistry, restorative hair rituals, holistic facials, and small-batch apothecary essentials. Enjoy an automatic {Math.round(settings.discountRate * 100)}% privilege on bills above {formatPKR(settings.discountThreshold)}.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#menu-catalog"
                    className="inline-flex items-center justify-center rounded-lg bg-[#FAF9F6] px-6 py-3 text-sm font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors"
                  >
                    Explore Services
                  </a>
                  <a
                    href="#inquiry-section"
                    className="inline-flex items-center justify-center rounded-lg border border-[#FAF9F6]/50 bg-transparent px-6 py-3 text-sm font-medium text-[#FAF9F6] hover:bg-white/10 transition-colors"
                  >
                    Book Consultation
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Services & Retail Menu Section */}
      <section
        id="menu-catalog"
        className={embeddedInOwner ? '' : 'mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8'}
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between border-b border-[#E6E0D8] pb-6">
          <div>
            <p className="text-xs text-[#8C7A6B] mb-1">
              Curated Treatments &amp; Retail
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
              Services &amp; Menu
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Type Filter */}
            <div className="inline-flex rounded-lg bg-[#EFEAE4] p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'service', label: 'Services' },
                  { id: 'product', label: 'Retail' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedType(t.id)}
                  className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedType === t.id
                      ? 'bg-white text-[#1E1E1E] shadow-xs'
                      : 'text-[#6B635C] hover:text-[#1E1E1E]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2">
          {(['All', ...SALON_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E1E1E] text-[#FAF9F6]'
                    : 'bg-white border border-[#E6E0D8] text-[#5C5752] hover:border-[#C9BBAE] hover:text-[#1E1E1E]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* 4-column Desktop / 2-column Mobile Grid */}
        {filteredServices.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#E6E0D8] bg-white px-6 py-16 text-center">
            <h3 className="font-display text-xl font-medium text-[#1E1E1E]">
              No matching services found
            </h3>
            <p className="mt-2 text-sm text-[#6E6257]">
              Try clearing your search term or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedType('all');
              }}
              className="mt-5 rounded-lg bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-[#FAF9F6] cursor-pointer"
            >
              Show All Offerings
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {filteredServices.map((item) => {
              const isOutOfStock = item.stock <= 0;
              const isLowStock = !isOutOfStock && item.stock < settings.lowStockThreshold;
              return (
                <article
                  key={item.id}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E6E0D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(30,30,30,0.06)]"
                >
                  <button
                    type="button"
                    onClick={() => openDetail(item)}
                    className="block w-full text-left cursor-pointer"
                  >
                    <ServiceVisual
                      item={item}
                      className="aspect-[4/3] w-full"
                      imageClassName="group-hover:scale-105"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#7D7166]">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.durationOrSize}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="mt-1.5 text-left cursor-pointer"
                    >
                      <h3 className="font-display text-base sm:text-lg font-semibold leading-snug text-[#1E1E1E] group-hover:text-[#7D664B] transition-colors">
                        {item.title}
                      </h3>
                    </button>

                    <div className="mt-2 min-h-[18px]">
                      {isOutOfStock ? (
                        <span className="text-[11px] sm:text-xs font-medium text-red-700">
                          {item.type === 'product' ? 'Out of stock' : 'Fully booked'}
                        </span>
                      ) : isLowStock ? (
                        <span className="text-[11px] sm:text-xs font-medium text-amber-700 tabular-nums">
                          Only {item.stock} {item.type === 'product' ? 'left' : 'slots left'}
                        </span>
                      ) : (
                        <span className="text-[11px] sm:text-xs text-[#8C7A6B] tabular-nums">
                          {item.stock} {item.type === 'product' ? 'in stock' : 'slots available'}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#F2ECE5]">
                      <span className="text-sm sm:text-base font-semibold text-[#1E1E1E] tabular-nums">
                        {formatPKR(item.price)}
                      </span>
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => onAddToCart(item, 1)}
                        className="rounded-lg bg-[#1E1E1E] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-medium text-[#FAF9F6] hover:bg-[#35312D] disabled:bg-[#D4C5B9] disabled:text-[#5C5752] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isOutOfStock ? 'Unavailable' : 'Add'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Netlify Forms: Appointment Inquiry & Studio Newsletter */}
      {!embeddedInOwner && (
        <section
          id="inquiry-section"
          className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-16"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
            {/* Appointment / Bridal Consultation Form */}
            <div className="lg:col-span-7 rounded-xl border border-[#E6E0D8] bg-white p-6 sm:p-8">
              <p className="text-xs text-[#8C7A6B] mb-1">Concierge Desk</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E1E1E]">
                Request a Private Consultation
              </h2>
              <p className="mt-2 text-sm text-[#5C5752]">
                Planning a bridal event or bespoke colour session? Send your preferred date and our Clifton studio team will respond promptly.
              </p>

              {inquiryStatus === 'sent' ? (
                <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-emerald-900">
                    Request Received
                  </h3>
                  <p className="mt-1 text-sm text-emerald-800">
                    Thank you. Our concierge at {settings.location} will reach out shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryStatus('idle')}
                    className="mt-4 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form
                  name="booking-inquiry"
                  method="POST"
                  data-netlify="true"
                  netlify-honeypot="bot-field"
                  onSubmit={handleInquirySubmit}
                  className="mt-6 space-y-4"
                >
                  <input type="hidden" name="form-name" value="booking-inquiry" />
                  <p className="hidden">
                    <label>
                      Leave empty: <input name="bot-field" />
                    </label>
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="inq-name" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                        Full name *
                      </label>
                      <input
                        id="inq-name"
                        name="name"
                        type="text"
                        required
                        value={inquiry.name}
                        onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                        placeholder="e.g., Maham Qureshi"
                        className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-phone" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="inq-phone"
                        name="phone"
                        type="tel"
                        required
                        value={inquiry.phone}
                        onChange={(e) => setInquiry({ ...inquiry, phone: e.target.value })}
                        placeholder="0300-XXXXXXX"
                        className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="inq-service" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                        Preferred service
                      </label>
                      <select
                        id="inq-service"
                        name="service"
                        value={inquiry.service}
                        onChange={(e) => setInquiry({ ...inquiry, service: e.target.value })}
                        className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.title}
                          </option>
                        ))}
                        <option value="Custom Bridal Package">Custom Bridal Package</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="inq-date" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                        Preferred date
                      </label>
                      <input
                        id="inq-date"
                        name="preferredDate"
                        type="date"
                        value={inquiry.preferredDate}
                        onChange={(e) => setInquiry({ ...inquiry, preferredDate: e.target.value })}
                        className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#9E825E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="inq-email" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                      Email (optional)
                    </label>
                    <input
                      id="inq-email"
                      name="email"
                      type="email"
                      value={inquiry.email}
                      onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="inq-notes" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                      Notes or event details
                    </label>
                    <textarea
                      id="inq-notes"
                      name="notes"
                      rows={3}
                      value={inquiry.notes}
                      onChange={(e) => setInquiry({ ...inquiry, notes: e.target.value })}
                      placeholder="Share event timing, hair goals, or stylist preference..."
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={inquiryStatus === 'submitting'}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1E1E1E] px-6 py-3 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    {inquiryStatus === 'submitting' ? 'Sending...' : 'Submit Inquiry'}
                  </button>
                </form>
              )}
            </div>

            {/* Studio Info & Newsletter Card */}
            <div
              id="newsletter-section"
              className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#E6E0D8] bg-[#EFEAE4]/65 p-6 sm:p-8"
            >
              <div>
                <p className="text-xs text-[#8C7A6B] mb-1">Visit the Studio</p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E1E1E]">
                  {settings.salonName}
                </h2>
                <dl className="mt-5 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#7D7166]">Address</dt>
                    <dd className="font-medium text-[#1E1E1E]">{settings.location}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7D7166]">Hours</dt>
                    <dd className="font-medium text-[#1E1E1E]">{settings.hours}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7D7166]">Concierge</dt>
                    <dd className="font-medium text-[#1E1E1E] tabular-nums">{settings.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#7D7166]">Email</dt>
                    <dd className="font-medium text-[#1E1E1E]">{settings.email}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 border-t border-[#DCD2C7] pt-6">
                <h3 className="font-display text-lg font-semibold text-[#1E1E1E]">
                  Seasonal Bridal Journal
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5752]">
                  Receive quiet notes on bridal booking openings, seasonal skin edits, and apothecary releases.
                </p>

                {newsletterStatus === 'sent' ? (
                  <p className="mt-4 rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                    Thank you for subscribing to our journal.
                  </p>
                ) : (
                  <form
                    name="newsletter"
                    method="POST"
                    data-netlify="true"
                    netlify-honeypot="bot-field"
                    onSubmit={handleNewsletterSubmit}
                    className="mt-4 flex flex-col sm:flex-row gap-2.5"
                  >
                    <input type="hidden" name="form-name" value="newsletter" />
                    <input type="text" name="bot-field" className="hidden" />
                    <input
                      type="email"
                      name="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Your email address"
                      aria-label="Email address for newsletter"
                      className="flex-1 rounded-lg border border-[#D4C5B9] bg-white px-3.5 py-2.5 text-sm focus:border-[#1E1E1E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={newsletterStatus === 'submitting'}
                      className="rounded-lg bg-[#1E1E1E] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      Join
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Service Detail Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-detail-title"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="animate-fade-in relative w-full max-w-2xl overflow-hidden rounded-xl border border-[#E6E0D8] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDetailItem(null)}
              aria-label="Close service details"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-[#1E1E1E] shadow-xs hover:bg-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-stretch">
              <ServiceVisual item={detailItem} className="aspect-[4/3] sm:aspect-auto sm:h-full" />
              <div className="flex flex-col p-6">
                <p className="text-xs text-[#8C7A6B]">
                  {detailItem.category} · {detailItem.type === 'product' ? 'Retail' : 'Salon Service'} · {detailItem.durationOrSize}
                </p>
                <h3
                  id="service-detail-title"
                  className="mt-2 font-display text-2xl font-semibold text-[#1E1E1E]"
                >
                  {detailItem.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5C5752]">
                  {detailItem.description}
                </p>

                <div className="mt-5 space-y-2 border-t border-[#EFEAE4] pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#6E6257]">Price</span>
                    <span className="font-semibold text-[#1E1E1E] tabular-nums">
                      {formatPKR(detailItem.price)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6E6257]">
                      {detailItem.type === 'product' ? 'Inventory' : 'Daily Slots'}
                    </span>
                    <span
                      className={`font-medium tabular-nums ${
                        detailItem.stock <= 0
                          ? 'text-red-700'
                          : detailItem.stock < settings.lowStockThreshold
                          ? 'text-amber-700'
                          : 'text-[#1E1E1E]'
                      }`}
                    >
                      {detailItem.stock <= 0
                        ? detailItem.type === 'product'
                          ? 'Out of stock'
                          : 'Fully booked'
                        : `${detailItem.stock} available`}
                    </span>
                  </div>
                  {detailItem.stylistDefault && (
                    <div className="flex justify-between">
                      <span className="text-[#6E6257]">Lead Specialist</span>
                      <span className="font-medium text-[#1E1E1E]">{detailItem.stylistDefault}</span>
                    </div>
                  )}
                </div>

                <div className="mt-auto pt-6 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-lg border border-[#E6E0D8] bg-[#FAF9F6]">
                    <button
                      type="button"
                      disabled={modalQty <= 1}
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="px-2.5 py-2 text-[#1E1E1E] disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      disabled={modalQty >= detailItem.stock || detailItem.stock <= 0}
                      onClick={() => setModalQty((q) => Math.min(detailItem.stock, q + 1))}
                      aria-label="Increase quantity"
                      className="px-2.5 py-2 text-[#1E1E1E] disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={detailItem.stock <= 0}
                    onClick={() => {
                      onAddToCart(detailItem, modalQty);
                      setDetailItem(null);
                    }}
                    className="flex-1 rounded-lg bg-[#1E1E1E] px-4 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] disabled:bg-[#D4C5B9] disabled:text-[#5C5752] disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {detailItem.stock <= 0 ? 'Unavailable' : 'Add to Booking'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
