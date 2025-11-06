export default async function handler(req, res) {
  try {
    const r = await fetch("https://api.quotable.io/random");
    if (!r.ok) throw new Error("Quote API failed");
    const data = await r.json();
    res.status(200).json({ quote: data.content, author: data.author });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch quote." });
  }
}
