/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, MapPin, Phone, Star, Activity, Stethoscope, Baby, Wind, Dna, Smile, Heart, TrendingUp, BarChart3, AlertCircle, BrainCircuit } from 'lucide-react';

export const HospitalDetailScreen: React.FC = () => {
  const { navParams, hospitals, navigateTo } = useApp();
  const hospitalId = navParams.selectedHospitalId;

  const hospital = useMemo(() => {
    return hospitals.find(h => h.id === hospitalId);
  }, [hospitals, hospitalId]);

  if (!hospital) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-100 shadow-sm" id="hospital-not-found">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">Hospital profile not found</h3>
        <p className="text-xs text-slate-500 mt-1">Please return to the search list and try again.</p>
        <button
          onClick={() => navigateTo('hospitals')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
        >
          Back to List
        </button>
      </div>
    );
  }

  // Generate 24 hourly data points for Recharts area graph
  const trendData = useMemo(() => {
    const hours = [
      '12 AM', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM',
      '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM', '9 PM', '10 PM', '11 PM'
    ];
    return hospital.trends.map((val, idx) => ({
      hour: hours[idx],
      'Queue Busyness (%)': Math.round(val)
    }));
  }, [hospital]);

  // Specializations with standard icon mappings
  const specializationMeta: { [key: string]: { icon: any; color: string; desc: string } } = {
    Cardiology: { icon: Heart, color: 'text-rose-500 bg-rose-50 border-rose-100', desc: 'Heart and blood vessel treatments' },
    Neurology: { icon: Activity, color: 'text-indigo-500 bg-indigo-50 border-indigo-100', desc: 'Nervous system and brain diagnostic' },
    'General Medicine': { icon: Stethoscope, color: 'text-teal-500 bg-teal-50 border-teal-100', desc: 'Family care and preventive wellness' },
    Maternity: { icon: Baby, color: 'text-pink-500 bg-pink-50 border-pink-100', desc: 'Pregnancy, birth and newborn health' },
    Gastroenterology: { icon: Activity, color: 'text-orange-500 bg-orange-50 border-orange-100', desc: 'Stomach, liver and digestion health' },
    Pulmonology: { icon: Wind, color: 'text-sky-500 bg-sky-50 border-sky-100', desc: 'Lungs, respiratory system and asthma' },
    Oncology: { icon: Dna, color: 'text-violet-500 bg-violet-50 border-violet-100', desc: 'Cancer treatments and diagnostics' },
    Psychiatry: { icon: Smile, color: 'text-amber-500 bg-amber-50 border-amber-100', desc: 'Mental wellness and cognitive counseling' }
  };

  // Simulated department-wise utilization analytics (appointments this week)
  const utilizationData = useMemo(() => {
    return hospital.specializations.map((spec, idx) => ({
      name: spec,
      'Weekly Bookings': Math.round(35 + (idx * 25) + (hospital.busyness / 2) + Math.random() * 15)
    }));
  }, [hospital]);

  return (
    <div className="space-y-6" id={`hospital-detail-${hospital.id}`}>
      {/* Return Navigation */}
      <button
        id="btn-back-to-hospitals"
        onClick={() => navigateTo('hospitals')}
        className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-700 font-semibold text-xs cursor-pointer bg-white py-1.5 px-3 rounded-xl border border-slate-100 shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Hospitals Near You
      </button>

      {/* Main Hospital Bio Banner */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6" id="hospital-bio-banner">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">{hospital.name}</h1>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {hospital.address}
              </span>
              <span className="hidden sm:inline text-slate-300">•</span>
              <span className="flex items-center gap-1 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                +1 (555) 019-9000
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Rating */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-center min-w-[70px]">
              <div className="flex items-center justify-center gap-0.5 text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-sm font-black text-slate-800 font-mono">{hospital.rating}</span>
              </div>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Rating</span>
            </div>

            {/* Total Waiting */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-center min-w-[100px]">
              <p className="text-sm font-black text-slate-800 font-mono">{hospital.patientsWaiting} Patients</p>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Active Queue</span>
            </div>
          </div>
        </div>

        {/* Busyness Trend Chart Section */}
        <div className="border-t border-slate-100 pt-6 space-y-4" id="large-busyness-chart-container">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Hourly Busyness Forecast
              </h3>
              <p className="text-xs text-slate-400">Predicted traffic based on rolling active check-in logs</p>
            </div>
            <span className="text-xs font-bold text-slate-500 font-mono bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-100">
              Peak Hours: <span className="text-rose-500">9 AM - 11 AM</span>, <span className="text-rose-500">5 PM - 7 PM</span>
            </span>
          </div>

          <div className="h-64 bg-slate-50/50 rounded-2xl border border-slate-100/60 p-4" id="busyness-area-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBusyness" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', fontSize: '11px', color: '#818cf8' }}
                  itemStyle={{ fontSize: '11px', color: '#fff' }}
                />
                <Area type="monotone" dataKey="Queue Busyness (%)" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorBusyness)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* AI Historical Peak Forecast Analyzer */}
          <div className="bg-indigo-50/40 rounded-2xl border border-indigo-100/60 p-4 sm:p-5 mt-4 space-y-3" id="ai-hospital-forecast">
            <div className="flex items-center justify-between border-b border-indigo-100/40 pb-2.5">
              <div className="flex items-center gap-2 text-indigo-700">
                <BrainCircuit className="w-4.5 h-4.5 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono">AI Wait & Traffic Forecast</span>
              </div>
              <span className="text-[10px] bg-indigo-100 text-indigo-800 font-extrabold px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                Typical Pattern
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Historical Peak Load</span>
                <p className="font-bold text-slate-800 font-sans">Thursdays & Fridays, 10:00 AM – 12:00 PM</p>
                <p className="text-[11px] text-slate-500">Wait times typically range from 35–45 mins</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Recommended Arrival</span>
                <p className="font-bold text-indigo-700 font-sans">After 3:00 PM (Off-Peak)</p>
                <p className="text-[11px] text-slate-500">Average wait decreases to &lt;15 mins</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Daily Consult Volume</span>
                <p className="font-bold text-slate-800 font-mono">~145 consultations / day</p>
                <p className="text-[11px] text-slate-500">96.8% predicted scheduling accuracy</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Select Department/Specialization Grid */}
      <div className="space-y-4" id="hospital-specializations">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider px-1">
          Select Department to View Doctors
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="specializations-grid">
          {hospital.specializations.map(spec => {
            const meta = specializationMeta[spec] || { icon: Stethoscope, color: 'text-teal-500 bg-teal-50 border-teal-100', desc: 'Clinical care services' };
            const IconComponent = meta.icon;

            return (
              <div
                key={spec}
                onClick={() => navigateTo('doctors', { selectedHospitalId: hospital.id, selectedSpecialization: spec })}
                className="bg-white hover:bg-slate-50/40 rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-300 cursor-pointer flex flex-col justify-between group"
                id={`spec-card-${spec}`}
              >
                <div className="space-y-3">
                  <div className={`p-3 rounded-2xl w-fit border ${meta.color}`}>
                    <IconComponent className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm group-hover:text-indigo-700 transition-colors">
                      {spec}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-normal">
                      {meta.desc}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between text-xs text-indigo-600 font-bold group-hover:text-indigo-700">
                  <span>View Doctors</span>
                  <span className="px-2 py-0.5 bg-indigo-50 rounded-lg text-[10px] uppercase font-mono tracking-wider font-extrabold group-hover:bg-indigo-100">
                    Live wait lists
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hospital utilization statistics */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4" id="utilization-analytics-card">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Utilization Analytics (Busiest Departments)
          </h3>
          <p className="text-xs text-slate-400">Total consultations and appointment volume finalized over the last 7 days</p>
        </div>

        <div className="h-56 bg-slate-50/50 rounded-2xl border border-slate-100/60 p-4" id="utilization-bar-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={utilizationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff' }}
                itemStyle={{ fontSize: '11px', color: '#fff' }}
              />
              <Bar dataKey="Weekly Bookings" fill="#4f46e5" radius={[8, 8, 0, 0]} maxBarSize={45} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
