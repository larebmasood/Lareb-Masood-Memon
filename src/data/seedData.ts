import type { SaleRecord, SalonSettings, ServiceItem } from '../types/salon';
import { calculateBill, getPKTDate } from '../utils/formatters';

// Generated studio imagery stored under src/assets/images/ (copied to dist/ by Vite plugin)
export const HERO_BANNER_IMAGE = '/src/assets/images/hero_salon_interior_1797610535877.jpg';

const IMG_BRIDAL = '/src/assets/images/service_bridal_glam_1797610535875.jpg';
const IMG_HAIR = '/src/assets/images/service_hair_ritual_1797610535888.jpg';
const IMG_SKINCARE = '/src/assets/images/service_skincare_facial_1797610536194.jpg';
const IMG_NAILS = '/src/assets/images/service_nail_atelier_1797610536803.jpg';
const IMG_SPA = '/src/assets/images/service_spa_ritual_1797610537470.jpg';

export const DEFAULT_SETTINGS: SalonSettings = {
  salonName: "Lareb's Den",
  tagline: 'Bespoke Beauty & Sanctuary',
  location: 'Lane 6, Block 4, Clifton, Karachi',
  phone: '+92 300 4128890',
  email: 'appointments@larebsden.pk',
  hours: 'Tue – Sun · 11:00 AM – 8:30 PM PKT',
  adminPin: '1234',
  pinEnabled: false,
  discountThreshold: 2000,
  discountRate: 0.1,
  lowStockThreshold: 5,
  receiptFooter: 'Thank you for visiting Lareb’s Den, Clifton. We look forward to welcoming you again.',
};

export const SEED_SERVICES: ServiceItem[] = [
  {
    id: 'svc-bridal-signature',
    title: 'Signature Bridal Barat Makeup',
    category: 'Bridal',
    type: 'service',
    price: 55000,
    durationOrSize: '3 hrs',
    stock: 3, // Intentionally below 5 to showcase low-slot amber alert
    description:
      'Bespoke luminous bridal glam with airbrush complexion prep, luxury faux-mink lashes, antique jewellery setting, and dupatta draping by Lareb Siddiqui.',
    imageUrl: IMG_BRIDAL,
    stylistDefault: 'Lareb Siddiqui',
    featured: true,
    visualTone: 'travertine',
  },
  {
    id: 'svc-keratin-ritual',
    title: 'Silk Keratin Gloss Ritual',
    category: 'Hair',
    type: 'service',
    price: 18500,
    durationOrSize: '120 mins',
    stock: 7,
    description:
      'Formaldehyde-free amino smoothing infusion tailored for Karachi humidity, restoring mirror-like shine, softness, and effortless manageability for up to 12 weeks.',
    imageUrl: IMG_HAIR,
    stylistDefault: 'Sana Tariq',
    featured: true,
    visualTone: 'sand',
  },
  {
    id: 'svc-hydrafacial-gold',
    title: '24K Botanical Hydra-Glow Facial',
    category: 'Skincare',
    type: 'service',
    price: 9500,
    durationOrSize: '75 mins',
    stock: 6,
    description:
      'Multi-step lymphatic sculpting, gentle enzymatic exfoliation, hyaluronic cryo-infusion, and warm LED phototherapy for calm, radiant glass skin.',
    imageUrl: IMG_SKINCARE,
    stylistDefault: 'Mahnoor Qazi',
    featured: true,
    visualTone: 'pearl',
  },
  {
    id: 'svc-gel-atelier',
    title: 'Russian Cuticle Gel Manicure',
    category: 'Nails',
    type: 'service',
    price: 3800,
    durationOrSize: '60 mins',
    stock: 11,
    description:
      'Precision dry cuticle refinement, strengthening builder base, and sheer pearl or custom neutral gel polish finished with warm neroli hand oil.',
    imageUrl: IMG_NAILS,
    stylistDefault: 'Hira Ahmed',
    featured: true,
    visualTone: 'stone',
  },
  {
    id: 'svc-basalt-spa',
    title: 'Warm Basalt Aromatherapy Massage',
    category: 'Spa',
    type: 'service',
    price: 7800,
    durationOrSize: '90 mins',
    stock: 4, // Below 5 for amber low-slot visibility
    description:
      'Full-body tension release using heated volcanic basalt stones and custom-blended sandalwood, jasmine, and cold-pressed sweet almond oil.',
    imageUrl: IMG_SPA,
    stylistDefault: 'Zoya Malik',
    featured: true,
    visualTone: 'espresso',
  },
  {
    id: 'svc-balayage-atelier',
    title: 'Dimension Balayage & Blowout',
    category: 'Hair',
    type: 'service',
    price: 22000,
    durationOrSize: '3.5 hrs',
    stock: 5,
    description:
      'Hand-painted sunlit tones customized to South Asian undertones, paired with bond-building treatment, custom toner, and signature bouncy blowout.',
    imageUrl: '',
    stylistDefault: 'Sana Tariq',
    featured: false,
    visualTone: 'sand',
  },
  {
    id: 'svc-party-glam',
    title: 'Soft Editorial Party Makeup',
    category: 'Bridal',
    type: 'service',
    price: 12000,
    durationOrSize: '75 mins',
    stock: 8,
    description:
      'Skin-first radiant makeup and understated soft waves designed for mehndi, dholki, nikah, and evening receptions across Karachi.',
    imageUrl: '',
    stylistDefault: 'Lareb Siddiqui',
    featured: false,
    visualTone: 'travertine',
  },
  {
    id: 'svc-pedi-retreat',
    title: 'Rose Clay Spa Pedicure',
    category: 'Nails',
    type: 'service',
    price: 4200,
    durationOrSize: '60 mins',
    stock: 9,
    description:
      'Warm rose-petal foot soak, Himalayan salt polish, mineral clay masque, soothing calf massage, and long-wear lacquer finish.',
    imageUrl: '',
    stylistDefault: 'Hira Ahmed',
    featured: false,
    visualTone: 'stone',
  },
  {
    id: 'prd-argan-elixir',
    title: 'Lareb’s Moroccan Argan Hair Elixir',
    category: 'Hair',
    type: 'product',
    price: 3400,
    durationOrSize: '50 ml',
    stock: 3, // Low retail stock (< 5)
    description:
      'Small-batch cold-pressed argan, camellia, and vitamin E serum bottled in UV-protective amber glass to tame frizz and seal split ends.',
    imageUrl: '',
    stylistDefault: 'Sana Tariq',
    featured: false,
    visualTone: 'espresso',
  },
  {
    id: 'prd-saffron-serum',
    title: 'Saffron & Peptide Glow Serum',
    category: 'Skincare',
    type: 'product',
    price: 4600,
    durationOrSize: '30 ml',
    stock: 14,
    description:
      'Lightweight botanical brightening drops formulated with Kashmiri saffron extract, niacinamide, and triple-weight hyaluronic acid for daily luminosity.',
    imageUrl: '',
    stylistDefault: 'Mahnoor Qazi',
    featured: false,
    visualTone: 'pearl',
  },
];

