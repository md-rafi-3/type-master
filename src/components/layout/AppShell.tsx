import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gauge,
  Keyboard,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  Palette,
  Search,
  Settings,
  Sliders,
  Target,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MISSIONS } from '../../data/missions';
import { cn } from '../../lib/utils';
import { AppView } from '../../types/keymaster';
import { Button, Input } from '../ui/primitives';
import { AchievementsView } from '../views/AchievementsView';
import { AnalyticsView } from '../views/AnalyticsView';
import { CustomPracticeStudio } from '../views/CustomPracticeStudio';
import { DailyStreakView } from '../views/DailyStreakView';
import { DashboardView } from '../views/DashboardView';
import { KeyboardStudioView } from '../views/KeyboardStudioView';
import { LeaderboardView } from '../views/LeaderboardView';
import { MissionsView } from '../views/MissionsView';
import { ProfileView } from '../views/ProfileView';
import { RoadmapView } from '../views/RoadmapView';
import { SettingsView } from '../views/SettingsView';
import { ThemeStudioView } from '../views/ThemeStudioView';
import { TypingTestCenter } from '../views/TypingTestCenter';

interface NavGroup {
  label: string;
  items: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'LEARNING',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
      { id: 'missions', label: 'Missions', icon: Target },
      { id: 'custom-practice', label: 'Custom Practice', icon: Sliders },
      { id: 'typing-test', label: 'Typing Test', icon: Gauge },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'streak', label: 'Daily Streak', icon: Flame },
      { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    ],
  },
  {
    label: 'PERSONALIZATION',
    items: [
      { id: 'profile', label: 'My Profile', icon: User },
      { id: 'keyboard-studio', label: 'Keyboard Studio', icon: Keyboard },
      { id: 'theme-studio', label: 'Theme Studio', icon: Palette },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const AppShell: React.FC = () => {
  const {
    account,
    activeView,
    setActiveView,
    updateUiCustomization,
    openAuthModal,
    logout,
    launchPractice,
    notifications,
    markNotificationsRead,
    toastMessage,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const collapsed = account.uiCustomization.sidebarCollapsed;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { views: [], missions: [] };
    const allViews = NAV_GROUPS.flatMap((g) => g.items);
    return {
      views: allViews.filter((v) => v.label.toLowerCase().includes(q)).slice(0, 4),
      missions: MISSIONS.filter(
        (m) => m.title.toLowerCase().includes(q) || m.stageTitle.toLowerCase().includes(q)
      ).slice(0, 5),
    };
  }, [searchQuery]);

  const bg = account.uiCustomization.dashboardBg;
  const bgStyle: React.CSSProperties = {
    backgroundColor: bg.primaryColor || 'var(--km-bg)',
    backgroundImage:
      bg.type === 'custom-image' && bg.customImageUrl
        ? `url(${bg.customImageUrl})`
        : bg.type === 'gradient' || bg.type === 'animated-gradient'
        ? `linear-gradient(145deg, ${bg.primaryColor}, ${bg.secondaryColor})`
        : undefined,
    backgroundSize: bg.type === 'custom-image' ? 'cover' : undefined,
    backgroundPosition: bg.type === 'custom-image' ? 'center' : undefined,
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'roadmap':
        return <RoadmapView />;
      case 'missions':
        return <MissionsView />;
      case 'custom-practice':
        return <CustomPracticeStudio />;
      case 'typing-test':
        return <TypingTestCenter />;
      case 'analytics':
        return <AnalyticsView />;
      case 'achievements':
        return <AchievementsView />;
      case 'streak':
        return <DailyStreakView />;
      case 'leaderboard':
        return <LeaderboardView />;
      case 'profile':
        return <ProfileView />;
      case 'keyboard-studio':
        return <KeyboardStudioView />;
      case 'theme-studio':
        return <ThemeStudioView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-16 border-b shrink-0" style={{ borderColor: 'var(--km-border)' }}>
        <button
          type="button"
          onClick={() => setActiveView('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center border font-mono-km font-bold text-sm text-cyan-300 shrink-0"
            style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-primary)' }}
          >
            KM
          </div>
          {!collapsed && (
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
              KEYMASTER
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => updateUiCustomization({ sidebarCollapsed: !collapsed })}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--km-text-muted)] hover:text-[var(--km-text)] hover:bg-white/5 cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-[var(--km-text-muted)] opacity-75">
                {group.label}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  style={{
                    backgroundColor: active ? 'var(--km-surface-alt)' : 'transparent',
                    borderColor: active ? 'var(--km-primary)' : 'transparent',
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                    active
                      ? 'text-[var(--km-text)]'
                      : 'text-[var(--km-text-muted)] hover:text-[var(--km-text)] hover:bg-white/[0.03]'
                  )}
                >
                  <Icon className={cn('w-4 h-4 shrink-0', active && 'text-cyan-400')} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Account Footer */}
      <div className="p-3 border-t shrink-0" style={{ borderColor: 'var(--km-border)' }}>
        {account.isGuest ? (
          <Button
            size="sm"
            className="w-full"
            onClick={() => openAuthModal('login')}
          >
            <LogIn className="w-4 h-4" />
            {!collapsed && 'Sign In'}
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => void logout()}
          >
            <LogOut className="w-4 h-4" />
            {!collapsed && 'Sign Out'}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        'min-h-screen flex relative',
        bg.type === 'animated-gradient' && 'km-bg-animated-gradient',
        bg.type === 'pattern-grid' && 'km-bg-grid-pattern',
        bg.type === 'geometric' && 'km-bg-geometric'
      )}
      style={bgStyle}
    >
      {/* Desktop Collapsible Sidebar */}
      <aside
        style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
        className={cn(
          'hidden lg:flex flex-col border-r shrink-0 sticky top-0 h-screen transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/70 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside
            style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
            className="w-64 h-full border-r flex flex-col"
          >
            <div className="flex justify-end p-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[var(--km-text-muted)]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          style={{
            backgroundColor: account.uiCustomization.glassmorphism
              ? 'rgba(17, 24, 39, 0.72)'
              : 'var(--km-surface)',
            borderColor: 'var(--km-border)',
          }}
          className="sticky top-0 z-30 h-16 border-b px-4 sm:px-6 flex items-center justify-between gap-4 backdrop-blur-md"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border text-[var(--km-text)] cursor-pointer"
              style={{ borderColor: 'var(--km-border)' }}
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Live Search */}
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[var(--km-text-muted)]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search missions, studios, views..."
                className="pl-9 h-9 text-xs"
              />
              {searchQuery.trim().length > 0 && (
                <div
                  style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
                  className="absolute left-0 right-0 top-11 rounded-xl border shadow-2xl p-2 z-50 space-y-1"
                >
                  {searchResults.views.length === 0 && searchResults.missions.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-[var(--km-text-muted)]">
                      No matching missions or views.
                    </div>
                  ) : (
                    <>
                      {searchResults.views.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setActiveView(v.id);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs hover:bg-white/5 flex items-center justify-between cursor-pointer"
                        >
                          <span>{v.label}</span>
                          <span className="text-[var(--km-text-muted)]">View</span>
                        </button>
                      ))}
                      {searchResults.missions.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            launchPractice({ mode: m.mode, mission: m });
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs hover:bg-white/5 flex items-center justify-between cursor-pointer"
                        >
                          <span className="truncate">{m.title}</span>
                          <span className="text-cyan-400 shrink-0 ml-2">Start</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* XP Indicator */}
            <div className="hidden sm:flex items-center gap-2 font-mono-km text-xs px-2.5 py-1.5 rounded-lg border" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
              <span className="text-cyan-400 font-bold">{account.progress.xp.toLocaleString()} XP</span>
              <span className="text-[var(--km-text-muted)]" aria-hidden="true">·</span>
              <span>{account.progress.rank}</span>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  if (!notifOpen) markNotificationsRead();
                }}
                aria-label="Notifications"
                style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}
                className="relative h-9 w-9 rounded-lg border flex items-center justify-center hover:brightness-110 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-cyan-500 text-[10px] font-bold text-slate-950 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
                  className="absolute right-0 top-11 w-80 rounded-xl border shadow-2xl p-3 z-50 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-semibold pb-1 border-b" style={{ borderColor: 'var(--km-border)' }}>
                    <span>Notifications</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[var(--km-text-muted)] hover:text-[var(--km-text)] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className="text-xs rounded-lg p-2" style={{ backgroundColor: 'var(--km-surface-alt)' }}>
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-[var(--km-text-muted)] mt-0.5">{n.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar / Auth CTA */}
            {account.isGuest ? (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => openAuthModal('login')}>
                  Sign In
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('profile')}
                className="flex items-center gap-2 rounded-lg p-1 hover:bg-white/5 cursor-pointer"
              >
                <img
                  src={account.profile.avatarUrl}
                  alt={account.profile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-lg object-cover border"
                  style={{ borderColor: 'var(--km-border)' }}
                />
                <span className="hidden md:inline text-xs font-medium max-w-[110px] truncate">
                  {account.profile.displayName}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
          {renderView()}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            backgroundColor: 'var(--km-surface)',
            borderColor:
              toastMessage.type === 'error'
                ? '#EF4444'
                : toastMessage.type === 'success'
                ? '#10B981'
                : 'var(--km-primary)',
          }}
          className="fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-sm shadow-2xl max-w-sm"
        >
          {toastMessage.text}
        </div>
      )}
    </div>
  );
};
