import { useCallback, useEffect, useState } from 'react';
import { AddSaleForm } from './components/AddSaleForm';
import { BookingDrawer } from './components/BookingDrawer';
import { PinModal } from './components/ConfirmModal';
import { Navbar } from './components/Navbar';
import { OwnerDashboard } from './components/OwnerDashboard';
import { PublicMenuView } from './components/PublicMenuView';
import { ReceiptModal } from './components/ReceiptModal';
import { SalesListView } from './components/SalesListView';
import { ServicesManager } from './components/ServicesManager';
import { SettingsView } from './components/SettingsView';
import { ToastStack } from './components/Toast';
import type {
  CartItem,
  OrderStatus,
  OwnerTab,
  PaymentMethod,
  SaleRecord,
  SalonSettings,
  ServiceItem,
  ToastMessage,
  UserRole,
} from './types/salon';
import {
  calculateBill,
  calculateBillFromSubtotal,
  generateNextSaleId,
} from './utils/formatters';
import {
  loadCart,
  loadSales,
  loadServices,
  loadSettings,
  resetAllDemoData,
  saveCart,
  saveSales,
  saveServices,
  saveSettings,
  type BackupPayload,
} from './utils/storage';

export default function App() {
  const [sales, setSales] = useState<SaleRecord[]>(() => loadSales());
  const [services, setServices] = useState<ServiceItem[]>(() => loadServices());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [settings, setSettings] = useState<SalonSettings>(() => loadSettings());

  const [role, setRole] = useState<UserRole>('owner');
  const [activeTab, setActiveTab] = useState<OwnerTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [receiptSale, setReceiptSale] = useState<SaleRecord | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist to localStorage stores on state changes
  useEffect(() => saveSales(sales), [sales]);
  useEffect(() => saveServices(services), [services]);
  useEffect(() => saveCart(cart), [cart]);
  useEffect(() => saveSettings(settings), [settings]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  // Role switching with optional lightweight Admin PIN lock
  const handleSwitchRole = (nextRole: UserRole) => {
    if (nextRole === role) return;
    if (nextRole === 'owner' && settings.pinEnabled) {
      setPinModalOpen(true);
      return;
    }
    setRole(nextRole);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cart & Booking Logic
  const handleAddToCart = (item: ServiceItem, quantity = 1) => {
    if (item.stock <= 0) {
      notify(
        `${item.title} is currently ${item.type === 'product' ? 'out of stock' : 'fully booked'}.`,
        'warning'
      );
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.serviceId === item.id);
      if (existing) {
        const nextQty = Math.min(item.stock, existing.quantity + quantity);
        if (nextQty === existing.quantity) {
          notify(`Maximum available (${item.stock}) already added.`, 'warning');
          return prev;
        }
        notify('Added to Booking', 'success');
        return prev.map((c) =>
          c.serviceId === item.id ? { ...c, quantity: nextQty } : c
        );
      }
      notify('Added to Booking', 'success');
      return [
        ...prev,
        {
          serviceId: item.id,
          title: item.title,
          category: item.category,
          type: item.type,
          unitPrice: item.price,
          quantity: Math.min(item.stock, quantity),
          durationOrSize: item.durationOrSize,
          imageUrl: item.imageUrl,
          preferredStylist: item.stylistDefault ?? 'Lareb Siddiqui',
        },
      ];
    });
  };

  const handleUpdateCartQty = (serviceId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => c.serviceId !== serviceId));
      return;
    }
    const stockLimit = services.find((s) => s.id === serviceId)?.stock ?? 99;
    if (nextQty > stockLimit) {
      notify(`Only ${stockLimit} available.`, 'warning');
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.serviceId === serviceId ? { ...c, quantity: nextQty } : c))
    );
  };

  const handleCheckoutCart = (meta: {
    clientName: string;
    phone: string;
    stylist: string;
    date: string;
    paymentMethod: PaymentMethod;
  }) => {
    if (cart.length === 0) return;

    const rawSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const bill = calculateBillFromSubtotal(
      rawSubtotal,
      settings.discountThreshold,
      settings.discountRate
    );
    const totalQty = cart.reduce((sum, i) => sum + i.quantity, 0);
    const primaryItem = cart[0];
    const summaryTitle =
      cart.length === 1
        ? primaryItem.title
        : `${primaryItem.title} + ${cart.length - 1} more`;

    const newSale: SaleRecord = {
      id: generateNextSaleId(sales),
      itemName: summaryTitle,
      category: primaryItem.category,
      stylist: meta.stylist,
      quantity: totalQty,
      unitPrice: cart.length === 1 ? primaryItem.unitPrice : Math.round(rawSubtotal / totalQty),
      subtotal: bill.subtotal,
      discount: bill.discount,
      total: bill.total,
      date: meta.date,
      paymentMethod: meta.paymentMethod,
      status: 'Confirmed',
      clientName: meta.clientName || undefined,
      phone: meta.phone || undefined,
      serviceId: cart.length === 1 ? primaryItem.serviceId : undefined,
      items: cart.map((c) => ({
        serviceId: c.serviceId,
        itemName: c.title,
        category: c.category,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
        lineTotal: c.unitPrice * c.quantity,
      })),
      createdAt: new Date().toISOString(),
    };

    // Deduct stock / daily slots for every booked item
    setServices((prev) =>
      prev.map((svc) => {
        const cartMatch = cart.find((c) => c.serviceId === svc.id);
        if (!cartMatch) return svc;
        return { ...svc, stock: Math.max(0, svc.stock - cartMatch.quantity) };
      })
    );

    setSales((prev) => [newSale, ...prev]);
    setCart([]);
    setCartOpen(false);
    setReceiptSale(newSale);
    notify(`Booking Confirmed (${newSale.id})`, 'success');
  };

  // Direct Sale Logging
  const handleLogSale = (
    payload: Omit<SaleRecord, 'id' | 'createdAt' | 'subtotal' | 'discount' | 'total'>
  ): SaleRecord => {
    const bill = calculateBill(
      payload.quantity,
      payload.unitPrice,
      settings.discountThreshold,
      settings.discountRate
    );
    const newSale: SaleRecord = {
      ...payload,
      id: generateNextSaleId(sales),
      subtotal: bill.subtotal,
      discount: bill.discount,
      total: bill.total,
      createdAt: new Date().toISOString(),
    };

    setSales((prev) => [newSale, ...prev]);

    if (payload.serviceId) {
      setServices((prev) =>
        prev.map((svc) =>
          svc.id === payload.serviceId
            ? { ...svc, stock: Math.max(0, svc.stock - payload.quantity) }
            : svc
        )
      );
    }

    notify('Sale Logged', 'success');
    return newSale;
  };

  const handleUpdateStatus = (saleId: string, status: OrderStatus) => {
    setSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, status } : s)));
    notify(`Status updated to ${status}`, 'info');
  };

  const handleUpdateSale = (updated: SaleRecord) => {
    setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    notify('Sale Updated', 'success');
  };

  const handleDeleteSale = (saleId: string) => {
    const target = sales.find((s) => s.id === saleId);
    setSales((prev) => prev.filter((s) => s.id !== saleId));
    // Restore linked inventory/slots gently when a sale is deleted
    if (target?.items && target.items.length > 0) {
      setServices((prev) =>
        prev.map((svc) => {
          const line = target.items?.find((l) => l.serviceId === svc.id);
          return line ? { ...svc, stock: svc.stock + line.quantity } : svc;
        })
      );
    } else if (target?.serviceId) {
      setServices((prev) =>
        prev.map((svc) =>
          svc.id === target.serviceId ? { ...svc, stock: svc.stock + target.quantity } : svc
        )
      );
    }
    notify('Sale record removed', 'info');
  };

  // Services CRUD
  const handleSaveService = (item: ServiceItem, isNew: boolean) => {
    setServices((prev) =>
      isNew ? [item, ...prev] : prev.map((s) => (s.id === item.id ? item : s))
    );
    notify(isNew ? 'Service Added' : 'Service Updated', 'success');
  };

  const handleDeleteService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    setCart((prev) => prev.filter((c) => c.serviceId !== id));
    notify('Service removed from menu', 'info');
  };

  const handleAdjustStock = (id: string, delta: number) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, stock: Math.max(0, s.stock + delta) } : s))
    );
    notify('Stock updated', 'info');
  };

  // Settings & Data Management
  const handleSaveSettings = (next: SalonSettings) => {
    setSettings(next);
    notify('Settings Saved', 'success');
  };

  const handleRestoreBackup = (payload: BackupPayload) => {
    setSales(payload.sales);
    setServices(payload.services);
    setSettings(payload.settings);
    notify('Backup Restored', 'success');
  };

  const handleResetDemoData = () => {
    const fresh = resetAllDemoData();
    setSales(fresh.sales);
    setServices(fresh.services);
    setCart(fresh.cart);
    setSettings(fresh.settings);
    notify('Demo data restored', 'success');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1E1E1E]">
      <Navbar
        salonName={settings.salonName}
        role={role}
        activeTab={activeTab}
        searchQuery={searchQuery}
        cartCount={cartCount}
        pinEnabled={settings.pinEnabled}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSwitchRole={handleSwitchRole}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {role === 'public' ? (
          <PublicMenuView
            services={services}
            settings={settings}
            searchQuery={searchQuery}
            onAddToCart={handleAddToCart}
            onNotify={notify}
          />
        ) : (
          <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            {activeTab === 'dashboard' && (
              <OwnerDashboard
                sales={sales}
                services={services}
                settings={settings}
                onNavigate={setActiveTab}
                onUpdateStatus={handleUpdateStatus}
                onViewReceipt={setReceiptSale}
              />
            )}

            {activeTab === 'add-sale' && (
              <AddSaleForm
                services={services}
                settings={settings}
                onLogSale={handleLogSale}
                onViewReceipt={setReceiptSale}
              />
            )}

            {activeTab === 'sales-list' && (
              <SalesListView
                sales={sales}
                settings={settings}
                globalSearch={searchQuery}
                onUpdateSale={handleUpdateSale}
                onDeleteSale={handleDeleteSale}
                onViewReceipt={setReceiptSale}
                onNotify={notify}
              />
            )}

            {activeTab === 'services' && (
              <ServicesManager
                services={services}
                settings={settings}
                searchQuery={searchQuery}
                onSaveService={handleSaveService}
                onDeleteService={handleDeleteService}
                onAdjustStock={handleAdjustStock}
                onAddToCart={handleAddToCart}
                onNotify={notify}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                sales={sales}
                services={services}
                onSaveSettings={handleSaveSettings}
                onRestoreBackup={handleRestoreBackup}
                onResetDemoData={handleResetDemoData}
                onNotify={notify}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Minimalist Footer */}
      <footer className="no-print border-t border-[#E6E0D8] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-6 text-xs text-[#7D7166] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-semibold text-[#1E1E1E]">
              {settings.salonName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{settings.location}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>{settings.hours}</span>
            <button
              type="button"
              onClick={() => handleSwitchRole(role === 'owner' ? 'public' : 'owner')}
              className="font-medium text-[#1E1E1E] hover:text-[#8C7A6B] transition-colors cursor-pointer"
            >
              {role === 'owner' ? 'Switch to Public Menu' : 'Owner Hub'}
            </button>
          </div>
        </div>
      </footer>

      {/* Slide-out Booking / Cart Drawer */}
      <BookingDrawer
        open={cartOpen}
        cart={cart}
        services={services}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={(serviceId) =>
          setCart((prev) => prev.filter((item) => item.serviceId !== serviceId))
        }
        onClearCart={() => setCart([])}
        onCheckout={handleCheckoutCart}
      />

      {/* Printable Receipt Modal */}
      <ReceiptModal
        sale={receiptSale}
        settings={settings}
        onClose={() => setReceiptSale(null)}
        onNotify={notify}
      />

      {/* Lightweight Admin PIN Modal */}
      <PinModal
        open={pinModalOpen}
        expectedPin={settings.adminPin}
        onCancel={() => setPinModalOpen(false)}
        onSuccess={() => {
          setPinModalOpen(false);
          setRole('owner');
          setSearchQuery('');
          notify('Owner Hub unlocked', 'success');
        }}
      />

      {/* Toast Notifications */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
