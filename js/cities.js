// Places you can look up from: name, latitude, longitude, time zone.
export const CITIES = [
  ['Casablanca', 33.57, -7.59, 'Africa/Casablanca'], ['Tangier', 35.77, -5.80, 'Africa/Casablanca'], ['Marrakesh', 31.63, -7.99, 'Africa/Casablanca'], ['Agadir', 30.42, -9.60, 'Africa/Casablanca'], ['London', 51.51, -0.13, 'Europe/London'], ['Oslo', 59.91, 10.75, 'Europe/Oslo'], ['Tromsø', 69.65, 18.96, 'Europe/Oslo'], ['Paris', 48.86, 2.35, 'Europe/Paris'],
  ['Madrid', 40.42, -3.70, 'Europe/Madrid'], ['Berlin', 52.52, 13.40, 'Europe/Berlin'], ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Dubai', 25.20, 55.27, 'Asia/Dubai'],
  ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
  ['Cape Town', -33.92, 18.42, 'Africa/Johannesburg'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'], ['Rio de Janeiro', -22.91, -43.17, 'America/Sao_Paulo'], ['New York', 40.71, -74.01, 'America/New_York'],
  ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'], ['Mexico City', 19.43, -99.13, 'America/Mexico_City'], ['Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'], ['North Pole', 90, 0, 'UTC'], ['Equator (Quito)', -0.18, -78.47, 'America/Guayaquil'],
];
const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
const KEY = 'cfz-city';
export function homeCity() {
  let saved; try { saved = localStorage.getItem(KEY); } catch {}
  const real = CITIES.filter(c => c[3] !== 'UTC');
  return CITIES.find(c => c[0] === saved) || real.find(c => c[3] === tz) || real.find(c => tz.includes('/') && c[3].split('/')[0] === tz.split('/')[0]) || CITIES.find(c => c[0] === 'London');
}
export function saveCity(name) { try { localStorage.setItem(KEY, name); } catch {} }
