// Open-Meteo — free weather API, no key, no account.
// Terms: free for non-commercial use (under 10,000 calls/day); data is
// CC BY 4.0, so the UI credits "Weather data by Open-Meteo.com" wherever it
// shows these numbers. Docs: https://open-meteo.com/en/docs

import { getJSON } from "./http";

// WMO weather interpretation codes → plain words
const WMO = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Freezing fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Rain showers", 81: "Rain showers", 82: "Violent rain showers",
  85: "Snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
};

const round = (n) => (typeof n === "number" && isFinite(n) ? Math.round(n) : null);

// Current conditions at a point, in °F / mph / inches.
export async function getCurrentConditions(lat, lng, { signal } = {}) {
  // Two decimals (~1 km) is plenty for weather and keeps the exact spot private.
  const params = new URLSearchParams({
    latitude: (Math.round(lat * 100) / 100).toString(),
    longitude: (Math.round(lng * 100) / 100).toString(),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,is_day",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    precipitation_unit: "inch",
    timezone: "auto",
  });
  const data = await getJSON(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  const c = data.current || {};
  const code = typeof c.weather_code === "number" ? c.weather_code : null;
  return {
    tempF: round(c.temperature_2m),
    feelsF: round(c.apparent_temperature),
    humidity: round(c.relative_humidity_2m),
    windMph: round(c.wind_speed_10m),
    code,
    summary: WMO[code] || "Unsettled",
    observedAt: c.time || null,
  };
}

// Picks the closest of Stride's weather chips. Precipitation wins, then the
// temperature a runner actually feels, then wind, then the sky.
export function toRunWeather(cond) {
  if (!cond) return "sunny";
  const code = cond.code ?? 0;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain";
  const feels = cond.feelsF ?? cond.tempF;
  if (feels !== null && feels !== undefined) {
    if (feels >= 85) return "hot";
    if (feels <= 40) return "cold";
  }
  if ((cond.windMph ?? 0) >= 18) return "wind";
  return code <= 1 ? "sunny" : "cloudy";
}

// One-shot, coarse location for a weather lookup. Coarse is faster, easier on
// the battery, and all a forecast needs.
export function getApproxPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location isn't available on this device — pick the weather by hand."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) => reject(new Error(err.code === 1
        ? "Location permission is off — allow it for this app, or pick the weather by hand."
        : "Couldn't find your location — try again, or pick the weather by hand.")),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
    );
  });
}
