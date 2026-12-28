import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Terminal,
  FolderKanban,
  History,
  Activity,
  BarChart3,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from '../common/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workspace', label: 'API Workspace', icon: Terminal },
  { to: '/collections', label: 'Collections', icon: FolderKanban },
  { to: '/history', label: 'Request History', icon: History },
  { to: '/monitoring', label: 'Monitoring', icon: Activity },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#212A31] text-[#D3D9D4] border-r border-[#2E3944]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#2E3944]">
        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className="inline-flex items-center gap-2.5">
          <Logo size={30} showText={false} />
          <span className="font-display text-[18px] font-extrabold tracking-tight text-white">
            Endpoint<span className="text-[#748D92]">X</span>
          </span>
        </NavLink>
        <button
          type="button"
          className="lg:hidden rounded-lg p-1 text-[#748D92] hover:bg-[#2E3944] hover:text-white cursor-pointer"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-[#748D92]">
          Workspace
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-[#124E66] text-white shadow-sm'
                  : 'text-[#D3D9D4]/80 hover:bg-[#2E3944] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-[#748D92] group-hover:text-[#D3D9D4]'
                  }`}
                />
                <span>{label}</span>
                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#D3D9D4]" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#2E3944] p-3 space-y-2">
        <div className="flex items-center gap-3 rounded-xl bg-[#2E3944]/75 border border-[#748D92]/20 px-3 py-2.5">
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#124E66] to-[#748D92] text-xs font-bold text-white shadow-sm">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-[#D3D9D4]/70">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-transparent px-3 py-2 text-xs font-semibold text-[#D3D9D4]/80 hover:bg-rose-500/15 hover:text-rose-200 hover:border-rose-400/25 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      {/* desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#212A31]/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* main content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#D3D9D4] bg-white/85 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#2E3944] hover:bg-[#E6ECE9] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden sm:inline text-[11px] font-semibold tracking-widest text-[#748D92] uppercase">
              Test · Trace · Monitor · Optimize
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#124E66]/20 bg-[#124E66]/8 px-3 py-1 text-[11px] font-semibold text-[#124E66]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#124E66] opacity-55" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#124E66]" />
              </span>
              Live session
            </span>
          </div>
        </header>

        <main
          key={location.pathname}
          className="animate-page-in flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
