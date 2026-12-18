import { useRef, useState } from 'react';
import { Download, Lock, RotateCcw, Save, Upload } from 'lucide-react';
import type { SaleRecord, SalonSettings, ServiceItem } from '../types/salon';
import { formatPKR, getPKTDate } from '../utils/formatters';
import { createBackupPayload, validateBackupPayload, type BackupPayload } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  settings: SalonSettings;
  sales: SaleRecord[];
  services: ServiceItem[];
  onSaveSettings: (next: SalonSettings) => void;
  onRestoreBackup: (payload: BackupPayload) => void;
  onResetDemoData: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function SettingsView({
  settings,
  sales,
  services,
  onSaveSettings,
  onRestoreBackup,
  onResetDemoData,
  onNotify,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<SalonSettings>(settings);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.salonName.trim()) {
      onNotify('Salon name cannot be empty.', 'error');
      return;
    }
    if (draft.pinEnabled && draft.adminPin.trim().length < 4) {
      onNotify('Admin PIN must be at least 4 characters.', 'error');
      return;
    }
    onSaveSettings({
      ...draft,
      discountThreshold: Math.max(0, Number(draft.discountThreshold) || 2000),
      discountRate: Math.min(0.5, Math.max(0, Number(draft.discountRate) || 0.1)),
      lowStockThreshold: Math.max(1, Math.round(Number(draft.lowStockThreshold) || 5)),
    });
  };

  const handleDownloadBackup = () => {
    const payload = createBackupPayload(sales, services, settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larebs-den-backup-${getPKTDate(0)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('JSON backup downloaded.', 'success');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateBackupPayload(parsed);
        if (!validated) {
          onNotify('Invalid backup file structure.', 'error');
          return;
        }
        onRestoreBackup(validated);
        setDraft(validated.settings);
      } catch {
        onNotify('Could not read JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="border-b border-[#E6E0D8] pb-5">
        <p className="text-xs text-[#8C7A6B] mb-1">Studio Preferences &amp; Data</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
          Settings &amp; Backup
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Salon Profile, Discount & PIN Lock */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-xl border border-[#E6E0D8] bg-white p-6 space-y-6"
        >
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Salon Identity
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Salon Name
                </label>
                <input
                  type="text"
                  value={draft.salonName}
                  onChange={(e) => setDraft({ ...draft, salonName: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Operating Hours
                </label>
                <input
                  type="text"
                  value={draft.hours}
                  onChange={(e) => setDraft({ ...draft, hours: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Receipt Footer Note
                </label>
                <input
                  type="text"
                  value={draft.receiptFooter}
                  onChange={(e) => setDraft({ ...draft, receiptFooter: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-[#EFEAE4] pt-5">
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Automatic Discount &amp; Alerts
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Discount Threshold (Rs.)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={draft.discountThreshold}
                  onChange={(e) =>
                    setDraft({ ...draft, discountThreshold: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Discount Rate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={Math.round(draft.discountRate * 100)}
                  onChange={(e) =>
                    setDraft({ ...draft, discountRate: Number(e.target.value) / 100 })
                  }
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5752] mb-1">
                  Low Stock Alert Below
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={draft.lowStockThreshold}
                  onChange={(e) =>
                    setDraft({ ...draft, lowStockThreshold: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <p className="text-xs text-[#7D7166]">
              Currently: {Math.round(draft.discountRate * 100)}% automatically applied when subtotal exceeds {formatPKR(draft.discountThreshold)}.
            </p>
          </section>

          <section className="space-y-4 border-t border-[#EFEAE4] pt-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#8C7A6B]" />
              <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
                Lightweight Admin PIN Lock
              </h2>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-4 py-3 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#1E1E1E]">
                  Require PIN when switching to Owner Hub
                </p>
                <p className="text-xs text-[#7D7166]">
                  Helps prevent front-desk visitors on the public menu from opening revenue stats.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.pinEnabled}
                onChange={(e) => setDraft({ ...draft, pinEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#1E1E1E]"
              />
            </label>

            <div className="max-w-xs">
              <label className="block text-xs font-medium text-[#5C5752] mb-1">
                Admin PIN (default: 1234)
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={draft.adminPin}
                onChange={(e) => setDraft({ ...draft, adminPin: e.target.value })}
                className="w-full rounded-lg border border-[#E6E0D8] bg-[#FAF9F6] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </section>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E1E1E] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </form>

        {/* Data Backup & Reset Column */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-[#E6E0D8] bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              JSON Backup &amp; Restore
            </h2>
            <p className="text-sm text-[#5C5752]">
              All salon records are stored locally in this browser. Download a snapshot regularly or restore on another device.
            </p>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#FAF9F6] p-3.5 text-xs border border-[#EFEAE4]">
              <div>
                <span className="text-[#8C7A6B]">Sales records</span>
                <p className="mt-0.5 text-base font-semibold text-[#1E1E1E] tabular-nums">
                  {sales.length}
                </p>
              </div>
              <div>
                <span className="text-[#8C7A6B]">Menu offerings</span>
                <p className="mt-0.5 text-base font-semibold text-[#1E1E1E] tabular-nums">
                  {services.length}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E1E1E] px-4 py-2.5 text-xs font-medium text-[#FAF9F6] hover:bg-[#35312D] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6E0D8] bg-white px-4 py-2.5 text-xs font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Restore JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E0D8] bg-white p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Reset Demo Data
            </h2>
            <p className="text-sm text-[#5C5752]">
              Restore the original 10 Lareb&apos;s Den Karachi services, retail products, and sample sales records.
            </p>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-4 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={resetModalOpen}
        title="Reset All Demo Data?"
        description="This will replace your current sales records, services menu, cart, and settings with the default Lareb's Den Karachi demo dataset."
        confirmLabel="Reset Everything"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setResetModalOpen(false)}
        onConfirm={() => {
          onResetDemoData();
          setResetModalOpen(false);
        }}
      />
    </div>
  );
}
