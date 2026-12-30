import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchWeatherByCity, weatherMeta } from "../utils/api";

const POPULAR_CITIES = [
  "Hyderabad",
  "Bengaluru",
  "Mumbai",
  "London",
  "Tokyo",
  "New York",
];

const formatTemp = (celsius, unit) =>
  Math.round(unit === "F" ? (celsius * 9) / 5 + 32 : celsius);

const formatClock = (isoString) => {
  if (!isoString) return "—";
  const timePart = isoString.split("T")[1];
  if (!timePart) return "—";
  const [h, m] = timePart.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};

function CurrentCard({ place, current, today, unit, onToggleUnit }) {
  const meta = weatherMeta(current.weather_code);
  const displayTemp = formatTemp(current.temperature_2m, unit);
  const displayFeels = formatTemp(current.apparent_temperature, unit);
  const precip = today?.precipitation ?? 0;

  return (
    <motion.section
      className="card current"
      aria-label="Current weather conditions"
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <div className="current-main">
        <div className="big" aria-hidden="true">
          {meta.emoji}
        </div>
        <div>
          <div className="temp-row">
            <div className="temp">
              {displayTemp}°{unit}
            </div>
            <div className="unit-toggle" role="group" aria-label="Temperature unit">
              <button
                type="button"
                className={unit === "C" ? "active" : ""}
                aria-pressed={unit === "C"}
                onClick={() => onToggleUnit("C")}
              >
                °C
              </button>
              <button
                type="button"
                className={unit === "F" ? "active" : ""}
                aria-pressed={unit === "F"}
                onClick={() => onToggleUnit("F")}
              >
                °F
              </button>
            </div>
          </div>
          <div className="desc">{meta.label}</div>
          <div className="place">
            {place.name}
            {place.country ? `, ${place.country}` : ""}
          </div>
        </div>
      </div>

      <dl className="stats">
        <div>
          <dt>Feels like</dt>
          <dd>
            {displayFeels}°{unit}
          </dd>
        </div>
        <div>
          <dt>Humidity</dt>
          <dd>{current.relative_humidity_2m}%</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd>{Math.round(current.wind_speed_10m)} km/h</dd>
        </div>
        <div>
          <dt>Precip</dt>
          <dd>{precip.toFixed(1)} mm</dd>
        </div>
        <div>
          <dt>Sunrise</dt>
          <dd>{formatClock(today?.sunrise)}</dd>
        </div>
        <div>
          <dt>Sunset</dt>
          <dd>{formatClock(today?.sunset)}</dd>
        </div>
      </dl>
    </motion.section>
  );
}

