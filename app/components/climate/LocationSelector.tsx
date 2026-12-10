/**
 * LocationSelector Component
 *
 * Provides address input with geocoding to convert addresses to coordinates.
 * Uses OpenStreetMap Nominatim API for address lookup.
 */

'use client';

import { useState, useCallback, useRef, useEffect, useId, type KeyboardEvent } from 'react';
import { MapPin, Search, Loader2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { geocodeAddress, GeocodeResult } from '@/lib/api/geocode';

interface SelectedLocation {
  lat: number;
  lon: number;
  displayName: string;
}

interface LocationSelectorProps {
  /** Callback when location is selected, or null when it is cleared */
  onLocationSelect: (location: SelectedLocation | null) => void;
  /** Currently selected location */
  currentLocation?: SelectedLocation;
  /** Placeholder text */
  placeholder?: string;
}

export function LocationSelector({
  onLocationSelect,
  currentLocation,
  placeholder = 'Enter address or city...'
}: LocationSelectorProps) {
  const inputId = useId();
  const listId = `${inputId}-results`;
  const optionId = (index: number) => `${inputId}-option-${index}`;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, GeocodeResult[]>>(new Map());
  const listRef = useRef<HTMLDivElement | null>(null);

  const isOpen = !loading && results.length > 0;

  // Cancel any in-flight search on unmount
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // Keep the highlighted option scrolled into view
  useEffect(() => {
    if (activeIndex < 0) return;
    const option = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    option?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  /**
   * Search only on explicit submit (Enter / Search button): Nominatim's usage
   * policy forbids autocomplete-style searching. Results are cached per query.
   */
  const handleSearch = useCallback(async () => {
    const searchQuery = query.trim();
    if (searchQuery.length < 2) return;

    abortRef.current?.abort();
    setError(null);
    setSearched(true);
    setActiveIndex(-1);

    const cacheKey = searchQuery.toLowerCase();
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setResults(cached);
      setLoading(false);
      return;
    }

    // Stale responses are discarded via the controller's aborted flag
    const controller = new AbortController();
    abortRef.current = controller;
    setResults([]);
    setLoading(true);

    try {
      const found = await geocodeAddress(searchQuery, 5);
      if (controller.signal.aborted) return;
      cacheRef.current.set(cacheKey, found);
      setResults(found);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to search location');
      setResults([]);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [query]);

  /**
   * Handle location selection
   */
  const handleSelectLocation = useCallback((result: GeocodeResult) => {
    onLocationSelect({
      lat: result.lat,
      lon: result.lon,
      displayName: result.displayName
    });
    setQuery(result.displayName);
    setResults([]);
    setSearched(false);
  }, [onLocationSelect]);

  /**
   * Clear current location
   */
  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setQuery('');
    setResults([]);
    setSearched(false);
    setLoading(false);
    setError(null);
    onLocationSelect(null);
  }, [onLocationSelect]);

  /**
   * Arrow keys move through the results, Enter picks the highlighted one and
   * Escape closes the list. Enter with nothing highlighted submits the search.
   */
  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
        break;
      case 'Enter':
        if (activeIndex >= 0 && activeIndex < results.length) {
          e.preventDefault();
          handleSelectLocation(results[activeIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setResults([]);
        setSearched(false);
        setActiveIndex(-1);
        break;
    }
  }, [isOpen, results, activeIndex, handleSelectLocation]);

  let statusMessage = '';
  if (!loading && !error && searched) {
    statusMessage = results.length === 0
      ? 'No places found'
      : `${results.length} ${results.length === 1 ? 'place' : 'places'} found`;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Location
        </CardTitle>
        <CardDescription>
          Enter an address or city to get climate data for your location
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Input field */}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                id={inputId}
                type="text"
                role="combobox"
                aria-label="Search address or city"
                aria-autocomplete="list"
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-activedescendant={isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearched(false);
                  setActiveIndex(-1);
                }}
                className="pl-10 pr-10"
              />
              {(currentLocation?.displayName || query) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleClear}
                  aria-label="Clear location"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Button type="submit" disabled={loading || query.trim().length < 2}>
              Search
            </Button>
          </form>

          {/* Loading indicator */}
          {loading && (
            <div className="flex items-center justify-center py-4 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Searching...
            </div>
          )}

          {/* Error message */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Search results */}
          {/* Polite announcement of the result count */}
          <div role="status" aria-live="polite" className="sr-only">
            {statusMessage}
          </div>

          {isOpen && (
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label="Search results"
              className="border rounded-md max-h-60 overflow-y-auto"
            >
              {results.map((result, index) => (
                <button
                  type="button"
                  key={index}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  onClick={() => handleSelectLocation(result)}
                  className="w-full text-left px-4 py-3 hover:bg-accent border-b last:border-b-0 transition-colors aria-selected:bg-accent aria-selected:text-accent-foreground aria-selected:shadow-[inset_3px_0_0_var(--color-ring)]"
                >
                  <div className="font-medium text-sm">{result.displayName}</div>
                  {result.city && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {result.city}, {result.country}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Current location display */}
          {!loading && !error && results.length === 0 && currentLocation?.displayName && (
            <div className="bg-muted border rounded-md p-3">
              <div className="text-sm font-medium text-foreground">Selected location</div>
              <div className="text-sm text-muted-foreground mt-1">{currentLocation.displayName}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {currentLocation.lat.toFixed(4)}°, {currentLocation.lon.toFixed(4)}°
              </div>
            </div>
          )}

          {/* No results message */}
          {!loading && !error && results.length === 0 && searched && (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No results found. Try a different search term.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
