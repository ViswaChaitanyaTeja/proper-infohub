import React, { useRef, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import WeatherModule from "./components/WeatherModule";
import CurrencyConverter from "./components/CurrencyConverter";
import QuoteGenerator from "./components/QuoteGenerator";
import "./App.css";

const TABS = [
  { id: "weather", label: "Weather", icon: "⛅" },
  { id: "currency", label: "Currency", icon: "💱" },
  { id: "quotes", label: "Quotes", icon: "✨" },
];

function Background({ activeTab, temp }) {
  // Weather tab reacts dynamically to temperature; other tabs use calm curated accents
  let accent = "#38bdf8";
  if (activeTab === "weather") {
    accent = temp <= 15 ? "#3b82f6" : temp >= 32 ? "#ef4444" : "#22c55e";
  } else if (activeTab === "currency") {
    accent = "#10b981";
  } else if (activeTab === "quotes") {
    accent = "#a855f7";
  }

  return (
    <motion.div
      className="bg"
      aria-hidden="true"
      animate={{
        background: `radial-gradient(1100px 760px at 18% 8%, ${accent}40, transparent 62%), radial-gradient(900px 620px at 85% 92%, ${accent}24, transparent 60%), linear-gradient(145deg, #0b1220 0%, #0f172a 55%, #090d16 100%)`,
      }}
      transition={{ duration: 0.9 }}
    />
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("weather");
  const [visited, setVisited] = useState(() => new Set(["weather"]));
  const [weatherTemp, setWeatherTemp] = useState(24);
  const tabRefs = useRef([]);

  const selectTab = (tabId, focusButton = false) => {
    setActiveTab(tabId);
    setVisited((prev) => {
      if (prev.has(tabId)) return prev;
      const next = new Set(prev);
      next.add(tabId);
      return next;
    });
    if (focusButton) {
      const idx = TABS.findIndex((t) => t.id === tabId);
      const btn = tabRefs.current[idx];
      if (btn) {
        btn.focus();
        btn.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
    }
  };

  const handleTabKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      selectTab(TABS[nextIndex].id, true);
    }
  };

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="wrap">
        <Background activeTab={activeTab} temp={weatherTemp} />

        <div className="shell">
          <header className="header">
            <div className="brand-group">
              <h1 className="title">
                Info<span>Hub</span>
              </h1>
              <p className="tagline">Weather, live currency &amp; daily inspiration</p>
            </div>
            <div className="date-pill" aria-label={`Today is ${todayLabel}`}>
              {todayLabel}
            </div>
          </header>

          <nav aria-label="InfoHub modules" className="tabs-shell">
            <div role="tablist" aria-label="InfoHub views" className="tablist">
              {TABS.map((tab, index) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    className="tab-btn"
                    onClick={() => selectTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    <span className="tab-icon" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span className="tab-label">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <main className="main-content">
            <div
              role="tabpanel"
              id="panel-weather"
              aria-labelledby="tab-weather"
              hidden={activeTab !== "weather"}
              className="tab-panel"
            >
              <div className="tab-panel-inner">
                <WeatherModule
                  initialCity="Hyderabad"
                  onTempChange={setWeatherTemp}
                />
              </div>
            </div>

            <div
              role="tabpanel"
              id="panel-currency"
              aria-labelledby="tab-currency"
              hidden={activeTab !== "currency"}
              className="tab-panel"
            >
              <div className="tab-panel-inner">
                {visited.has("currency") && <CurrencyConverter />}
              </div>
            </div>

            <div
              role="tabpanel"
              id="panel-quotes"
              aria-labelledby="tab-quotes"
              hidden={activeTab !== "quotes"}
              className="tab-panel"
            >
              <div className="tab-panel-inner">
                {visited.has("quotes") && <QuoteGenerator />}
              </div>
            </div>
          </main>

          <footer className="footer">
            <span>Data powered by </span>
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            <span> · </span>
            <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
              Frankfurter
            </a>
            <span> · </span>
            <a href="https://dummyjson.com/docs/quotes" target="_blank" rel="noreferrer">
              DummyJSON
            </a>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
