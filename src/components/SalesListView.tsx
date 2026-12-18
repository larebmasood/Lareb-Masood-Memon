import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Copy,
  Download,
  Pencil,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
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
} from '../types/salon';
import {
  buildWhatsAppSummary,
  calculateBill,
  exportSalesToCSV,
  formatPKR,
  isoInputToPKT,
  parsePKTDateMs,
  pktToIsoInput,
} from '../utils/formatters';
import { ConfirmModal } from './ConfirmModal';

interface SalesListViewProps {
  sales: SaleRecord[];
  settings: SalonSettings;
  globalSearch: string;
  onUpdateSale: (updated: SaleRecord) => void;
  onDeleteSale: (saleId: string) => void;
  onViewReceipt: (sale: SaleRecord) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

type SortKey = 'date' | 'total' | 'id' | 'itemName';

export function SalesListView({
  sales,
  settings,
  globalSearch,
  onUpdateSale,
  onDeleteSale,
  onViewReceipt,
  onNotify,
}: SalesListViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SalonCategory>('All');
  const [stylistFilter, setStylistFilter] = useState<'All' | string>('All');
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentMethod>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [dateFilterIso, setDateFilterIso] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [pendingDelete, setPendingDelete] = useState<SaleRecord | null>(null);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editError, setEditError] = useState('');

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  const stylistsInData = useMemo(() => {
    const set = new Set<string>(STYLIST_LIST);
    sales.forEach((s) => set.add(s.stylist));
    return Array.from(set);
  }, [sales]);

