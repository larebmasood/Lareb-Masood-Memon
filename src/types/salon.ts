export type SalonCategory = 'Hair' | 'Skincare' | 'Bridal' | 'Nails' | 'Spa';

export type PaymentMethod =
  | 'Cash'
  | 'Card'
  | 'Bank Transfer'
  | 'JazzCash/EasyPaisa';

export type OrderStatus = 'Pending' | 'Confirmed' | 'In-Progress' | 'Completed';

export type UserRole = 'owner' | 'public';

export type OwnerTab =
  | 'dashboard'
  | 'add-sale'
  | 'sales-list'
  | 'services'
  | 'settings';

export type ItemType = 'service' | 'product';

export interface SaleLineItem {
  serviceId?: string;
  itemName: string;
  category: SalonCategory;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SaleRecord {
  id: string; // e.g., LD-1001
  itemName: string;
  category: SalonCategory;
  stylist: string;
  quantity: number;
  unitPrice: number; // Rs.
  subtotal: number; // Rs.
  discount: number; // Rs.
  total: number; // Rs.
  date: string; // PKT DD-MM-YYYY
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  clientName?: string;
  phone?: string;
  serviceId?: string;
  notes?: string;
  items?: SaleLineItem[];
  createdAt: string; // ISO string for tie-breaking sorts
}

export interface ServiceItem {
  id: string;
  title: string;
  category: SalonCategory;
  type: ItemType;
  price: number; // Rs.
  durationOrSize: string; // e.g., "90 mins" or "100 ml"
  stock: number; // remaining retail units or daily slots
  description: string;
  imageUrl: string; // URL or empty string for editorial visual fallback
  stylistDefault?: string;
  featured?: boolean;
  visualTone?: 'travertine' | 'sand' | 'stone' | 'espresso' | 'pearl';
}

export interface CartItem {
  serviceId: string;
  title: string;
  category: SalonCategory;
  type: ItemType;
  unitPrice: number;
  quantity: number;
  durationOrSize: string;
  imageUrl: string;
  preferredStylist: string;
}

export interface SalonSettings {
  salonName: string;
  tagline: string;
  location: string;
  phone: string;
  email: string;
  hours: string;
  adminPin: string;
  pinEnabled: boolean;
  discountThreshold: number; // default Rs. 2,000
  discountRate: number; // default 0.10 (10%)
  lowStockThreshold: number; // default 5
  receiptFooter: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export const SALON_CATEGORIES: SalonCategory[] = [
  'Hair',
  'Skincare',
  'Bridal',
  'Nails',
  'Spa',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Card',
  'Bank Transfer',
  'JazzCash/EasyPaisa',
];

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'In-Progress',
  'Completed',
];

export const STYLIST_LIST: string[] = [
  'Lareb Siddiqui',
  'Sana Tariq',
  'Mahnoor Qazi',
  'Hira Ahmed',
  'Zoya Malik',
  'Ayesha Farooq',
];
