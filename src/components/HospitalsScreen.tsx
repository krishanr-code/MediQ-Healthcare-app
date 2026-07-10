/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Hospital } from '../types';
import { SPECIALIZATIONS } from '../data/mockData';
import { Search, MapPin, Star, Clock, Users, ChevronRight, Activity, SlidersHorizontal, ArrowUpDown, Locate } from 'lucide-react';
import { LiveLocationMap } from './LiveLocationMap';

// Custom inline SVG Sparkline to show hospital daily busyness trends
const Sparkline: React.FC<{ data: number[]; status: 'low' | 'moderate' | 'high' }> = ({ data, status }) => {
  const width = 120;
  const height = 32;
  
  const strokeColor = useMemo(() => {
    if (status === 'low') return '#4f46e5'; // indigo-500
    if (status === 'moderate') return '#f59e0b'; // amber-500
    return '#ef4444'; // rose-500
  }, [status]);

  if (!data || data.length === 0) return null;
  
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * (width - 4) + 2;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-end gap-1" id="sparkline-container">
      <svg width={width} height={height} className="overflow-visible" id="sparkline-svg">
        {/* Subtle grid line */}
        <line x1="0" y1={height/2} x2={width} y2={height/2} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="2 2" />
        {/* Sparkline Polyline */}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {/* Pulse dot on final trend point */}
        <circle
          cx={width - 2}
          cy={height - ((data[data.length - 1] - min) / range) * (height - 6) - 3}
          r="3"
          fill={strokeColor}
          className="animate-ping"
        />
        <circle
          cx={width - 2}
          cy={height - ((data[data.length - 1] - min) / range) * (height - 6) - 3}
          r="2.5"
          fill={strokeColor}
        />
      </svg>
      <span className="text-[9px] text-slate-400 font-mono tracking-wider uppercase">24h Queue Trend</span>
    </div>
  );
};

