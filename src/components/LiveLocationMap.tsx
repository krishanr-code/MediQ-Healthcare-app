import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LiveLocationMapProps {
  userCoords: { lat: number; lon: number } | null;
  hospitals: any[];
}

export const LiveLocationMap: React.FC<LiveLocationMapProps> = ({ userCoords, hospitals }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  // Fix default marker icon issues
  useEffect(() => {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map if not already done
    if (!mapInstanceRef.current) {
      const initialLat = userCoords?.lat ?? 37.7749;
      const initialLon = userCoords?.lon ?? -122.4194;

      const map = L.map(mapRef.current, {
        zoomControl: true,
        scrollWheelZoom: true,
      }).setView([initialLat, initialLon], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
      markersGroupRef.current = L.layerGroup().addTo(map);

      // Force size update
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }

    const map = mapInstanceRef.current;
    const markersGroup = markersGroupRef.current;

    if (!map || !markersGroup) return;

    // Clear existing markers
    markersGroup.clearLayers();

    const bounds: L.LatLngBoundsExpression = [];

    // Add User Marker
    if (userCoords) {
      const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute h-8 w-8 rounded-full bg-indigo-500/30 animate-ping"></div>
            <div class="relative h-4.5 w-4.5 rounded-full bg-indigo-600 border-2 border-white shadow-md"></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      L.marker([userCoords.lat, userCoords.lon], { icon: userIcon })
        .addTo(markersGroup)
        .bindPopup(`
          <div class="p-1 text-xs font-sans">
            <p class="font-bold text-slate-800">Your Live Position</p>
            <p class="text-[10px] text-slate-500 font-mono mt-0.5">${userCoords.lat.toFixed(5)}, ${userCoords.lon.toFixed(5)}</p>
          </div>
        `);
      
      bounds.push([userCoords.lat, userCoords.lon]);
    }

    // Add Hospital Markers
    hospitals.forEach(h => {
      if (h.lat && h.lon) {
        const hospitalIcon = L.divIcon({
          className: 'custom-hospital-marker',
          html: `
            <div class="flex items-center justify-center p-1.5 bg-rose-600 text-white rounded-full border-2 border-white shadow-md transition-all hover:scale-110">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plus"><path d="M5 12h14"/><path d="M12 5v19"/></svg>
            </div>
          `,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });

        const statusLabel = h.busyness < 45 ? 'Low' : h.busyness < 75 ? 'Moderate' : 'High';

        L.marker([h.lat, h.lon], { icon: hospitalIcon })
          .addTo(markersGroup)
          .bindPopup(`
            <div class="p-1 font-sans min-w-[150px]">
              <p class="font-bold text-slate-800 text-xs">${h.name}</p>
              <p class="text-[10px] text-slate-500 mt-0.5">${h.address}</p>
              <div class="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-slate-100">
                <span class="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded">${h.distance.toFixed(1)} km</span>
                <span class="text-[10px] font-bold text-slate-700 font-mono">~${h.estWaitTime}m wait</span>
              </div>
            </div>
          `);

        bounds.push([h.lat, h.lon]);
      }
    });

    // Fit map to markers bounds
    if (bounds.length > 0) {
      if (bounds.length === 1 && userCoords) {
        map.setView([userCoords.lat, userCoords.lon], 14);
      } else {
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    }

    // Force size recomputation to make sure layout shifts are handled
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapRef.current) {
      resizeObserver.observe(mapRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [userCoords, hospitals]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div 
      className="w-full h-full min-h-[220px] md:min-h-[260px] bg-slate-100 relative z-10" 
      ref={mapRef}
      id="leaflet-live-map-canvas"
    />
  );
};