  const filteredSales = useMemo(() => {
    const pktDateFilter = dateFilterIso ? isoInputToPKT(dateFilterIso) : '';

    return sales
      .filter((s) => {
        if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
        if (stylistFilter !== 'All' && s.stylist !== stylistFilter) return false;
        if (paymentFilter !== 'All' && s.paymentMethod !== paymentFilter) return false;
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (pktDateFilter && s.date !== pktDateFilter) return false;
        if (combinedSearch) {
          const hay = `${s.id} ${s.itemName} ${s.category} ${s.stylist} ${s.clientName ?? ''} ${s.phone ?? ''} ${s.paymentMethod}`.toLowerCase();
          if (!hay.includes(combinedSearch)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'date') {
          cmp = parsePKTDateMs(a.date) - parsePKTDateMs(b.date);
          if (cmp === 0) cmp = (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
        } else if (sortKey === 'total') {
          cmp = a.total - b.total;
        } else if (sortKey === 'id') {
          cmp = a.id.localeCompare(b.id, undefined, { numeric: true });
        } else {
          cmp = a.itemName.localeCompare(b.itemName);
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [
    sales,
    categoryFilter,
    stylistFilter,
    paymentFilter,
    statusFilter,
    dateFilterIso,
    combinedSearch,
    sortKey,
    sortDir,
  ]);

  const filteredTotal = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const filteredDiscounts = filteredSales.reduce((sum, s) => sum + s.discount, 0);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleExportCSV = () => {
    if (filteredSales.length === 0) {
      onNotify('No records to export.', 'warning');
      return;
    }
    exportSalesToCSV(filteredSales);
    onNotify('CSV Exported', 'success');
  };

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(filteredSales, settings.salonName);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Closing summary copied for WhatsApp.', 'success');
    } catch {
      onNotify('Could not access clipboard in this browser.', 'error');
    }
  };

  const startEdit = (sale: SaleRecord) => {
    setEditingSale({ ...sale });
    setEditQty(String(sale.quantity));
    setEditPrice(String(sale.unitPrice));
    setEditError('');
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;
    const q = Number(editQty);
    const p = Number(editPrice);
    if (!editingSale.itemName.trim()) {
      setEditError('Service or product name is required.');
      return;
    }
    if (!Number.isFinite(q) || q <= 0 || !Number.isInteger(q)) {
      setEditError('Quantity must be a whole number greater than 0.');
      return;
    }
    if (!Number.isFinite(p) || p <= 0) {
      setEditError('Unit price must be greater than Rs. 0.');
      return;
    }
    const bill = calculateBill(q, p, settings.discountThreshold, settings.discountRate);
    onUpdateSale({
      ...editingSale,
      itemName: editingSale.itemName.trim(),
      quantity: q,
      unitPrice: Math.round(p),
      subtotal: bill.subtotal,
      discount: bill.discount,
      total: bill.total,
    });
    setEditingSale(null);
  };

  const hasActiveFilters =
    categoryFilter !== 'All' ||
    stylistFilter !== 'All' ||
    paymentFilter !== 'All' ||
    statusFilter !== 'All' ||
    Boolean(dateFilterIso) ||
    Boolean(localSearch);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#E6E0D8] pb-5">
        <div>
          <p className="text-xs text-[#8C7A6B] mb-1">Daily Closing &amp; Records</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
            Sales &amp; Visits List
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E6E0D8] bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            WhatsApp Summary
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E1E1E] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-[#E6E0D8] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C7A6B]" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search receipt ID, service, client, phone..."
              className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] pl-9 pr-3 py-2 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | SalonCategory)}
            aria-label="Filter by category"
            className="rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:outline-none"
          >
            <option value="All">All Categories</option>
            {SALON_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={stylistFilter}
            onChange={(e) => setStylistFilter(e.target.value)}
            aria-label="Filter by stylist"
            className="rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:outline-none"
          >
            <option value="All">All Stylists</option>
            {stylistsInData.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'All' | PaymentMethod)}
            aria-label="Filter by payment method"
            className="rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:outline-none"
          >
            <option value="All">All Payments</option>
            {PAYMENT_METHODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilterIso}
            onChange={(e) => setDateFilterIso(e.target.value)}
            aria-label="Filter by date"
            className="rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#6E6257]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              Showing <strong className="text-[#1E1E1E]">{filteredSales.length}</strong> of {sales.length} records
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Discounts: <strong className="text-emerald-800">{formatPKR(filteredDiscounts)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Filtered Revenue: <strong className="text-[#1E1E1E]">{formatPKR(filteredTotal)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
              aria-label="Filter by status"
              className="rounded-md border border-[#E6E0D8] bg-[#FAF9F6] px-2.5 py-1 text-xs focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setCategoryFilter('All');
                  setStylistFilter('All');
                  setPaymentFilter('All');
                  setStatusFilter('All');
                  setDateFilterIso('');
                }}
                className="text-xs font-medium text-[#8C7A6B] hover:text-[#1E1E1E] cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Table */}
      <div className="rounded-xl border border-[#E6E0D8] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-[#E6E0D8] bg-[#FAF9F6] text-xs font-medium text-[#6E6257]">
              <tr>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-[#1E1E1E] cursor-pointer"
                  >
                    ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex items-center gap-1 hover:text-[#1E1E1E] cursor-pointer"
                  >
                    Date <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('itemName')}
                    className="inline-flex items-center gap-1 hover:text-[#1E1E1E] cursor-pointer"
                  >
                    Service / Product <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Client / Stylist</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('total')}
                    className="inline-flex items-center gap-1 hover:text-[#1E1E1E] cursor-pointer"
                  >
                    Total <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECE5]">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-14 text-center text-sm text-[#7D7166]">
                    No sales match your active filters.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                    <td className="px-4 py-3 font-medium text-[#1E1E1E] tabular-nums whitespace-nowrap">
                      {sale.id}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C5752] tabular-nums whitespace-nowrap">
                      {sale.date}
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="font-medium text-[#1E1E1E] truncate">{sale.itemName}</p>
                      <p className="text-xs text-[#8C7A6B]">{sale.category}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-[#1E1E1E]">
                        {sale.clientName || 'Walk-in Client'}
                      </p>
                      <p className="text-xs text-[#8C7A6B]">{sale.stylist}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C5752] whitespace-nowrap">
                      {sale.paymentMethod}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={sale.status}
                        aria-label={`Change status for ${sale.id}`}
                        onChange={(e) =>
                          onUpdateSale({ ...sale, status: e.target.value as OrderStatus })
                        }
                        className={`rounded-md border px-2 py-1 text-xs font-medium focus:outline-none cursor-pointer ${
                          sale.status === 'Completed'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : sale.status === 'In-Progress'
                            ? 'border-[#D4C5B9] bg-[#EFEAE4] text-[#1E1E1E]'
                            : sale.status === 'Confirmed'
                            ? 'border-stone-300 bg-stone-100 text-stone-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-[#5C5752] tabular-nums">
                      {sale.quantity}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums whitespace-nowrap">
                      {sale.discount > 0 ? (
                        <span className="font-medium text-emerald-700">
                          -{formatPKR(sale.discount)}
                        </span>
                      ) : (
                        <span className="text-[#A89E94]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1E1E1E] tabular-nums whitespace-nowrap">
                      {formatPKR(sale.total)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(sale)}
                          aria-label={`View receipt ${sale.id}`}
                          title="View & Print Receipt"
                          className="rounded-md p-1.5 text-[#5C5752] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(sale)}
                          aria-label={`Edit sale ${sale.id}`}
                          title="Edit Sale"
                          className="rounded-md p-1.5 text-[#5C5752] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(sale)}
                          aria-label={`Delete sale ${sale.id}`}
                          title="Delete Sale"
                          className="rounded-md p-1.5 text-[#8C7A6B] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Confirmation Modal Before Deleting Any Sale */}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Sale Record?"
        description={
          pendingDelete
            ? `Are you sure you want to permanently remove receipt ${pendingDelete.id} (${pendingDelete.itemName} · ${formatPKR(pendingDelete.total)})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Record"
        cancelLabel="Keep Record"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteSale(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />

      {/* Edit Sale Modal */}
      {editingSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-sale-title"
        >
          <div className="animate-fade-in w-full max-w-lg rounded-xl border border-[#E6E0D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFEAE4] pb-3">
              <div>
                <p className="text-xs text-[#8C7A6B]">Editing {editingSale.id}</p>
                <h3 id="edit-sale-title" className="font-display text-2xl font-semibold text-[#1E1E1E]">
                  Update Sale Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                aria-label="Close edit modal"
                className="p-1 text-[#8C7A6B] hover:text-[#1E1E1E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Service / Product Name
                </label>
                <input
                  type="text"
                  value={editingSale.itemName}
                  onChange={(e) => setEditingSale({ ...editingSale, itemName: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:outline-none focus:border-[#9E825E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Category
                  </label>
                  <select
                    value={editingSale.category}
                    onChange={(e) =>
                      setEditingSale({ ...editingSale, category: e.target.value as SalonCategory })
                    }
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  >
                    {SALON_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Stylist
                  </label>
                  <select
                    value={editingSale.stylist}
                    onChange={(e) => setEditingSale({ ...editingSale, stylist: e.target.value })}
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  >
                    {stylistsInData.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Unit Price (Rs.)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Date (PKT)
                  </label>
                  <input
                    type="date"
                    value={pktToIsoInput(editingSale.date)}
                    onChange={(e) =>
                      setEditingSale({ ...editingSale, date: isoInputToPKT(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Payment Method
                  </label>
                  <select
                    value={editingSale.paymentMethod}
                    onChange={(e) =>
                      setEditingSale({
                        ...editingSale,
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={editingSale.clientName ?? ''}
                    onChange={(e) =>
                      setEditingSale({ ...editingSale, clientName: e.target.value || undefined })
                    }
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={editingSale.phone ?? ''}
                    onChange={(e) =>
                      setEditingSale({ ...editingSale, phone: e.target.value || undefined })
                    }
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {editError && (
                <p className="text-xs font-medium text-red-600">{editError}</p>
              )}

              <div className="rounded-lg border border-[#EFEAE4] bg-[#FAF9F6] px-4 py-3 text-xs">
                {(() => {
                  const preview = calculateBill(
                    editQty,
                    editPrice,
                    settings.discountThreshold,
                    settings.discountRate
                  );
                  return (
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C5752]">
                        Subtotal {formatPKR(preview.subtotal)}
                        {preview.discountApplied
                          ? ` · Discount -${formatPKR(preview.discount)}`
                          : ''}
                      </span>
                      <span className="text-sm font-semibold text-[#1E1E1E] tabular-nums">
                        Total {formatPKR(preview.total)}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSale(null)}
                  className="rounded-lg border border-[#E6E0D8] px-4 py-2 text-sm font-medium text-[#1E1E1E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1E1E1E] px-5 py-2 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
