import { useEffect, useState } from "react";

export default function WeatherModule() {
  const [city, setCity] = useState("Hyderabad");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      setLoading(true); setErr("");
      const r = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      if (!r.ok) throw new Error("Failed");
      setData(await r.json());
    } catch {
      setErr("Weather fetch failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <input value={city} onChange={e=>setCity(e.target.value)} />
      <button onClick={load}>Get Weather</button>
      {loading && <p>Loading…</p>}
      {err && <p style={{color:"red"}}>{err}</p>}
      {data && (
        <p>{data.city} — {data.temperatureC}°C — {data.condition}</p>
      )}
    </div>
  );
}
