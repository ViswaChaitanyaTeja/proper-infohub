import { useEffect, useState } from "react";

export default function QuoteGenerator() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      setLoading(true); setErr("");
      const r = await fetch("/api/quote");
      if (!r.ok) throw new Error("Failed");
      setData(await r.json());
    } catch {
      setErr("Failed to load quote");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <button onClick={load}>New Quote</button>
      {loading && <p>Loading…</p>}
      {err && <p style={{color:"red"}}>{err}</p>}
      {data && (
        <div>
          <p>"{data.quote}"</p>
          <p>— {data.author}</p>
        </div>
      )}
    </div>
  );
}
