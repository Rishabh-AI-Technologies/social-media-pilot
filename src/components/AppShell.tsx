import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Compass,
  FileEdit,
  Film,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AppNotification, NavSection, Workspace, WorkspaceUser } from '../types/pilot.ts';
import { SafeImage } from './PlatformBadge.tsx';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  user: WorkspaceUser;
  workspace: Workspace;
  notifications: AppNotification[];
  unreadInboxCount: number;
  onMarkNotificationsRead: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'accounts', label: 'Accounts', icon: Users },
  { id: 'content', label: 'Content Studio', icon: FileEdit },
  { id: 'video', label: 'Video Studio', icon: Film },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'growth', label: 'Growth & Trends', icon: TrendingUp },
  { id: 'competitors', label: 'Competitors', icon: Compass },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'monetization', label: 'Monetization', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeSection,
  onNavigate,
  user,
  workspace,
  notifications,
  unreadInboxCount,
  onMarkNotificationsRead,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const activeItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#FFFFFF] text-[#19242D]">
      {/* Desktop Dark Navy Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-[#182638] text-white border-r border-[#1F3147]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-[#18A66A] flex items-center justify-center font-bold text-white text-sm shrink-0">
            SP
          </div>
          <span className="font-semibold text-[15px] tracking-tight whitespace-nowrap truncate">
            Social Media Pilot
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#18A66A] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'inbox' && unreadInboxCount > 0 && (
                  <span className="text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-white/15 text-white">
                    {unreadInboxCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <SafeImage
              src={user.avatarUrl || '/src/assets/images/avatar_creator_profile_1797526643084.jpg'}
              alt={user.name || user.email}
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/20"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white truncate">{workspace.brandName}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#182638] text-white flex flex-col h-full z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <span className="font-semibold text-sm">Social Media Pilot</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-md text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-[#18A66A] text-white' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-[#FFFFFF] border-b border-[#E5EBE7] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5EBE7] text-[#19242D] hover:bg-[#F6F8F7]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] hidden sm:inline truncate">{workspace.name}</span>
              <span className="text-[#CBD5E1] hidden sm:inline">/</span>
              <h1 className="font-semibold text-[16px] text-[#19242D] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-lg border border-[#E5EBE7] text-[#19242D] hover:bg-[#F6F8F7] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#18A66A] text-white text-[10px] font-mono-num flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5EBE7] rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E5EBE7]">
                    <span className="text-xs font-semibold text-[#19242D]">Notifications</span>
                    <button
                      type="button"
                      onClick={() => {
                        onMarkNotificationsRead();
                        setNotifOpen(false);
                      }}
                      className="text-xs font-medium text-[#18A66A] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#E5EBE7]">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#64748B]">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div key={n.id} className="py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <p className={`font-medium ${n.isRead ? 'text-[#64748B]' : 'text-[#19242D]'}`}>
                              {n.title}
                            </p>
                            {!n.isRead && <span className="text-[11px] font-medium text-[#18A66A]">New</span>}
                          </div>
                          <p className="text-[#64748B] mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNav('content')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#18A66A] hover:bg-[#148E5A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Post</span>
            </button>
          </div>
        </header>

        <main className="flex-1 bg-[#F6F8F7]/60 p-4 sm:p-6 overflow-x-hidden">
          <div className="max-w-[1360px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
