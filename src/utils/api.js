export const WMO = {
  0: { label: "Clear sky", emoji: "☀️" },
  1: { label: "Mainly clear", emoji: "🌤️" },
  2: { label: "Partly cloudy", emoji: "⛅" },
  3: { label: "Overcast", emoji: "☁️" },
  45: { label: "Fog", emoji: "🌫️" },
  48: { label: "Depositing rime fog", emoji: "🌫️" },
  51: { label: "Light drizzle", emoji: "🌦️" },
  53: { label: "Drizzle", emoji: "🌦️" },
  55: { label: "Heavy drizzle", emoji: "🌧️" },
  61: { label: "Slight rain", emoji: "🌧️" },
  63: { label: "Rain", emoji: "🌧️" },
  65: { label: "Heavy rain", emoji: "🌧️" },
  66: { label: "Freezing rain", emoji: "🌨️" },
  67: { label: "Heavy freezing rain", emoji: "🌨️" },
  71: { label: "Slight snow", emoji: "🌨️" },
  73: { label: "Snow", emoji: "❄️" },
  75: { label: "Heavy snow", emoji: "❄️" },
  77: { label: "Snow grains", emoji: "❄️" },
  80: { label: "Rain showers", emoji: "🌧️" },
  81: { label: "Heavy rain showers", emoji: "🌧️" },
  82: { label: "Violent rain showers", emoji: "🌧️" },
  85: { label: "Snow showers", emoji: "❄️" },
  86: { label: "Heavy snow showers", emoji: "❄️" },
  95: { label: "Thunderstorm", emoji: "⛈️" },
  96: { label: "Thunderstorm + hail", emoji: "⛈️" },
  99: { label: "Thunderstorm + heavy hail", emoji: "⛈️" },
};

export const weatherMeta = (code) =>
  WMO[code] || { label: "Unknown", emoji: "🌡️" };

