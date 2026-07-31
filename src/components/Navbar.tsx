import React, { useEffect, useState } from 'react';
import { User, UserRole } from '../types';
import {
  UtensilsCrossed,
  LogOut,
  ShieldCheck,
  QrCode,
  ChefHat,
  UserCheck,
  LayoutDashboard,
  Menu,
  X
} from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  currentRole: UserRole;
  selectedTable: string;
  activeOrdersCount: number;
  pendingCallsCount: number;
  onSelectRoleView: (role: UserRole) => void;
  onOpenAuthModal: (requestedRole?: UserRole) => void;
  onLogout: () => void;
  onSelectTable: (tableNum: string) => void;
}

type NavRole = Extract<UserRole, 'kitchen' | 'waiter' | 'admin'>;

const TABLE_NUMBERS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'];

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  currentRole,
  selectedTable,
  activeOrdersCount,
  pendingCallsCount,
  onSelectRoleView,
  onOpenAuthModal,
  onLogout,
  onSelectTable
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  const isRoleActive = (role: NavRole) => {
    if (role === 'kitchen') return currentRole === 'kitchen';
    if (role === 'waiter') return currentRole === 'waiter';
    return currentRole === 'admin' || currentRole === 'manager';
  };

  const roleButtons: Array<{ role: NavRole; label: string; icon: React.ReactNode; badge?: number }> = [];
  if (currentUser?.role === 'kitchen') {
    roleButtons.push({
      role: 'kitchen',
      label: 'Kitchen KDS Station',
      icon: <ChefHat className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />,
      badge: activeOrdersCount
    });
  }
  if (currentUser?.role === 'waiter' || currentUser?.role === 'staff') {
    roleButtons.push({
      role: 'waiter',
      label: 'Staff Station',
      icon: <UserCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />,
      badge: pendingCallsCount
    });
  }
  if (currentUser?.role === 'admin' || currentUser?.role === 'manager') {
    roleButtons.push({
      role: 'admin',
      label: 'Admin Management',
      icon: <LayoutDashboard className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
    });
  }

  const badge = (count?: number) =>
    count !== undefined && count > 0 ? (
      <span className="px-1.5 py-0.5 bg-[#CF4500] text-white font-bold rounded-full text-[10px] leading-none">
        {count}
      </span>
    ) : null;

  const tableSelector = (id: string, className = '') => (
    <div className={`flex items-center gap-2 ${className}`}>
      <QrCode className="w-3.5 h-3.5 text-[#CF4500]" aria-hidden="true" />
      <label htmlFor={id} className="text-[#696969] font-medium cursor-pointer text-xs">
        Table QR:
      </label>
      <select
        id={id}
        value={selectedTable}
        onChange={(e) => onSelectTable(e.target.value)}
        aria-label="Select active dining table"
        className="bg-transparent font-bold text-[#141413] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded-md cursor-pointer"
      >
        {TABLE_NUMBERS.map((tbl) => (
          <option key={tbl} value={tbl}>
            {tbl}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      {/* Floating pill navigation — floats ~24px below the viewport top per DESIGN.md */}
      <header role="banner" className="fixed top-6 inset-x-0 z-40 flex justify-center px-4 sm:px-6">
        <div className="mc-nav-pill flex w-full max-w-5xl items-center justify-between gap-4 py-2.5 pl-4 pr-3 sm:pl-6 sm:pr-3">
          {/* Left: App Logo & Title */}
          <button
            onClick={() => {
              onSelectRoleView('customer');
              closeMobile();
            }}
            aria-label="Go to Customer Menu View"
            className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded-full p-1 shrink-0"
          >
            <div className="w-9 h-9 rounded-full bg-[#141413] text-[#F3F0EE] flex items-center justify-center shadow-xs group-hover:bg-[#CF4500] transition-colors">
              <UtensilsCrossed className="w-5 h-5 text-[#FCFBFA]" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-[#141413] mc-headline block leading-none">
              RestoServe
            </span>
          </button>

          {/* Center: Table Context Selector + Role Navigation (desktop) */}
          <div className="hidden md:flex items-center gap-5 min-w-0">
            {tableSelector('navbar-table-select')}
            {roleButtons.length > 0 && (
              <nav
                aria-label="Role Navigation"
                className="flex items-center gap-1 border-l border-[#141413]/10 pl-4"
              >
                {roleButtons.map((b) => (
                  <button
                    key={b.role}
                    onClick={() => onSelectRoleView(b.role)}
                    aria-label={`${b.label}${b.badge && b.badge > 0 ? ` (${b.badge} pending)` : ''}`}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isRoleActive(b.role)
                        ? 'bg-[#141413] text-white'
                        : 'text-[#141413] hover:bg-[#141413]/5'
                    }`}
                  >
                    {b.icon}
                    <span className="whitespace-nowrap">{b.label}</span>
                    {badge(b.badge)}
                  </button>
                ))}
              </nav>
            )}
          </div>

          {/* Right: Authentication & Session */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <>
                {/* Desktop: profile + logout */}
                <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#141413]/10 py-1 pl-3 pr-1">
                  <div className="flex flex-col text-right">
                    <span className="text-xs font-bold text-[#141413] leading-tight">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] text-[#CF4500] font-bold uppercase tracking-wider">
                      {currentUser.role}
                    </span>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Sign Out Session"
                    aria-label={`Sign out session for ${currentUser.name}`}
                    className="p-2 rounded-full hover:bg-red-50 text-[#696969] hover:text-red-600 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                {/* Mobile: hamburger */}
                <button
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                  className="md:hidden p-3 rounded-full hover:bg-[#141413]/5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                onClick={() => onOpenAuthModal('admin')}
                aria-label="Sign In to Staff or Admin Panel"
                className="mc-btn-primary text-xs py-2 px-4 shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <ShieldCheck className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                <span>SignIn</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile full-screen overlay menu */}
      {mobileOpen && currentUser && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col bg-[#F3F0EE]">
          <div className="flex items-center justify-between px-4 pt-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#141413] text-[#F3F0EE] flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5 text-[#FCFBFA]" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold tracking-tight text-[#141413] mc-headline">
                RestoServe
              </span>
            </div>
            <button
              onClick={closeMobile}
              aria-label="Close menu"
              className="p-3 rounded-full hover:bg-[#141413]/5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="px-5 pt-8 flex flex-col gap-3 overflow-y-auto">
            {/* Table context */}
            <div className="mc-nav-pill flex items-center gap-2.5 px-4 py-3.5">
              {tableSelector('mobile-table-select', 'flex-1')}
            </div>

            {/* Role navigation */}
            {roleButtons.length > 0 && (
              <nav aria-label="Role Navigation" className="flex flex-col gap-2.5">
                {roleButtons.map((b) => (
                  <button
                    key={b.role}
                    onClick={() => {
                      onSelectRoleView(b.role);
                      closeMobile();
                    }}
                    aria-label={`${b.label}${b.badge && b.badge > 0 ? ` (${b.badge} pending)` : ''}`}
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isRoleActive(b.role)
                        ? 'bg-[#141413] text-white'
                        : 'mc-nav-pill text-[#141413] hover:bg-[#141413]/5'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {b.icon}
                      {b.label}
                    </span>
                    {badge(b.badge)}
                  </button>
                ))}
              </nav>
            )}

            {/* Customer view */}
            <button
              onClick={() => {
                onSelectRoleView('customer');
                closeMobile();
              }}
              aria-label="Customer Menu View"
              className={`flex items-center gap-2.5 px-4 py-3.5 text-sm font-semibold rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                currentRole === 'customer'
                  ? 'bg-[#141413] text-white'
                  : 'mc-nav-pill text-[#141413] hover:bg-[#141413]/5'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 text-[#CF4500]" aria-hidden="true" />
              Customer Menu View
            </button>

            <div className="flex-1 min-h-4" />

            {/* Profile + logout */}
            <div className="mc-nav-pill flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex flex-col">
                <span className="text-sm font-bold text-[#141413]">{currentUser.name}</span>
                <span className="text-[10px] text-[#CF4500] font-bold uppercase tracking-wider">
                  {currentUser.role}
                </span>
              </div>
              <button
                onClick={() => {
                  onLogout();
                  closeMobile();
                }}
                aria-label={`Sign out session for ${currentUser.name}`}
                className="p-2.5 rounded-full hover:bg-red-50 text-[#696969] hover:text-red-600 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <LogOut className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
