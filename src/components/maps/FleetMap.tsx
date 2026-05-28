import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { GeoJSONSource, LngLatBounds } from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import { cn } from '../../lib/cn';
import type { LiveVehiclePosition } from '../../lib/liveTracking';

interface FleetMapProps {
  positions: LiveVehiclePosition[];
  className?: string;
  selectedVehicleId?: string | null;
  onVehicleSelect?: (vehicleId: string) => void;
  highlightJobId?: string;
  emptyMessage?: string;
}

const DEFAULT_CENTER: [number, number] = [103.65, 1.6];
const FALLBACK_BOUNDS = {
  minLng: 103.48,
  maxLng: 103.94,
  minLat: 1.32,
  maxLat: 1.68,
};

const mapStyle: StyleSpecification = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
    },
  ],
};

export function FleetMap({
  positions,
  className,
  selectedVehicleId,
  onVehicleSelect,
  highlightJobId,
  emptyMessage = 'No live vehicles for the current view.',
}: FleetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const hasFittedRef = useRef(false);
  const lastSelectedVehicleRef = useRef<string | null | undefined>(undefined);
  const onVehicleSelectRef = useRef(onVehicleSelect);
  const [mapError, setMapError] = useState<string | null>(null);

  const routeData = useMemo<FeatureCollection<LineString>>(
    () => ({
      type: 'FeatureCollection',
      features: positions.map<Feature<LineString>>((position) => ({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: position.route,
        },
        properties: {
          jobId: position.jobId,
          highlighted: highlightJobId ? position.jobId === highlightJobId : true,
        },
      })),
    }),
    [positions, highlightJobId],
  );

  const vehicleData = useMemo<FeatureCollection<Point>>(
    () => ({
      type: 'FeatureCollection',
      features: positions.map<Feature<Point>>((position) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [position.lng, position.lat],
        },
        properties: {
          vehicleId: position.vehicleId,
          reference: position.reference,
          label: position.label,
          moving: position.isMoving,
          priority: position.priority,
          selected: selectedVehicleId === position.vehicleId,
          status: position.status,
        },
      })),
    }),
    [positions, selectedVehicleId],
  );

  const routeDataRef = useRef(routeData);
  const vehicleDataRef = useRef(vehicleData);

  useEffect(() => {
    onVehicleSelectRef.current = onVehicleSelect;
  }, [onVehicleSelect]);

  useEffect(() => {
    routeDataRef.current = routeData;
    vehicleDataRef.current = vehicleData;
  }, [routeData, vehicleData]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: mapStyle,
        center: DEFAULT_CENTER,
        zoom: 10.6,
        pitch: 45,
        bearing: -12,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Map rendering is unavailable.';
      queueMicrotask(() => setMapError(message));
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('fleet-routes', {
        type: 'geojson',
        data: routeDataRef.current,
      });

      map.addSource('fleet-vehicles', {
        type: 'geojson',
        data: vehicleDataRef.current,
      });

      map.addLayer({
        id: 'fleet-route-casing',
        type: 'line',
        source: 'fleet-routes',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['get', 'highlighted'], false],
            '#0f172a',
            '#94a3b8',
          ],
          'line-opacity': [
            'case',
            ['boolean', ['get', 'highlighted'], false],
            0.7,
            0.18,
          ],
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 3, 12, 7],
        },
      });

      map.addLayer({
        id: 'fleet-route-line',
        type: 'line',
        source: 'fleet-routes',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['get', 'highlighted'], false],
            '#38bdf8',
            '#cbd5e1',
          ],
          'line-opacity': [
            'case',
            ['boolean', ['get', 'highlighted'], false],
            0.95,
            0.32,
          ],
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1.5, 12, 4],
          'line-dasharray': [1.5, 1.2],
        },
      });

      map.addLayer({
        id: 'fleet-vehicle-halo',
        type: 'circle',
        source: 'fleet-vehicles',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 8, 12, 16],
          'circle-color': [
            'case',
            ['boolean', ['get', 'selected'], false],
            '#22c55e',
            '#0f172a',
          ],
          'circle-opacity': 0.18,
          'circle-blur': 0.9,
        },
      });

      map.addLayer({
        id: 'fleet-vehicle-point',
        type: 'circle',
        source: 'fleet-vehicles',
        paint: {
          'circle-radius': [
            'case',
            ['boolean', ['get', 'selected'], false],
            8,
            6,
          ],
          'circle-color': [
            'case',
            ['==', ['get', 'priority'], 'high'],
            '#f97316',
            ['boolean', ['get', 'moving'], false],
            '#10b981',
            '#f8fafc',
          ],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      });

      map.addLayer({
        id: 'fleet-vehicle-label',
        type: 'symbol',
        source: 'fleet-vehicles',
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 11,
          'text-offset': [0, 1.5],
          'text-anchor': 'top',
        },
        paint: {
          'text-color': '#0f172a',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.25,
        },
      });

      map.on('click', 'fleet-vehicle-point', (event) => {
        const feature = event.features?.[0];
        const vehicleId = feature?.properties?.vehicleId;
        if (typeof vehicleId === 'string') {
          onVehicleSelectRef.current?.(vehicleId);
        }
      });

      map.on('mouseenter', 'fleet-vehicle-point', () => {
        map.getCanvas().style.cursor = 'pointer';
      });

      map.on('mouseleave', 'fleet-vehicle-point', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return;

    const routeSource = map.getSource('fleet-routes') as GeoJSONSource | undefined;
    const vehicleSource = map.getSource('fleet-vehicles') as GeoJSONSource | undefined;

    routeSource?.setData(routeData);
    vehicleSource?.setData(vehicleData);
  }, [routeData, vehicleData]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.isStyleLoaded() || positions.length === 0) return;

    if (selectedVehicleId && selectedVehicleId !== lastSelectedVehicleRef.current) {
      const selected = positions.find((position) => position.vehicleId === selectedVehicleId);
      if (selected) {
        map.easeTo({
          center: [selected.lng, selected.lat],
          zoom: 11.4,
          pitch: 52,
          duration: 900,
        });
        lastSelectedVehicleRef.current = selectedVehicleId;
        return;
      }
    }

    if (!selectedVehicleId) {
      lastSelectedVehicleRef.current = selectedVehicleId;
    }

    if (hasFittedRef.current) return;

    const bounds = new LngLatBounds();
    positions.forEach((position) => {
      position.route.forEach((coordinate) => bounds.extend(coordinate));
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, {
        padding: 56,
        duration: 900,
        maxZoom: 10.8,
      });
      hasFittedRef.current = true;
    }
  }, [positions, selectedVehicleId]);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[28px] border border-slate-900/10 bg-slate-950 shadow-[0_30px_80px_rgba(15,23,42,0.22)]',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-slate-950/65 via-slate-950/10 to-transparent" />
      {mapError ? (
        <FallbackFleetMap
          positions={positions}
          selectedVehicleId={selectedVehicleId}
          onVehicleSelect={onVehicleSelect}
        />
      ) : (
        <div ref={containerRef} className="h-full min-h-[320px] w-full" />
      )}
      {positions.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/40 px-6 text-center text-sm font-medium text-white/90 backdrop-blur-sm">
          {emptyMessage}
        </div>
      ) : null}
      <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/80">
          Simulated Live Feed
        </span>
        <span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-3 py-1 text-[0.7rem] font-medium text-emerald-100">
          {positions.filter((position) => position.isMoving).length} moving now
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 rounded-2xl border border-white/12 bg-slate-950/72 px-4 py-3 text-xs text-white/85 backdrop-blur-md">
        {mapError ? 'WebGL map fallback active; fleet simulation is still running.' : 'Fleet visibility is tenant-scoped and refreshes every 1.5s.'}
      </div>
    </div>
  );
}

