import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LocateFixed, MapPin, Navigation } from 'lucide-react';
import type { TaskItem, UserLocation } from '../types/marketplace';
import { METRO_PRESETS, calculateDistanceMiles } from '../data/marketplaceData';

interface TaskMapProps {
  tasks: TaskItem[];
  userLocation: UserLocation;
  radiusMiles: number;
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  onOpenTaskDetail: (taskId: string) => void;
  onChangeUserLocation: (loc: UserLocation) => void;
  onLocateMe: () => void;
  isLocating: boolean;
  onChangeRadius: (miles: number) => void;
}

export default function TaskMap({
  tasks,
  userLocation,
  radiusMiles,
  selectedTaskId,
  onSelectTask,
  onOpenTaskDetail,
  onChangeUserLocation,
  onLocateMe,
  isLocating,
  onChangeRadius,
}: TaskMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectTaskRef = useRef(onSelectTask);
  const onOpenTaskDetailRef = useRef(onOpenTaskDetail);

  onSelectTaskRef.current = onSelectTask;
  onOpenTaskDetailRef.current = onOpenTaskDetail;

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [userLocation.lat, userLocation.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    userLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const userLayer = userLayerRef.current;
    if (!map || !userLayer) return;

    userLayer.clearLayers();

    const radiusMeters = radiusMiles * 1609.34;
    L.circle([userLocation.lat, userLocation.lng], {
      radius: radiusMeters,
      color: '#0066ff',
      weight: 1.5,
      opacity: 0.45,
      fillColor: '#0066ff',
      fillOpacity: 0.06,
      dashArray: '6 6',
    }).addTo(userLayer);

    const userIcon = L.divIcon({
      className: 'user-location-marker-wrapper',
      html: `<div class="user-location-pin" title="Your location"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
      .bindPopup(
        `<div style="font-size:13px;">
          <div style="font-weight:700;color:#050d2b;margin-bottom:2px;">Your Location</div>
          <div style="color:#475569;">${escapeHtml(userLocation.label)}</div>
        </div>`
      )
      .addTo(userLayer);

    const zoomForRadius = radiusMiles <= 5 ? 12 : radiusMiles <= 15 ? 11 : 10;
    map.setView([userLocation.lat, userLocation.lng], zoomForRadius, { animate: true });
  }, [userLocation.lat, userLocation.lng, userLocation.label, radiusMiles]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    tasks.forEach((task) => {
      const isSelected = task.id === selectedTaskId;
      const dist = calculateDistanceMiles(userLocation.lat, userLocation.lng, task.lat, task.lng);
      const statusLabel =
        task.escrowStatus === 'held'
          ? 'In Escrow'
          : task.escrowStatus === 'released'
          ? 'Completed'
          : 'Open';

      const icon = L.divIcon({
        className: 'task-price-marker-wrapper',
        html: `<div class="task-price-marker status-${task.escrowStatus} ${
          isSelected ? 'is-active' : ''
        }">$${task.budget}</div>`,
        iconSize: [64, 30],
        iconAnchor: [32, 15],
      });

      const marker = L.marker([task.lat, task.lng], {
        icon,
        zIndexOffset: isSelected ? 800 : 100,
      });

      const popupNode = document.createElement('div');
      popupNode.innerHTML = `
        <div style="font-family:'Plus Jakarta Sans',sans-serif;">
          <div style="font-size:11px;font-weight:600;color:#64748b;margin-bottom:4px;">
            ${escapeHtml(task.category)} · ${dist} mi away · ${statusLabel}
          </div>
          <div style="font-size:14px;font-weight:700;color:#050d2b;line-height:1.3;margin-bottom:6px;">
            ${escapeHtml(task.title)}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;">
            <span style="font-size:15px;font-weight:800;color:#050d2b;">$${task.budget}</span>
            <button type="button" data-open-task="${escapeHtml(task.id)}" style="background:#0066ff;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;">
              Open Chat & Escrow
            </button>
          </div>
        </div>
      `;

      const actionBtn = popupNode.querySelector(`[data-open-task="${CSS.escape(task.id)}"]`);
      if (actionBtn) {
        actionBtn.addEventListener('click', () => {
          onOpenTaskDetailRef.current(task.id);
        });
      }

      marker.bindPopup(popupNode);
      marker.on('click', () => {
        onSelectTaskRef.current(task.id);
      });
      marker.addTo(markersLayer);

      if (isSelected) {
        marker.openPopup();
      }
    });
  }, [tasks, selectedTaskId, userLocation.lat, userLocation.lng]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [tasks.length]);

  return (
    <div className="flex flex-col border border-slate-200 rounded-xl bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-sm font-semibold text-slate-900 truncate">
            Near {userLocation.label}
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            · {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} shown
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select metro area"
            value={userLocation.isLiveGps ? 'custom' : userLocation.label}
            onChange={(e) => {
              const found = METRO_PRESETS.find((m) => m.label === e.target.value);
              if (found) onChangeUserLocation(found);
            }}
            className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {userLocation.isLiveGps && <option value="custom">Current GPS</option>}
            {METRO_PRESETS.map((metro) => (
              <option key={metro.label} value={metro.label}>
                {metro.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Search radius"
            value={radiusMiles}
            onChange={(e) => onChangeRadius(Number(e.target.value))}
            className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value={3}>Within 3 mi</option>
            <option value={5}>Within 5 mi</option>
            <option value={15}>Within 15 mi</option>
            <option value={30}>Within 30 mi</option>
          </select>

          <button
            type="button"
            onClick={onLocateMe}
            disabled={isLocating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isLocating ? (
              <Navigation className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" />
            )}
            {isLocating ? 'Locating...' : 'Near me'}
          </button>
        </div>
      </div>

      <div className="relative w-full h-[460px] lg:h-[540px]">
        <div ref={mapContainerRef} className="w-full h-full z-0" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-slate-200 bg-white text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            Open for offers
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
            Held in Escrow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Completed &amp; Released
          </span>
        </div>
        <span className="text-slate-500">Click any price pin to inspect or negotiate</span>
      </div>
    </div>
  );
}

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (m) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[m] ?? m;
  });
}
