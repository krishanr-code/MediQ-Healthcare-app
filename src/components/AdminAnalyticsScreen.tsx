/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Activity, 
  Clock, 
  HeartPulse, 
  Building2, 
  SlidersHorizontal, 
  RotateCcw, 
  Search, 
  Layers, 
  MapPin, 
  Sparkles,
  Map,
  Filter
} from 'lucide-react';
import { HospitalHeatmap } from './HospitalHeatmap';

export const AdminAnalyticsScreen: React.FC = () => {
  const { hospitals, appointments, gpsCoords, navigateTo } = useApp();

  // 1. Interactive filtering and sorting states
  const [filterName, setFilterName] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('All');
  const [filterDept, setFilterDept] = useState<string>('All');
  const [filterLoad, setFilterLoad] = useState<string>('All');
  const [filterWaitTime, setFilterWaitTime] = useState<number>(120);
  const [filterQueueSize, setFilterQueueSize] = useState<number>(50);
  const [filterDistance, setFilterDistance] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('Nearest');
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);
  const [isMapCollapsedMobile, setIsMapCollapsedMobile] = useState<boolean>(false);

  // Apply visual feedback for applying filters
  const [isApplying, setIsApplying] = useState<boolean>(false);

  // 2. Filter hospitals dynamically
  const filteredHospitals = useMemo(() => {
    return hospitals
      .filter(h => {
        // Name filter (case-insensitive search)
        if (filterName && !h.name.toLowerCase().includes(filterName.toLowerCase())) {
          return false;
        }
        // Type filter
        if (filterType !== 'All' && h.type !== filterType) {
          return false;
        }
        // Department filter
        if (filterDept !== 'All' && !h.specializations.includes(filterDept)) {
          return false;
        }
        // Load level filter
        if (filterLoad !== 'All') {
          const load = h.busyness;
          if (filterLoad === 'Low' && load > 30) return false;
          if (filterLoad === 'Medium' && (load <= 30 || load > 60)) return false;
          if (filterLoad === 'High' && (load <= 60 || load > 80)) return false;
          if (filterLoad === 'Critical' && load <= 80) return false;
        }
        // Wait time filter
        if (h.estWaitTime > filterWaitTime) {
          return false;
        }
        // Queue size filter
        if (h.patientsWaiting > filterQueueSize) {
          return false;
        }
        // Distance filter
        if (filterDistance !== 'All') {
          if (filterDistance === 'Nearest' && h.distance > 3) return false;
          if (filterDistance === '5km' && h.distance > 5) return false;
          if (filterDistance === '10km' && h.distance > 10) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Nearest') return a.distance - b.distance;
        if (sortBy === 'Highest Load') return b.busyness - a.busyness;
        if (sortBy === 'Lowest Wait Time') return a.estWaitTime - b.estWaitTime;
        if (sortBy === 'Most Available') return a.busyness - b.busyness;
        if (sortBy === 'Highest Rating') return b.rating - a.rating;
        if (sortBy === 'Newest Updated') return b.id.localeCompare(a.id);
        return 0;
      });
  }, [hospitals, filterName, filterType, filterDept, filterLoad, filterWaitTime, filterQueueSize, filterDistance, sortBy]);

  // 3. Calculate active system stats using the filtered hospitals
  const systemStats = useMemo(() => {
    const totalHospitals = filteredHospitals.length;
    const totalDoctors = filteredHospitals.length * 2 || 24;
    const activeWaiters = filteredHospitals.reduce((sum, h) => sum + h.patientsWaiting, 0);
    const avgWait = totalHospitals > 0
      ? Math.round(filteredHospitals.reduce((sum, h) => sum + h.estWaitTime, 0) / totalHospitals)
      : 0;
    
    return {
      totalHospitals,
      totalDoctors,
      activeWaiters,
      avgWait
    };
  }, [filteredHospitals]);

  // 4. Generate weekly appointment traffic trend data
  const weeklyTrafficData = useMemo(() => {
    return [
      { day: 'Mon', 'Consults Completed': 124, 'Walk-In Check-ins': 45 },
      { day: 'Tue', 'Consults Completed': 135, 'Walk-In Check-ins': 50 },
      { day: 'Wed', 'Consults Completed': 118, 'Walk-In Check-ins': 38 },
      { day: 'Thu', 'Consults Completed': 142, 'Walk-In Check-ins': 62 },
      { day: 'Fri', 'Consults Completed': 155, 'Walk-In Check-ins': 75 },
      { day: 'Sat', 'Consults Completed': 80, 'Walk-In Check-ins': 20 },
      { day: 'Sun', 'Consults Completed': 15, 'Walk-In Check-ins': 5 }
    ];
  }, []);

  // 5. Hospital capacity utilization comparison using filtered hospitals
  const hospitalUtilizationData = useMemo(() => {
    return filteredHospitals.map(h => ({
      name: h.name.split(' ').slice(0, 2).join(' '),
      'Busyness Factor (%)': h.busyness,
      'Waiting Patients': h.patientsWaiting
    }));
  }, [filteredHospitals]);

  // Link selected hospital scroll action
  useEffect(() => {
    if (selectedHospitalId) {
      const element = document.getElementById(`hospital-row-${selectedHospitalId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [selectedHospitalId]);

  // Action: Reset Filters
  const handleResetFilters = () => {
    setFilterName('');
    setFilterType('All');
    setFilterDept('All');
    setFilterLoad('All');
    setFilterWaitTime(120);
    setFilterQueueSize(50);
    setFilterDistance('All');
    setSortBy('Nearest');
    setSelectedHospitalId(null);
  };

  // Action: Apply triggers small animation
  const handleApplyFilters = () => {
    setIsApplying(true);
    setTimeout(() => {
      setIsApplying(false);
    }, 500);
  };

  // Navigation Callback
  const handleNavigateToHospitalDetail = (id: string) => {
    navigateTo('hospital-detail', { selectedHospitalId: id });
  };

  return (
    <div className="space-y-6" id="admin-analytics-screen">
      {/* Page Title */}
      <div className="space-y-1 flex flex-col md:flex-row md:items-center md:justify-between gap-4" id="admin-header">
        <div>
          <span className="text-[9px] uppercase font-bold text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2.5 py-1 rounded-xl w-fit block font-mono">
            Administrative Terminal
          </span>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Utilization & Capacity Analytics</h1>
          <p className="text-xs text-slate-500">Live operational oversight of patient loads, active lines, and hospital throughput</p>
        </div>

        {/* Mobile Map Collapser Button */}
        <button
          onClick={() => setIsMapCollapsedMobile(!isMapCollapsedMobile)}
          className="md:hidden flex items-center justify-center gap-2 bg-slate-900 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-lg shadow-slate-950/15 cursor-pointer"
        >
          <Map className="w-4 h-4 text-indigo-300" />
          <span>{isMapCollapsedMobile ? 'Show Heatmap' : 'Hide Heatmap'}</span>
        </button>
      </div>

      {/* Admin stats dashboard banner (Updates dynamically based on filters) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="admin-quick-stats">
        <div className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm text-center md:text-left space-y-1">
          <Building2 className="w-5 h-5 text-indigo-600 mx-auto md:mx-0" />
          <p className="text-xl font-black text-slate-800 font-mono">{systemStats.totalHospitals}</p>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Filtered Centers</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm text-center md:text-left space-y-1">
          <Users className="w-5 h-5 text-indigo-500 mx-auto md:mx-0" />
          <p className="text-xl font-black text-slate-800 font-mono">{systemStats.activeWaiters}</p>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Patients Waiting</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm text-center md:text-left space-y-1">
          <Clock className="w-5 h-5 text-indigo-400 mx-auto md:mx-0" />
          <p className="text-xl font-black text-slate-800 font-mono">~{systemStats.avgWait} mins</p>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Avg Wait Index</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm text-center md:text-left space-y-1">
          <HeartPulse className="w-5 h-5 text-rose-500 mx-auto md:mx-0 animate-pulse" />
          <p className="text-xl font-black text-slate-800 font-mono">4.2%</p>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">No-Show Rate</span>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="admin-charts-grid">
        {/* Weekly throughput area chart */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Patient Traffic Throughput
            </h3>
            <p className="text-xs text-slate-400">Comparison of pre-scheduled consultations vs. real-time walk-in scans</p>
          </div>

          <div className="h-64 bg-slate-50/50 rounded-2xl border border-slate-100/60 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrafficData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorConsults" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorWalkins" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', fontSize: '11px', color: '#818cf8' }}
                  itemStyle={{ fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="Consults Completed" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorConsults)" />
                <Area type="monotone" dataKey="Walk-In Check-ins" stroke="#818cf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorWalkins)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hospital Capacity Load comparison bar chart */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              Hospital Center Load Index
            </h3>
            <p className="text-xs text-slate-400">Aggregated busyness level and current patient waiting rosters</p>
          </div>

          <div className="h-64 bg-slate-50/50 rounded-2xl border border-slate-100/60 p-4">
            {filteredHospitals.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hospitalUtilizationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff' }}
                    itemStyle={{ fontSize: '11px' }}
                  />
                  <Bar dataKey="Busyness Factor (%)" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                <Filter className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                <p className="text-xs font-bold">No data available for current filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Responsive Section: Map and Filters Side-by-Side (Desktop) or stacked (Tablet/Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="heatmap-and-filters-grid">
        {/* Interactive Filter Bar */}
        <div className="lg:col-span-4 bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-5 flex flex-col justify-between" id="filters-container">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                Capacity Filters
              </h3>
              <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-2 py-0.5 rounded-full font-mono">
                {filteredHospitals.length} Found
              </span>
            </div>

            {/* Hospital Name Search */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">🏥 Hospital Name</label>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Search by name..." 
                  value={filterName}
                  onChange={(e) => setFilterName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 text-slate-700 placeholder-slate-400 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition"
                />
              </div>
            </div>

            {/* Two-Column Grid for Dropdowns */}
            <div className="grid grid-cols-2 gap-3">
              {/* Hospital Type */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">🏢 Hospital Type</label>
                <select 
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 text-slate-700 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition cursor-pointer"
                >
                  <option value="All">All Types</option>
                  <option value="Government">Government</option>
                  <option value="Private">Private</option>
                  <option value="Multi-Speciality">Multi-Speciality</option>
                  <option value="Clinic">Clinic</option>
                  <option value="Eye Hospital">Eye Hospital</option>
                  <option value="Dental Hospital">Dental Hospital</option>
                </select>
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">🩺 Department</label>
                <select 
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 text-slate-700 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition cursor-pointer"
                >
                  <option value="All">All Specialities</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Neurology">Neurology</option>
                  <option value="Maternity">Maternity</option>
                  <option value="Gastroenterology">Gastroenterology</option>
                  <option value="Pulmonology">Pulmonology</option>
                  <option value="Oncology">Oncology</option>
                  <option value="Psychiatry">Psychiatry</option>
                  <option value="Ophthalmology">Eye / Ophthalmology</option>
                  <option value="Dentistry">Dental / Dentistry</option>
                </select>
              </div>

              {/* Load Status */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">📊 Load Status</label>
                <select 
                  value={filterLoad}
                  onChange={(e) => setFilterLoad(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 text-slate-700 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition cursor-pointer"
                >
                  <option value="All">All Loads</option>
                  <option value="Low">Low (0-30%)</option>
                  <option value="Medium">Medium (31-60%)</option>
                  <option value="High">High (61-80%)</option>
                  <option value="Critical">Critical (81-100%)</option>
                </select>
              </div>

              {/* Distance filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">📍 Distance</label>
                <select 
                  value={filterDistance}
                  onChange={(e) => setFilterDistance(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 text-slate-700 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition cursor-pointer"
                >
                  <option value="All">All Distances</option>
                  <option value="Nearest">Nearest (&le; 3 km)</option>
                  <option value="5km">Within 5 km</option>
                  <option value="10km">Within 10 km</option>
                </select>
              </div>
            </div>

            {/* Average Waiting Time Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                <span>⏱ Max Waiting Time</span>
                <span className="text-indigo-600 font-black">{filterWaitTime === 120 ? 'No limit' : `${filterWaitTime} mins`}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="120" 
                value={filterWaitTime}
                onChange={(e) => setFilterWaitTime(Number(e.target.value))}
                className="w-full accent-indigo-600 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
              />
            </div>

            {/* Queue Size Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                <span>👨‍⚕️ Max Queue Size</span>
                <span className="text-indigo-600 font-black">{filterQueueSize === 50 ? 'No limit' : `${filterQueueSize} patients`}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="50" 
                value={filterQueueSize}
                onChange={(e) => setFilterQueueSize(Number(e.target.value))}
                className="w-full accent-indigo-600 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
              />
            </div>

            {/* Sorting */}
            <div className="space-y-1.5 pt-2 border-t border-slate-50">
              <label className="text-[10px] font-black text-indigo-600 uppercase tracking-wider block">Sort By</label>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full bg-indigo-50/50 border border-indigo-100 text-indigo-900 font-bold rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-400 transition cursor-pointer"
              >
                <option value="Nearest">Nearest Distance</option>
                <option value="Highest Load">Highest Load %</option>
                <option value="Lowest Wait Time">Lowest Wait Time</option>
                <option value="Most Available">Most Available</option>
                <option value="Highest Rating">Highest Rating</option>
                <option value="Newest Updated">Newest Updated</option>
              </select>
            </div>
          </div>

          {/* Apply and Reset Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={handleResetFilters}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 font-bold text-xs transition duration-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
            <button
              onClick={handleApplyFilters}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs text-white transition duration-200 cursor-pointer ${
                isApplying ? 'bg-emerald-600 scale-95 shadow-sm' : 'bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/15'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isApplying ? 'Applied!' : 'Apply Filters'}
            </button>
          </div>
        </div>

        {/* Hospital Heatmap Column */}
        <div className={`lg:col-span-8 transition-all duration-300 ${isMapCollapsedMobile ? 'hidden md:block' : 'block'}`} id="heatmap-container">
          <HospitalHeatmap
            hospitals={filteredHospitals}
            selectedHospitalId={selectedHospitalId}
            onSelectHospital={(id) => setSelectedHospitalId(id)}
            userCoords={gpsCoords}
            onNavigateToHospital={handleNavigateToHospitalDetail}
          />
        </div>
      </div>

      {/* Hospital Roster and operational lists (Filtered Instantly!) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden" id="admin-roster-section">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Hospital Center Real-time Statistics</h3>
            <p className="text-xs text-slate-400">Current load capacity factor, active lines, and operational details</p>
          </div>
          <span className="text-[10px] font-mono font-bold bg-slate-50 text-slate-500 border border-slate-100 px-2.5 py-1 rounded-xl w-fit block shrink-0">
            Showing {filteredHospitals.length} of {hospitals.length} centers
          </span>
        </div>
        
        {filteredHospitals.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredHospitals.map(h => {
              const utilizationRate = h.busyness;
              let barColor = 'bg-indigo-600';
              if (utilizationRate > 80) barColor = 'bg-rose-500';
              else if (utilizationRate > 60) barColor = 'bg-orange-500';
              else if (utilizationRate > 30) barColor = 'bg-amber-500';
              else barColor = 'bg-emerald-500';

              return (
                <div 
                  key={h.id} 
                  id={`hospital-row-${h.id}`}
                  onClick={() => setSelectedHospitalId(h.id)}
                  className={`p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/50 transition-all cursor-pointer border-l-4 ${
                    selectedHospitalId === h.id 
                      ? 'border-indigo-600 bg-indigo-50/20 shadow-inner' 
                      : 'border-transparent'
                  }`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black text-slate-800">{h.name}</h4>
                      {h.type && (
                        <span className="text-[8px] uppercase font-extrabold text-slate-400 bg-slate-100 border border-slate-200/50 px-1.5 py-0.5 rounded">
                          {h.type}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">{h.address}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {h.specializations.map((spec, i) => (
                        <span key={i} className="text-[9px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded-md">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 w-full sm:w-auto shrink-0 justify-between sm:justify-start">
                    {/* Progress bar */}
                    <div className="flex-1 sm:w-32 space-y-1 min-w-[120px]">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 font-mono">
                        <span>Load Level</span>
                        <span className={
                          utilizationRate > 80 ? 'text-rose-500' :
                          utilizationRate > 60 ? 'text-orange-500' :
                          utilizationRate > 30 ? 'text-amber-500' :
                          'text-emerald-500'
                        }>{utilizationRate}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} transition-all duration-500`} style={{ width: `${utilizationRate}%` }} />
                      </div>
                    </div>

                    {/* Operational stats */}
                    <div className="text-right whitespace-nowrap font-mono">
                      <p className="text-xs font-black text-slate-700">{h.patientsWaiting} waiting</p>
                      <span className="text-[9px] text-slate-400 uppercase font-bold">~{h.estWaitTime}m wait index</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center space-y-3" id="admin-roster-empty">
            <div className="mx-auto h-12 w-12 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center border border-slate-100">
              <SlidersHorizontal className="w-5 h-5 stroke-[1.5]" />
            </div>
            <div className="space-y-1 max-w-xs mx-auto">
              <h4 className="text-xs font-bold text-slate-700">No centers match active filters</h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Try widening your max wait time slider, checking other load levels, or resetting all search conditions.
              </p>
            </div>
            <button
              onClick={handleResetFilters}
              className="mt-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs py-2 px-4 rounded-xl transition duration-150 cursor-pointer"
            >
              Reset Search Parameters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