function FallbackFleetMap({
  positions,
  selectedVehicleId,
  onVehicleSelect,
}: {
  positions: LiveVehiclePosition[];
  selectedVehicleId?: string | null;
  onVehicleSelect?: (vehicleId: string) => void;
}) {
  return (
    <div className="relative h-full min-h-[320px] w-full overflow-hidden bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.24),transparent_30%),radial-gradient(circle_at_78%_72%,rgba(56,189,248,0.2),transparent_34%),linear-gradient(135deg,#082f2a,#0f172a_58%,#111827)]">
      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:42px_42px]" />
      <div className="absolute left-[10%] top-[22%] h-[46%] w-[74%] rotate-[-8deg] rounded-[60%] border border-emerald-200/25" />
      <div className="absolute left-[14%] top-[30%] h-[34%] w-[64%] rotate-[-10deg] rounded-[60%] border border-sky-200/20" />
      <span className="absolute left-[43%] top-[14%] rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
        Senai
      </span>
      <span className="absolute left-[57%] top-[48%] rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
        Johor Bahru
      </span>
      <span className="absolute left-[76%] top-[52%] rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
        Pasir Gudang
      </span>
      <span className="absolute left-[25%] top-[72%] rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
        Tanjung Pelepas
      </span>
      {positions.map((position) => {
        const selected = position.vehicleId === selectedVehicleId;
        const point = projectFallbackPoint(position.lng, position.lat);
        return (
          <button
            key={position.vehicleId}
            type="button"
            onClick={() => onVehicleSelect?.(position.vehicleId)}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-left"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
          >
            <span
              className={`block h-5 w-5 rounded-full border-2 border-white shadow-[0_0_0_10px_rgba(16,185,129,0.14)] ${
                selected ? 'bg-emerald-400' : position.isMoving ? 'bg-sky-400' : 'bg-white'
              }`}
            />
            <span className="mt-2 block rounded-full border border-white/15 bg-slate-950/75 px-2 py-1 text-[0.65rem] font-semibold text-white">
              {position.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function projectFallbackPoint(lng: number, lat: number) {
  const x =
    8 +
    clamp(
      ((lng - FALLBACK_BOUNDS.minLng) / (FALLBACK_BOUNDS.maxLng - FALLBACK_BOUNDS.minLng)) * 84,
      0,
      84,
    );
  const y =
    10 +
    clamp(
      (1 - (lat - FALLBACK_BOUNDS.minLat) / (FALLBACK_BOUNDS.maxLat - FALLBACK_BOUNDS.minLat)) * 78,
      0,
      78,
    );
  return { x, y };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
