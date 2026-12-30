const ALLOWED_CODES = new Set(["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD"]);

export default async function handler(req, res) {
  try {
    const amountRaw = req.query?.amount ?? "100";
    const amount = Number(amountRaw);
    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const base = String(req.query?.from || req.query?.base || "INR").toUpperCase();
    if (!ALLOWED_CODES.has(base)) {
      return res.status(400).json({ error: "Unsupported base currency" });
    }

    const requestedSymbols = req.query?.to
      ? String(req.query.to)
          .toUpperCase()
          .split(",")
          .map((s) => s.trim())
          .filter((s) => ALLOWED_CODES.has(s) && s !== base)
      : [...ALLOWED_CODES].filter((c) => c !== base);

    if (!requestedSymbols.length) {
      return res.status(400).json({ error: "No valid target currencies requested" });
    }

    const url = new URL("https://api.frankfurter.dev/v1/latest");
    url.searchParams.set("base", base);
    url.searchParams.set("symbols", requestedSymbols.join(","));

    const r = await fetch(url);
    if (!r.ok) throw new Error("Rates API failed");
    const data = await r.json();

    const converted = {};
    for (const [code, rate] of Object.entries(data.rates || {})) {
      converted[code] = +(amount * rate).toFixed(2);
    }

    res.status(200).json({
      base: data.base || base,
      amount,
      date: data.date,
      ts: data.date,
      rates: data.rates || {},
      converted,
      usd: converted.USD ?? null,
      eur: converted.EUR ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch currency data." });
  }
}
