/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp, ScreenName } from '../context/AppContext';
import { 
  Hospital, 
  Clock, 
  BarChart3, 
  User, 
  Bot, 
  Settings, 
  Menu, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  LogOut, 
  HeartPulse, 
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QuickEmergency } from './QuickEmergency';

interface SidebarProps {
  isVisible: boolean;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isVisible, isCollapsed, setIsCollapsed }) => {
  const { 
    user, 
    currentScreen, 
    navigateTo, 
    logoutUser,
    aiChatOpen,
    setAiChatOpen,
    notifications,
    markAllNotificationsRead,
    darkMode,
    toggleDarkMode
  } = useApp();

  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [showMobileNotifDropdown, setShowMobileNotifDropdown] = useState<boolean>(false);

  // Close mobile drawer when route changes
  useEffect(() => {
    setIsMobileOpen(false);
  }, [currentScreen]);

  if (!isVisible || !user) return null;

  // Unread notifications count
  const unreadCount = notifications.filter(n => !n.read).length;

  // Helper to check if a navigation item is active
  const isTabActive = (tab: string) => {
    if (tab === 'hospitals') {
      return ['hospitals', 'hospital-detail', 'doctors', 'booking'].includes(currentScreen) && !aiChatOpen;
    }
    if (tab === 'queue-dashboard') {
      return ['queue-dashboard', 'confirmation'].includes(currentScreen) && !aiChatOpen;
    }
    if (tab === 'admin-analytics') {
      return currentScreen === 'admin-analytics' && !aiChatOpen;
    }
    if (tab === 'profile') {
      return currentScreen === 'profile' && !aiChatOpen;
    }
    if (tab === 'settings') {
      return currentScreen === 'settings' && !aiChatOpen;
    }
    if (tab === 'ai-assistant') {
      return aiChatOpen;
    }
    return false;
  };

  // Nav Item layout renderer
  const renderNavItems = (isMobileView = false) => {
    const items = [
      {
        id: 'hospitals',
        label: 'Hospitals Near You',
        icon: Hospital,
        action: () => {
          setAiChatOpen(false);
          navigateTo('hospitals');
        }
      },
      {
        id: 'queue-dashboard',
        label: 'My Queue Dashboard',
        icon: Clock,
        action: () => {
          setAiChatOpen(false);
          navigateTo('queue-dashboard');
        }
      },
      {
        id: 'admin-analytics',
        label: 'Utilization Analytics',
        icon: BarChart3,
        action: () => {
          setAiChatOpen(false);
          navigateTo('admin-analytics');
        }
      },
      {
        id: 'ai-assistant',
        label: 'AI Healthcare Assistant',
        icon: Bot,
        action: () => {
          setAiChatOpen(!aiChatOpen);
        }
      },
      {
        id: 'profile',
        label: 'My Profile',
        icon: User,
        action: () => {
          setAiChatOpen(false);
          navigateTo('profile');
        }
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
        action: () => {
          setAiChatOpen(false);
          navigateTo('settings');
        }
      }
    ];

    return (
      <nav className="flex-1 px-4 py-4 space-y-2.5 overflow-y-auto overflow-x-hidden">
        {items.map((item) => {
          const active = isTabActive(item.id);
          const Icon = item.icon;
          const showLabel = !isCollapsed || isMobileView;

          return (
            <button
              key={item.id}
              onClick={item.action}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer select-none group relative ${
                active 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-semibold' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <div className="relative flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors'}`} />
                {item.id === 'ai-assistant' && !active && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                )}
              </div>

              {showLabel ? (
                <span className="text-sm font-medium tracking-wide truncate whitespace-nowrap">
                  {item.label}
                </span>
              ) : (
                // Floating tooltip for collapsed sidebar
                <div className="absolute left-full ml-4 px-2.5 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 shadow-lg pointer-events-none whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>
    );
  };

  return (
    <>
      {/* ========================================================= */}
      {/* MOBILE HEADER BAR (visible only on mobile/tablet viewport) */}
      {/* ========================================================= */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm z-40 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex items-center gap-1.5" onClick={() => navigateTo('hospitals')}>
            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950 rounded-lg">
              <HeartPulse className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="text-base font-black tracking-tight text-slate-800 dark:text-white uppercase font-sans">
              Medi<span className="text-indigo-600 dark:text-indigo-400">Q</span>
            </span>
          </div>
        </div>

        {/* Mobile Quick Actions (Emergency & Notification badge) */}
        <div className="flex items-center gap-2">
          <QuickEmergency isCollapsed={true} />
          
          {/* Simple notification counter that navigates to Queue/Notification Center */}
          <button 
            onClick={() => {
              setAiChatOpen(false);
              navigateTo('profile'); // Can jump to profile or toggle notifications
            }}
            className="relative p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full cursor-pointer"
          >
            <Bell className="w-5.5 h-5.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[8px] font-bold text-white ring-2 ring-white animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* MOBILE DRAWER (Slides from left on mobile menu trigger)  */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex" id="mobile-sidebar-drawer">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Slide-out Sidebar */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 shadow-2xl flex flex-col z-10"
            >
              {/* Top Row / Logo & Close */}
              <div className="h-16 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950 rounded-lg">
                    <HeartPulse className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <span className="text-lg font-black tracking-tight text-slate-800 dark:text-white uppercase font-sans">
                    Medi<span className="text-indigo-600 dark:text-indigo-400">Q</span>
                  </span>
                </div>
                
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Items */}
              {renderNavItems(true)}

              {/* Bottom Section */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/20">
                <div className="px-1">
                  <QuickEmergency isCollapsed={false} />
                </div>

                {/* User avatar & info */}
                <div className="flex items-center gap-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
                  <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center border border-indigo-200/50 uppercase">
                    {user.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{user.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setIsMobileOpen(false);
                      logoutUser();
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-all cursor-pointer"
                    title="Log Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* DESKTOP SIDEBAR (Permanent layout, collapsible)          */}
      {/* ========================================================= */}
      <motion.aside
        animate={{ width: isCollapsed ? 80 : 280 }}
        transition={{ type: 'spring', damping: 20, stiffness: 150 }}
        className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 bg-white dark:bg-slate-900 border-r border-slate-200/65 dark:border-slate-800/80 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-30 rounded-r-2xl overflow-visible"
        id="desktop-sidebar"
      >
        {/* Header Section (Logo + App Name) */}
        <div className="h-16 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between overflow-hidden shrink-0">
          <div className="flex items-center gap-2.5">
            {isCollapsed ? (
              <div className="flex flex-col items-center">
                <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950 rounded-lg shrink-0">
                  <HeartPulse className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse-slow" />
                </div>
                <span className="text-[10px] font-black tracking-tight text-indigo-600 dark:text-indigo-400 uppercase font-sans mt-0.5 leading-none select-none">
                  MediQ
                </span>
              </div>
            ) : (
              <>
                <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950 rounded-lg shrink-0">
                  <HeartPulse className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-pulse-slow" />
                </div>
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-lg font-black tracking-tight text-slate-800 dark:text-white uppercase font-sans"
                >
                  Medi<span className="text-indigo-600 dark:text-indigo-400">Q</span>
                </motion.span>
              </>
            )}
          </div>

          {/* Collapse toggle arrow button */}
          {!isCollapsed && (
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-all cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-750"
              title="Collapse Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed expand drawer button float */}
        {isCollapsed && (
          <button
            onClick={() => setIsCollapsed(false)}
            className="absolute top-18 -right-3.5 h-7 w-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-full shadow-md flex items-center justify-center transition-all cursor-pointer z-50 hover:scale-105"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Navigation Area */}
        {renderNavItems(false)}

        {/* Bottom Section */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/55 dark:bg-slate-950/25 rounded-br-2xl shrink-0 overflow-hidden">
          
          {/* Quick Emergency integration */}
          <div className="w-full flex justify-center">
            <QuickEmergency isCollapsed={isCollapsed} />
          </div>

          {/* User Profile avatar row */}
          <div className={`flex items-center ${isCollapsed ? 'justify-center p-1' : 'gap-3 p-2 bg-slate-100/50 dark:bg-slate-800/45 rounded-xl'} transition-all duration-200`}>
            {isCollapsed ? (
              <button
                onClick={() => {
                  setAiChatOpen(false);
                  navigateTo('profile');
                }}
                className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center border border-indigo-200/55 hover:border-indigo-500 transition-all uppercase cursor-pointer"
                title={`${user.name} - View Profile`}
              >
                {user.name.charAt(0)}
              </button>
            ) : (
              <>
                <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-black flex items-center justify-center border border-indigo-200/40 uppercase shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => { setAiChatOpen(false); navigateTo('profile'); }}>
                  <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate leading-none hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5 leading-none">
                    {user.email}
                  </p>
                </div>
                
                <button
                  onClick={toggleDarkMode}
                  className="p-1.5 text-slate-400 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-lg transition-all cursor-pointer shrink-0"
                  title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                  {darkMode ? <Sun className="w-4 h-4 text-amber-500 animate-pulse-slow" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  onClick={logoutUser}
                  className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-all cursor-pointer shrink-0"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </motion.aside>
    </>
  );
};