export const HospitalsScreen: React.FC = () => {
  const { 
    hospitals, 
    navigateTo, 
    user,
    gpsCoords,
    gpsAddress,
    gpsStatus,
    gpsErrorMessage,
    lastUpdated,
    isGpsConnected,
    startWatchingLocation,
    stopWatchingLocation
  } = useApp();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [maxDistance, setMaxDistance] = useState<number>(10);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'distance' | 'wait' | 'rating'>('distance');
  const [showFilters, setShowFilters] = useState(false);
  const [showPermissionPromptModal, setShowPermissionPromptModal] = useState(false);

  const handleHospitalClick = (id: string) => {
    navigateTo('hospital-detail', { selectedHospitalId: id });
  };

  const getBusynessStatus = (busyness: number): 'low' | 'moderate' | 'high' => {
    if (busyness < 45) return 'low';
    if (busyness < 75) return 'moderate';
    return 'high';
  };

  const filteredHospitals = useMemo(() => {
    return hospitals
      .filter(h => {
        const matchesSearch = h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          h.address.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSpecialty = !selectedSpecialty || h.specializations.includes(selectedSpecialty);
        const matchesDistance = h.distance <= maxDistance;
        const matchesRating = h.rating >= minRating;
        return matchesSearch && matchesSpecialty && matchesDistance && matchesRating;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return a.distance - b.distance;
        if (sortBy === 'wait') return a.estWaitTime - b.estWaitTime;
        if (sortBy === 'rating') return b.rating - a.rating;
        return 0;
      });
  }, [hospitals, searchTerm, selectedSpecialty, maxDistance, minRating, sortBy]);

  return (
    <div className="space-y-6" id="hospitals-screen-container">
      {/* Location Bar / Panel Card */}
      <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-4" id="location-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl shrink-0 animate-pulse">
              <MapPin className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Current Location</span>
              <p className="text-sm font-bold text-slate-800 leading-tight">
                {gpsAddress}
              </p>
              {isGpsConnected && gpsCoords && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-500 pt-0.5">
                  <span>Lat: {gpsCoords.lat.toFixed(5)}</span>
                  <span>Lon: {gpsCoords.lon.toFixed(5)}</span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    GPS Connected
                  </span>
                  {lastUpdated && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span>Last Updated: {lastUpdated}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-use-live-location"
              onClick={() => {
                if (isGpsConnected) {
                  stopWatchingLocation();
                } else {
                  setShowPermissionPromptModal(true);
                }
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                isGpsConnected
                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 border border-indigo-600'
              }`}
            >
              <Locate className={`w-4 h-4 ${gpsStatus === 'locating' ? 'animate-spin' : ''}`} />
              {isGpsConnected ? 'Disconnect GPS' : 'Use My Live Location'}
            </button>
          </div>
        </div>

        {/* Loading Indicators */}
        {(gpsStatus === 'locating' || gpsStatus === 'searching' || gpsStatus === 'routing') && (
          <div className="bg-indigo-50/50 border border-indigo-100/40 p-4 rounded-2xl flex items-center gap-3 animate-pulse" id="gps-loading-indicator">
            <div className="h-2 w-2 rounded-full bg-indigo-600 animate-ping shrink-0" />
            <span className="text-xs font-semibold text-indigo-700">
              {gpsStatus === 'locating' && 'Locating your position...'}
              {gpsStatus === 'searching' && 'Searching nearby hospitals...'}
              {gpsStatus === 'routing' && 'Calculating travel times...'}
            </span>
          </div>
        )}

        {/* Error Handling Alert box */}
        {gpsStatus === 'error' && gpsErrorMessage && (
          <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-start gap-3" id="gps-error-indicator">
            <div className="p-1 bg-rose-100 text-rose-700 rounded-lg shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-triangle"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-rose-800">Location Access Issue</p>
              <p className="text-xs text-rose-600 leading-normal">{gpsErrorMessage}</p>
            </div>
          </div>
        )}

        {/* Embedded Leaflet Map Canvas */}
        <div className="rounded-2xl overflow-hidden border border-slate-100 shadow-inner h-56 md:h-64" id="map-frame-wrapper">
          <LiveLocationMap userCoords={gpsCoords} hospitals={hospitals} />
        </div>
      </div>

      {/* Main Search Panel */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4" id="search-panel">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              id="hospital-search-input"
              placeholder="Search hospitals by name, street, zip..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white focus:border-indigo-500 transition-all font-sans"
            />
          </div>
          <div className="flex gap-2">
            <button
              id="toggle-filters-button"
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-3 rounded-2xl border text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                showFilters 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {selectedSpecialty || maxDistance < 10 || minRating > 0 ? (
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
              ) : null}
            </button>
            <div className="relative">
              <select
                id="hospital-sort-select"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="pl-9 pr-4 py-3 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-600 bg-white hover:bg-slate-50 focus:outline-none appearance-none cursor-pointer"
              >
                <option value="distance">Closest Distance</option>
                <option value="wait">Shortest Wait Time</option>
                <option value="rating">Highest Rated</option>
              </select>
              <ArrowUpDown className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Expandable Advanced Filters Panel */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-100" id="advanced-filters-panel">
            {/* Specialty Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Medical Specialization</label>
              <select
                id="filter-specialty"
                value={selectedSpecialty}
                onChange={e => setSelectedSpecialty(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
              >
                <option value="">All Specializations</option>
                {SPECIALIZATIONS.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            {/* Distance Slider */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Distance Radius</label>
                <span className="text-xs font-bold text-indigo-600 font-mono">{maxDistance} km</span>
              </div>
              <input
                type="range"
                id="filter-distance-range"
                min="1"
                max="10"
                step="0.5"
                value={maxDistance}
                onChange={e => setMaxDistance(parseFloat(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            {/* Star Rating Filter */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Min Rating Score</label>
              <div className="flex gap-2">
                {[0, 3, 4, 4.5].map(rating => (
                  <button
                    key={rating}
                    onClick={() => setMinRating(rating)}
                    className={`flex-1 py-1.5 px-2 rounded-xl border text-xs font-bold font-mono transition-all ${
                      minRating === rating
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {rating === 0 ? 'Any' : `${rating}★`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hospitals List Output */}
      <div className="space-y-4" id="hospitals-list-container">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
            Available Medical Centers ({filteredHospitals.length})
          </h2>
          {searchTerm || selectedSpecialty || maxDistance < 10 || minRating > 0 ? (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedSpecialty('');
                setMaxDistance(10);
                setMinRating(0);
              }}
              className="text-xs text-rose-500 hover:underline font-bold"
            >
              Reset Filters
            </button>
          ) : null}
        </div>

        {isGpsConnected && hospitals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center" id="empty-hospitals">
            <Activity className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800">No hospitals found within 10 km.</p>
            <p className="text-xs text-slate-400 mt-1">Please enable GPS permission or try a different region.</p>
          </div>
        ) : filteredHospitals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center" id="empty-hospitals">
            <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3 animate-pulse" />
            <p className="text-sm font-semibold text-slate-600">No medical centers match your search criteria.</p>
            <p className="text-xs text-slate-400 mt-1">Try expanding your distance radius or clearing specialization filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4" id="hospitals-grid">
            {filteredHospitals.map(h => {
              const status = getBusynessStatus(h.busyness);
              const statusColors = {
                low: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-100', dot: 'bg-indigo-500', label: 'Low Wait' },
                moderate: { bg: 'bg-amber-50 text-amber-700 border-amber-100', dot: 'bg-amber-500', label: 'Moderate Wait' },
                high: { bg: 'bg-rose-50 text-rose-700 border-rose-100', dot: 'bg-rose-500', label: 'High Busyness' }
              }[status];

              return (
                <div
                  key={h.id}
                  onClick={() => handleHospitalClick(h.id)}
                  className="bg-white hover:bg-slate-50/40 rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-300 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6"
                  id={`hospital-card-${h.id}`}
                >
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-tight hover:text-indigo-700 transition-colors">
                          {h.name}
                        </h3>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {h.address}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-indigo-700 font-bold font-mono bg-indigo-50 px-1.5 py-0.5 rounded-md text-[10px]">
                            {h.distance.toFixed(1)} km away
                          </span>
                          {h.drivingTime !== undefined && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-600 font-bold font-mono bg-slate-100 px-1.5 py-0.5 rounded-md text-[10px] flex items-center gap-1">
                                🚗 {h.drivingTime} mins
                              </span>
                            </>
                          )}
                          {h.walkingTime !== undefined && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-600 font-bold font-mono bg-slate-100 px-1.5 py-0.5 rounded-md text-[10px] flex items-center gap-1">
                                🚶 {h.walkingTime} mins
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Busyness Badge */}
                      <span className={`px-2.5 py-1 text-[11px] font-bold border rounded-full shrink-0 flex items-center gap-1.5 ${statusColors.bg}`}>
                        <span className={`h-2 w-2 rounded-full ${statusColors.dot}`} />
                        {statusColors.label} ({h.busyness}%)
                      </span>
                    </div>

                    {/* Specializations Tags */}
                    <div className="flex flex-wrap gap-1.5">
                      {h.specializations.map(spec => (
                        <span
                          key={spec}
                          className="text-[10px] font-semibold text-slate-500 bg-slate-100/70 border border-slate-200/40 px-2 py-0.5 rounded-lg"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>

                    {/* AI Historical Forecast Line */}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 bg-indigo-50/40 border border-indigo-100/30 px-3 py-1.5 rounded-xl w-fit font-sans">
                      <span className="font-extrabold text-indigo-700 font-mono text-[9px] bg-indigo-100 px-1.5 py-0.5 rounded tracking-wider uppercase">AI Forecast</span>
                      <span>Peak load 10 AM-12 PM (~35m wait). Optimal check-in after 3 PM (&lt;15m wait).</span>
                    </div>
                  </div>

                  {/* Operational stats and sparkline */}
                  <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                    <div className="flex gap-4">
                      {/* Rating Block */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[70px]">
                        <div className="flex items-center justify-center gap-0.5 text-amber-500 mb-0.5">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span className="text-xs font-bold text-slate-700 font-mono">{h.rating}</span>
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Rating</span>
                      </div>

                      {/* Est Wait Block */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[85px]">
                        <div className="flex items-center justify-center gap-1 text-slate-700 mb-0.5 font-mono font-bold text-xs">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          ~{h.estWaitTime}m
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">AI Est. Wait</span>
                      </div>

                      {/* Patients Waiting */}
                      <div className="text-center bg-slate-50 rounded-2xl p-2.5 border border-slate-100 min-w-[85px] hidden sm:block">
                        <div className="flex items-center justify-center gap-1 text-slate-700 mb-0.5 font-mono font-bold text-xs">
                          <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {h.patientsWaiting}
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">In Queue</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Sparkline data={h.trends} status={status} />
                      <div className="p-2 bg-slate-100 text-slate-600 rounded-full hover:bg-indigo-50 hover:text-indigo-700 transition-colors">
                        <ChevronRight className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* GPS Location Access Prompt Modal */}
      {showPermissionPromptModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="gps-permission-modal">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 max-w-md w-full p-6 space-y-4" id="gps-permission-content">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                <Locate className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Enable Live GPS Location</h3>
                <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest mt-0.5">Location Access Authorization</p>
              </div>
            </div>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              MediQ requires access to your browser's location services to automatically find nearby healthcare centers within a 10 km radius, map them dynamically on the interactive panel, and estimate real-time driving and walking times.
            </p>

            <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl space-y-1 text-[11px] text-slate-500">
              <p className="font-bold text-slate-700 flex items-center gap-1">
                <span>🔒 Privacy Guaranteed</span>
              </p>
              <p>Your physical location is processed locally in your browser and used only to query public open-source healthcare maps. We never persist or store your live coordinates.</p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                id="btn-cancel-permission"
                onClick={() => setShowPermissionPromptModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer text-center"
              >
                Cancel
              </button>
              <button
                id="btn-allow-permission"
                onClick={() => {
                  setShowPermissionPromptModal(false);
                  startWatchingLocation();
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md text-center flex items-center justify-center gap-1.5"
              >
                <Locate className="w-4 h-4" />
                Allow Location
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
