import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  PAYMENT_METHODS,
  STYLIST_LIST,
  type CartItem,
  type PaymentMethod,
  type SalonSettings,
  type ServiceItem,
} from '../types/salon';
import {
  calculateBillFromSubtotal,
  formatPKR,
  getPKTDate,
  isoInputToPKT,
  pktToIsoInput,
} from '../utils/formatters';
import { ServiceVisual } from './ServiceVisual';

interface BookingDrawerProps {
  open: boolean;
  cart: CartItem[];
  services: ServiceItem[];
  settings: SalonSettings;
  onClose: () => void;
  onUpdateQty: (serviceId: string, nextQty: number) => void;
  onRemoveItem: (serviceId: string) => void;
  onClearCart: () => void;
  onCheckout: (meta: {
    clientName: string;
    phone: string;
    stylist: string;
    date: string;
    paymentMethod: PaymentMethod;
  }) => void;
}

export function BookingDrawer({
  open,
  cart,
  services,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: BookingDrawerProps) {
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [stylist, setStylist] = useState(STYLIST_LIST[0]);
  const [isoDate, setIsoDate] = useState(pktToIsoInput(getPKTDate(0)));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rawSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const bill = calculateBillFromSubtotal(
    rawSubtotal,
    settings.discountThreshold,
    settings.discountRate
  );
  const discountPercent = Math.round(settings.discountRate * 100);

  const getAvailableStock = (serviceId: string) => {
    const match = services.find((s) => s.id === serviceId);
    return match ? match.stock : 99;
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    for (const item of cart) {
      const available = getAvailableStock(item.serviceId);
      if (item.quantity > available) {
        setValidationError(
          `Only ${available} slot(s)/unit(s) left for ${item.title}. Please adjust quantity.`
        );
        return;
      }
    }

    setValidationError('');
    onCheckout({
      clientName: clientName.trim(),
      phone: phone.trim(),
      stylist,
      date: isoInputToPKT(isoDate),
      paymentMethod,
    });
    setClientName('');
    setPhone('');
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Booking and cart drawer">
      <div
        className="absolute inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="animate-drawer-in relative flex h-full w-full max-w-md flex-col bg-[#FAF9F6] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E0D8] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#8C7A6B]" />
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Booking &amp; Bag
            </h2>
            <span className="text-xs text-[#6E6257] tabular-nums">
              {cart.reduce((sum, i) => sum + i.quantity, 0)} selected
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking drawer"
            className="rounded-lg p-1.5 text-[#6E6257] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="mb-4 rounded-full bg-[#EFEAE4] p-5 text-[#8C7A6B]">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h3 className="font-display text-xl font-medium text-[#1E1E1E]">
              Your booking bag is empty
            </h3>
            <p className="mt-2 max-w-xs text-sm text-[#6E6257]">
              Browse our signature hair, bridal, skincare, nail, and spa rituals to add services or retail essentials.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg bg-[#1E1E1E] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors cursor-pointer"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Itemized List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E6257]">Selected items</span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-medium text-[#8C7A6B] hover:text-red-700 transition-colors cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>

                {cart.map((item) => {
                  const maxStock = getAvailableStock(item.serviceId);
                  return (
                    <div
                      key={item.serviceId}
                      className="flex gap-3 rounded-xl border border-[#E6E0D8] bg-white p-3"
                    >
                      <ServiceVisual
                        item={{
                          title: item.title,
                          category: item.category,
                          imageUrl: item.imageUrl,
                          type: item.type,
                          visualTone: 'travertine',
                        }}
                        className="h-18 w-18 shrink-0 rounded-lg"
                      />
                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1E1E1E]">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#6E6257]">
                              {item.category} · {item.durationOrSize}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.serviceId)}
                            aria-label={`Remove ${item.title}`}
                            className="text-[#9C9288] hover:text-red-700 p-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-lg border border-[#E6E0D8] bg-[#FAF9F6]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.serviceId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="px-2 py-1 text-[#1E1E1E] hover:bg-[#EFEAE4] rounded-l-lg cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= maxStock}
                              onClick={() => onUpdateQty(item.serviceId, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="px-2 py-1 text-[#1E1E1E] hover:bg-[#EFEAE4] rounded-r-lg disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold text-[#1E1E1E] tabular-nums">
                            {formatPKR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Client & Visit Details */}
              <div className="space-y-3 border-t border-[#E6E0D8] pt-4">
                <h3 className="text-sm font-semibold text-[#1E1E1E]">Appointment details</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer-client-name" className="block text-xs text-[#6E6257] mb-1">
                      Client name
                    </label>
                    <input
                      id="drawer-client-name"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g., Ayesha Khan"
                      className="w-full rounded-lg border border-[#E6E0D8] bg-white px-3 py-2 text-sm focus:border-[#9E825E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="drawer-client-phone" className="block text-xs text-[#6E6257] mb-1">
                      Phone (optional)
                    </label>
                    <input
                      id="drawer-client-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300-XXXXXXX"
                      className="w-full rounded-lg border border-[#E6E0D8] bg-white px-3 py-2 text-sm focus:border-[#9E825E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="drawer-stylist" className="block text-xs text-[#6E6257] mb-1">
                      Preferred stylist
                    </label>
                    <select
                      id="drawer-stylist"
                      value={stylist}
                      onChange={(e) => setStylist(e.target.value)}
                      className="w-full rounded-lg border border-[#E6E0D8] bg-white px-3 py-2 text-sm focus:border-[#9E825E] focus:outline-none"
                    >
                      {STYLIST_LIST.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="drawer-date" className="block text-xs text-[#6E6257] mb-1">
                      Date (PKT)
                    </label>
                    <input
                      id="drawer-date"
                      type="date"
                      value={isoDate}
                      onChange={(e) => setIsoDate(e.target.value)}
                      className="w-full rounded-lg border border-[#E6E0D8] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#9E825E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer-payment" className="block text-xs text-[#6E6257] mb-1">
                    Payment method
                  </label>
                  <select
                    id="drawer-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-[#E6E0D8] bg-white px-3 py-2 text-sm focus:border-[#9E825E] focus:outline-none"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {validationError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {validationError}
                </p>
              )}
            </div>

            {/* Footer Totals & Submit */}
            <div className="border-t border-[#E6E0D8] bg-white px-5 py-4 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5C5752]">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium">{formatPKR(bill.subtotal)}</span>
                </div>

                {bill.discountApplied ? (
                  <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 border border-emerald-200">
                    <span>
                      {discountPercent}% Discount Applied: -{formatPKR(bill.discount)}
                    </span>
                    <span className="tabular-nums">Saved</span>
                  </div>
                ) : (
                  <p className="text-xs text-[#8C7A6B]">
                    Add {formatPKR(Math.max(1, settings.discountThreshold - bill.subtotal + 1))} more for an automatic {discountPercent}% discount.
                  </p>
                )}

                <div className="flex justify-between border-t border-[#EFEAE4] pt-2 text-base font-semibold text-[#1E1E1E]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPKR(bill.total)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#1E1E1E] py-3 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors cursor-pointer"
              >
                Confirm Booking &amp; Generate Receipt
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
