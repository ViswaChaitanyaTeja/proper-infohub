const FALLBACK_QUOTES = [
  {
    quote: "The best way to predict the future is to invent it.",
    author: "Alan Kay",
  },
  {
    quote: "Simplicity is about subtracting the obvious and adding the meaningful.",
    author: "John Maeda",
  },
  {
    quote: "Small daily improvements over time lead to stunning results.",
    author: "Robin Sharma",
  },
  {
    quote: "Well begun is half done.",
    author: "Aristotle",
  },
];

export default async function handler(req, res) {
  try {
    const r = await fetch("https://dummyjson.com/quotes/random");
    if (!r.ok) throw new Error("Quote API failed");
    const data = await r.json();
    if (!data?.quote) throw new Error("Invalid quote payload");
    return res.status(200).json({
      id: data.id,
      quote: data.quote,
      author: data.author || "Unknown",
      source: "dummyjson",
    });
  } catch (err) {
    const pick = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
    return res.status(200).json({
      ...pick,
      source: "fallback",
    });
  }
}
