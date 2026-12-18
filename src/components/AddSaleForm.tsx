import { useMemo, useState } from 'react';
import { Check, Printer } from 'lucide-react';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  SALON_CATEGORIES,
  STYLIST_LIST,
  type OrderStatus,
  type PaymentMethod,
  type SaleRecord,
  type SalonCategory,
  type SalonSettings,
  type ServiceItem,
} from '../types/salon';
import {
  calculateBill,
  formatPKR,
  getPKTDate,
  isoInputToPKT,
  pktToIsoInput,
} from '../utils/formatters';

interface AddSaleFormProps {
  services: ServiceItem[];
  settings: SalonSettings;
  onLogSale: (
    payload: Omit<SaleRecord, 'id' | 'createdAt' | 'subtotal' | 'discount' | 'total'>
  ) => SaleRecord;
  onViewReceipt: (sale: SaleRecord) => void;
}

export function AddSaleForm({
  services,
  settings,
  onLogSale,
  onViewReceipt,
}: AddSaleFormProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<SalonCategory>('Hair');
  const [stylist, setStylist] = useState(STYLIST_LIST[0]);
  const [quantityInput, setQuantityInput] = useState('1');
  const [unitPriceInput, setUnitPriceInput] = useState('');
  const [isoDate, setIsoDate] = useState(pktToIsoInput(getPKTDate(0)));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [status, setStatus] = useState<OrderStatus>('Completed');
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [lastLoggedSale, setLastLoggedSale] = useState<SaleRecord | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const handleSelectCatalogItem = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setLastLoggedSale(null);
    if (!serviceId) return;
    const found = services.find((s) => s.id === serviceId);
    if (found) {
      setItemName(found.title);
      setCategory(found.category);
      setUnitPriceInput(String(found.price));
      if (found.stylistDefault && STYLIST_LIST.includes(found.stylistDefault)) {
        setStylist(found.stylistDefault);
      }
      setTouched((prev) => ({ ...prev, itemName: true, unitPrice: true }));
    }
  };

  // Strict real-time validation
  const trimmedName = itemName.trim();
  const parsedQty = quantityInput.trim() === '' ? NaN : Number(quantityInput);
  const parsedPrice = unitPriceInput.trim() === '' ? NaN : Number(unitPriceInput);

  const errors = {
    itemName: !trimmedName ? 'Service or product name is required.' : '',
    quantity:
      quantityInput.trim() === ''
        ? 'Quantity is required.'
        : !Number.isFinite(parsedQty) || parsedQty <= 0
        ? 'Quantity must be strictly greater than 0.'
        : !Number.isInteger(parsedQty)
        ? 'Quantity must be a whole number.'
        : selectedService && selectedService.stock <= 0
        ? 'This item is currently out of stock / fully booked.'
        : selectedService && parsedQty > selectedService.stock
        ? `Only ${selectedService.stock} slot(s)/unit(s) available.`
        : '',
    unitPrice:
      unitPriceInput.trim() === ''
        ? 'Unit price is required.'
        : !Number.isFinite(parsedPrice) || parsedPrice <= 0
        ? 'Unit price must be strictly greater than Rs. 0.'
        : '',
    date: !isoDate ? 'Date is required.' : '',
  };

  const isFormValid =
    !errors.itemName && !errors.quantity && !errors.unitPrice && !errors.date;

  const bill = calculateBill(
    quantityInput,
    unitPriceInput,
    settings.discountThreshold,
    settings.discountRate
  );
  const discountPercent = Math.round(settings.discountRate * 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ itemName: true, quantity: true, unitPrice: true, date: true });
    if (!isFormValid) return;

    const saved = onLogSale({
      itemName: trimmedName,
      category,
      stylist,
      quantity: Math.round(parsedQty),
      unitPrice: Math.round(parsedPrice),
      date: isoInputToPKT(isoDate),
      paymentMethod,
      status,
      clientName: clientName.trim() || undefined,
      phone: phone.trim() || undefined,
      serviceId: selectedServiceId || undefined,
      notes: notes.trim() || undefined,
    });

    setLastLoggedSale(saved);
    setSelectedServiceId('');
    setItemName('');
    setQuantityInput('1');
    setUnitPriceInput('');
    setClientName('');
    setPhone('');
    setNotes('');
    setTouched({});
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="border-b border-[#E6E0D8] pb-5">
        <p className="text-xs text-[#8C7A6B] mb-1">Front Desk Entry</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
          Add Sale &amp; Log Visit
        </h1>
        <p className="mt-1.5 text-sm text-[#5C5752]">
          Record walk-in services or retail purchases. Bills over {formatPKR(settings.discountThreshold)} automatically receive a {discountPercent}% discount.
        </p>
      </div>

      {lastLoggedSale && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Receipt {lastLoggedSale.id} logged — {formatPKR(lastLoggedSale.total)}
              </p>
              <p className="text-xs text-emerald-800">
                {lastLoggedSale.itemName} · {lastLoggedSale.stylist} · {lastLoggedSale.date}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onViewReceipt(lastLoggedSale)}
            className="inline-flex items-center gap-2 self-start sm:self-center rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 rounded-xl border border-[#E6E0D8] bg-white p-5 sm:p-7 space-y-5"
        >
          {/* Optional Menu Quick-Pick */}
          <div>
            <label htmlFor="sale-catalog-pick" className="block text-xs font-medium text-[#5C5752] mb-1.5">
              Quick-fill from Services &amp; Menu (optional)
            </label>
            <select
              id="sale-catalog-pick"
              value={selectedServiceId}
              onChange={(e) => handleSelectCatalogItem(e.target.value)}
              className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
            >
              <option value="">Custom entry / Select from menu...</option>
              {services.map((s) => (
                <option key={s.id} value={s.id} disabled={s.stock <= 0}>
                  {s.title} — {formatPKR(s.price)} ({s.stock <= 0 ? 'Out of stock' : `${s.stock} left`})
                </option>
              ))}
            </select>
            {selectedService && selectedService.stock < settings.lowStockThreshold && (
              <p className="mt-1.5 text-xs font-medium text-amber-700 tabular-nums">
                Low availability warning: {selectedService.stock}{' '}
                {selectedService.type === 'product' ? 'unit(s)' : 'slot(s)'} remaining.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="sale-item-name" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Service / Product Name *
              </label>
              <input
                id="sale-item-name"
                type="text"
                value={itemName}
                onBlur={() => setTouched((p) => ({ ...p, itemName: true }))}
                onChange={(e) => {
                  setItemName(e.target.value);
                  if (selectedServiceId && selectedService && e.target.value !== selectedService.title) {
                    setSelectedServiceId('');
                  }
                }}
                placeholder="e.g., Silk Keratin Gloss Ritual"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none ${
                  touched.itemName && errors.itemName
                    ? 'border-red-400 bg-red-50/40'
                    : 'border-[#E6E0D8] bg-[#FAF9F6] focus:border-[#9E825E] focus:bg-white'
                }`}
              />
              {touched.itemName && errors.itemName && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.itemName}</p>
              )}
            </div>

            <div>
              <label htmlFor="sale-category" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Category *
              </label>
              <select
                id="sale-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SalonCategory)}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              >
                {SALON_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sale-stylist" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Stylist Name *
              </label>
              <select
                id="sale-stylist"
                value={stylist}
                onChange={(e) => setStylist(e.target.value)}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              >
                {STYLIST_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sale-quantity" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Quantity *
              </label>
              <input
                id="sale-quantity"
                type="number"
                min={1}
                step={1}
                value={quantityInput}
                onBlur={() => setTouched((p) => ({ ...p, quantity: true }))}
                onChange={(e) => {
                  setQuantityInput(e.target.value);
                  setTouched((p) => ({ ...p, quantity: true }));
                }}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm tabular-nums focus:outline-none ${
                  touched.quantity && errors.quantity
                    ? 'border-red-400 bg-red-50/40'
                    : 'border-[#E6E0D8] bg-[#FAF9F6] focus:border-[#9E825E] focus:bg-white'
                }`}
              />
              {touched.quantity && errors.quantity && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.quantity}</p>
              )}
            </div>

            <div>
              <label htmlFor="sale-unit-price" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Unit Price (Rs.) *
              </label>
              <input
                id="sale-unit-price"
                type="number"
                min={1}
                step={1}
                value={unitPriceInput}
                onBlur={() => setTouched((p) => ({ ...p, unitPrice: true }))}
                onChange={(e) => {
                  setUnitPriceInput(e.target.value);
                  setTouched((p) => ({ ...p, unitPrice: true }));
                }}
                placeholder="e.g., 4500"
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm tabular-nums focus:outline-none ${
                  touched.unitPrice && errors.unitPrice
                    ? 'border-red-400 bg-red-50/40'
                    : 'border-[#E6E0D8] bg-[#FAF9F6] focus:border-[#9E825E] focus:bg-white'
                }`}
              />
              {touched.unitPrice && errors.unitPrice && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.unitPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="sale-date" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Date (PKT) *
              </label>
              <input
                id="sale-date"
                type="date"
                value={isoDate}
                onChange={(e) => setIsoDate(e.target.value)}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#9E825E] focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#8C7A6B]">Stored as {isoInputToPKT(isoDate)}</p>
            </div>

            <div>
              <label htmlFor="sale-payment" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Payment Method *
              </label>
              <select
                id="sale-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sale-status" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Visit Status
              </label>
              <select
                id="sale-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sale-client-name" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Client Name (optional)
              </label>
              <input
                id="sale-client-name"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Walk-in Client"
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sale-client-phone" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Client Phone (optional)
              </label>
              <input
                id="sale-client-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-XXXXXXX"
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sale-notes" className="block text-xs font-medium text-[#5C5752] mb-1.5">
                Service notes (optional)
              </label>
              <input
                id="sale-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tone formula, special requests, or follow-up date..."
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-[#EFEAE4]">
            <button
              type="button"
              onClick={() => {
                setSelectedServiceId('');
                setItemName('');
                setQuantityInput('1');
                setUnitPriceInput('');
                setClientName('');
                setPhone('');
                setNotes('');
                setTouched({});
              }}
              className="rounded-lg border border-[#E6E0D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1E1E1E] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
            >
              Clear Form
            </button>
            <button
              type="submit"
              disabled={!isFormValid}
              className="rounded-lg bg-[#1E1E1E] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] disabled:bg-[#CFC3B8] disabled:text-[#5C5752] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Log Sale &amp; Save Receipt
            </button>
          </div>
        </form>

        {/* Live Automatic Discount Engine Preview */}
        <aside className="lg:col-span-4 rounded-xl border border-[#E6E0D8] bg-white p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
          <div>
            <p className="text-xs text-[#8C7A6B]">Live Billing Preview</p>
            <h2 className="font-display text-2xl font-semibold text-[#1E1E1E]">
              Bill Summary
            </h2>
          </div>

          <div className="space-y-3 border-y border-[#EFEAE4] py-4 text-sm">
            <div className="flex justify-between text-[#5C5752]">
              <span>Item</span>
              <span className="font-medium text-[#1E1E1E] text-right max-w-[60%] truncate">
                {trimmedName || '—'}
              </span>
            </div>
            <div className="flex justify-between text-[#5C5752]">
              <span>Stylist</span>
              <span className="font-medium text-[#1E1E1E]">{stylist}</span>
            </div>
            <div className="flex justify-between text-[#5C5752]">
              <span>Quantity × Unit Price</span>
              <span className="tabular-nums text-[#1E1E1E]">
                {Number.isFinite(parsedQty) && parsedQty > 0 ? Math.round(parsedQty) : 0} ×{' '}
                {formatPKR(Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C5752]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1E1E1E] tabular-nums">
                {formatPKR(bill.subtotal)}
              </span>
            </div>
          </div>

          {/* Automatic Discount Badge */}
          {bill.discountApplied ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {discountPercent}% Discount Applied: -{formatPKR(bill.discount)}
            </div>
          ) : (
            <div className="rounded-lg border border-[#EFEAE4] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#6E6257]">
              Bills exceeding {formatPKR(settings.discountThreshold)} automatically receive {discountPercent}% off.
            </div>
          )}

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm font-medium text-[#5C5752]">Final Total</span>
            <span className="font-display text-3xl font-semibold text-[#1E1E1E] tabular-nums">
              {formatPKR(bill.total)}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-[#8C7A6B]">
            Subtotal, discount, and final total are locked inside this receipt so future menu price changes never alter historical records.
          </p>
        </aside>
      </div>
    </div>
  );
}
