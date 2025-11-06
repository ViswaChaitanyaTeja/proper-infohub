import { useState } from "react";
import WeatherModule from "./components/WeatherModule";
import CurrencyConverter from "./components/CurrencyConverter";
import QuoteGenerator from "./components/QuoteGenerator";

export default function App() {
  const [tab, setTab] = useState("Weather");

  return (
    <div style={{padding: 20}}>
      <h1>InfoHub</h1>

      <div style={{display: "flex", gap: 8, marginBottom: 12}}>
        <button onClick={() => setTab("Weather")} disabled={tab === "Weather"}>Weather</button>
        <button onClick={() => setTab("Currency")} disabled={tab === "Currency"}>Currency</button>
        <button onClick={() => setTab("Quotes")} disabled={tab === "Quotes"}>Quotes</button>
      </div>

      {tab === "Weather" && <WeatherModule />}
      {tab === "Currency" && <CurrencyConverter />}
      {tab === "Quotes" && <QuoteGenerator />}
    </div>
  );
}

