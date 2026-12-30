const WMAP = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Slight rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Heavy rain showers",
  82: "Violent rain showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm + hail",
  99: "Thunderstorm + heavy hail",
};

export default async function handler(req, res) {
  try {
    const city = String(req.query?.city || "Hyderabad").trim();
    if (!city) {
      return res.status(400).json({ error: "City name is required." });
    }

    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    if (!geoRes.ok) throw new Error("Geocoding failed");
    const geoData = await geoRes.json();
    if (!geoData.results?.length) {
      return res.status(404).json({ error: "City not found" });
    }

    const { latitude, longitude, timezone, name, country } = geoData.results[0];
    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code"
    );
    forecastUrl.searchParams.set(
      "hourly",
      "temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m"
    );
    forecastUrl.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_sum,sunrise,sunset"
    );
    forecastUrl.searchParams.set("forecast_days", "7");
    forecastUrl.searchParams.set("timezone", timezone || "auto");
    forecastUrl.searchParams.set("latitude", String(latitude));
    forecastUrl.searchParams.set("longitude", String(longitude));

    const weatherRes = await fetch(forecastUrl);
    if (!weatherRes.ok) throw new Error("Weather fetch failed");
    const weatherData = await weatherRes.json();
    const code = weatherData.current.weather_code;

    res.status(200).json({
      place: { latitude, longitude, timezone, name, country },
      city: country ? `${name}, ${country}` : name,
      temperatureC: weatherData.current.temperature_2m,
      condition: WMAP[code] || `Code ${code}`,
      current: weatherData.current,
      hourly: weatherData.hourly,
      daily: weatherData.daily,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch weather data." });
  }
}