export const CURRENCIES = [
  { code: "INR", name: "Indian Rupee", symbol: "₹", flag: "🇮🇳" },
  { code: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", symbol: "£", flag: "🇬🇧" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", flag: "🇦🇺" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬" },
];

export const FALLBACK_QUOTES = [
  {
    id: "fb-1",
    quote: "The best way to predict the future is to invent it.",
    author: "Alan Kay",
  },
  {
    id: "fb-2",
    quote: "Simplicity is about subtracting the obvious and adding the meaningful.",
    author: "John Maeda",
  },
  {
    id: "fb-3",
    quote: "Small daily improvements over time lead to stunning results.",
    author: "Robin Sharma",
  },
  {
    id: "fb-4",
    quote: "Well begun is half done.",
    author: "Aristotle",
  },
  {
    id: "fb-5",
    quote: "Focus on being productive instead of busy.",
    author: "Tim Ferriss",
  },
];

const KNOWN_CITIES = {
  hyderabad: {
    latitude: 17.385,
    longitude: 78.4867,
    timezone: "Asia/Kolkata",
    name: "Hyderabad",
    country: "India",
  },
  bengaluru: {
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: "Asia/Kolkata",
    name: "Bengaluru",
    country: "India",
  },
  mumbai: {
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
    name: "Mumbai",
    country: "India",
  },
  london: {
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: "Europe/London",
    name: "London",
    country: "United Kingdom",
  },
  tokyo: {
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: "Asia/Tokyo",
    name: "Tokyo",
    country: "Japan",
  },
  "new york": {
    latitude: 40.7128,
    longitude: -74.006,
    timezone: "America/New_York",
    name: "New York",
    country: "United States",
  },
};

function shouldTryServerApi() {
  if (typeof window === "undefined") return true;
  if (process.env.REACT_APP_USE_API === "true") return true;
  const host = window.location?.hostname || "";
  // Static/CRA local servers do not mount /api serverless functions
  return host !== "localhost" && host !== "127.0.0.1";
}

async function fetchWithTimeout(url, timeoutMs = 8000) {
  if (typeof AbortController === "undefined") {
    return fetch(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function safeJson(response) {
  const contentType = response.headers?.get?.("content-type") || "";
  if (!response.ok || !contentType.includes("application/json")) {
    throw new Error(`Unexpected response (${response.status})`);
  }
  return response.json();
}

export async function geocodeCity(city) {
  const normalized = city.trim().toLowerCase();
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1`;

  try {
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) throw new Error("Geocoding failed. Please try again.");
    const data = await res.json();
    if (!data.results || !data.results.length) {
      throw new Error(`City "${city}" not found. Try another search.`);
    }
    const { latitude, longitude, timezone, name, country } = data.results[0];
    return { latitude, longitude, timezone, name, country };
  } catch (err) {
    if (err?.message?.includes("not found")) {
      throw err;
    }
    if (KNOWN_CITIES[normalized]) {
      return KNOWN_CITIES[normalized];
    }
    throw new Error(
      err?.name === "AbortError"
        ? "Location lookup timed out. Please try again."
        : "Could not look up city location. Please try again."
    );
  }
}

export async function fetchWeatherForecast({ latitude, longitude, timezone }) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code"
  );
  url.searchParams.set(
    "hourly",
    "temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m"
  );
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_sum,sunrise,sunset"
  );
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", timezone || "auto");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));

  try {
    const res = await fetchWithTimeout(url, 10000);
    if (!res.ok) throw new Error("Forecast request failed. Please try again.");
    return res.json();
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("Weather request timed out. Please try again.");
    }
    throw err;
  }
}

export async function fetchWeatherByCity(city) {
  const place = await geocodeCity(city);
  const forecast = await fetchWeatherForecast(place);
  return { place, forecast };
}

export async function fetchCurrencyRates({ amount, base }) {
  const targets = CURRENCIES.map((c) => c.code).filter((c) => c !== base);

  // Prefer the serverless endpoint when deployed (e.g., Vercel), with direct fallback for static/CRA dev.
  if (shouldTryServerApi()) {
    try {
      const apiRes = await fetch(
        `/api/currency?amount=${encodeURIComponent(amount)}&from=${encodeURIComponent(
          base
        )}&to=${encodeURIComponent(targets.join(","))}`
      );
      const data = await safeJson(apiRes);
      if (data?.rates && Object.keys(data.rates).length > 0) {
        return {
          base: data.base || base,
          amount: Number(data.amount ?? amount),
          date: data.date || data.ts,
          rates: data.rates,
          converted: data.converted || buildConverted(amount, data.rates),
          source: "api",
        };
      }
    } catch {
      // Fall through to direct Frankfurter API request
    }
  }

  const url = new URL("https://api.frankfurter.dev/v1/latest");
  url.searchParams.set("base", base);
  url.searchParams.set("symbols", targets.join(","));

  const directRes = await fetch(url);
  if (!directRes.ok) {
    throw new Error("Could not fetch exchange rates. Please try again.");
  }
  const directData = await directRes.json();
  return {
    base: directData.base || base,
    amount,
    date: directData.date,
    rates: directData.rates || {},
    converted: buildConverted(amount, directData.rates || {}),
    source: "frankfurter",
  };
}

function buildConverted(amount, rates) {
  const out = {};
  for (const [code, rate] of Object.entries(rates)) {
    out[code] = +(amount * rate).toFixed(2);
  }
  return out;
}

export async function fetchCurrencyHistory({ base, target, days = 10 }) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);

  const fmt = (d) => d.toISOString().slice(0, 10);
  const url = `https://api.frankfurter.dev/v1/${fmt(start)}..${fmt(
    end
  )}?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(target)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Trend data unavailable.");
  const data = await res.json();
  const entries = Object.entries(data.rates || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, obj]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      rate: obj[target],
    }))
    .filter((pt) => typeof pt.rate === "number");

  return entries;
}

export async function fetchRandomQuote() {
  if (shouldTryServerApi()) {
    try {
      const apiRes = await fetch("/api/quote");
      const data = await safeJson(apiRes);
      if (data?.quote) {
        return {
          id: data.id ?? `${data.author}-${data.quote.slice(0, 16)}`,
          quote: data.quote,
          author: data.author || "Unknown",
          source: data.source || "api",
        };
      }
    } catch {
      // Fall through to direct DummyJSON request
    }
  }

  try {
    const directRes = await fetch("https://dummyjson.com/quotes/random");
    if (!directRes.ok) throw new Error("Quote request failed");
    const directData = await directRes.json();
    if (directData?.quote) {
      return {
        id: directData.id ?? `${directData.author}-${directData.quote.slice(0, 16)}`,
        quote: directData.quote,
        author: directData.author || "Unknown",
        source: "dummyjson",
      };
    }
  } catch {
    // Graceful local fallback below
  }

  const pick =
    FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
  return { ...pick, source: "fallback" };
}
