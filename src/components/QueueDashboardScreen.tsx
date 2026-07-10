/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AppointmentStatus, Appointment } from '../types';
import { 
  Clock, 
  Users, 
  ShieldAlert, 
  Play, 
  CheckCircle2, 
  ChevronRight, 
  Activity, 
  Calendar, 
  RefreshCcw, 
  Trash2, 
  CalendarDays, 
  Eye, 
  Sparkles, 
  Bell, 
  Timer, 
  Hourglass,
  ArrowRight,
  TrendingUp,
  BrainCircuit,
  Info,
  Layers,
  ArrowRightLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const QueueDashboardScreen: React.FC = () => {
  const { 
    appointments, 
    simulateQueueStep, 
    cancelBooking, 
    rescheduleBooking, 
    navigateTo,
    addNotification,
    triggerDoctorDelay,
    resolveDoctorDelay,
    simulateExternalPriority
  } = useApp();
  
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeletingFeedback, setIsDeletingFeedback] = useState(false);
  
  // Rescheduling picker state
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('10:30 AM');

  // Real-time fetched appointments for the active clinic to render true stream
  const [allDoctorAppointments, setAllDoctorAppointments] = useState<any[]>([]);

  const deleteTargetBooking = useMemo(() => {
    if (!deleteTargetId) return null;
    return appointments.find(a => a.id === deleteTargetId) || null;
  }, [deleteTargetId, appointments]);

  const upcomingAppointments = useMemo(() => {
    return appointments.filter(a => a.status !== AppointmentStatus.DONE);
  }, [appointments]);

  const pastAppointments = useMemo(() => {
    return appointments.filter(a => a.status === AppointmentStatus.DONE);
  }, [appointments]);

  const currentActive = useMemo(() => {
    if (upcomingAppointments.length === 0) return null;
    // Return the oldest booked appointment first
    return upcomingAppointments[upcomingAppointments.length - 1];
  }, [upcomingAppointments]);

  // Fetch all appointments for the current doctor/date from backend to build the real-time queue stream
  const fetchDoctorAppointments = async () => {
    if (!currentActive) return;
    try {
      const res = await fetch('/api/appointments');
      if (res.ok) {
        const data = await res.json();
        const filtered = data.filter((a: any) => a.doctorId === currentActive.doctorId && a.date === currentActive.date);
        setAllDoctorAppointments(filtered);
      }
    } catch (err) {
      console.error('Failed to poll doctor appointments:', err);
    }
  };

  useEffect(() => {
    fetchDoctorAppointments();
    const interval = setInterval(fetchDoctorAppointments, 4000);
    return () => clearInterval(interval);
  }, [currentActive?.doctorId, currentActive?.date, appointments]);

  // Sync / Tick countdown state
  const [tickingSeconds, setTickingSeconds] = useState<number>(0);

  useEffect(() => {
    if (currentActive) {
      // Base seconds remaining mapping based on queue position, status, and delayMinutes
      let baseSecs = 0;
      const delaySecs = (currentActive.delayMinutes || 0) * 60;
      
      if (currentActive.status === AppointmentStatus.BOOKED) {
        baseSecs = (60 * 60) + delaySecs; // 1 hour remaining + delay
      } else if (currentActive.status === AppointmentStatus.WITH_DOCTOR) {
        baseSecs = (10 * 60) + delaySecs; // 10 mins left inside consult + delay
      } else {
        baseSecs = (currentActive.queuePosition * 15 * 60) + delaySecs; // 15 mins per patient + delay
      }
      setTickingSeconds(baseSecs);
    }
  }, [currentActive?.id, currentActive?.queuePosition, currentActive?.status, currentActive?.delayMinutes]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTickingSeconds(prev => (prev > 1 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTickingTime = useMemo(() => {
    if (tickingSeconds <= 0) return '00m 00s';
    const m = Math.floor(tickingSeconds / 60);
    const s = tickingSeconds % 60;
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  }, [tickingSeconds]);

  const handleRescheduleSubmit = (id: string) => {
    if (!newDate || !newTime) return;
    rescheduleBooking(id, newDate, newTime);
    setRescheduleTargetId(null);
  };

  // Maps appointment current state to exact 4 Stages
  const getCurrentStageIndex = (app: Appointment): number => {
    if (app.status === AppointmentStatus.BOOKED) return 1; // Stage 1: Booked
    if (app.status === AppointmentStatus.WITH_DOCTOR) return 4; // Stage 4: With Doctor
    if (app.status === AppointmentStatus.DONE) return 4; // Completed
    if (app.queuePosition === 1) return 3; // Stage 3: Next in Line
    return 2; // Stage 2: Waiting
  };

  // Generate real-time live queue feed representing other patients
  const liveQueueList = useMemo(() => {
    if (!currentActive) return [];

    // Render the true database queue if populated
    if (allDoctorAppointments && allDoctorAppointments.length > 0) {
      const activeApps = allDoctorAppointments.filter(a => a.status !== AppointmentStatus.DONE);

      // Sort with priority logic:
      // 1. ongoing consulting first
      // 2. priority cases (ordered by timestamp)
      // 3. standard cases (ordered by timestamp)
      activeApps.sort((a, b) => {
        if (a.status === AppointmentStatus.WITH_DOCTOR && b.status !== AppointmentStatus.WITH_DOCTOR) return -1;
        if (b.status === AppointmentStatus.WITH_DOCTOR && a.status !== AppointmentStatus.WITH_DOCTOR) return 1;

        if (a.isPriority && !b.isPriority) return -1;
        if (!a.isPriority && b.isPriority) return 1;

        return a.timestamp - b.timestamp;
      });

      return activeApps.map((a, idx) => {
        const isUser = a.id === currentActive.id;
        let stage = 'Waiting';
        let status = 'waiting';

        if (a.status === AppointmentStatus.WITH_DOCTOR) {
          stage = 'With Doctor';
          status = 'consulting';
        } else if (a.queuePosition === 1) {
          stage = 'Next in Line';
          status = 'next';
        }

        return {
          token: a.tokenNumber,
          isUser,
          stage,
          status: isUser ? 'active' : status,
          isPriority: !!a.isPriority,
          priorityReason: a.priorityReason
        };
      });
    }
    
    const list = [];
    const baseNum = parseInt(currentActive.tokenNumber.split('-')[1] || '4120');

    if (currentActive.status === AppointmentStatus.WITH_DOCTOR) {
      list.push({ token: currentActive.tokenNumber, isUser: true, stage: 'With Doctor', status: 'active', isPriority: currentActive.isPriority });
    } else {
      // 1. With Doctor (token number is slightly ahead)
      list.push({ token: `MQ-${baseNum - 3}`, isUser: false, stage: 'With Doctor', status: 'consulting', isPriority: false });
      
      const userPos = currentActive.queuePosition;
      
      if (userPos === 1) {
        list.push({ token: currentActive.tokenNumber, isUser: true, stage: 'Next in Line', status: 'next', isPriority: currentActive.isPriority });
      } else {
        // 2. Next in Line
        list.push({ token: `MQ-${baseNum - 1}`, isUser: false, stage: 'Next in Line', status: 'next', isPriority: false });
        
        // 3. Waiting tokens in between
        for (let i = 2; i < userPos; i++) {
          list.push({ token: `MQ-${baseNum - i}`, isUser: false, stage: 'Waiting', status: 'waiting', isPriority: false });
        }
        
        // 4. User Token
        list.push({ token: currentActive.tokenNumber, isUser: true, stage: 'Waiting', status: 'user-waiting', isPriority: currentActive.isPriority });
      }
    }

    // Add a couple tokens after the user to represent subsequent arrivals
    list.push({ token: `MQ-${baseNum + 1}`, isUser: false, stage: 'Waiting', status: 'waiting', isPriority: false });
    list.push({ token: `MQ-${baseNum + 2}`, isUser: false, stage: 'Waiting', status: 'waiting', isPriority: false });

    return list;
  }, [currentActive, allDoctorAppointments]);

  // AI predicted start details based on specialization and doctor details
  const aiPrediction = useMemo(() => {
    if (!currentActive) return null;
    
    const baseWait = (currentActive.queuePosition * 15) + (currentActive.delayMinutes || 0);
    const now = new Date();
    const targetDate = new Date(now.getTime() + baseWait * 60000);
    const timeStr = targetDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    
    // Simulate typical doctor speed and punctuality rate
    const doctorSpeed = currentActive.doctorName.includes('Mercer') ? '11.5 mins' : '14.2 mins';
    const punctuality = currentActive.doctorName.includes('Mercer') ? '96.2%' : '89.5%';
    
    const isDelayed = !!currentActive.delayMinutes;
    const windowText = isDelayed 
      ? `Now predicted to start at ${timeStr}`
      : `${timeStr} (± 4 min)`;

    return {
      window: windowText,
      avgDuration: doctorSpeed,
      punctuality,
      factorCount: currentActive.queuePosition,
      summary: isDelayed
        ? `Our AI model has adjusted your forecast because ${currentActive.doctorName} is running behind schedule by ${currentActive.delayMinutes} mins due to ${currentActive.delayReason || 'complex consultation ahead'}. Your predicted start is revised from the original window.`
        : `Our AI model calculated this predicted slot based on ${currentActive.doctorName}'s historical punctuality (${punctuality}) and a typical ${doctorSpeed} average consultation. Wait times may compress if preceding patient consults conclude early.`
    };
  }, [currentActive]);

  // Accelerated time / notification triggers for easy demonstration
  const triggerDemoNotification = (minutes: number) => {
    if (!currentActive) return;
    
    let title = '';
    let message = '';
    let type: 'info' | 'success' | 'warning' = 'info';

    if (minutes === 60) {
      title = 'Appointment Alert (1 Hour Before)';
      message = `Your appointment with ${currentActive.doctorName} at ${currentActive.hospitalName} is in 60 minutes. Token: ${currentActive.tokenNumber}. Current Clinic Status: Checked-In.`;
      type = 'info';
    } else if (minutes === 45) {
      title = 'Appointment Alert (45 Min Before)';
      message = `Your scheduled consult starts in 45 minutes. Dr. ${currentActive.doctorName}'s queue is currently moving optimally.`;
      type = 'info';
    } else if (minutes === 30) {
      title = 'Appointment Alert (30 Min Before)';
      message = `Reminder: Your slot is in 30 minutes! Please ensure you check-in upon arriving near ${currentActive.hospitalName}.`;
      type = 'info';
    } else if (minutes === 15) {
      title = 'Appointment Alert (15 Min Before)';
      message = `Urgent: 15 minutes until consult! Your token is #[${currentActive.tokenNumber}] with ${currentActive.queuePosition} patients ahead.`;
      type = 'warning';
    } else if (minutes === 3) { // Next in Line simulation trigger
      title = 'You are Next in Line!';
      message = `Token #${currentActive.tokenNumber}: You are next in line to see ${currentActive.doctorName}. Please stand by the consulting chamber doorway.`;
      type = 'success';
    }

    addNotification(title, message, type);
  };

  return (
    <div className="space-y-6" id="queue-dashboard-screen">
      
      {/* Consultation Completed Banner (Shown when no active/upcoming appointments exist but past consultations exist) */}
      {!currentActive && pastAppointments.length > 0 && (
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl space-y-6 text-center" id="completed-consultation-banner">
          <div className="mx-auto h-12 w-12 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center border border-emerald-900">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl font-bold text-white tracking-tight">Your Consultation is Complete!</h2>
            <p className="text-sm text-slate-400">
              Your recent medical session has concluded successfully. Your prescription files and history have been securely saved to your patient profile.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => navigateTo('hospitals')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-3 px-6 rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10"
              id="btn-book-another-appointment"
            >
              <span>Book Another Appointment</span>
              <ArrowRight className="w-4 h-4 text-indigo-200" />
            </button>
          </div>
        </div>
      )}

      {/* Active Live Queue Tracker Centerpiece */}
      {currentActive ? (
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl space-y-8" id="active-queue-dashboard">
          
          {/* Header section */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-6">
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider font-mono flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full animate-pulse ${currentActive.isPriority ? 'bg-rose-500' : currentActive.delayMinutes ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                Live Chamber connection
                {currentActive.isPriority && (
                  <span className="ml-2 px-2 py-0.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[9px] font-black rounded-full uppercase tracking-widest animate-pulse">
                    🚨 EMERGENCY PRIORITY ACTIVE
                  </span>
                )}
                {currentActive.delayMinutes && !currentActive.isPriority && (
                  <span className="ml-2 px-2 py-0.5 bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[9px] font-bold rounded-full uppercase tracking-widest animate-pulse">
                    Delayed (+{currentActive.delayMinutes}m)
                  </span>
                )}
              </span>
              <h2 className="text-2xl font-bold text-white tracking-tight">Active Appointment Monitor</h2>
              <p className="text-sm text-slate-400">
                {currentActive.doctorName} <span className="text-slate-600">•</span> {currentActive.hospitalName}
              </p>
              {currentActive.isPriority && (
                <div className="bg-rose-950/40 border border-rose-800/60 p-3 rounded-xl max-w-xl text-xs text-rose-300 leading-normal flex items-start gap-2.5 mt-3 animate-pulse" id="active-priority-reason-banner">
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-rose-200">Emergency Priority Status Active:</strong>
                    Fast-tracked due to: <span className="italic font-semibold text-rose-100 font-mono">"{currentActive.priorityReason || 'Severe Symptoms'}"</span>.
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 bg-slate-800/60 p-2.5 rounded-2xl border border-slate-700/50">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider pl-1.5 font-mono">Token ID</span>
              <span className="px-3.5 py-1.5 bg-indigo-600 text-white font-black rounded-xl font-mono text-sm tracking-wide shadow-md shadow-indigo-600/20">
                {currentActive.tokenNumber}
              </span>
            </div>
          </div>

          {/* Stepper Progress Tracker (4-Stage) */}
          <div className="py-2 space-y-4" id="queue-stepper-outer">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Queue Progress</span>
              <span className="text-xs text-indigo-400 font-bold bg-indigo-950/40 px-2.5 py-1 rounded-lg border border-indigo-900/30">
                Current Stage: {
                  getCurrentStageIndex(currentActive) === 1 ? 'Booked' :
                  getCurrentStageIndex(currentActive) === 2 ? 'Waiting in Line' :
                  getCurrentStageIndex(currentActive) === 3 ? 'Next in Line' : 'Inside Clinic Room'
                }
              </span>
            </div>

            <div className="relative flex justify-between items-center w-full px-4" id="queue-stepper">
              {/* Stepper Line Background */}
              <div className="absolute left-8 right-8 h-1 bg-slate-800 -z-0" />
              {/* Active filled line */}
              <div
                className="absolute left-8 h-1 bg-indigo-500 -z-0 transition-all duration-500"
                style={{ width: `${Math.max(0, ((getCurrentStageIndex(currentActive) - 1) / 3) * 100)}%` }}
              />

              {/* Steps */}
              {[
                { label: 'Booked', desc: 'Slot Reserved' },
                { label: 'Waiting', desc: 'In Active Queue' },
                { label: 'Next in Line', desc: 'Doorway Standby' },
                { label: 'With Doctor', desc: 'Active Consult' }
              ].map((step, idx) => {
                const currentIdx = getCurrentStageIndex(currentActive);
                const stepIdx = idx + 1;
                const isCompleted = currentIdx > stepIdx;
                const isActive = currentIdx === stepIdx;

                return (
                  <div key={step.label} className="flex flex-col items-center z-10">
                    <div
                      className={`h-9 w-9 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-all duration-300 ${
                        isCompleted
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                          : isActive
                          ? 'bg-white text-slate-950 ring-4 ring-indigo-500/30 scale-110 shadow-lg'
                          : 'bg-slate-800 text-slate-500 border border-slate-700'
                      }`}
                    >
                      {isCompleted ? '✓' : stepIdx}
                    </div>
                    <span className={`text-[11px] font-bold mt-2.5 tracking-wide text-center ${
                      isActive ? 'text-indigo-400 font-extrabold' : isCompleted ? 'text-slate-300' : 'text-slate-500'
                    }`}>
                      {step.label}
                    </span>
                    <span className="text-[9px] text-slate-500 hidden sm:block mt-0.5">
                      {step.desc}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real-time Wait stats and Ticking Clock */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-b border-slate-800/80 py-6" id="queue-live-stats-row">
            
            {/* Patients Ahead Display */}
            <div className="flex items-center gap-4 bg-slate-800/20 p-4 rounded-2xl border border-slate-800">
              <div className="p-3 bg-indigo-950/60 rounded-xl border border-indigo-900/40 text-indigo-400">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Patients Ahead of You</span>
                {currentActive.status === AppointmentStatus.BOOKED ? (
                  <p className="text-base font-bold text-slate-300">Awaiting Check-In Arrival</p>
                ) : currentActive.queuePosition === 0 ? (
                  <p className="text-base font-bold text-emerald-400 animate-pulse flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Please Enter Room!
                  </p>
                ) : (
                  <p className="text-2xl font-black text-white font-mono tracking-tight">
                    {currentActive.queuePosition}
                    <span className="text-xs text-slate-500 font-normal ml-1.5">patients waiting</span>
                  </p>
                )}
              </div>
            </div>

            {/* Live Ticking Countdown Timer */}
            <div className={`flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 ${
              currentActive.delayMinutes 
                ? 'bg-amber-950/20 border-amber-500/30' 
                : 'bg-slate-800/20 border-slate-800'
            }`}>
              <div className={`p-3 rounded-xl border transition-colors duration-300 ${
                currentActive.delayMinutes
                  ? 'bg-amber-950/60 border-amber-900/40 text-amber-400'
                  : 'bg-emerald-950/60 border-emerald-900/40 text-emerald-400'
              }`}>
                <Timer className={`w-6 h-6 animate-pulse ${currentActive.delayMinutes ? 'text-amber-400' : 'text-emerald-400'}`} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Live Estimated Wait</span>
                  <span className={`h-1.5 w-1.5 rounded-full animate-ping ${currentActive.delayMinutes ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                </div>
                <p className={`text-2xl font-black font-mono tracking-tight transition-colors duration-300 ${
                  currentActive.delayMinutes ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  ~{formattedTickingTime}
                  <span className="text-xs text-slate-500 font-normal ml-1.5">remaining</span>
                </p>
                {currentActive.delayMinutes && (
                  <span className="text-[10px] text-amber-500/90 font-medium block leading-tight">
                    Includes {currentActive.delayMinutes} min schedule delay
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* AI Wait Time Prediction Details */}
          {aiPrediction && (
            <div className="bg-slate-950/50 border border-slate-800 p-5 rounded-2xl space-y-4" id="ai-prediction-panel">
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">AI Predicted Start Info</span>
                </div>
                <span className="text-[10px] bg-indigo-950 text-indigo-300 font-bold px-2 py-0.5 rounded border border-indigo-900/30 font-mono">
                  Adaptive Forecast
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 font-medium block">Predicted Start Window</span>
                  <p className="text-sm font-bold text-indigo-400 font-mono">{aiPrediction.window}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 font-medium block">Avg. Consult Duration</span>
                  <p className="text-sm font-semibold text-slate-300 font-mono">{aiPrediction.avgDuration}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 font-medium block">Doctor Punctuality Score</span>
                  <p className="text-sm font-semibold text-slate-300 font-mono text-emerald-400">{aiPrediction.punctuality}</p>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed font-sans border-t border-slate-800/30 pt-3">
                <Info className="w-3.5 h-3.5 text-indigo-400 inline shrink-0 mr-1.5 mb-0.5 align-middle" />
                {aiPrediction.summary}
              </p>
            </div>
          )}

          {/* Live Clinic Chamber List Feed */}
          <div className="space-y-3" id="live-queue-list-container">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                Chamber Queue Stream
              </span>
              <span className="text-[10px] text-slate-500">Live feed update: ticking</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3" id="queue-stream-grid">
              {liveQueueList.map((q, idx) => (
                <div 
                  key={`${q.token}-${idx}`}
                  className={`p-3 rounded-xl border flex flex-col justify-between h-[95px] transition-all duration-300 ${
                    q.isUser 
                      ? 'bg-indigo-950/80 border-indigo-500 ring-2 ring-indigo-500/20 text-white' 
                      : q.isPriority
                      ? 'bg-rose-950/20 border-rose-800/60 text-rose-200'
                      : 'bg-slate-950/40 border-slate-800/60 text-slate-400'
                  }`}
                  title={q.isPriority ? `Priority Intake: ${q.priorityReason || 'Urgent medical care'}` : undefined}
                >
                  <div className="flex justify-between items-start gap-1">
                    <span className={`text-xs font-bold font-mono flex items-center gap-1 leading-none ${
                      q.isPriority ? 'text-rose-400 font-black' : q.isUser ? 'text-indigo-300 font-black' : 'text-slate-400'
                    }`}>
                      {q.isPriority && <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-pulse shrink-0" />}
                      {q.token}
                    </span>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {q.isPriority && (
                        <span className="px-1 py-0.5 bg-rose-500 text-white text-[7px] font-black tracking-wider rounded uppercase leading-none">
                          PRIORITY
                        </span>
                      )}
                      {q.isUser && (
                        <span className="px-1.5 py-0.5 bg-indigo-600 text-white text-[8px] font-black tracking-widest rounded uppercase animate-pulse leading-none">
                          You
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500 block leading-none">Current Status</span>
                    <span className={`text-[11px] font-bold block truncate ${
                      q.stage === 'With Doctor' ? 'text-rose-400' :
                      q.stage === 'Next in Line' ? 'text-amber-400 font-extrabold' : 'text-slate-400'
                    }`}>
                      {q.stage}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Simulation Control Deck */}
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-3xl space-y-4" id="simulation-panel">
            <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Sandbox Simulation Deck
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Verify state triggers instantly</span>
            </div>

            <div className="space-y-4">
              
              {/* Trigger alerts instantly */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Simulate Queue Distance Warnings:</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <button
                    onClick={() => triggerDemoNotification(60)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs py-2 px-3 rounded-xl border border-slate-800 transition duration-150 cursor-pointer text-center"
                  >
                    1 Hour Left Alert
                  </button>
                  <button
                    onClick={() => triggerDemoNotification(45)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs py-2 px-3 rounded-xl border border-slate-800 transition duration-150 cursor-pointer text-center"
                  >
                    45 Mins Left Alert
                  </button>
                  <button
                    onClick={() => triggerDemoNotification(30)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs py-2 px-3 rounded-xl border border-slate-800 transition duration-150 cursor-pointer text-center"
                  >
                    30 Mins Left Alert
                  </button>
                  <button
                    onClick={() => triggerDemoNotification(15)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs py-2 px-3 rounded-xl border border-slate-800 transition duration-150 cursor-pointer text-center"
                  >
                    15 Mins Left Alert
                  </button>
                  <button
                    onClick={() => triggerDemoNotification(3)}
                    className="bg-slate-900 hover:bg-slate-800 text-emerald-400 text-xs py-2 px-3 rounded-xl border border-slate-800 transition duration-150 cursor-pointer text-center font-bold"
                  >
                    Next in Line Alert
                  </button>
                </div>
              </div>

              {/* Trigger delay simulation */}
              <div className="space-y-2 pt-2 border-t border-slate-800/30">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Simulate Adaptive Queue Delays:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => triggerDoctorDelay(currentActive.doctorId, 15, 'prior complex consultation running long')}
                    className="bg-amber-950/20 hover:bg-amber-950/40 text-amber-400 text-xs py-2 px-3.5 rounded-xl border border-amber-500/20 transition duration-150 cursor-pointer text-center font-bold flex items-center gap-1.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Simulate 15-Min Delay
                  </button>
                  <button
                    onClick={() => triggerDoctorDelay(currentActive.doctorId, 25, 'an emergency case requiring immediate review')}
                    className="bg-red-950/20 hover:bg-red-950/40 text-rose-400 text-xs py-2 px-3.5 rounded-xl border border-red-500/20 transition duration-150 cursor-pointer text-center font-bold flex items-center gap-1.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                    Simulate 25-Min Emergency Delay
                  </button>
                  {currentActive.delayMinutes ? (
                    <button
                      onClick={() => resolveDoctorDelay(currentActive.doctorId)}
                      className="bg-emerald-950/20 hover:bg-emerald-950/40 text-emerald-400 text-xs py-2 px-3.5 rounded-xl border border-emerald-500/20 transition duration-150 cursor-pointer text-center font-bold flex items-center gap-1.5"
                    >
                      ✓ Resolve Delay & Recover Wait Times
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Trigger external emergency priority booking intake simulation */}
              <div className="space-y-2 pt-2 border-t border-slate-800/30">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Simulate Emergency Intake:</span>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={() => simulateExternalPriority(currentActive.doctorId, currentActive.date, 'Severe Cardiac Distress / Acute Chest Pain')}
                    className="bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 text-xs py-2 px-4 rounded-xl border border-rose-500/25 transition duration-150 cursor-pointer font-bold flex items-center justify-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse shrink-0" />
                    Simulate Cardiac Emergency (User pushed back + alert triggers)
                  </button>
                  <button
                    onClick={() => simulateExternalPriority(currentActive.doctorId, currentActive.date, 'Acute Respiratory Arrest / Severe Asthma')}
                    className="bg-rose-950/10 hover:bg-rose-950/30 text-rose-300 text-xs py-2 px-4 rounded-xl border border-rose-500/10 transition duration-150 cursor-pointer font-bold flex items-center justify-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    Simulate Asthma Emergency
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Simulates a patient arriving with critical, life-threatening symptoms. The database inserts them into position 1, recalculates wait times, pushes your token down, and triggers a real-time warning notification explaining the change.
                </p>
              </div>

              {/* Progress queue tick manually */}
              <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-slate-800/30">
                <button
                  id="btn-simulate-queue-step"
                  onClick={() => simulateQueueStep(currentActive.id)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs py-3 px-6 rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Simulate Queue Progress Tick
                </button>
                
                <p className="text-[11px] text-slate-400 leading-normal max-w-lg self-center">
                  Use this to instantly move the queue ahead: transitions you from <strong>Booked</strong> to <strong>Waiting</strong>, counts down patients ahead, shifts you to <strong>Next in Line</strong>, triggers consulting room call, and completes the appointment.
                </p>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-semibold pt-2 text-slate-400">
            <button
              onClick={() => setRescheduleTargetId(currentActive.id)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white hover:underline cursor-pointer"
              id="btn-reschedule-trigger"
            >
              <CalendarDays className="w-4 h-4 text-slate-400" /> Reschedule Session Slot
            </button>
            <button
              onClick={() => setDeleteTargetId(currentActive.id)}
              className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
              id="btn-cancel-trigger"
            >
              <Trash2 className="w-4 h-4 text-rose-400" /> Cancel Reservation
            </button>
          </div>

        </div>
      ) : null}

      {/* Delete Booking Confirmation Modal */}
      {deleteTargetBooking && (
        <AnimatePresence>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="delete-confirmation-backdrop">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isDeletingFeedback) setDeleteTargetId(null);
              }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden z-10 border border-slate-200"
              id="delete-confirmation-panel"
            >
              {isDeletingFeedback ? (
                <div className="p-8 text-center space-y-4 animate-pulse">
                  <div className="h-14 w-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-950">Deleted</h3>
                    <p className="text-xs text-slate-500 font-medium">Your appointment token has been cancelled.</p>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-widest bg-slate-50 py-1 inline-block px-3 rounded-full border border-slate-200">
                    Redirecting to home page...
                  </p>
                </div>
              ) : (
                <div className="p-6 space-y-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <div className="h-10 w-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider font-mono">Delete Appointment?</h3>
                      <p className="text-xs text-slate-500">Confirm details to delete this booking</p>
                    </div>
                  </div>

                  {/* Booking details */}
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 text-xs">
                    <div>
                      <span className="text-slate-400 font-bold block uppercase tracking-wider font-mono text-[9px]">Physician / Doctor</span>
                      <span className="font-bold text-slate-800 text-sm">{deleteTargetBooking.doctorName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase tracking-wider font-mono text-[9px]">Hospital Location</span>
                      <span className="font-semibold text-slate-700">{deleteTargetBooking.hospitalName}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t border-slate-200/60 pt-2.5">
                      <div>
                        <span className="text-slate-400 font-bold block uppercase tracking-wider font-mono text-[9px]">Date & Time</span>
                        <span className="font-semibold text-slate-700 font-mono">{deleteTargetBooking.date} • {deleteTargetBooking.timeSlot}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase tracking-wider font-mono text-[9px]">Token ID</span>
                        <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded text-indigo-700 font-black font-mono inline-block">
                          {deleteTargetBooking.tokenNumber}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-normal">
                    * If you delete, your queue position will be lost and other active patients will fill the slot.
                  </p>

                  <div className="flex gap-2.5 justify-end">
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(null)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      Keep Booking
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeletingFeedback(true);
                        setTimeout(() => {
                          cancelBooking(deleteTargetBooking.id);
                          setDeleteTargetId(null);
                          setIsDeletingFeedback(false);
                          addNotification('Deleted', `Appointment token ${deleteTargetBooking.tokenNumber} deleted.`, 'warning');
                          navigateTo('hospitals');
                        }, 1800);
                      }}
                      className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Yes, Delete Booking
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </AnimatePresence>
      )}

      {/* Rescheduling Form Overlay modal simulation */}
      {rescheduleTargetId && (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4 shadow-inner" id="reschedule-modal">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <RefreshCcw className="w-4 h-4 text-indigo-600 animate-spin" />
            Reschedule Appointment Booking
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">New Date</label>
              <input
                type="date"
                required
                value={newDate}
                onChange={e => setNewDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Preferred Time</label>
              <select
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-mono"
              >
                <option value="09:15 AM">09:15 AM</option>
                <option value="10:30 AM">10:30 AM</option>
                <option value="11:45 AM">11:45 AM</option>
                <option value="02:15 PM">02:15 PM</option>
                <option value="03:30 PM">03:30 PM</option>
                <option value="04:45 PM">04:45 PM</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setRescheduleTargetId(null)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-500 hover:bg-white cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={() => handleRescheduleSubmit(rescheduleTargetId)}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
            >
              Update Slot
            </button>
          </div>
        </div>
      )}

      {/* List of upcoming bookings */}
      <div className="space-y-4" id="all-appointments-container">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider px-1">
          Your Booking Ledger ({appointments.length})
        </h2>

        {appointments.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center" id="empty-dashboard-state">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">You have no active appointments booked.</p>
            <p className="text-xs text-slate-400 mt-1">Visit "Hospitals" to find nearby specialists and coordinate care.</p>
            <button
              onClick={() => navigateTo('hospitals')}
              className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition cursor-pointer"
            >
              Book First Appointment
            </button>
          </div>
        ) : (
          <div className="space-y-4" id="appointments-timeline">
            {/* Upcoming Section */}
            {upcomingAppointments.map(app => (
              <div
                key={app.id}
                className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                id={`app-card-${app.id}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 font-bold rounded-lg text-[10.5px] font-mono">
                      Token {app.tokenNumber}
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      app.status === AppointmentStatus.CHECKED_IN
                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                        : app.status === AppointmentStatus.IN_QUEUE
                        ? 'bg-sky-50 text-sky-700 border border-sky-100'
                        : app.status === AppointmentStatus.WITH_DOCTOR
                        ? 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                    }`}>
                      {app.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800 text-sm leading-snug">{app.doctorName}</h3>
                    <p className="text-xs text-slate-400 font-medium">
                      {app.doctorSpecialization} • {app.hospitalName}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {app.date}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-bold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {app.timeSlot}
                    </span>
                  </div>
                </div>

                {/* Left/Right actions */}
                <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-50">
                  <button
                    onClick={() => navigateTo('confirmation', { lastAppointmentId: app.id })}
                    className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2 rounded-xl transition cursor-pointer"
                    id={`btn-view-token-${app.id}`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>Scan QR Token</span>
                  </button>
                  
                  {app.status === AppointmentStatus.BOOKED && (
                    <button
                      onClick={() => setDeleteTargetId(app.id)}
                      className="text-slate-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition"
                      title="Cancel reservation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Past Completed Section */}
            {pastAppointments.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-100" id="past-appointments-ledger">
                <div className="flex justify-between items-center px-1">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Past Consultations</h3>
                  <button
                    onClick={() => navigateTo('hospitals')}
                    className="text-xs text-indigo-600 hover:text-indigo-700 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                    id="btn-book-another-from-past"
                  >
                    <span>Book Another Appointment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {pastAppointments.map(app => (
                  <div
                    key={app.id}
                    className="bg-slate-50/60 rounded-3xl border border-slate-200/40 p-4 opacity-75 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    id={`past-card-${app.id}`}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-[10px] font-bold text-slate-400 font-mono">Token {app.tokenNumber}</span>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded-md">
                          Completed
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-700 text-sm">{app.doctorName}</h4>
                      <p className="text-xs text-slate-400">{app.doctorSpecialization} • {app.hospitalName}</p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                      <span>{app.date}</span>
                      <button
                        onClick={() => navigateTo('confirmation', { lastAppointmentId: app.id })}
                        className="text-indigo-600 hover:underline font-bold cursor-pointer"
                      >
                        Archived Records
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
