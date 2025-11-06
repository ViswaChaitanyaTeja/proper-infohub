import fetch from "node-fetch";

const WMAP = {
  0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Drizzle",
  55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 95: "Thunderstorm"
};

export default async function handler(req, res) {
  try {
    const city = (req.query.city || "Hyderabad").trim();

    const g = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    if (!g.ok) throw new Error("Geocoding failed");
    const gjson = await g.json();
    if (!gjson.results?.length) return res.status(404).json({ error: "City not found" });
    const { latitude, longitude, name, country } = gjson.results[0];

    const w = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`
    );
    if (!w.ok) throw new Error("Weather fetch failed");
    const wjson = await w.json();
    const code = wjson.current.weather_code;
    const description = WMAP[code] || `Code ${code}`;

    res.status(200).json({
      city: `${name}, ${country}`,
      temperatureC: wjson.current.temperature_2m,
      condition: description
    });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch weather data." });
  }
}

