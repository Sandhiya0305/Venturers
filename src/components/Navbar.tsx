import React from 'react';
import { User, UserRole } from '../types';
import { UtensilsCrossed, LogOut, ShieldCheck, QrCode, ChefHat, UserCheck, LayoutDashboard } from 'lucide-react';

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
  return (
    <header role="banner" className="sticky top-0 z-40 bg-[#F3F0EE]/95 backdrop-blur-md border-b border-[#141413]/10 py-3 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Left: App Logo & Title */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onSelectRoleView('customer')}
            aria-label="Go to Customer Menu View"
            className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded-xl p-1"
          >
            <div className="w-9 h-9 rounded-xl bg-[#141413] text-[#F3F0EE] flex items-center justify-center shadow-xs group-hover:bg-[#CF4500] transition-colors">
              <UtensilsCrossed className="w-5 h-5 text-[#FCFBFA]" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#141413] mc-headline block leading-none">
                RestoServe
              </span>
            </div>
          </button>
        </div>

        {/* Center: Table Context Selector */}
        <div className="hidden sm:flex items-center gap-2 bg-white border border-[#141413]/10 px-3.5 py-1.5 rounded-full text-xs shadow-2xs">
          <QrCode className="w-3.5 h-3.5 text-[#CF4500]" aria-hidden="true" />
          <label htmlFor="navbar-table-select" className="text-[#696969] font-medium cursor-pointer">
            Table QR:
          </label>
          <select
            id="navbar-table-select"
            value={selectedTable}
            onChange={(e) => onSelectTable(e.target.value)}
            aria-label="Select active dining table"
            className="bg-transparent font-bold text-[#141413] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded-md cursor-pointer"
          >
            {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'].map((tbl) => (
              <option key={tbl} value={tbl}>
                {tbl}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Authentication & Strict Role Access */}
        <div className="flex items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2">
              {/* STRICT RBAC NAVIGATION */}
              <nav aria-label="Role Navigation" className="hidden md:flex items-center gap-1 bg-white border border-[#141413]/10 p-1 rounded-full text-xs">
                {currentUser.role === 'kitchen' && (
                  <button
                    onClick={() => onSelectRoleView('kitchen')}
                    aria-label={`Kitchen KDS Station (${activeOrdersCount} active orders)`}
                    className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      currentRole === 'kitchen' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#141413]/5'
                    }`}
                  >
                    <ChefHat className="w-3.5 h-3.5 text-[#F79E1B]" aria-hidden="true" />
                    <span>Kitchen KDS Station</span>
                    {activeOrdersCount > 0 && (
                      <span className="px-1.5 py-0.2 bg-[#CF4500] text-white font-bold rounded-full text-[10px]">
                        {activeOrdersCount}
                      </span>
                    )}
                  </button>
                )}

                {(currentUser.role === 'waiter' || (currentUser.role as string) === 'staff') && (
                  <button
                    onClick={() => onSelectRoleView('waiter')}
                    aria-label={`Staff Station (${pendingCallsCount} pending calls)`}
                    className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      currentRole === 'waiter' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#141413]/5'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Staff Station</span>
                    {pendingCallsCount > 0 && (
                      <span className="px-1.5 py-0.2 bg-[#CF4500] text-white font-bold rounded-full text-[10px]">
                        {pendingCallsCount}
                      </span>
                    )}
                  </button>
                )}

                {(currentUser.role === 'admin' || currentUser.role === 'manager') && (
                  <button
                    onClick={() => onSelectRoleView('admin')}
                    aria-label="Admin Management Dashboard"
                    className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      currentRole === 'admin' || currentRole === 'manager' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#141413]/5'
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#F79E1B]" aria-hidden="true" />
                    <span>Admin Management</span>
                  </button>
                )}
              </nav>

              {/* Staff Profile & Logout */}
              <div className="flex items-center gap-2 bg-white border border-[#141413]/10 px-3 py-1.5 rounded-full shadow-2xs">
                <div className="flex flex-col text-right">
                  <span className="text-xs font-bold text-[#141413]">{currentUser.name}</span>
                  <span className="text-[10px] text-[#CF4500] font-bold uppercase tracking-wider">{currentUser.role}</span>
                </div>
                <button
                  onClick={onLogout}
                  title="Sign Out Session"
                  aria-label={`Sign out session for ${currentUser.name}`}
                  className="p-1.5 rounded-full hover:bg-red-50 text-[#696969] hover:text-red-600 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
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
  );
};