function makeSeedSale(
  index: number,
  id: string,
  dayOffset: number,
  itemName: string,
  category: SaleRecord['category'],
  stylist: string,
  quantity: number,
  unitPrice: number,
  paymentMethod: SaleRecord['paymentMethod'],
  status: SaleRecord['status'],
  clientName: string,
  phone: string,
  serviceId?: string
): SaleRecord {
  const bill = calculateBill(quantity, unitPrice, 2000, 0.1);
  const created = new Date(Date.now() + dayOffset * 86_400_000 - index * 3_600_000);
  return {
    id,
    itemName,
    category,
    stylist,
    quantity,
    unitPrice,
    subtotal: bill.subtotal,
    discount: bill.discount,
    total: bill.total,
    date: getPKTDate(dayOffset),
    paymentMethod,
    status,
    clientName,
    phone,
    serviceId,
    createdAt: created.toISOString(),
  };
}

export function createSeedSales(): SaleRecord[] {
  return [
    makeSeedSale(
      1,
      'LD-1001',
      -5,
      'Dimension Balayage & Blowout',
      'Hair',
      'Sana Tariq',
      1,
      22000,
      'Card',
      'Completed',
      'Mehwish Raza',
      '0301-2248190',
      'svc-balayage-atelier'
    ),
    makeSeedSale(
      2,
      'LD-1002',
      -4,
      '24K Botanical Hydra-Glow Facial',
      'Skincare',
      'Mahnoor Qazi',
      1,
      9500,
      'JazzCash/EasyPaisa',
      'Completed',
      'Aiman Shaikh',
      '0321-8891204',
      'svc-hydrafacial-gold'
    ),
    makeSeedSale(
      3,
      'LD-1003',
      -4,
      'Lareb’s Moroccan Argan Hair Elixir',
      'Hair',
      'Sana Tariq',
      2,
      3400,
      'Cash',
      'Completed',
      'Nida Kamran',
      '0333-4421807',
      'prd-argan-elixir'
    ),
    makeSeedSale(
      4,
      'LD-1004',
      -3,
      'Signature Bridal Barat Makeup',
      'Bridal',
      'Lareb Siddiqui',
      1,
      55000,
      'Bank Transfer',
      'Completed',
      'Zainab Hussain',
      '0300-7765421',
      'svc-bridal-signature'
    ),
    makeSeedSale(
      5,
      'LD-1005',
      -2,
      'Russian Cuticle Gel Manicure',
      'Nails',
      'Hira Ahmed',
      1,
      3800,
      'Card',
      'Completed',
      'Sadia Mirza',
      '0345-2190876',
      'svc-gel-atelier'
    ),
    makeSeedSale(
      6,
      'LD-1006',
      -2,
      'Warm Basalt Aromatherapy Massage',
      'Spa',
      'Zoya Malik',
      1,
      7800,
      'Cash',
      'Completed',
      'Farah Javed',
      '0312-9081345',
      'svc-basalt-spa'
    ),
    makeSeedSale(
      7,
      'LD-1007',
      -1,
      'Silk Keratin Gloss Ritual',
      'Hair',
      'Sana Tariq',
      1,
      18500,
      'Card',
      'Completed',
      'Hina Mansoor',
      '0302-6674123',
      'svc-keratin-ritual'
    ),
    makeSeedSale(
      8,
      'LD-1008',
      -1,
      'Saffron & Peptide Glow Serum',
      'Skincare',
      'Mahnoor Qazi',
      1,
      4600,
      'JazzCash/EasyPaisa',
      'Confirmed',
      'Iqra Naveed',
      '0322-3319450',
      'prd-saffron-serum'
    ),
    makeSeedSale(
      9,
      'LD-1009',
      0,
      'Soft Editorial Party Makeup',
      'Bridal',
      'Lareb Siddiqui',
      1,
      12000,
      'Bank Transfer',
      'In-Progress',
      'Rabia Anwar',
      '0331-5567802',
      'svc-party-glam'
    ),
    makeSeedSale(
      10,
      'LD-1010',
      0,
      'Rose Clay Spa Pedicure',
      'Nails',
      'Hira Ahmed',
      1,
      4200,
      'Cash',
      'Pending',
      'Tania Sohail',
      '0300-8912340',
      'svc-pedi-retreat'
    ),
  ];
}
