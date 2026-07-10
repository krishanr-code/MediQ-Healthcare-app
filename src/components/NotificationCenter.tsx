/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Bell, Check, Trash2, X, AlertTriangle, Info, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const NotificationCenter: React.FC = () => {
  const { notifications, clearNotification, markAllNotificationsRead } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      {/* Notification Trigger Bell */}
      <div className="relative" id="notif-bell-container">
        <button
          id="notif-bell-button"
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-all duration-200"
          aria-label="Notifications"
        >
          <Bell className="w-6 h-6" />
          {unreadCount > 0 && (
            <span
              id="notif-badge"
              className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white ring-2 ring-white animate-pulse"
            >
              {unreadCount}
            </span>
          )}
        </button>

        {/* Sliding Dropdown panel */}
        <AnimatePresence>
          {isOpen && (
            <>
              {/* Overlay */}
              <div
                className="fixed inset-0 z-[90] bg-transparent"
                onClick={() => setIsOpen(false)}
              />

              <motion.div
                id="notif-dropdown"
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 15, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 z-[100] overflow-hidden"
              >
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
                  <div className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">Patient Alert Center</h3>
                  </div>
                  <div className="flex gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium flex items-center gap-1 px-2 py-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                      >
                        <Check className="w-3 h-3" /> Mark read
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                      <Bell className="w-8 h-8 mx-auto mb-2 opacity-30 text-slate-500 dark:text-slate-400" />
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div
                        key={notif.id}
                        className={`p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-850 flex gap-3 ${
                          !notif.read ? 'bg-emerald-50/20 dark:bg-emerald-950/10' : ''
                        }`}
                      >
                        <div className="mt-0.5">
                          {notif.type === 'success' && (
                            <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                          )}
                          {notif.type === 'warning' && (
                            <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                          )}
                          {notif.type === 'info' && (
                            <Info className="w-4 h-4 text-sky-500 dark:text-sky-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-2">
                            <p className={`text-xs font-semibold text-slate-800 dark:text-slate-200 ${!notif.read ? 'text-emerald-950 dark:text-emerald-100 font-bold' : ''}`}>
                              {notif.title}
                            </p>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap font-mono">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            {notif.message}
                          </p>
                        </div>
                        <button
                          onClick={() => clearNotification(notif.id)}
                          className="text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 self-start transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/20 text-center border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                    Notifications automatically simulate live queue movements
                  </p>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Active Toast Notification Layer (Moved to Top Right) */}
      <div className="fixed top-18 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none">
        <AnimatePresence>
          {notifications
            .filter(n => Date.now() - n.timestamp < 6000) // Show as active toast for first 6 seconds
            .slice(0, 3) // Max 3 toasts at a time
            .map(notif => (
              <motion.div
                key={`toast-${notif.id}`}
                initial={{ opacity: 0, y: 30, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
                className="pointer-events-auto flex items-start gap-3 p-4 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-800/50"
              >
                <div className="mt-0.5">
                  {notif.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-400" />}
                  {notif.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
                  {notif.type === 'info' && <Info className="w-5 h-5 text-sky-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-white">{notif.title}</h4>
                  <p className="text-xs text-slate-300 mt-0.5 leading-normal">{notif.message}</p>
                </div>
                <button
                  onClick={() => clearNotification(notif.id)}
                  className="text-slate-400 hover:text-white rounded p-1 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
        </AnimatePresence>
      </div>
    </>
  );
};
