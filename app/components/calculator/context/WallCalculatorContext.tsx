'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { StudWallConfig, StudWallType, WallComponent, ExampleWall } from '@/lib/types/domain';
import { getStudConfig as buildStudConfig } from '@/lib/constants/studWalls';
import { calculateLayerResistances, RSE, RSI } from '@/lib/calculations/rValue';
import { calculateProfile, dewPoint as calcDewPoint, type HygrothermalProfile } from '@/lib/calculations/hygrothermal';
import { decodeWall, sanitizeWall, SHARE_PARAM, type SharedWall } from '@/lib/utils/sharing';
import type { ClimateDataResult } from '@/lib/api/climate';
import { guessRegion, wallCost, type Region, type WallCost } from '@/lib/calculations/cost';
import { ClimateZone, DEFAULT_CLIMATE_ZONE } from '@/lib/data/buildingCodes';

export const MAX_LAYERS = 12;
const STORAGE_KEY = 'wallu:calculator:v2';

export interface Conditions {
  insideTemp: number;
  insideRH: number;
  outsideTemp: number;
  outsideRH: number;
}

export interface SelectedLocation {
  lat: number;
  lon: number;
  displayName: string;
  city?: string;
  country?: string;
  region?: string;
}

export const DEFAULT_CONDITIONS: Conditions = { insideTemp: 20, insideRH: 50, outsideTemp: -5, outsideRH: 85 };

interface PersistedState {
  wall: SharedWall;
  region: Region | null;
  conditions: Conditions;
  location: SelectedLocation | null;
  climateZone: ClimateZone;
}

export interface WallResults {
  studWallConfig: StudWallConfig;
  /** Effective R of each layer, m²K/W */
  layerResistances: number[];
  /** Total R including Rsi/Rse, m²K/W */
  totalR: number;
  /** W/m²K, 0 when the wall is empty */
  uValue: number;
  /** Total thickness, mm */
  thickness: number;
  /** Indoor dew point, °C */
  dewPoint: number;
  /** Profile at the design conditions */
  profile: HygrothermalProfile;
  /** True when at least one layer has a material and thickness */
  hasLayers: boolean;
  /** Material cost per m², when a price region is set */
  cost: WallCost | null;
}

interface WallCalculatorContextType {
  components: WallComponent[];
  /** Region used for material prices; null hides prices */
  region: Region | null;
  setRegion: (region: Region | null) => void;
  studWallType: StudWallType;
  iJoistDepth: number;
  conditions: Conditions;
  location: SelectedLocation | null;
  climate: ClimateDataResult | null;
  climateZone: ClimateZone;
  results: WallResults;
  /** Set when the wall was loaded from a share link this session */
  loadedFromLink: boolean;
  addComponent: () => void;
  updateComponent: (id: number, updates: Partial<WallComponent>) => void;
  removeComponent: (id: number) => void;
  duplicateComponent: (id: number) => void;
  toggleStuds: (id: number) => void;
  setStudWallType: (type: StudWallType) => void;
  setIJoistDepth: (depth: number) => void;
  reorderComponents: (fromIndex: number, toIndex: number) => void;
  loadWall: (wall: SharedWall) => void;
  setLayers: (layers: Array<Omit<WallComponent, "id"> & { id?: number }>) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  loadExampleWall: (example: ExampleWall) => void;
  clearWall: () => void;
  setConditions: (updates: Partial<Conditions>) => void;
  setLocation: (location: SelectedLocation | null) => void;
  setClimate: (climate: ClimateDataResult | null) => void;
  setClimateZone: (zone: ClimateZone) => void;
}

const WallCalculatorContext = createContext<WallCalculatorContextType | undefined>(undefined);

function withIds(components: Omit<WallComponent, 'id'>[]): WallComponent[] {
  return components.map((c, i) => ({ ...c, id: i + 1 }));
}

