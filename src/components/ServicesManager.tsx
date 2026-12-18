import { useState } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  SALON_CATEGORIES,
  STYLIST_LIST,
  type ItemType,
  type SalonCategory,
  type SalonSettings,
  type ServiceItem,
} from '../types/salon';
import { formatPKR } from '../utils/formatters';
import { ConfirmModal } from './ConfirmModal';
import { PublicMenuView } from './PublicMenuView';
import { ServiceVisual } from './ServiceVisual';

interface ServicesManagerProps {
  services: ServiceItem[];
  settings: SalonSettings;
  searchQuery: string;
  onSaveService: (item: ServiceItem, isNew: boolean) => void;
  onDeleteService: (id: string) => void;
  onAdjustStock: (id: string, delta: number) => void;
  onAddToCart: (item: ServiceItem, qty: number) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const EMPTY_DRAFT = {
  id: '',
  title: '',
  category: 'Hair' as SalonCategory,
  type: 'service' as ItemType,
  price: '',
  durationOrSize: '',
  stock: '10',
  description: '',
  imageUrl: '',
  stylistDefault: STYLIST_LIST[0],
  visualTone: 'travertine' as NonNullable<ServiceItem['visualTone']>,
};

export function ServicesManager({
  services,
  settings,
  searchQuery,
  onSaveService,
  onDeleteService,
  onAdjustStock,
  onAddToCart,
  onNotify,
}: ServicesManagerProps) {
  const [viewMode, setViewMode] = useState<'manage' | 'preview'>('manage');
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [formError, setFormError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ServiceItem | null>(null);

  const openNewForm = () => {
    setDraft({ ...EMPTY_DRAFT, id: `svc-${Date.now()}` });
    setIsEditing(false);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (item: ServiceItem) => {
    setDraft({
      id: item.id,
      title: item.title,
      category: item.category,
      type: item.type,
      price: String(item.price),
      durationOrSize: item.durationOrSize,
      stock: String(item.stock),
      description: item.description,
      imageUrl: item.imageUrl,
      stylistDefault: item.stylistDefault ?? STYLIST_LIST[0],
      visualTone: item.visualTone ?? 'travertine',
    });
    setIsEditing(true);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(draft.price);
    const parsedStock = Number(draft.stock);

    if (!draft.title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Price must be strictly greater than Rs. 0.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0 || !Number.isInteger(parsedStock)) {
      setFormError('Stock / daily slots must be a non-negative whole number.');
      return;
    }
    if (!draft.durationOrSize.trim()) {
      setFormError('Duration (e.g., 60 mins) or size (e.g., 50 ml) is required.');
      return;
    }

    onSaveService(
      {
        id: draft.id || `svc-${Date.now()}`,
        title: draft.title.trim(),
        category: draft.category,
        type: draft.type,
        price: Math.round(parsedPrice),
        durationOrSize: draft.durationOrSize.trim(),
        stock: Math.round(parsedStock),
        description: draft.description.trim() || 'Signature treatment at Lareb’s Den, Clifton.',
        imageUrl: draft.imageUrl.trim(),
        stylistDefault: draft.stylistDefault,
        visualTone: draft.visualTone,
      },
      !isEditing
    );
    setFormOpen(false);
  };

  const lowStockCount = services.filter((s) => s.stock < settings.lowStockThreshold).length;
  const q = searchQuery.trim().toLowerCase();
  const visibleServices = services.filter((s) =>
    q ? `${s.title} ${s.category} ${s.description}`.toLowerCase().includes(q) : true
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Mode Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#E6E0D8] pb-5">
        <div>
          <p className="text-xs text-[#8C7A6B] mb-1">Catalog &amp; Inventory</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
            Services &amp; Menu Manager
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg bg-[#EFEAE4] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('manage')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'manage'
                  ? 'bg-white text-[#1E1E1E] shadow-xs'
                  : 'text-[#6B635C] hover:text-[#1E1E1E]'
              }`}
            >
              Manage Stock
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-white text-[#1E1E1E] shadow-xs'
                  : 'text-[#6B635C] hover:text-[#1E1E1E]'
              }`}
            >
              Menu Preview
            </button>
          </div>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E1E1E] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Service / Product
          </button>
        </div>
      </div>

      {lowStockCount > 0 && viewMode === 'manage' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>{lowStockCount}</strong> {lowStockCount === 1 ? 'offering has' : 'offerings have'} fewer than {settings.lowStockThreshold} units/slots remaining.
          </span>
        </div>
      )}

      {viewMode === 'preview' ? (
        <PublicMenuView
          services={services}
          settings={settings}
          searchQuery={searchQuery}
          onAddToCart={onAddToCart}
          onNotify={onNotify}
          embeddedInOwner
        />
      ) : (
        <div className="rounded-xl border border-[#E6E0D8] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[#E6E0D8] bg-[#FAF9F6] text-xs font-medium text-[#6E6257]">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-4 py-3">Category · Type</th>
                  <th className="px-4 py-3">Duration / Size</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock / Slots</th>
                  <th className="px-4 py-3 text-right">Quick Restock</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5]">
                {visibleServices.map((item) => {
                  const isOut = item.stock <= 0;
                  const isLow = !isOut && item.stock < settings.lowStockThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ServiceVisual item={item} className="h-11 w-14 rounded-md shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-[#1E1E1E] truncate max-w-[240px]">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#8C7A6B] truncate max-w-[240px]">
                              {item.stylistDefault || 'Any Specialist'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C5752]">
                        {item.category} · {item.type === 'product' ? 'Retail' : 'Service'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C5752]">{item.durationOrSize}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#1E1E1E] tabular-nums whitespace-nowrap">
                        {formatPKR(item.price)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            isOut
                              ? 'text-red-700'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-[#1E1E1E]'
                          }`}
                        >
                          {item.stock} {isOut ? '(Out)' : isLow ? '(Low)' : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={item.stock <= 0}
                            onClick={() => onAdjustStock(item.id, -1)}
                            className="rounded border border-[#E6E0D8] px-2 py-0.5 text-xs font-medium hover:bg-[#EFEAE4] disabled:opacity-35 cursor-pointer"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(item.id, 1)}
                            className="rounded border border-[#E6E0D8] px-2 py-0.5 text-xs font-medium hover:bg-[#EFEAE4] cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(item.id, 5)}
                            className="rounded border border-[#E6E0D8] px-2 py-0.5 text-xs font-medium hover:bg-[#EFEAE4] cursor-pointer"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label={`Edit ${item.title}`}
                            className="rounded-md p-1.5 text-[#5C5752] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(item)}
                            aria-label={`Delete ${item.title}`}
                            className="rounded-md p-1.5 text-[#8C7A6B] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-form-title"
        >
          <div className="animate-fade-in w-full max-w-2xl rounded-xl border border-[#E6E0D8] bg-white p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-[#EFEAE4] pb-3">
              <h2 id="service-form-title" className="font-display text-2xl font-semibold text-[#1E1E1E]">
                {isEditing ? 'Edit Service / Product' : 'Add Service or Product'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close service form"
                className="p-1 text-[#8C7A6B] hover:text-[#1E1E1E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="md:col-span-8 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g., Signature Keratin Blowout"
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#9E825E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5752] mb-1">
                      Category
                    </label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({ ...draft, category: e.target.value as SalonCategory })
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
                      Type
                    </label>
                    <select
                      value={draft.type}
                      onChange={(e) => setDraft({ ...draft, type: e.target.value as ItemType })}
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                    >
                      <option value="service">Salon Service</option>
                      <option value="product">Retail Product</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5752] mb-1">
                      Price (Rs.) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={draft.price}
                      onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5752] mb-1">
                      Duration / Size *
                    </label>
                    <input
                      type="text"
                      value={draft.durationOrSize}
                      onChange={(e) => setDraft({ ...draft, durationOrSize: e.target.value })}
                      placeholder="60 mins"
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5752] mb-1">
                      Stock / Slots *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={draft.stock}
                      onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                      className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Image URL (optional — leave blank for studio graphic)
                  </label>
                  <input
                    type="text"
                    value={draft.imageUrl}
                    onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                    placeholder="/src/assets/images/... or https://..."
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Highlight ingredients, technique, or bridal package details..."
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-red-600">{formError}</p>
                )}
              </div>

              {/* Live Visual Preview */}
              <div className="md:col-span-4 space-y-3">
                <p className="text-xs font-medium text-[#5C5752]">Live Card Preview</p>
                <div className="overflow-hidden rounded-xl border border-[#E6E0D8] bg-white">
                  <ServiceVisual
                    item={{
                      title: draft.title || 'Preview',
                      category: draft.category,
                      imageUrl: draft.imageUrl,
                      type: draft.type,
                      visualTone: draft.visualTone,
                    }}
                    className="aspect-[4/3] w-full"
                  />
                  <div className="p-3">
                    <p className="text-[11px] text-[#8C7A6B]">
                      {draft.category} · {draft.durationOrSize || '—'}
                    </p>
                    <p className="mt-1 font-display text-sm font-semibold text-[#1E1E1E] truncate">
                      {draft.title || 'Untitled Offering'}
                    </p>
                    <p className="mt-2 text-xs font-semibold tabular-nums text-[#1E1E1E]">
                      {formatPKR(Number(draft.price) || 0)}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5752] mb-1">
                    Default Stylist
                  </label>
                  <select
                    value={draft.stylistDefault}
                    onChange={(e) => setDraft({ ...draft, stylistDefault: e.target.value })}
                    className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs"
                  >
                    {STYLIST_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-12 flex justify-end gap-2.5 border-t border-[#EFEAE4] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[#E6E0D8] px-4 py-2 text-sm font-medium text-[#1E1E1E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1E1E1E] px-5 py-2 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] cursor-pointer"
                >
                  {isEditing ? 'Update Item' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Remove Service or Product?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}" from the Services & Menu catalog? Historical receipts will remain intact.`
            : ''
        }
        confirmLabel="Remove Item"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteService(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
