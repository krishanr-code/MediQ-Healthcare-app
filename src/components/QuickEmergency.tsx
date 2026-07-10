/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Hospital } from '../types';
import { LiveLocationMap } from './LiveLocationMap';
import { 
  AlertOctagon, 
  Phone, 
  MapPin, 
  Car, 
  Footprints, 
  X, 
  User, 
  Compass, 
  ExternalLink,
  ShieldAlert,
  Map,
  Navigation,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QuickEmergencyProps {
  isCollapsed?: boolean;
}

export const QuickEmergency: React.FC<QuickEmergencyProps> = ({ isCollapsed = false }) => {
  const { 
    user, 
    hospitals, 
    gpsCoords, 
    gpsAddress, 
    gpsStatus, 
    startWatchingLocation, 
    isGpsConnected 
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [travelMode, setTravelMode] = useState<'driving' | 'walking'>('driving');

  // Find the closest hospital ER
  const closestER = useMemo(() => {
    if (!hospitals || hospitals.length === 0) return null;
    return [...hospitals].sort((a, b) => a.distance - b.distance)[0];
  }, [hospitals]);

  // Generate a mock direct ER hotline for each hospital
  const erHotline = useMemo(() => {
    if (!closestER) return '+1 (555) 911-0100';
    // Clean ID to make a stable unique number
    const numericId = closestER.id.replace(/\D/g, '') || '101';
    return `+1 (555) 911-0${numericId}`;
  }, [closestER]);

  // Handle emergency call simulations
  const [simulatedCallText, setSimulatedCallText] = useState<string | null>(null);
  const triggerSimulatedCall = (name: string, number: string) => {
    setSimulatedCallText(`Dialing ${name} (${number})...`);
    setTimeout(() => {
      setSimulatedCallText(null);
    }, 3000);
  };

  return (
    <>
      {/* 🚨 Quick Emergency Button */}
      {isCollapsed ? (
        <button
          id="btn-quick-emergency"
          onClick={() => setIsOpen(true)}
          className="h-12 w-12 flex items-center justify-center bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-full shadow-lg hover:shadow-rose-600/35 transition-all duration-200 cursor-pointer select-none border border-rose-500 animate-pulse-slow group relative shrink-0"
          title="Immediate Emergency Assistance"
        >
          <AlertOctagon className="w-5 h-5 text-white" />
          <div className="absolute left-full ml-4 px-2.5 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 shadow-lg pointer-events-none whitespace-nowrap z-50">
            Quick Emergency Assistance
          </div>
        </button>
      ) : (
        <button
          id="btn-quick-emergency"
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-extrabold text-xs tracking-wider uppercase rounded-xl shadow-md hover:shadow-rose-600/20 transition-all duration-200 cursor-pointer select-none border border-rose-500/80 animate-pulse-slow"
          title="Immediate Emergency Assistance"
        >
          <AlertOctagon className="w-4 h-4 text-white animate-pulse" />
          <span>Quick Emergency</span>
        </button>
      )}

      {/* Modal Overlay */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto" id="emergency-modal-portal">
            {/* Dark Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
              id="emergency-modal-backdrop"
            />

            {/* Modal Body Container */}
            <div className="flex min-h-screen items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', duration: 0.4 }}
                className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden z-50 flex flex-col max-h-[90vh]"
                id="emergency-modal-content"
              >
                {/* Header Banner */}
                <div className="bg-rose-600 text-white px-6 py-4 flex items-center justify-between" id="emergency-modal-header">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-rose-700/50 rounded-lg">
                      <ShieldAlert className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-lg md:text-xl font-black tracking-tight uppercase font-mono">
                        Emergency Response Desk
                      </h2>
                      <p className="text-xs text-rose-100 font-medium">
                        Immediate assistance, nearby ER routing & active hotlines
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 hover:bg-rose-700 rounded-lg text-rose-100 hover:text-white transition-colors cursor-pointer"
                    aria-label="Close dialog"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Simulated Call Notification Bar */}
                <AnimatePresence>
                  {simulatedCallText && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-emerald-500 text-white font-mono text-center text-xs py-2 px-4 font-semibold flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4.5 h-4.5 animate-bounce" />
                      {simulatedCallText}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Content Frame */}
                <div className="p-6 overflow-y-auto flex-1 space-y-6" id="emergency-modal-body">
                  
                  {/* Warning Callout */}
                  <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 flex gap-3 items-start" id="emergency-disclaimer">
                    <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-rose-900 leading-relaxed">
                      <strong className="font-bold">CRITICAL WARNING:</strong> If you or someone you are with is suffering from severe chest pain, major blood loss, severe head trauma, or sudden paralysis, dial <strong className="font-extrabold text-rose-700">911</strong> immediately. Do not attempt to drive yourself if your safety is compromised.
                    </div>
                  </div>

                  {/* Dual Grid Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* Left Column: Direct Contacts (4 cols on large screens) */}
                    <div className="lg:col-span-5 space-y-6">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">
                          Direct Hotline Links
                        </h3>
                        <div className="space-y-3">
                          {/* 911 National Emergency */}
                          <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center justify-between hover:bg-slate-100/55 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-rose-100 text-rose-700 rounded-lg font-black text-sm">
                                911
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800">National Emergency</h4>
                                <p className="text-[11px] text-slate-500">Ambulance, Police, Rescue</p>
                              </div>
                            </div>
                            <button
                              onClick={() => triggerSimulatedCall('National Emergency Services', '911')}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" /> Call
                            </button>
                          </div>

                          {/* 112 International Rescue */}
                          <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center justify-between hover:bg-slate-100/55 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-amber-100 text-amber-700 rounded-lg font-black text-sm">
                                112
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800">International SOS</h4>
                                <p className="text-[11px] text-slate-500">Global Standard Emergency</p>
                              </div>
                            </div>
                            <button
                              onClick={() => triggerSimulatedCall('International SOS', '112')}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-950 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" /> Call
                            </button>
                          </div>

                          {/* Personal Emergency Contact */}
                          {user && user.emergencyContactPhone && (
                            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 space-y-2.5">
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-indigo-600" />
                                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 font-mono">
                                  Your Personal Emergency Contact
                                </h4>
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-sm font-bold text-slate-800">{user.emergencyContactName}</p>
                                  <p className="text-[11px] text-slate-500 font-mono">{user.emergencyContactPhone}</p>
                                </div>
                                <button
                                  onClick={() => triggerSimulatedCall(user.emergencyContactName, user.emergencyContactPhone)}
                                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Phone className="w-3.5 h-3.5" /> Call
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* GPS coordinates & state */}
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                            My GPS Coordinates
                          </span>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            isGpsConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {gpsStatus.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-700 leading-tight">
                          {gpsAddress}
                        </p>
                        {gpsCoords && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            Lat: {gpsCoords.lat.toFixed(5)}, Lon: {gpsCoords.lon.toFixed(5)}
                          </p>
                        )}
                        {!isGpsConnected && (
                          <button
                            onClick={startWatchingLocation}
                            className="w-full py-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-[10px] font-bold text-slate-700 transition-colors cursor-pointer"
                          >
                            Acquire High Accuracy GPS Signal
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Closest ER & Map (7 cols on large screens) */}
                    <div className="lg:col-span-7 space-y-6">
                      {closestER ? (
                        <div className="border border-slate-100 rounded-xl p-5 bg-slate-50/30 space-y-4">
                          {/* Title / ER Card header */}
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase rounded-full mb-1">
                                Closest Emergency Room
                              </div>
                              <h3 className="text-base font-black text-slate-800">{closestER.name}</h3>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                {closestER.address}
                              </p>
                            </div>

                            {/* Direct ER hotline button */}
                            <button
                              onClick={() => triggerSimulatedCall(`${closestER.name} ER Desk`, erHotline)}
                              className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-xs font-extrabold transition-all flex flex-col items-center gap-0.5 shrink-0 cursor-pointer"
                            >
                              <Phone className="w-4 h-4" />
                              <span className="text-[8px] uppercase font-mono tracking-wider">Hotline</span>
                            </button>
                          </div>

                          {/* Wait time & Busyness Indicator */}
                          <div className="grid grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                            <div className="text-center">
                              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">
                                Distance
                              </span>
                              <span className="text-sm font-black text-indigo-600">
                                {closestER.distance.toFixed(1)} km
                              </span>
                            </div>
                            <div className="text-center border-x border-slate-100">
                              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">
                                ER Wait Time
                              </span>
                              <span className="text-sm font-black text-slate-700">
                                ~{closestER.estWaitTime} mins
                              </span>
                            </div>
                            <div className="text-center">
                              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">
                                ER Capacity
                              </span>
                              <span className={`text-sm font-black ${
                                closestER.busyness > 75 ? 'text-rose-600 animate-pulse' : 'text-emerald-600'
                              }`}>
                                {closestER.busyness}% Busy
                              </span>
                            </div>
                          </div>

                          {/* Mini Map Navigation Container */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Map className="w-4 h-4 text-rose-600" />
                                <span className="text-xs font-bold text-slate-700">Emergency Route map</span>
                              </div>
                              {/* Toggle driving vs walking */}
                              <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                                <button
                                  onClick={() => setTravelMode('driving')}
                                  className={`px-2 py-1 text-[9px] font-bold rounded-md flex items-center gap-1 transition-colors cursor-pointer ${
                                    travelMode === 'driving' 
                                      ? 'bg-white text-slate-800 shadow-xs' 
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  <Car className="w-3 h-3" /> Driving (~{closestER.drivingTime ?? Math.max(1, Math.round(closestER.distance * 1.5))}m)
                                </button>
                                <button
                                  onClick={() => setTravelMode('walking')}
                                  className={`px-2 py-1 text-[9px] font-bold rounded-md flex items-center gap-1 transition-colors cursor-pointer ${
                                    travelMode === 'walking' 
                                      ? 'bg-white text-slate-800 shadow-xs' 
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  <Footprints className="w-3 h-3" /> Walking (~{closestER.walkingTime ?? Math.max(1, Math.round(closestER.distance * 12))}m)
                                </button>
                              </div>
                            </div>

                            {/* Leaflet LiveLocationMap embedded */}
                            <div className="h-44 md:h-52 w-full rounded-xl border border-slate-200 overflow-hidden relative shadow-inner">
                              <LiveLocationMap 
                                userCoords={gpsCoords || { lat: 37.7749, lon: -122.4194 }} 
                                hospitals={[closestER]} 
                              />
                            </div>
                          </div>

                          {/* Step-by-Step Directions */}
                          <div className="bg-white border border-slate-100 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Navigation className="w-4 h-4 text-rose-600 animate-bounce" />
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 font-mono">
                                Immediate Navigation Directions
                              </h4>
                            </div>
                            <ol className="text-xs text-slate-600 space-y-2.5 pl-1" id="emergency-step-by-step">
                              <li className="flex items-start gap-2">
                                <span className="h-5 w-5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-black flex items-center justify-center shrink-0 border border-rose-100 mt-0.5">
                                  1
                                </span>
                                <p className="leading-normal">
                                  Exit immediately from current position: <strong className="font-semibold text-slate-800">{gpsAddress}</strong>.
                                </p>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="h-5 w-5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-black flex items-center justify-center shrink-0 border border-rose-100 mt-0.5">
                                  2
                                </span>
                                <p className="leading-normal">
                                  {travelMode === 'driving' 
                                    ? `Drive East on main thoroughfare for ${closestER.distance.toFixed(1)} km. Use hazards if necessary.`
                                    : `Walk Eastbound towards Broadway Boulevard direct pathway, staying on well-lit sidewalks.`
                                  }
                                </p>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="h-5 w-5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-black flex items-center justify-center shrink-0 border border-rose-100 mt-0.5">
                                  3
                                </span>
                                <p className="leading-normal">
                                  Follow emergency signage to <strong className="font-semibold text-slate-800">{closestER.name}</strong>. The Emergency Room entrance is located on the North-West side of the facility.
                                </p>
                              </li>
                            </ol>
                            <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                              <p className="text-[10px] text-slate-400 font-medium">
                                Emergency dispatch coordinates synchronized live.
                              </p>
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${closestER.lat ?? 37.7749},${closestER.lon ?? -122.4194}`}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="px-3 py-1.5 bg-slate-800 hover:bg-black text-white rounded-lg text-[10px] font-bold flex items-center gap-1 hover:shadow-md transition-all shrink-0 cursor-pointer"
                              >
                                Google Maps <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>

                        </div>
                      ) : (
                        <div className="border border-slate-100 rounded-xl p-8 text-center text-slate-400 text-xs">
                          <AlertOctagon className="w-10 h-10 mx-auto mb-2 text-rose-500 animate-pulse" />
                          No medical centers registered near you.
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {/* Footer status line */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-[10px] text-slate-400 font-semibold uppercase tracking-wider font-mono flex items-center justify-center gap-1.5" id="emergency-modal-footer">
                  <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping"></span>
                  Secured Healthcare Emergency Link • Powered by MediQ Core
                </div>
              </motion.div>
            </div>

          </div>
        )}
      </AnimatePresence>
    </>
  );
};
