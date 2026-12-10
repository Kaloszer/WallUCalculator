/**
 * ClimateDisplay Component
 *
 * Displays climate information including zone, degree days,
 * design temperatures, and thermal performance metrics.
 */

'use client';

import { useEffect, useState } from 'react';
import { Thermometer, Snowflake, Sun, Droplets, Zap, AlertCircle, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ClimateDataResult, getClimateData } from '@/lib/api/climate';
import { getClimateZone, type ClimateZoneType } from '@/lib/constants/climateZones';
import { getClimateSeverity } from '@/lib/calculations/climate';
import { useWallCalculator } from '@/app/components/calculator/context/WallCalculatorContext';

interface ClimateDisplayProps {
  /** Latitude */
  lat: number;
  /** Longitude */
  lon: number;
  /** Location display name */
  locationName?: string;
  /** Show loading state */
  loading?: boolean;
  /** Error message */
  error?: string | null;
  /** Called when climate data is successfully fetched (lifts it to the parent) */
  onClimateData?: (data: ClimateDataResult) => void;
}

export function ClimateDisplay({
  lat,
  lon,
  locationName,
  loading = false,
  error = null,
  onClimateData,
}: ClimateDisplayProps) {
  const { results } = useWallCalculator();
  const [state, setState] = useState<{
    key: string;
    data: ClimateDataResult | null;
    error: string | null;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lon);
  const requestKey = `${lat},${lon},${attempt}`;

  useEffect(() => {
    if (!hasLocation) return;

    let ignore = false;
    const key = `${lat},${lon},${attempt}`;

    getClimateData(lat, lon)
      .then((data) => {
        if (ignore) return;
        setState({ key, data, error: null });
        onClimateData?.(data);
      })
      .catch((err) => {
        if (ignore) return;
        setState({
          key,
          data: null,
          error: err instanceof Error ? err.message : 'Failed to fetch climate data',
        });
      });

    return () => {
      ignore = true;
    };
  }, [lat, lon, attempt, hasLocation, onClimateData]);

  // Only trust results that belong to the current request
  const current = hasLocation && state?.key === requestKey ? state : null;
  const climateData = current?.data ?? null;
  const dataLoading = hasLocation && !current;
  const fetchError = current?.error ?? null;

  if (loading || dataLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Climate information</CardTitle>
          <CardDescription>Loading climate data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-muted-foreground" role="status" aria-label="Loading climate data">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || fetchError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Climate information</CardTitle>
          <CardDescription>Unable to load climate data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error || fetchError}</AlertDescription>
          </Alert>
          {hasLocation && (
            <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!climateData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Climate information</CardTitle>
          <CardDescription>No location selected</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Search for an address or city to view climate data for that location.
          </div>
        </CardContent>
      </Card>
    );
  }

  const zone = getClimateZone(climateData.climateZone as ClimateZoneType);
  const severity = getClimateSeverity(climateData);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Thermometer className="h-5 w-5" />
          Climate information
        </CardTitle>
        {locationName && (
          <CardDescription>{locationName}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Climate Zone Badge */}
          <div className="flex items-center gap-4">
            <div
              className="px-4 py-2 rounded-lg text-white font-medium"
              style={{ backgroundColor: zone.color }}
            >
              Zone {zone.zone}
            </div>
            <div>
              <div className="font-medium">{zone.description}</div>
              <div className="text-sm text-muted-foreground">{severity} climate</div>
            </div>
          </div>

          {/* Degree Days */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Degree days
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Snowflake className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <span className="text-sm font-medium text-sky-900 dark:text-sky-200">Heating</span>
                </div>
                <div className="text-2xl font-bold text-sky-700 dark:text-sky-300">
                  {climateData.hdd18.toLocaleString()}
                </div>
                <div className="text-xs text-sky-600 dark:text-sky-400 mt-1">HDD base 18°C</div>
              </div>

              <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Sun className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  <span className="text-sm font-medium text-orange-900 dark:text-orange-200">Cooling</span>
                </div>
                <div className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                  {climateData.cdd18.toLocaleString()}
                </div>
                <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">CDD base 18°C</div>
              </div>
            </div>
          </div>

          {/* Design Temperatures */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Thermometer className="h-4 w-4" />
              Design temperatures
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <div className="text-sm text-muted-foreground mb-1">Winter (99% heating)</div>
                <div className="text-2xl font-bold">
                  {zone.winterDesignTemp}°C
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {climateData.hdd18 > climateData.cdd18 ? 'Heating dominant' : 'Cooling dominant'}
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="text-sm text-muted-foreground mb-1">Summer (1% cooling)</div>
                <div className="text-2xl font-bold">
                  {zone.summerDesignTemp}°C
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Temperature range: {(zone.summerDesignTemp - zone.winterDesignTemp).toFixed(0)}°C
                </div>
              </div>
            </div>
          </div>

          {/* Average Conditions */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Droplets className="h-4 w-4" />
              Average conditions
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <div className="text-sm text-muted-foreground mb-1">Average temperature</div>
                <div className="text-2xl font-bold">
                  {climateData.avgTemp}°C
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="text-sm text-muted-foreground mb-1">Average humidity</div>
                <div className="text-2xl font-bold">
                  {climateData.avgHumidity}%
                </div>
              </div>
            </div>
          </div>

          {/* Minimum Requirements */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Minimum wall R-value for {zone.description}: <strong>{zone.minWallRValue} m²K/W</strong>
              {' '}(Minimum roof R-value: {zone.minRoofRValue} m²K/W)
              {results.hasLayers && (
                <div
                  className={`flex items-center gap-1.5 font-medium ${
                    results.totalR >= zone.minWallRValue ? 'text-success' : 'text-destructive'
                  }`}
                >
                  {results.totalR >= zone.minWallRValue ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  This wall: R {results.totalR.toFixed(2)} m²K/W
                </div>
              )}
            </AlertDescription>
          </Alert>

          {/* Data Source */}
          <div className="text-xs text-muted-foreground text-center">
            Source: {climateData.source === 'api' ? 'Open-Meteo API' : 'Offline database'}
            {climateData.cachedAt && ` (cached: ${new Date(climateData.cachedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })})`}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
