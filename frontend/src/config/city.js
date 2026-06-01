export const BRAND = {
  shortName: 'Bangalore',
  productLine: 'Pothole Detection',
  fullName: 'Bangalore Pothole Detection',
  tagline: 'BBMP Smart City · AI Road Health',
}

export const CITY = {
  name: 'Bangalore',
  municipality: 'BBMP',
  center: [12.9716, 77.5946],
  zoom: 12,
  bounds: {
    minLat: 12.734,
    maxLat: 13.139,
    minLng: 77.379,
    maxLng: 77.844,
  },
}

export const TILE_URLS = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
}

export function isWithinBounds(lat, lng) {
  const { bounds } = CITY
  return lat >= bounds.minLat && lat <= bounds.maxLat && lng >= bounds.minLng && lng <= bounds.maxLng
}
