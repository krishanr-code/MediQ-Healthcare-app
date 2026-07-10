/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Settings, Moon, Sun, Shield, Bell, AlertCircle, Sparkles, Lock, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

export const SettingsScreen: React.FC = () => {
  const { darkMode, toggleDarkMode, user } = useApp();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [priorityAlerts, setPriorityAlerts] = useState(true);
  const [emailDigest, setEmailDigest] = useState(false);

  return (
    <div className="max-w-4xl mx-auto space-y-6" id="settings-screen-container">
      {/* Settings Screen Header */}
      <div className="bg-gradient-to-r from-slate-800 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden" id="settings-hero-card">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full translate-x-16 -translate-y-16 pointer-events-none" />
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-white/5 rounded-full translate-y-10 pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 text-white shadow-inner shrink-0">
            <Settings className="w-10 h-10 text-indigo-200 animate-spin-slow" />
          </div>
          <div className="text-center sm:text-left space-y-1 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-xs font-bold uppercase tracking-wider font-mono text-indigo-100">
              <Shield className="w-3.5 h-3.5 text-emerald-400" /> System & Preferences
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">Application Settings</h1>
            <p className="text-sm text-indigo-100/80 font-medium">Configure your display theme, patient alerts, and cryptographic session parameters.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Navigation or general details */}
        <div className="space-y-6 md:col-span-1">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500" />
              Security Standard
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              MediQ uses end-to-end field-level cryptographic storage. Your personal information is encrypted with <strong className="text-indigo-600 dark:text-indigo-400 font-mono">AES-256-CBC</strong> prior to being written to storage.
            </p>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">Database Protected</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-mono">Zero Plaintext Sensitive Rows</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings controls */}
        <div className="space-y-6 md:col-span-2">
          {/* Theme Settings Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <Moon className="w-4 h-4 text-indigo-500" />
              Visual Themes
            </h3>

            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-2xl transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl text-indigo-600 dark:text-indigo-400">
                  {darkMode ? <Moon className="w-5 h-5 animate-pulse" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200 block">Dark Color Theme</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">Reduces eye fatigue in dim clinical surroundings</span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleDarkMode}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  darkMode ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
                }`}
                role="switch"
                aria-checked={darkMode}
                id="darkmode-toggle"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    darkMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Patient Alert Settings Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-500" />
              Notification Center Preferences
            </h3>

            <div className="space-y-3">
              {/* Sound toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40 rounded-2xl">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Enable Alert Sound</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Plays a subtle tone on immediate queue state updates</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    soundEnabled ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                      soundEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Priority Alerts */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40 rounded-2xl">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Priority Shift Alerts</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Immediate alert if an incoming emergency pushes your queue back</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPriorityAlerts(!priorityAlerts)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    priorityAlerts ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                      priorityAlerts ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Email Digest */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40 rounded-2xl">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Email Consult Summaries</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Receive a secure PDF report of doctor diagnostic summaries</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailDigest(!emailDigest)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    emailDigest ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                      emailDigest ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
