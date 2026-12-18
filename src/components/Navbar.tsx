import { useState } from 'react';
import { Lock, Menu, Search, ShoppingBag, X } from 'lucide-react';
import type { OwnerTab, UserRole } from '../types/salon';

interface NavbarProps {
  salonName: string;
  role: UserRole;
  activeTab: OwnerTab;
  searchQuery: string;
  cartCount: number;
  pinEnabled: boolean;
  onSelectTab: (tab: OwnerTab) => void;
  onSwitchRole: (role: UserRole) => void;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
}

const OWNER_TABS: { id: OwnerTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'add-sale', label: 'Add Sale' },
  { id: 'sales-list', label: 'Sales List' },
  { id: 'services', label: 'Services & Menu' },
  { id: 'settings', label: 'Settings' },
];

export function Navbar({
  salonName,
  role,
  activeTab,
  searchQuery,
  cartCount,
  pinEnabled,
  onSelectTab,
  onSwitchRole,
  onSearchChange,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleNavClick = (tab: OwnerTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E6E0D8] bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick(role === 'owner' ? 'dashboard' : 'services')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1E1E1E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {salonName}
        </button>

        {/* Primary Desktop Navigation */}
        {role === 'owner' ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm"
          >
            {OWNER_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavClick(tab.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'font-semibold text-[#1E1E1E]'
                      : 'font-medium text-[#6B635C] hover:text-[#1E1E1E]'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#1E1E1E]" />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Public navigation"
            className="hidden md:flex items-center gap-6 text-sm"
          >
            <a
              href="#menu-catalog"
              className="font-medium text-[#1E1E1E] hover:text-[#8C7A6B] transition-colors whitespace-nowrap shrink-0"
            >
              Services &amp; Menu
            </a>
            <a
              href="#inquiry-section"
              className="font-medium text-[#6B635C] hover:text-[#1E1E1E] transition-colors whitespace-nowrap shrink-0"
            >
              Book Consultation
            </a>
            <a
              href="#newsletter-section"
              className="font-medium text-[#6B635C] hover:text-[#1E1E1E] transition-colors whitespace-nowrap shrink-0"
            >
              Journal
            </a>
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop expandable search */}
          {searchOpen ? (
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#D4C5B9] bg-white px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-[#8C7A6B] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={role === 'owner' ? 'Search sales, items...' : 'Search menu...'}
                aria-label="Search salon items or sales"
                className="w-40 bg-transparent text-xs text-[#1E1E1E] placeholder:text-[#9C9288] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="text-[#8C7A6B] hover:text-[#1E1E1E] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5C5752] hover:bg-[#EFEAE4] hover:text-[#1E1E1E] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {/* Role Switcher */}
          <div className="hidden sm:flex items-center rounded-lg bg-[#EFEAE4] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onSwitchRole('public')}
              className={`rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                role === 'public'
                  ? 'bg-white text-[#1E1E1E] shadow-xs'
                  : 'text-[#6B635C] hover:text-[#1E1E1E]'
              }`}
            >
              Menu View
            </button>
            <button
              type="button"
              onClick={() => onSwitchRole('owner')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                role === 'owner'
                  ? 'bg-[#1E1E1E] text-[#FAF9F6] shadow-xs'
                  : 'text-[#6B635C] hover:text-[#1E1E1E]'
              }`}
            >
              {pinEnabled && role !== 'owner' && <Lock className="h-3 w-3" />}
              Owner Hub
            </button>
          </div>

          {/* Booking / Cart Drawer Trigger */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open booking bag (${cartCount} items)`}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4C5B9] bg-white px-3 text-xs font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Booking</span>
            <span className="tabular-nums font-semibold text-[#8C7A6B]">({cartCount})</span>
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E6E0D8] bg-white text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="animate-fade-in border-t border-[#E6E0D8] bg-[#FAF9F6] px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#E6E0D8] bg-white px-3 py-2">
            <Search className="h-4 w-4 text-[#8C7A6B] shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={role === 'owner' ? 'Search sales, items...' : 'Search services...'}
              className="w-full bg-transparent text-sm text-[#1E1E1E] placeholder:text-[#9C9288] focus:outline-none"
            />
          </div>

          <div className="mb-3 flex items-center rounded-lg bg-[#EFEAE4] p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                onSwitchRole('public');
                setMobileMenuOpen(false);
              }}
              className={`flex-1 rounded-md py-2 font-medium transition-colors cursor-pointer ${
                role === 'public' ? 'bg-white text-[#1E1E1E] shadow-xs' : 'text-[#6B635C]'
              }`}
            >
              Public Menu
            </button>
            <button
              type="button"
              onClick={() => {
                onSwitchRole('owner');
                setMobileMenuOpen(false);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1 rounded-md py-2 font-medium transition-colors cursor-pointer ${
                role === 'owner' ? 'bg-[#1E1E1E] text-[#FAF9F6] shadow-xs' : 'text-[#6B635C]'
              }`}
            >
              {pinEnabled && role !== 'owner' && <Lock className="h-3 w-3" />}
              Owner Hub
            </button>
          </div>

          {role === 'owner' ? (
            <nav className="flex flex-col divide-y divide-[#EFEAE4]">
              {OWNER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavClick(tab.id)}
                  className={`py-3 text-left text-sm transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'font-semibold text-[#1E1E1E]'
                      : 'font-medium text-[#6B635C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          ) : (
            <nav className="flex flex-col divide-y divide-[#EFEAE4]">
              <a
                href="#menu-catalog"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-sm font-medium text-[#1E1E1E]"
              >
                Services &amp; Menu
              </a>
              <a
                href="#inquiry-section"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-sm font-medium text-[#6B635C]"
              >
                Book Consultation
              </a>
              <a
                href="#newsletter-section"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-sm font-medium text-[#6B635C]"
              >
                Studio Journal
              </a>
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
