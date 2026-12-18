import { useEffect } from 'react';
import { Copy, Printer, X } from 'lucide-react';
import type { SaleRecord, SalonSettings } from '../types/salon';
import { formatPKR } from '../utils/formatters';

interface ReceiptModalProps {
  sale: SaleRecord | null;
  settings: SalonSettings;
  onClose: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function ReceiptModal({ sale, settings, onClose, onNotify }: ReceiptModalProps) {
  useEffect(() => {
    if (!sale) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sale, onClose]);

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = async () => {
    const lines = [
      `${settings.salonName} — Receipt ${sale.id}`,
      `${settings.location}`,
      `Date: ${sale.date} (PKT)`,
      `Client: ${sale.clientName || 'Walk-in Client'}`,
      `Stylist: ${sale.stylist}`,
      `--------------------------------`,
      ...(sale.items && sale.items.length > 0
        ? sale.items.map(
            (i) => `${i.itemName} (x${i.quantity}) — ${formatPKR(i.lineTotal)}`
          )
        : [`${sale.itemName} (x${sale.quantity}) — ${formatPKR(sale.subtotal)}`]),
      `--------------------------------`,
      `Subtotal: ${formatPKR(sale.subtotal)}`,
      ...(sale.discount > 0 ? [`Discount: -${formatPKR(sale.discount)}`] : []),
      `Total Paid (${sale.paymentMethod}): ${formatPKR(sale.total)}`,
      `Status: ${sale.status}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('Receipt copied for WhatsApp / SMS.', 'success');
    } catch {
      onNotify('Unable to copy receipt text.', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt ${sale.id}`}
      onClick={onClose}
    >
      <div
        className="animate-fade-in w-full max-w-md rounded-xl border border-[#E6E0D8] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen-only toolbar */}
        <div className="no-print flex items-center justify-between border-b border-[#EFEAE4] bg-[#FAF9F6] px-5 py-3">
          <span className="text-xs font-medium text-[#6E6257]">
            Printable Salon Receipt
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="rounded-md p-1 text-[#6E6257] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable Area */}
        <div id="printable-receipt" className="p-6 sm:p-8 bg-white text-[#1E1E1E]">
          <div className="text-center border-b border-[#E6E0D8] pb-5">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1E1E1E]">
              {settings.salonName}
            </h2>
            <p className="mt-1 text-xs text-[#7D7166]">{settings.location}</p>
            <p className="mt-0.5 text-xs text-[#7D7166] tabular-nums">{settings.phone}</p>
          </div>

          <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 border-b border-[#EFEAE4] py-4 text-xs">
            <div>
              <span className="block text-[#8C7A6B]">Receipt ID</span>
              <span className="font-semibold text-[#1E1E1E] tabular-nums">{sale.id}</span>
            </div>
            <div className="text-right">
              <span className="block text-[#8C7A6B]">Date (PKT)</span>
              <span className="font-semibold text-[#1E1E1E] tabular-nums">{sale.date}</span>
            </div>
            <div>
              <span className="block text-[#8C7A6B]">Client</span>
              <span className="font-medium text-[#1E1E1E]">
                {sale.clientName || 'Walk-in Client'}
              </span>
              {sale.phone && (
                <span className="block text-[#7D7166] tabular-nums">{sale.phone}</span>
              )}
            </div>
            <div className="text-right">
              <span className="block text-[#8C7A6B]">Stylist</span>
              <span className="font-medium text-[#1E1E1E]">{sale.stylist}</span>
            </div>
            <div>
              <span className="block text-[#8C7A6B]">Payment</span>
              <span className="font-medium text-[#1E1E1E]">{sale.paymentMethod}</span>
            </div>
            <div className="text-right">
              <span className="block text-[#8C7A6B]">Status</span>
              <span className="font-medium text-[#1E1E1E]">{sale.status}</span>
            </div>
          </div>

          {/* Itemized Breakdown */}
          <div className="py-4 border-b border-[#EFEAE4]">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[#8C7A6B] border-b border-[#F2ECE5]">
                  <th className="pb-2 text-left font-medium">Description</th>
                  <th className="pb-2 text-right font-medium">Qty</th>
                  <th className="pb-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7F3EE]">
                {sale.items && sale.items.length > 0 ? (
                  sale.items.map((line, idx) => (
                    <tr key={`${line.itemName}-${idx}`}>
                      <td className="py-2.5 pr-2">
                        <p className="font-medium text-[#1E1E1E]">{line.itemName}</p>
                        <p className="text-[11px] text-[#8C7A6B]">
                          {line.category} · {formatPKR(line.unitPrice)} each
                        </p>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{line.quantity}</td>
                      <td className="py-2.5 text-right font-medium tabular-nums">
                        {formatPKR(line.lineTotal)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-2.5 pr-2">
                      <p className="font-medium text-[#1E1E1E]">{sale.itemName}</p>
                      <p className="text-[11px] text-[#8C7A6B]">
                        {sale.category} · {formatPKR(sale.unitPrice)} each
                      </p>
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{sale.quantity}</td>
                    <td className="py-2.5 text-right font-medium tabular-nums">
                      {formatPKR(sale.subtotal)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="space-y-2 py-4 text-sm border-b border-[#E6E0D8]">
            <div className="flex justify-between text-[#5C5752]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">{formatPKR(sale.subtotal)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <span>Discount Applied</span>
                <span className="tabular-nums font-medium">-{formatPKR(sale.discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#EFEAE4] text-lg font-semibold text-[#1E1E1E]">
              <span>Total</span>
              <span className="tabular-nums font-display text-2xl">{formatPKR(sale.total)}</span>
            </div>
          </div>

          {sale.notes && (
            <p className="mt-3 text-xs text-[#6E6257]">
              <strong className="text-[#1E1E1E]">Notes:</strong> {sale.notes}
            </p>
          )}

          <p className="mt-5 text-center text-[11px] leading-relaxed text-[#8C7A6B]">
            {settings.receiptFooter}
          </p>
        </div>

        {/* Screen-only actions */}
        <div className="no-print flex items-center justify-end gap-2.5 border-t border-[#EFEAE4] bg-[#FAF9F6] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E0D8] bg-white px-3.5 py-2 text-xs font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Summary
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E1E1E] px-4 py-2 text-xs font-medium text-[#FAF9F6] hover:bg-[#35312D] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
