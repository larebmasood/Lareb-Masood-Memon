import type { SaleRecord } from '../types/salon';

/**
 * Safely formats a numeric value into Pakistani Rupees with commas.
 * Always protects against NaN, Infinity, or non-numeric input.
 */
export function formatPKR(value: number | string | null | undefined): string {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return 'Rs. 0';
  }
  const rounded = Math.round(num);
  return `Rs. ${rounded.toLocaleString('en-PK')}`;
}

/**
 * Returns a date string formatted in DD-MM-YYYY using Asia/Karachi (PKT) timezone.
 * Optional dayOffset shifts relative to today (e.g., -1 for yesterday).
 */
export function getPKTDate(dayOffset = 0): string {
  const now = new Date();
  const adjusted = new Date(now.getTime() + dayOffset * 86_400_000);
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Karachi',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjusted);
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    return `${day}-${month}-${year}`;
  } catch {
    const d = String(adjusted.getDate()).padStart(2, '0');
    const m = String(adjusted.getMonth() + 1).padStart(2, '0');
    const y = adjusted.getFullYear();
    return `${d}-${m}-${y}`;
  }
}

/**
 * Converts HTML <input type="date"> value (YYYY-MM-DD) to PKT DD-MM-YYYY.
 */
export function isoInputToPKT(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return getPKTDate(0);
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Converts PKT DD-MM-YYYY to HTML <input type="date"> value (YYYY-MM-DD).
 */
export function pktToIsoInput(pktDate: string): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(pktDate.trim());
  if (!match) {
    const today = getPKTDate(0).split('-');
    return `${today[2]}-${today[1]}-${today[0]}`;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Parses DD-MM-YYYY into a comparable UTC timestamp (ms) for reliable sorting.
 */
export function parsePKTDateMs(pktDate: string): number {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(pktDate.trim());
  if (!match) return 0;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  return Date.UTC(year, month, day);
}

/**
 * Checks whether a DD-MM-YYYY date belongs to the same month & year as refDate.
 */
export function isSamePKTMonth(pktDate: string, refPKTDate = getPKTDate(0)): boolean {
  const a = pktDate.split('-');
  const b = refPKTDate.split('-');
  if (a.length !== 3 || b.length !== 3) return false;
  return a[1] === b[1] && a[2] === b[2];
}

export interface BillCalculation {
  subtotal: number;
  discountApplied: boolean;
  discountRate: number;
  discount: number;
  total: number;
}

/**
 * Automatic Discount Engine:
 * Applies a 10% discount whenever subtotal strictly exceeds threshold (default Rs. 2,000).
 */
export function calculateBillFromSubtotal(
  rawSubtotal: number,
  threshold = 2000,
  rate = 0.1
): BillCalculation {
  const subtotal = Number.isFinite(rawSubtotal) && rawSubtotal > 0 ? Math.round(rawSubtotal) : 0;
  const safeThreshold = Number.isFinite(threshold) && threshold >= 0 ? threshold : 2000;
  const safeRate = Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : 0.1;
  const discountApplied = subtotal > safeThreshold;
  const discount = discountApplied ? Math.round(subtotal * safeRate) : 0;
  const total = Math.max(0, subtotal - discount);
  return {
    subtotal,
    discountApplied,
    discountRate: safeRate,
    discount,
    total,
  };
}

export function calculateBill(
  quantity: number | string,
  unitPrice: number | string,
  threshold = 2000,
  rate = 0.1
): BillCalculation {
  const q = Number(quantity);
  const p = Number(unitPrice);
  if (!Number.isFinite(q) || !Number.isFinite(p) || q <= 0 || p <= 0) {
    return {
      subtotal: 0,
      discountApplied: false,
      discountRate: rate,
      discount: 0,
      total: 0,
    };
  }
  return calculateBillFromSubtotal(q * p, threshold, rate);
}

/**
 * Generates the next sequential LD-XXXX receipt ID.
 */
export function generateNextSaleId(sales: SaleRecord[]): string {
  let maxNum = 1000;
  for (const sale of sales) {
    const match = /^LD-(\d+)$/i.exec(sale.id);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `LD-${maxNum + 1}`;
}

/**
 * RFC-4180 safe CSV cell escaping (prevents formula injection too).
 */
export function csvEscapeCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Downloads a CSV file of the given sales list for daily closing sheets.
 */
export function exportSalesToCSV(sales: SaleRecord[], filenamePrefix = 'larebs-den-sales'): void {
  const headers = [
    'Receipt ID',
    'Date (PKT)',
    'Service / Product',
    'Category',
    'Stylist',
    'Quantity',
    'Unit Price (PKR)',
    'Subtotal (PKR)',
    'Discount (PKR)',
    'Total (PKR)',
    'Payment Method',
    'Status',
    'Client Name',
    'Client Phone',
  ];

  const rows = sales.map((s) =>
    [
      s.id,
      s.date,
      s.itemName,
      s.category,
      s.stylist,
      s.quantity,
      s.unitPrice,
      s.subtotal,
      s.discount,
      s.total,
      s.paymentMethod,
      s.status,
      s.clientName ?? '',
      s.phone ?? '',
    ]
      .map(csvEscapeCell)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(csvEscapeCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${getPKTDate(0)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Builds a concise WhatsApp-friendly closing sheet summary text.
 */
export function buildWhatsAppSummary(sales: SaleRecord[], salonName = "Lareb's Den"): string {
  const today = getPKTDate(0);
  const todaySales = sales.filter((s) => s.date === today);
  const target = todaySales.length > 0 ? todaySales : sales;
  const label = todaySales.length > 0 ? `Daily Closing (${today})` : `Sales Summary (${today})`;
  const totalRevenue = target.reduce((sum, s) => sum + s.total, 0);
  const totalDiscount = target.reduce((sum, s) => sum + s.discount, 0);
  const totalUnits = target.reduce((sum, s) => sum + s.quantity, 0);

  return [
    `${salonName} — ${label}`,
    `Total Bills: ${target.length}`,
    `Services & Items Sold: ${totalUnits}`,
    `Discounts Given: ${formatPKR(totalDiscount)}`,
    `Net Revenue: ${formatPKR(totalRevenue)}`,
  ].join('\n');
}

/**
 * Encodes form objects as application/x-www-form-urlencoded for Netlify Forms AJAX POST.
 */
export function encodeFormData(data: Record<string, string>): string {
  return Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key] ?? '')}`)
    .join('&');
}
