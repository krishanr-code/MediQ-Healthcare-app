/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Maximize2, Minimize2, MapPin, Compass, RotateCcw } from 'lucide-react';
import { Hospital } from '../types';

interface HospitalHeatmapProps {
  hospitals: Hospital[];
  selectedHospitalId: string | null;
  onSelectHospital: (id: string | null, centerMap?: boolean) => void;
  userCoords: { lat: number; lon: number } | null;
  onNavigateToHospital: (id: string) => void;
}

export const HospitalHeatmap: React.FC<HospitalHeatmapProps> = ({
  hospitals,
  selectedHospitalId,
  onSelectHospital,
  userCoords,
  onNavigateToHospital,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const markersMapRef = useRef<{ [id: string]: L.CircleMarker }>({});
  
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Fix default marker icon issues
  useEffect(() => {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
  }, []);

  // Helper to get color by load status
  const getLoadColor = (busyness: number) => {
    if (busyness <= 30) return { fill: '#10b981', stroke: '#047857' }; // Green
    if (busyness <= 60) return { fill: '#f59e0b', stroke: '#d97706' }; // Yellow
    if (busyness <= 80) return { fill: '#f97316', stroke: '#ea580c' }; // Orange
    return { fill: '#ef4444', stroke: '#dc2626' }; // Red
  };

  // Helper to calculate marker radius based on queue size (patients waiting)
  const getMarkerRadius = (patientsWaiting: number) => {
    // scale from 8px up to 26px
    return Math.max(9, Math.min(26, 9 + (patientsWaiting * 0.4)));
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLat = userCoords?.lat ?? 37.7749;
    const initialLon = userCoords?.lon ?? -122.4194;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false, // Custom position
      scrollWheelZoom: true,
    }).setView([initialLat, initialLon], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);

    mapRef.current = map;
    markersGroupRef.current = L.layerGroup().addTo(map);

    // Force fit-bounds and trigger redraw once loaded
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update/Fit Markers when hospitals list or user position changes
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    markersMapRef.current = {};

    const bounds: L.LatLngBoundsExpression = [];

    // Add User marker if available
    if (userCoords) {
      const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute h-10 w-10 rounded-full bg-indigo-500/25 animate-ping"></div>
            <div class="relative h-5 w-5 rounded-full bg-indigo-600 border-2 border-white shadow-lg flex items-center justify-center">
              <div class="h-1.5 w-1.5 rounded-full bg-white"></div>
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const userMarker = L.marker([userCoords.lat, userCoords.lon], { icon: userIcon })
        .addTo(markersGroup)
        .bindPopup(`
          <div class="p-1.5 text-xs font-sans">
            <p class="font-bold text-slate-900">Your Current Location</p>
            <p class="text-[10px] text-slate-500 font-mono mt-0.5">${userCoords.lat.toFixed(5)}, ${userCoords.lon.toFixed(5)}</p>
          </div>
        `);
      
      userMarkerRef.current = userMarker;
      bounds.push([userCoords.lat, userCoords.lon]);
    }

    // Add heat-based circular markers for hospitals
    hospitals.forEach(h => {
      if (!h.lat || !h.lon) return;

      const colors = getLoadColor(h.busyness);
      const radius = getMarkerRadius(h.patientsWaiting);
      const estBeds = Math.max(2, Math.round((100 - h.busyness) * 0.4));
      const estDoctors = Math.max(1, Math.round(h.patientsWaiting / 5) + 2);
      const travelTime = h.drivingTime ?? Math.max(3, Math.round(h.distance * 2.5));

      const circle = L.circleMarker([h.lat, h.lon], {
        radius: radius,
        fillColor: colors.fill,
        color: colors.stroke,
        weight: 2,
        opacity: 0.9,
        fillOpacity: 0.65,
      }).addTo(markersGroup);

      // Create rich popup layout matching the design guidelines (no raw JSON, visually polished)
      const popupContent = document.createElement('div');
      popupContent.className = 'p-3 font-sans w-64 text-slate-800 space-y-3 leading-tight';
      popupContent.innerHTML = `
        <div>
          <div class="flex justify-between items-start gap-1">
            <h4 class="font-black text-slate-900 text-xs leading-snug">${h.name}</h4>
            <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
              h.busyness > 80 ? 'bg-rose-50 text-rose-600 border border-rose-100' :
              h.busyness > 60 ? 'bg-orange-50 text-orange-600 border border-orange-100' :
              h.busyness > 30 ? 'bg-amber-50 text-amber-600 border border-amber-100' :
              'bg-emerald-50 text-emerald-600 border border-emerald-100'
            }">${h.busyness}% Load</span>
          </div>
          <p class="text-[10px] text-slate-400 mt-0.5">${h.address}</p>
        </div>

        <div class="grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100 text-[10px] font-medium">
          <div class="space-y-0.5">
            <span class="text-slate-400 block text-[9px] uppercase font-bold">Queue Size</span>
            <span class="font-mono font-black text-slate-700">${h.patientsWaiting} Patients</span>
          </div>
          <div class="space-y-0.5">
            <span class="text-slate-400 block text-[9px] uppercase font-bold">Avg Wait</span>
            <span class="font-mono font-black text-slate-700">~${h.estWaitTime} Mins</span>
          </div>
          <div class="space-y-0.5">
            <span class="text-slate-400 block text-[9px] uppercase font-bold">Doctors</span>
            <span class="font-mono font-black text-slate-700">${estDoctors} Available</span>
          </div>
          <div class="space-y-0.5">
            <span class="text-slate-400 block text-[9px] uppercase font-bold">Beds Left</span>
            <span class="font-mono font-black text-slate-700">${estBeds} Free</span>
          </div>
        </div>

        <div class="space-y-1 text-[10px]">
          <div class="flex justify-between text-slate-500">
            <span>Rating:</span>
            <span class="font-bold text-slate-700">★ ${h.rating.toFixed(1)} / 5</span>
          </div>
          <div class="flex justify-between text-slate-500">
            <span>Estimated Drive:</span>
            <span class="font-bold text-slate-700 font-mono">${travelTime} min (${h.distance.toFixed(1)} km)</span>
          </div>
          <div class="flex justify-between text-slate-500">
            <span>Status:</span>
            <span class="font-bold text-emerald-600">Open 24/7</span>
          </div>
          <div class="pt-1 text-[9px] text-slate-400">
            <strong class="text-slate-500 block font-bold mb-0.5">Specialities:</strong>
            ${h.specializations.slice(0, 3).join(', ')}${h.specializations.length > 3 ? '...' : ''}
          </div>
        </div>

        <div class="pt-1.5 flex gap-2">
          <button id="pop-nav-btn-${h.id}" class="flex-1 text-center bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] py-2 px-3 rounded-lg cursor-pointer transition">
            Book Appointment
          </button>
        </div>
      `;

      circle.bindPopup(popupContent, {
        maxWidth: 280,
        className: 'custom-heat-popup'
      });

      // Handle custom button click inside popup
      circle.on('popupopen', () => {
        // Set selected in parent component context
        onSelectHospital(h.id, false);

        // Bind button action
        const btn = document.getElementById(`pop-nav-btn-${h.id}`);
        if (btn) {
          btn.onclick = (e) => {
            e.stopPropagation();
            onNavigateToHospital(h.id);
          };
        }
      });

      circle.on('click', () => {
        onSelectHospital(h.id, false);
      });

      markersMapRef.current[h.id] = circle;
      bounds.push([h.lat, h.lon]);
    });

    // Fit map view if we have bounds
    if (bounds.length > 0) {
      if (bounds.length === 1 && userCoords) {
        map.setView([userCoords.lat, userCoords.lon], 13);
      } else {
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    }
  }, [hospitals, userCoords]);

  // Synchronize when a hospital is selected externally (e.g., card click)
  useEffect(() => {
    if (!selectedHospitalId) return;
    const map = mapRef.current;
    const marker = markersMapRef.current[selectedHospitalId];
    
    if (map && marker) {
      const latLng = marker.getLatLng();
      map.setView(latLng, 15, { animate: true, duration: 0.8 });
      marker.openPopup();
    }
  }, [selectedHospitalId]);

  // Handle Container resizing and fullscreen state changes
  useEffect(() => {
    const map = mapRef.current;
    if (map) {
      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    }
  }, [isFullscreen]);

  // Helper Controls
  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    const coords: L.LatLngExpression[] = [];
    if (userCoords) coords.push([userCoords.lat, userCoords.lon]);
    hospitals.forEach(h => {
      if (h.lat && h.lon) coords.push([h.lat, h.lon]);
    });

    if (coords.length > 0) {
      map.fitBounds(coords as any, { padding: [40, 40] });
    }
    onSelectHospital(null);
  };

  const handlePanToUser = () => {
    const map = mapRef.current;
    if (map && userCoords) {
      map.setView([userCoords.lat, userCoords.lon], 15, { animate: true });
      if (userMarkerRef.current) {
        userMarkerRef.current.openPopup();
      }
    }
  };

  return (
    <div 
      className={`relative rounded-3xl border border-slate-100 shadow-sm overflow-hidden bg-white flex flex-col transition-all duration-300 ${
        isFullscreen ? 'fixed inset-4 z-50 p-4 bg-slate-900/95 border-none shadow-2xl' : 'h-[360px] md:h-[420px]'
      }`}
      id="hospital-load-heatmap-container"
    >
      {/* Heatmap Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white dark:bg-slate-900 z-10">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
            </span>
            Hospital Load Heatmap
          </h3>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">Real-time geographical visualization of hospital utilization.</p>
        </div>

        {/* Map Control Buttons */}
        <div className="flex items-center gap-2">
          {userCoords && (
            <button
              onClick={handlePanToUser}
              title="Locate Me"
              className="p-1.5 text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition border border-slate-100 dark:border-slate-800 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={handleResetView}
            title="Reset Map View"
            className="p-1.5 text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition border border-slate-100 dark:border-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Map"}
            className="p-1.5 text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition border border-slate-100 dark:border-slate-800 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Actual Map Canvas Slot */}
      <div className="flex-1 w-full relative z-0">
        <div 
          ref={mapContainerRef} 
          className="w-full h-full absolute inset-0 bg-slate-50"
          style={{ minHeight: '100%' }}
        />

        {/* Dynamic Floating Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl border border-slate-200/50 dark:border-slate-800 text-[10px] space-y-2 w-44 shadow-lg leading-tight pointer-events-auto">
          <p className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[9px]">Heatmap Legend</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10b981] border border-[#047857]"></span>
              <span className="text-slate-600 dark:text-slate-400 font-medium">Low Load (0-30%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b] border border-[#d97706]"></span>
              <span className="text-slate-600 dark:text-slate-400 font-medium">Moderate (31-60%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f97316] border border-[#ea580c]"></span>
              <span className="text-slate-600 dark:text-slate-400 font-medium">Busy (61-80%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444] border border-[#dc2626]"></span>
              <span className="text-slate-600 dark:text-slate-400 font-medium">Critical (81-100%)</span>
            </div>
          </div>
          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-slate-500">
            <div className="flex items-end gap-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
              <span className="h-3 w-3 rounded-full bg-slate-400"></span>
              <span className="h-4.5 w-4.5 rounded-full bg-slate-400"></span>
            </div>
            <span>Size ∝ Queue Patients</span>
          </div>
        </div>
      </div>
    </div>
  );
};
