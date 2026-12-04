import React, { useContext, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Box,
  Activity,
  Bell,
  DoorOpen,
  FileBarChart2,
  SlidersHorizontal,
  Lightbulb,
  UserCircle2,
  LogOut,
  Menu,
  X,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { FacilityDataContext } from '../../context/FacilityDataContext';
import { formatShortTime, humanizeAlertMessage } from '../../utils/formatters';

const ADMIN_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutGrid, end: true },
  { label: 'Hostel Explorer', to: '/admin/explorer', icon: Box },
  { label: 'Consumption', to: '/admin/consumption', icon: Activity },
  { label: 'Alerts', to: '/admin/alerts', icon: Bell, badgeKey: 'alerts' },
  { label: 'Rooms', to: '/admin/rooms', icon: DoorOpen },
  { label: 'Reports', to: '/admin/reports', icon: FileBarChart2 },
  { label: 'Settings', to: '/admin/settings', icon: SlidersHorizontal },
];

const STUDENT_NAV = [
  { label: 'My Dashboard', to: '/dashboard', icon: LayoutGrid, end: true },
  { label: 'My Consumption', to: '/student/consumption', icon: Activity },
  { label: 'My Alerts', to: '/student/alerts', icon: Bell, badgeKey: 'alerts' },
  { label: 'Saving Tips', to: '/student/tips', icon: Lightbulb },
  { label: 'My Profile', to: '/student/profile', icon: UserCircle2 },
];

const AppShell = ({ children, pageTitle }) => {
  const { user, logout } = useContext(AuthContext);
  const { alerts = [], lastSyncedAt, refreshData } = useContext(FacilityDataContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const alertsRoute = isAdmin ? '/admin/alerts' : '/student/alerts';

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Header */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#2E332B]">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#A0AA87]" />
            <span className="font-display font-semibold text-base tracking-tight text-[#F2F0E9]">
              SmartHostel
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-[#7F8376]">
              {isAdmin ? 'Admin' : 'Resident'}
            </span>
            {isMobile && (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded text-[#A4A69A] hover:text-[#F2F0E9] hover:bg-[#292D27] cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const badgeCount = item.badgeKey === 'alerts' ? alerts.length : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#292D27] text-[#F2F0E9] border-l-2 border-[#A0AA87]'
                      : 'text-[#A4A69A] hover:text-[#F2F0E9] hover:bg-[#292D27]/60'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-tech rounded bg-[#C96B60]/20 text-[#E5978E] border border-[#C96B60]/40">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Metadata */}
      <div className="p-4 border-t border-[#2E332B] space-y-2 text-[11px] text-[#7F8376]">
        <div className="flex items-center justify-between">
          <span>Facility Status</span>
          <span className="inline-flex items-center gap-1.5 text-[#A0AA87]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#829D78]" />
            Operational
          </span>
        </div>
        <div className="flex items-center justify-between font-mono-tech">
          <span>Blocks</span>
          <span className="text-[#A4A69A]">A · B · C (30 Rooms)</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#171916] text-[#F2F0E9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-[#20231E] border-r border-[#2E332B] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-full bg-[#20231E] border-r border-[#2E332B] h-full z-10">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="h-14 bg-[#171916]/95 border-b border-[#2E332B] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md bg-[#20231E] border border-[#2E332B] text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="truncate">
              <h1 className="text-sm font-semibold text-[#F2F0E9] truncate">
                {pageTitle || (isAdmin ? 'Facility Overview' : 'My Room')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Sync Timestamp & Manual Refresh */}
            <button
              type="button"
              onClick={refreshData}
              title="Refresh latest readings"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#20231E] border border-[#2E332B] hover:border-[#3E4439] text-[11px] text-[#A4A69A] hover:text-[#F2F0E9] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#858E6C]" />
              <span className="font-mono-tech">
                {lastSyncedAt ? `Updated ${formatShortTime(lastSyncedAt)}` : 'Syncing'}
              </span>
            </button>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-1.5 rounded-md bg-[#20231E] border border-[#2E332B] hover:border-[#3E4439] text-[#A4A69A] hover:text-[#F2F0E9] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#C96B60]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#20231E] border border-[#3E4439] rounded-lg shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#2E332B] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F2F0E9]">
                      Active Notices ({alerts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(alertsRoute);
                      }}
                      className="text-[11px] text-[#A0AA87] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#2E332B]">
                    {alerts.length === 0 ? (
                      <p className="p-4 text-xs text-[#A4A69A]">All monitored spaces are operating normally.</p>
                    ) : (
                      alerts.slice(0, 5).map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(alertsRoute);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#292D27] transition-colors cursor-pointer"
                        >
                          <p className="text-xs text-[#F2F0E9] leading-snug">{humanizeAlertMessage(al)}</p>
                          <p className="text-[10px] font-mono-tech text-[#7F8376] mt-1">
                            {formatShortTime(al.created_at)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#20231E] border border-[#2E332B] hover:border-[#3E4439] text-xs text-[#F2F0E9] cursor-pointer"
              >
                <span className="w-5 h-5 rounded bg-[#292D27] border border-[#3E4439] flex items-center justify-center text-[10px] font-semibold text-[#A0AA87] uppercase">
                  {user?.email?.charAt(0) || 'U'}
                </span>
                <span className="hidden md:inline max-w-[160px] truncate text-[#A4A69A]">{user?.email}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#7F8376]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#20231E] border border-[#3E4439] rounded-lg shadow-xl z-40 py-1.5">
                  <div className="px-3.5 py-2 border-b border-[#2E332B]">
                    <p className="text-xs font-medium text-[#F2F0E9] truncate">{user?.email}</p>
                    <p className="text-[11px] text-[#A4A69A] capitalize mt-0.5">
                      {isAdmin ? 'Hostel Administrator' : `Resident • Room ${user?.room_id || '—'}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(isAdmin ? '/admin/settings' : '/student/profile');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#A4A69A] hover:text-[#F2F0E9] hover:bg-[#292D27] cursor-pointer"
                  >
                    {isAdmin ? 'Facility Settings' : 'Account & Room Profile'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#E5978E] hover:bg-[#292D27] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main key={location.pathname} className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
