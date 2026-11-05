// Frontend/Vendor/components/VendorSidebar.js
import React, { useState } from 'react';
import {
  LayoutDashboard,
  Car,
  PlusCircle,
  Calendar,
  Activity,
  ClipboardCheck,
  Wallet,
  Landmark,
  Star,
  Bell,
  LifeBuoy,
  User,
  ShieldCheck,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  ChevronDown
} from 'lucide-react';

export default function VendorSidebar({
  activeTab,
  setActiveTab,
  currentHost,
  onOpenAddVehicle,
  onLogout,
  counts = {
    vehicles: 0,
    activeRentals: 0,
    upcomingBookings: 0,
    pendingInspections: 0,
    unreadNotifications: 0,
  },
  isMobileOpen,
  setIsMobileOpen,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const navSections = [
    {
      title: 'FLEET & OVERVIEW',
      items: [
        {
          id: 'overview',
          label: 'Dashboard Overview',
          icon: LayoutDashboard,
        },
        {
          id: 'vehicles',
          label: 'My Vehicles',
          icon: Car,
          badge: counts.vehicles > 0 ? String(counts.vehicles) : undefined,
          badgeColor: 'bg-indigo-100 text-indigo-700',
        },
        {
          id: 'add_vehicle_action',
          label: 'Add Vehicle',
          icon: PlusCircle,
          isAction: true,
          actionColor: 'text-indigo-600 hover:text-indigo-700 font-semibold',
        },
      ],
    },
    {
      title: 'BOOKINGS & TRIPS',
      items: [
        {
          id: 'bookings',
          label: 'Bookings',
          icon: Calendar,
          badge: counts.upcomingBookings > 0 ? `${counts.upcomingBookings} new` : undefined,
          badgeColor: 'bg-blue-100 text-blue-700',
        },
        {
          id: 'active_rentals',
          label: 'Active Rentals',
          icon: Activity,
          badge: counts.activeRentals > 0 ? `${counts.activeRentals} live` : undefined,
          badgeColor: 'bg-emerald-100 text-emerald-700 font-semibold',
        },
        {
          id: 'inspections',
          label: 'Pickup & Return',
          icon: ClipboardCheck,
          badge: counts.pendingInspections > 0 ? `${counts.pendingInspections}` : undefined,
          badgeColor: 'bg-amber-100 text-amber-700',
        },
      ],
    },
    {
      title: 'FINANCIALS',
      items: [
        {
          id: 'earnings',
          label: 'Earnings & 80/20',
          icon: Wallet,
        },
        {
          id: 'settlements',
          label: 'Payouts & Settlements',
          icon: Landmark,
        },
      ],
    },
    {
      title: 'FEEDBACK & SUPPORT',
      items: [
        {
          id: 'reviews',
          label: 'Reviews & Ratings',
          icon: Star,
        },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badge: counts.unreadNotifications > 0 ? String(counts.unreadNotifications) : undefined,
          badgeColor: 'bg-rose-500 text-white font-bold',
        },
        {
          id: 'support',
          label: 'Support & Disputes',
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: 'ACCOUNT & COMPLIANCE',
      items: [
        {
          id: 'profile',
          label: 'Vendor Profile',
          icon: User,
        },
        {
          id: 'kyc',
          label: 'KYC & Compliance',
          icon: ShieldCheck,
          badge: currentHost?.kycStatus === 'VERIFIED' ? 'Verified' : 'Pending',
          badgeColor: currentHost?.kycStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
        },
      ],
    },
  ];

  const handleNavClick = (item) => {
    if (item.isAction && item.id === 'add_vehicle_action') {
      onOpenAddVehicle();
    } else {
      setActiveTab(item.id);
    }
    if (setIsMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100 select-none">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 shadow-md shadow-indigo-500/25">
            <Car className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-white">
                CountryDrive
                <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  Vendor
                </span>
              </span>
              <p className="truncate text-[11px] font-medium text-slate-400">
                Host Partner Central
              </p>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Mobile Close Button */}
        {setIsMobileOpen && (
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Host Identity Card */}
      <div className="border-b border-slate-800 p-3">
        {!collapsed ? (
          <div className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-800/60 p-2.5 text-left">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-bold text-xs ring-2 ring-indigo-500/30">
                {currentHost?.name?.slice(0, 2).toUpperCase() || 'VP'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-semibold text-white">
                    {currentHost?.name || 'Vendor Partner'}
                  </p>
                  <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 ring-2 ring-emerald-400/20" title="Active Host Session" />
                </div>
                <p className="truncate text-[10px] text-slate-400">
                  {currentHost?.ownerProfile?.businessName || currentHost?.businessName || currentHost?.email || currentHost?.phone || 'Fleet Host'}
                </p>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold uppercase tracking-wider">
              {currentHost?.role || 'HOST'}
            </span>
          </div>
        ) : (
          <div className="flex justify-center py-1">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-bold text-xs ring-2 ring-indigo-500/30 cursor-pointer"
              title={`${currentHost?.name || 'Vendor'} (${currentHost?.phone || ''})`}
              onClick={() => setCollapsed(false)}
            >
              {currentHost?.name?.slice(0, 2).toUpperCase() || 'VP'}
            </div>
          </div>
        )}
      </div>

      {/* Nav Links Container */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
        {navSections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">
                {section.title}
              </p>
            )}
            {section.items.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  title={collapsed ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all ${
                    item.isAction
                      ? 'border border-dashed border-indigo-500/50 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-400'
                      : isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-semibold shadow-md shadow-indigo-600/30'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <IconComp
                    className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                      item.isAction
                        ? 'text-indigo-400'
                        : isActive
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />

                  {!collapsed && (
                    <span className="flex-1 text-left truncate">
                      {item.label}
                    </span>
                  )}

                  {!collapsed && item.badge && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold leading-tight ${
                        item.badgeColor || 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* Dot indicator when collapsed and active */}
                  {collapsed && isActive && (
                    <span className="absolute right-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer / Logout */}
      <div className="border-t border-slate-800 p-3 space-y-2">
        {!collapsed && (
          <div className="flex items-center justify-between rounded-lg bg-slate-800/40 px-3 py-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              API Synchronized
            </span>
            <span className="text-[10px] text-slate-400 font-mono">v2.4 Live</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
          title={collapsed ? 'Cookie settings' : undefined}
        >
          <Settings className="h-4 w-4 shrink-0 text-slate-400" />
          {!collapsed && <span>Cookie settings</span>}
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-rose-400" />
          {!collapsed && <span>Logout Session</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 transition-all duration-300 ease-in-out border-r border-slate-800 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] flex-1 shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