function readInitialState(): PersistedState & { fromLink: boolean } {
  const fallback: PersistedState = {
    wall: { components: [], studWallType: 'none' },
    region: guessRegion(),
    conditions: DEFAULT_CONDITIONS,
    location: null,
    climateZone: DEFAULT_CLIMATE_ZONE,
  };
  if (typeof window === 'undefined') return { ...fallback, fromLink: false };

  let stored = fallback;
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      const wall = sanitizeWall(raw.wall);
      const c = raw.conditions ?? {};
      const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
      const loc = raw.location;
      stored = {
        wall: wall ?? fallback.wall,
        region: raw.region === 'PL' || raw.region === 'US' ? raw.region : raw.region === null ? null : fallback.region,
        conditions: {
          insideTemp: num(c.insideTemp, DEFAULT_CONDITIONS.insideTemp),
          insideRH: num(c.insideRH, DEFAULT_CONDITIONS.insideRH),
          outsideTemp: num(c.outsideTemp, DEFAULT_CONDITIONS.outsideTemp),
          outsideRH: num(c.outsideRH, DEFAULT_CONDITIONS.outsideRH),
        },
        location:
          loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lon) && typeof loc.displayName === 'string'
            ? loc
            : null,
        climateZone: num(raw.climateZone, DEFAULT_CLIMATE_ZONE) as ClimateZone,
      };
    }
  } catch {
    // Corrupt storage: start fresh
  }

  const shared = decodeWall(new URLSearchParams(window.location.search).get(SHARE_PARAM));
  if (shared) return { ...stored, wall: shared, fromLink: true };
  return { ...stored, fromLink: false };
}

