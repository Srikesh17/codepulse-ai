import React, { useState } from 'react';
import { NavLink, Link, useNavigate, Outlet } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  Code2,
  Brain,
  BarChart3,
  User,
  LogOut,
  Menu,
  X,
  Sparkles,
  ChevronRight,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarCheck2,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import DemoNoticeBanner from '../ui/DemoNoticeBanner';

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, logout, isDemo } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Problems', path: '/problems', icon: Code2 },
    { name: 'AI Tutor', path: '/practice/two-sum', icon: Brain, badge: 'Socratic' },
    { name: 'Revisions', path: '/revision', icon: CalendarCheck2, badge: 'Spaced' },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  if (user?.role === 'admin' || user?.email?.toLowerCase().endsWith('@codepulse.ai')) {
    navItems.push({ name: 'A/B Studies', path: '/admin/experiments', icon: FlaskConical, badge: 'Admin' });
  }

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col md:flex-row">
      {}
      <header className="md:hidden border-b border-slate-800 bg-dark-900 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Activity className="w-4 h-4" />
          </div>
          <span className="font-bold text-white text-base">CodePulse AI</span>
        </Link>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-dark-900/95 border-r border-slate-800/80 flex flex-col justify-between p-3.5 backdrop-blur-md transition-all duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'w-20' : 'w-64'}`}
      >
        <div className="space-y-5">
          <div className={`flex items-center ${sidebarCollapsed ? 'flex-col gap-2' : 'justify-between'} px-1.5 pt-1`}>
            <Link to="/" className="flex items-center gap-2.5 group overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:border-emerald-400 transition-colors shadow-glow-emerald shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              {!sidebarCollapsed && (
                <div className="whitespace-nowrap">
                  <span className="font-bold text-lg tracking-tight text-white">CodePulse</span>
                  <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                    AI
                  </span>
                </div>
              )}
            </Link>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors border border-slate-800/60"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className={`px-2.5 py-2 rounded-xl bg-dark-950 border border-slate-800/80 ${sidebarCollapsed ? 'text-center' : ''}`}>
            <div className={`flex items-center gap-2.5 ${sidebarCollapsed ? 'justify-center' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {user?.name ? user.name.slice(0, 2) : 'ST'}
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {user?.name || 'Student'}
                  </p>
                  {isDemo && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      <span className="truncate">Guest Preview</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <nav className="space-y-1.5">
            {!sidebarCollapsed && (
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2 font-mono">
                Workspace
              </div>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={sidebarCollapsed ? item.name : undefined}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center ${sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'} rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span>{item.name}</span>}
                  </div>
                  {!sidebarCollapsed && item.badge && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800/80 space-y-3">
          {!sidebarCollapsed && <DemoNoticeBanner compact />}

          <button
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-2'} rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
