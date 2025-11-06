export default async function handler(req, res) {
  try {
    const amount = Number(req.query.amount ?? "100");
    if (Number.isNaN(amount) || amount < 0)
      return res.status(400).json({ error: "Invalid amount" });

    const r = await fetch("https://api.exchangerate.host/latest?base=INR&symbols=USD,EUR");
    if (!r.ok) throw new Error("Rates API failed");
    const data = await r.json();

    const usd = +(amount * data.rates.USD).toFixed(2);
    const eur = +(amount * data.rates.EUR).toFixed(2);
    res.status(200).json({ base: "INR", amount, usd, eur, ts: data.date });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch currency data." });
  }
}
