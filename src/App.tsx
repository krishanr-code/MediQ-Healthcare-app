/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { NotificationCenter } from './components/NotificationCenter';
import { QuickEmergency } from './components/QuickEmergency';
import { LoginScreen } from './components/LoginScreen';
import { HospitalsScreen } from './components/HospitalsScreen';
import { HospitalDetailScreen } from './components/HospitalDetailScreen';
import { DoctorsScreen } from './components/DoctorsScreen';
import { BookingScreen } from './components/BookingScreen';
import { ConfirmationScreen } from './components/ConfirmationScreen';
import { QueueDashboardScreen } from './components/QueueDashboardScreen';
import { AdminAnalyticsScreen } from './components/AdminAnalyticsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SettingsScreen } from './components/SettingsScreen';
import AIAssistant from './components/AIAssistant';
import { Sidebar } from './components/Sidebar';
import { HeartPulse, Building2, Clock, BarChart3, LogOut, Heart, User, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Heartbeat ECG waveform signature divider
const ECGWaveform: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={`w-full h-8 flex items-center justify-center opacity-40 select-none ${className}`} id="ecg-container">
      <svg viewBox="0 0 300 40" className="w-full max-w-lg h-full" id="ecg-svg">
        <path
          d="M 0 20 L 60 20 L 70 20 L 80 10 L 90 30 L 100 20 L 120 20 L 130 5 L 140 35 L 150 20 L 170 20 L 180 15 L 190 25 L 200 20 L 300 20"
          fill="none"
          stroke="#4f46e5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-[1.5]"
          style={{
            strokeDasharray: '600',
            strokeDashoffset: '0',
          }}
        />
      </svg>
    </div>
  );
};

const DashboardShell: React.FC = () => {
  const { currentScreen, user, logoutUser, navigateTo } = useApp();

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'login':
        return <LoginScreen />;
      case 'hospitals':
        return <HospitalsScreen />;
      case 'hospital-detail':
        return <HospitalDetailScreen />;
      case 'doctors':
        return <DoctorsScreen />;
      case 'booking':
        return <BookingScreen />;
      case 'confirmation':
        return <ConfirmationScreen />;
      case 'queue-dashboard':
        return <QueueDashboardScreen />;
      case 'admin-analytics':
        return <AdminAnalyticsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <HospitalsScreen />;
    }
  };

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1280;
    }
    return false;
  });

  if (!user) {
    return <LoginScreen />;
  }

  const showSidebar = currentScreen !== 'login';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans flex transition-colors duration-200" id="dashboard-outer-shell">
      {/* Fixed Vertical Left Sidebar */}
      <Sidebar 
        isVisible={showSidebar} 
        isCollapsed={isSidebarCollapsed} 
        setIsCollapsed={setIsSidebarCollapsed} 
      />

      {/* Main content area */}
      <div 
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          showSidebar 
            ? `pt-16 md:pt-0 ${isSidebarCollapsed ? 'md:pl-[80px]' : 'md:pl-[280px]'}` 
            : ''
        }`}
        id="dashboard-main-area"
      >
        {/* Main Header Bar for Desktop */}
        {showSidebar && (
          <header className="hidden md:flex relative z-40 h-16 px-8 border-b border-slate-200/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md items-center justify-between shrink-0" id="desktop-top-header">
            <div>
              <h1 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                {currentScreen === 'hospitals' ? 'Hospital Directory' :
                 currentScreen === 'hospital-detail' ? 'Medical Center Profile' :
                 currentScreen === 'doctors' ? 'Specialist Roster' :
                 currentScreen === 'booking' ? 'Reservation System' :
                 currentScreen === 'confirmation' ? 'Appointment Confirmation' :
                 currentScreen === 'queue-dashboard' ? 'Active Queue Monitor' :
                 currentScreen === 'admin-analytics' ? 'System Utilization Analytics' :
                 currentScreen === 'profile' ? 'User Settings & Records' : currentScreen === 'settings' ? 'Application Configuration' : 'MediQ Dashboard'}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <NotificationCenter />
              <QuickEmergency isCollapsed={false} />
            </div>
          </header>
        )}

        {/* Main Container Render Slot */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1" id="main-render-container">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScreen}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.18 }}
            >
              {renderActiveScreen()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* ECG signature element above footer */}
        <ECGWaveform className="mt-8 mb-4 hidden md:flex shrink-0" />

        {/* Footnote */}
        <footer className="text-center text-[10px] text-slate-400 dark:text-slate-500 py-4 max-w-xs mx-auto font-medium shrink-0" id="system-footer">
          MediQ Secure Sandbox • Left Sidebar Premium Navigation
        </footer>
      </div>

      {/* Floating Smart AI Healthcare Assistant */}
      <AIAssistant />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <DashboardShell />
    </AppProvider>
  );
}