function HourlyChart({ hourly, unit }) {
  const chartData = useMemo(() => {
    if (!hourly?.time?.length) return [];
    return hourly.time.slice(0, 24).map((t, i) => ({
      time: formatClock(t).replace(":00 ", " "),
      temp: formatTemp(hourly.temperature_2m[i], unit),
      humidity: hourly.relative_humidity_2m[i],
    }));
  }, [hourly, unit]);

  return (
    <motion.section
      className="card chart"
      aria-label="Next 24 hours temperature forecast"
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, delay: 0.06 }}
    >
      <div className="card-heading">
        <h2>Next 24 Hours</h2>
        <span className="card-subtitle">Temperature (°{unit})</span>
      </div>
      <div className="chart-frame">
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, bottom: 0, left: -12 }}
          >
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7dd3fc" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#7dd3fc" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              stroke="rgba(226,232,240,0.65)"
              tick={{ fill: "rgba(226,232,240,0.8)", fontSize: 12 }}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              unit={`°`}
              stroke="rgba(226,232,240,0.65)"
              tick={{ fill: "rgba(226,232,240,0.8)", fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                background: "rgba(15, 23, 42, 0.92)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: "12px",
                color: "#f8fafc",
              }}
              formatter={(value, name) =>
                name === "temp"
                  ? [`${value}°${unit}`, "Temp"]
                  : [`${value}%`, "Humidity"]
              }
            />
            <Area
              type="monotone"
              dataKey="temp"
              stroke="#7dd3fc"
              strokeWidth={2.5}
              fill="url(#tempAreaGrad)"
              activeDot={{ r: 5, fill: "#bae6fd" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
}

function DailyStrip({ daily, unit }) {
  const { days, weekMin, weekSpan } = useMemo(() => {
    const minAll = Math.min(...daily.temperature_2m_min);
    const maxAll = Math.max(...daily.temperature_2m_max);
    const span = Math.max(1, maxAll - minAll);
    const list = daily.time.map((t, i) => ({
      id: t,
      date: new Date(`${t}T00:00:00`),
      min: daily.temperature_2m_min[i],
      max: daily.temperature_2m_max[i],
      code: daily.weather_code[i],
      precip: daily.precipitation_sum?.[i] ?? 0,
    }));
    return { days: list, weekMin: minAll, weekSpan: span };
  }, [daily]);

  return (
    <motion.section
      className="card daily-card"
      aria-label="7-day forecast"
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, delay: 0.12 }}
    >
      <div className="card-heading">
        <h2>7-Day Forecast</h2>
        <span className="card-subtitle">Daily range &amp; precipitation</span>
      </div>
      <div className="daily-scroll">
        <div className="daily">
          {days.map((d, idx) => {
            const meta = weatherMeta(d.code);
            const leftPct = ((d.min - weekMin) / weekSpan) * 100;
            const widthPct = Math.max(8, ((d.max - d.min) / weekSpan) * 100);
            return (
              <div key={d.id} className="day">
                <div className="dow">
                  {idx === 0
                    ? "Today"
                    : d.date.toLocaleDateString(undefined, { weekday: "short" })}
                </div>
                <div className="emoji" role="img" aria-label={meta.label}>
                  {meta.emoji}
                </div>
                <div className="range">
                  <span className="min">{formatTemp(d.min, unit)}°</span>
                  <div className="bar" aria-hidden="true">
                    <div
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                    />
                  </div>
                  <span className="max">{formatTemp(d.max, unit)}°</span>
                </div>
                {d.precip > 0 ? (
                  <div className="precip">💧 {d.precip.toFixed(1)} mm</div>
                ) : (
                  <div className="precip muted">Dry</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}

export default function WeatherModule({ initialCity = "Hyderabad", onTempChange }) {
  const [query, setQuery] = useState(initialCity);
  const [place, setPlace] = useState(null);
  const [data, setData] = useState(null);
  const [unit, setUnit] = useState("C");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const loadCity = useCallback(
    async (cityName) => {
      const cleaned = cityName.trim();
      if (!cleaned) {
        setError("Please enter a city name.");
        inputRef.current?.focus();
        return;
      }
      setLoading(true);
      setError("");
      try {
        const result = await fetchWeatherByCity(cleaned);
        setPlace(result.place);
        setData(result.forecast);
        setQuery(result.place.name);
        if (onTempChange && typeof result.forecast?.current?.temperature_2m === "number") {
          onTempChange(result.forecast.current.temperature_2m);
        }
      } catch (e) {
        setError(e.message || "Could not load weather data.");
      } finally {
        setLoading(false);
      }
    },
    [onTempChange]
  );

  useEffect(() => {
    loadCity(initialCity);
  }, [initialCity, loadCity]);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadCity(query);
  };

  const today = data?.daily
    ? {
        precipitation: data.daily.precipitation_sum?.[0] ?? 0,
        sunrise: data.daily.sunrise?.[0],
        sunset: data.daily.sunset?.[0],
      }
    : null;

  return (
    <div className="module-stack">
      <div className="card toolbar-card">
        <search>
          <form className="search-form" onSubmit={handleSubmit} aria-label="Search city weather">
            <label htmlFor="weather-city-input" className="visually-hidden">
              City name
            </label>
            <input
              ref={inputRef}
              id="weather-city-input"
              name="city"
              type="search"
              placeholder="Search any city (e.g. Hyderabad, London)..."
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (error) setError("");
              }}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "weather-error" : undefined}
            />
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Loading…" : "Search"}
            </button>
          </form>
        </search>

        <div className="chip-row" aria-label="Popular cities">
          {POPULAR_CITIES.map((c) => {
            const isActive = place?.name?.toLowerCase() === c.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                className={`chip ${isActive ? "active" : ""}`}
                onClick={() => loadCity(c)}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            id="weather-error"
            className="error-banner"
            role="alert"
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {loading && !data ? (
        <div className="card loading-card" role="status" aria-live="polite">
          <progress aria-label="Loading weather forecast" className="loading-spinner" />
          <p>Fetching fresh weather…</p>
        </div>
      ) : (
        data &&
        place && (
          <div className={`weather-grid ${loading ? "is-refreshing" : ""}`}>
            <CurrentCard
              place={place}
              current={data.current}
              today={today}
              unit={unit}
              onToggleUnit={setUnit}
            />
            <HourlyChart hourly={data.hourly} unit={unit} />
            <DailyStrip daily={data.daily} unit={unit} />
          </div>
        )
      )}
    </div>
  );
}
