/**
 * Geocoding (client-side)
 *
 * Converts address strings to coordinates using the OpenStreetMap Nominatim API,
 * called directly from the browser (the app is a static export with no server).
 * Nominatim allows browser CORS requests; the User-Agent header is set by the
 * browser itself and cannot be overridden from fetch.
 */

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    country?: string;
    state?: string;
    postcode?: string;
  };
}

/** Geocoding result */
export interface GeocodeResult {
  /** Full display name */
  displayName: string;
  /** Latitude */
  lat: number;
  /** Longitude */
  lon: number;
  /** City/town name */
  city?: string;
  /** Country name */
  country?: string;
  /** State/province/region */
  region?: string;
}

/**
 * Geocode an address/place name to a list of candidate locations.
 *
 * @param query - Address or place name
 * @param limit - Maximum number of results (capped at 10)
 */
export async function geocodeAddress(query: string, limit: number = 5): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const capped = Math.min(limit, 10);
  const url =
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}` +
    `&format=json&limit=${capped}&addressdetails=1`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }
    throw new Error(`Nominatim API returned ${response.status}`);
  }

  const data: NominatimResult[] = await response.json();

  // Same place can come back twice under different spellings, so drop results
  // within about a kilometre of an earlier one, or with the same name and
  // within 25 km (Krakow and Kraków are two boundaries 4.6 km apart).
  const results: GeocodeResult[] = [];
  for (const item of data) {
    const result: GeocodeResult = {
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      city: item.address.city || item.address.town || item.address.village,
      country: item.address.country,
      region: item.address.state,
    };
    const duplicate = results.some((earlier) => {
      const distance = distanceKm(earlier, result);
      if (distance < 1) return true;
      return distance < 25 && placeName(earlier.displayName) === placeName(result.displayName);
    });
    if (duplicate) continue;
    results.push(result);
  }
  return results;
}

/** First part of a display name, lowercased with diacritics removed. */
function placeName(displayName: string): string {
  return displayName
    .split(',')[0]
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Great-circle distance in kilometres. */
function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const earthRadius = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}
