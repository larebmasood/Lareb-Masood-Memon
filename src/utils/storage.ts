import { createSeedSales, DEFAULT_SETTINGS, SEED_SERVICES } from '../data/seedData';
import type { CartItem, SaleRecord, SalonSettings, ServiceItem } from '../types/salon';

export const STORAGE_KEYS = {
  sales: 'larebsden_sales',
  services: 'larebsden_services',
  cart: 'larebsden_cart',
  settings: 'larebsden_settings',
} as const;

function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSales(): SaleRecord[] {
  const existing = safeReadJSON<SaleRecord[] | null>(STORAGE_KEYS.sales, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  const seeded = createSeedSales();
  safeWriteJSON(STORAGE_KEYS.sales, seeded);
  return seeded;
}

export function saveSales(sales: SaleRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.sales, sales);
}

export function loadServices(): ServiceItem[] {
  const existing = safeReadJSON<ServiceItem[] | null>(STORAGE_KEYS.services, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  safeWriteJSON(STORAGE_KEYS.services, SEED_SERVICES);
  return SEED_SERVICES;
}

export function saveServices(services: ServiceItem[]): void {
  safeWriteJSON(STORAGE_KEYS.services, services);
}

export function loadCart(): CartItem[] {
  const existing = safeReadJSON<CartItem[] | null>(STORAGE_KEYS.cart, null);
  return Array.isArray(existing) ? existing : [];
}

export function saveCart(cart: CartItem[]): void {
  safeWriteJSON(STORAGE_KEYS.cart, cart);
}

export function loadSettings(): SalonSettings {
  const existing = safeReadJSON<Partial<SalonSettings> | null>(STORAGE_KEYS.settings, null);
  if (existing && typeof existing === 'object') {
    return { ...DEFAULT_SETTINGS, ...existing };
  }
  safeWriteJSON(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: SalonSettings): void {
  safeWriteJSON(STORAGE_KEYS.settings, settings);
}

export function resetAllDemoData(): {
  sales: SaleRecord[];
  services: ServiceItem[];
  cart: CartItem[];
  settings: SalonSettings;
} {
  const sales = createSeedSales();
  const services = SEED_SERVICES.map((s) => ({ ...s }));
  const cart: CartItem[] = [];
  const settings = { ...DEFAULT_SETTINGS };
  saveSales(sales);
  saveServices(services);
  saveCart(cart);
  saveSettings(settings);
  return { sales, services, cart, settings };
}

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  sales: SaleRecord[];
  services: ServiceItem[];
  settings: SalonSettings;
}

export function createBackupPayload(
  sales: SaleRecord[],
  services: ServiceItem[],
  settings: SalonSettings
): BackupPayload {
  return {
    app: "Lareb's Den",
    version: 1,
    exportedAt: new Date().toISOString(),
    sales,
    services,
    settings,
  };
}

export function validateBackupPayload(input: unknown): BackupPayload | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Partial<BackupPayload>;
  if (!Array.isArray(candidate.sales) || !Array.isArray(candidate.services)) {
    return null;
  }
  const mergedSettings: SalonSettings = {
    ...DEFAULT_SETTINGS,
    ...(candidate.settings && typeof candidate.settings === 'object' ? candidate.settings : {}),
  };
  return {
    app: typeof candidate.app === 'string' ? candidate.app : "Lareb's Den",
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt:
      typeof candidate.exportedAt === 'string'
        ? candidate.exportedAt
        : new Date().toISOString(),
    sales: candidate.sales,
    services: candidate.services,
    settings: mergedSettings,
  };
}