export function WallCalculatorProvider({ children }: { children: ReactNode }) {
  // The provider only renders on the client (the calculator is loaded with ssr: false),
  // so reading localStorage and the URL in the initializer is safe.
  const [initial] = useState(readInitialState);
  const [history, setHistory] = useState<{ past: WallComponent[][]; present: WallComponent[]; future: WallComponent[][] }>(() => ({
    past: [],
    present: withIds(initial.wall.components),
    future: [],
  }));
  const components = history.present;
  /** Every edit goes through here so it can be undone */
  const setComponents = useCallback((update: (prev: WallComponent[]) => WallComponent[]) => {
    setHistory((h) => {
      const next = update(h.present);
      if (next === h.present) return h;
      return { past: [...h.past.slice(-49), h.present], present: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => {
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h));
  }, []);
  const redo = useCallback(() => {
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));
  }, []);
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const [studWallType, setStudWallType] = useState<StudWallType>(initial.wall.studWallType);
  const [iJoistDepth, setIJoistDepth] = useState(initial.wall.iJoistDepth ?? 200);
  const [conditions, setConditionsState] = useState<Conditions>(initial.conditions);
  const [location, setLocationState] = useState<SelectedLocation | null>(initial.location);
  const [climate, setClimate] = useState<ClimateDataResult | null>(null);
  const [climateZone, setClimateZone] = useState<ClimateZone>(initial.climateZone);
  const [region, setRegion] = useState<Region | null>(initial.region);
  const loadedFromLink = initial.fromLink;

  // Drop the share parameter from the address bar once it has been read
  useEffect(() => {
    if (!loadedFromLink) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(SHARE_PARAM);
    window.history.replaceState(null, '', url);
  }, [loadedFromLink]);

  useEffect(() => {
    const state: PersistedState = {
      wall: { components: components.map(({ id: _id, ...rest }) => rest), studWallType, iJoistDepth },
      region,
      conditions,
      location,
      climateZone,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or disabled: the app still works, it just won't remember
    }
  }, [components, studWallType, iJoistDepth, conditions, location, climateZone, region]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" && e.key.toLowerCase() !== "y") return;
      e.preventDefault();
      if (e.key.toLowerCase() === "y" || e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const nextId = (list: WallComponent[]) => list.reduce((max, c) => Math.max(max, c.id), 0) + 1;

  const addComponent = useCallback(() => {
    setComponents((prev) =>
      prev.length >= MAX_LAYERS
        ? prev
        : [...prev, { id: nextId(prev), material: '', thickness: 0, conductivity: 0, isInsulation: false, hasStuds: false }]
    );
  }, [setComponents]);

  const updateComponent = useCallback((id: number, updates: Partial<WallComponent>) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...updates };
        if (!(next.thickness >= 0)) next.thickness = 0;
        if (!(next.conductivity >= 0)) next.conductivity = 0;
        if (!next.isInsulation) next.hasStuds = false;
        return next;
      })
    );
  }, [setComponents]);

  const removeComponent = useCallback((id: number) => {
    setComponents((prev) => prev.filter((c) => c.id !== id));
  }, [setComponents]);

  const duplicateComponent = useCallback((id: number) => {
    setComponents((prev) => {
      if (prev.length >= MAX_LAYERS) return prev;
      const index = prev.findIndex((c) => c.id === id);
      if (index === -1) return prev;
      const copy = { ...prev[index], id: nextId(prev), hasStuds: false };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });
  }, [setComponents]);

  const toggleStuds = useCallback((id: number) => {
    // Only one layer can hold the studs
    setComponents((prev) => prev.map((c) => ({ ...c, hasStuds: c.id === id ? !c.hasStuds : false })));
  }, [setComponents]);

  const reorderComponents = useCallback((fromIndex: number, toIndex: number) => {
    setComponents((prev) => {
      if (fromIndex < 0 || toIndex < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, [setComponents]);

  const loadWall = useCallback((wall: SharedWall) => {
    setComponents(() => withIds(wall.components));
    setStudWallType(wall.studWallType);
    if (wall.iJoistDepth) setIJoistDepth(wall.iJoistDepth);
  }, [setComponents]);

  const loadExampleWall = useCallback(
    (example: ExampleWall) => loadWall({ components: example.components, studWallType: example.studWallType, iJoistDepth: example.iJoistDepth }),
    [loadWall]
  );

  /** Replace the layer list (e.g. applying a suggested upgrade); keeps ids where given */
  const setLayers = useCallback((layers: Array<Omit<WallComponent, "id"> & { id?: number }>) => {
    setComponents((prev) => {
      let id = nextId(prev);
      const used = new Set<number>();
      return layers.map((l) => {
        if (l.id !== undefined && !used.has(l.id)) {
          used.add(l.id);
          return { ...l, id: l.id };
        }
        return { ...l, id: id++ };
      });
    });
  }, [setComponents]);

  const clearWall = useCallback(() => {
    setComponents(() => []);
    setStudWallType('none');
  }, [setComponents]);

  const setConditions = useCallback((updates: Partial<Conditions>) => {
    setConditionsState((prev) => ({ ...prev, ...updates }));
  }, []);

  const setLocation = useCallback((next: SelectedLocation | null) => {
    setLocationState(next);
    if (!next) setClimate(null);
  }, []);

  const results = useMemo<WallResults>(() => {
    const studWallConfig = buildStudConfig(studWallType, iJoistDepth);
    const layerResistances = calculateLayerResistances(components, studWallConfig);
    const layerSum = layerResistances.reduce((a, b) => a + b, 0);
    const hasLayers = layerSum > 0;
    const totalR = layerSum + RSI + RSE;
    return {
      studWallConfig,
      layerResistances,
      totalR,
      uValue: hasLayers ? 1 / totalR : 0,
      thickness: components.reduce((sum, c) => sum + (c.thickness > 0 ? c.thickness : 0), 0),
      dewPoint: calcDewPoint(conditions.insideTemp, conditions.insideRH),
      profile: calculateProfile(components, studWallConfig, conditions),
      hasLayers,
      cost: region && hasLayers ? wallCost(components, region) : null,
    };
  }, [components, studWallType, iJoistDepth, conditions, region]);

  const value = useMemo<WallCalculatorContextType>(
    () => ({
      components,
      region,
      setRegion,
      studWallType,
      iJoistDepth,
      conditions,
      location,
      climate,
      climateZone,
      results,
      loadedFromLink,
      addComponent,
      updateComponent,
      removeComponent,
      duplicateComponent,
      toggleStuds,
      setStudWallType,
      setIJoistDepth,
      reorderComponents,
      loadWall,
      setLayers,
      undo,
      redo,
      canUndo,
      canRedo,
      loadExampleWall,
      clearWall,
      setConditions,
      setLocation,
      setClimate,
      setClimateZone,
    }),
    [
      components, region, studWallType, iJoistDepth, conditions, location, climate, climateZone, results, loadedFromLink,
      addComponent, updateComponent, removeComponent, duplicateComponent, toggleStuds, reorderComponents,
      loadWall, loadExampleWall, clearWall, setConditions, setLocation, setLayers, undo, redo, canUndo, canRedo,
    ]
  );

  return <WallCalculatorContext.Provider value={value}>{children}</WallCalculatorContext.Provider>;
}

export function useWallCalculator() {
  const context = useContext(WallCalculatorContext);
  if (context === undefined) {
    throw new Error('useWallCalculator must be used within a WallCalculatorProvider');
  }
  return context;
}
