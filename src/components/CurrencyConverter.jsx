import { useState } from "react";

export default function CurrencyConverter() {
  const [amount, setAmount] = useState(100);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const convert = async () => {
    try {
      setLoading(true); setErr("");
      const r = await fetch(`/api/currency?amount=${amount}`);
      if (!r.ok) throw new Error("Failed");
      setData(await r.json());
    } catch {
      setErr("Conversion failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} />
      <button onClick={convert}>Convert</button>
      {loading && <p>Loading…</p>}
      {err && <p style={{color:"red"}}>{err}</p>}
      {data && (
        <div>
          <p>INR {data.amount}</p>
          <p>≈ USD {data.usd}</p>
          <p>≈ EUR {data.eur}</p>
        </div>
      )}
    </div>
  );
}
