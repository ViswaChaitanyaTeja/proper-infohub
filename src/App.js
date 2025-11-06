// === README (top of file; remove if you paste into your project) ===
// What this is: A production-ready, animated Weather app for React (CRA-compatible).
// How to use in your existing project (proper-infohub):
// 1) Run: npm i framer-motion recharts
// 2) Replace your src/App.js and src/App.css with the code below (split at the markers).
// 3) Keep src/index.js as CRA default. Start: npm start
// 4) Build & deploy: npm run build → push to GitHub → Vercel auto-deploys.
// No API key needed. Uses Open-Meteo (free) for geocoding + forecast.

// ===================== src/App.js (START) =====================
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const WMO = {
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

const pretty = (code) => WMO[code] || { label: "Unknown", emoji: "❓" };

async function geocode(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1`; 
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocoding failed");
  const data = await res.json();
  if (!data.results || !data.results.length) throw new Error("City not found");
  const { latitude, longitude, timezone, name, country } = data.results[0];
  return { latitude, longitude, timezone, name, country };
}

async function fetchForecast({ latitude, longitude, timezone }) {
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
    "weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_sum"
  );
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", timezone || "auto");
  url.searchParams.set("latitude", latitude);
  url.searchParams.set("longitude", longitude);

  const res = await fetch(url);
  if (!res.ok) throw new Error("Forecast failed");
  return res.json();
}

function useWeather(initialCity = "Hyderabad") {
  const [city, setCity] = useState(initialCity);
  const [place, setPlace] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (name) => {
    setLoading(true); setError("");
    try {
      const loc = await geocode(name);
      setPlace(loc);
      const f = await fetchForecast(loc);
      setData(f);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(city); }, []); // initial load

  return { city, setCity, place, data, loading, error, reload: () => load(city), load };
}

function Header({ onSearch, city, setCity }) {
  return (
    <div className="header">
      <motion.h1 layoutId="title" className="title">Weather<span>Now</span></motion.h1>
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (city.trim()) onSearch(city.trim());
        }}
      >
        <input
          placeholder="Search city..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>
    </div>
  );
}

function CurrentCard({ place, current }) {
  const meta = pretty(current.weather_code);
  return (
    <motion.div className="card current" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <div className="current-main">
        <div className="big">{meta.emoji}</div>
        <div>
          <div className="temp">{Math.round(current.temperature_2m)}°C</div>
          <div className="desc">{meta.label}</div>
          <div className="place">{place.name}, {place.country}</div>
        </div>
      </div>
      <div className="stats">
        <div><span>Feels</span><strong>{Math.round(current.apparent_temperature)}°</strong></div>
        <div><span>Humidity</span><strong>{current.relative_humidity_2m}%</strong></div>
        <div><span>Wind</span><strong>{Math.round(current.wind_speed_10m)} km/h</strong></div>
      </div>
    </motion.div>
  );
}

function DailyStrip({ daily }) {
  const days = daily.time.map((t, i) => ({
    date: new Date(t),
    min: daily.temperature_2m_min[i],
    max: daily.temperature_2m_max[i],
    code: daily.weather_code[i],
  }));
  return (
    <motion.div className="card daily" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {days.map((d) => (
        <div key={d.date.toISOString()} className="day">
          <div className="dow">{d.date.toLocaleDateString(undefined, { weekday: "short" })}</div>
          <div className="emoji">{pretty(d.code).emoji}</div>
          <div className="range">
            <span>{Math.round(d.min)}°</span>
            <div className="bar"><div style={{ width: `${Math.min(100, (d.max - d.min) * 3)}%` }} /></div>
            <span>{Math.round(d.max)}°</span>
          </div>
        </div>
      ))}
    </motion.div>
  );
}

function HourlyChart({ hourly }) {
  const data = useMemo(
    () => hourly.time.slice(0, 24).map((t, i) => ({
      time: new Date(t).toLocaleTimeString(undefined, { hour: "2-digit" }),
      temp: Math.round(hourly.temperature_2m[i]),
    })),
    [hourly]
  );
  return (
    <motion.div className="card chart" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis allowDecimals={false} unit="°C" />
          <Tooltip formatter={(v) => `${v}°C`} />
          <Line type="monotone" dataKey="temp" dot={false} strokeWidth={3} />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function Background({ temp }) {
  // Animated gradient shifts with temperature
  const cold = "#3b82f6"; // blue
  const mild = "#22c55e"; // green
  const hot = "#ef4444"; // red
  const color = temp <= 15 ? cold : temp >= 32 ? hot : mild;
  return (
    <motion.div
      className="bg"
      animate={{ background: `radial-gradient(1200px 800px at 20% 10%, ${color}33, transparent), linear-gradient(135deg, ${color}, #111)` }}
      transition={{ duration: 1.2 }}
    />
  );
}

export default function App() {
  const { city, setCity, place, data, loading, error, load } = useWeather("Hyderabad");
  const temp = data?.current?.temperature_2m ?? 24;

  return (
    <div className="wrap">
      <Background temp={temp} />
      <Header onSearch={load} city={city} setCity={setCity} />

      <AnimatePresence>
        {loading && (
          <motion.div className="loader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="spinner" />
            <p>Fetching fresh weather…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <motion.div className="error" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          {error}
        </motion.div>
      )}

      {!loading && data && (
        <div className="grid">
          <CurrentCard place={place} current={data.current} />
          <HourlyChart hourly={data.hourly} />
          <DailyStrip daily={data.daily} />
        </div>
      )}

      <footer>
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Data by Open‑Meteo</a>
      </footer>
    </div>
  );
}
// ===================== src/App.js (END) =====================

