import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "./App";

const mockWeatherResponse = {
  current: {
    temperature_2m: 29,
    apparent_temperature: 31,
    relative_humidity_2m: 58,
    wind_speed_10m: 12,
    weather_code: 1,
  },
  hourly: {
    time: ["2026-12-30T00:00", "2026-12-30T01:00", "2026-12-30T02:00"],
    temperature_2m: [25, 24, 24],
    relative_humidity_2m: [60, 62, 63],
  },
  daily: {
    time: ["2026-12-30", "2026-12-31"],
    weather_code: [1, 2],
    temperature_2m_min: [20, 19],
    temperature_2m_max: [31, 30],
    precipitation_sum: [0, 1.2],
    sunrise: ["2026-12-30T06:45", "2026-12-31T06:45"],
    sunset: ["2026-12-30T17:52", "2026-12-31T17:53"],
  },
};

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn((url) => {
    const u = String(url);
    if (u.includes("geocoding-api.open-meteo.com")) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          results: [
            {
              latitude: 17.385,
              longitude: 78.4867,
              timezone: "Asia/Kolkata",
              name: "Hyderabad",
              country: "India",
            },
          ],
        }),
      });
    }
    if (u.includes("api.open-meteo.com/v1/forecast")) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => mockWeatherResponse,
      });
    }
    if (u.includes("frankfurter.dev/v1/latest")) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          base: "INR",
          date: "2026-12-29",
          rates: { USD: 0.0107, EUR: 0.01, GBP: 0.0084 },
        }),
      });
    }
    if (u.includes("frankfurter.dev/v1/") && u.includes("..")) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          base: "INR",
          rates: {
            "2026-12-28": { USD: 0.0106 },
            "2026-12-29": { USD: 0.0107 },
          },
        }),
      });
    }
    if (u.includes("dummyjson.com/quotes/random")) {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          id: 1,
          quote: "Stay hungry, stay foolish.",
          author: "Steve Jobs",
        }),
      });
    }
    // Simulate missing /api routes locally so client fallback is exercised
    return Promise.resolve({
      ok: false,
      status: 404,
      headers: { get: () => "text/html" },
      json: async () => ({}),
    });
  });

  // Recharts ResponsiveContainer relies on ResizeObserver
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

test("renders InfoHub heading and switches across Weather, Currency, and Quotes tabs", async () => {
  render(<App />);

  expect(screen.getByRole("heading", { name: /Info\s*Hub/i })).toBeInTheDocument();

  const weatherTab = screen.getByRole("tab", { name: /weather/i });
  const currencyTab = screen.getByRole("tab", { name: /currency/i });
  const quotesTab = screen.getByRole("tab", { name: /quotes/i });

  expect(weatherTab).toHaveAttribute("aria-selected", "true");
  await waitFor(() => {
    expect(screen.getByText(/Hyderabad, India/i)).toBeInTheDocument();
  });

  fireEvent.click(currencyTab);
  expect(currencyTab).toHaveAttribute("aria-selected", "true");
  await waitFor(() => {
    expect(screen.getByText(/Rates date: 2026-12-29/i)).toBeInTheDocument();
  });

  fireEvent.click(quotesTab);
  expect(quotesTab).toHaveAttribute("aria-selected", "true");
  await waitFor(() => {
    expect(screen.getByText(/Stay hungry, stay foolish\./i)).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole("button", { name: /Save/i }));
  expect(screen.getByText(/1 saved/i)).toBeInTheDocument();
});

test("supports arrow key navigation between tabs", async () => {
  render(<App />);

  const weatherTab = screen.getByRole("tab", { name: /weather/i });
  const currencyTab = screen.getByRole("tab", { name: /currency/i });
  const quotesTab = screen.getByRole("tab", { name: /quotes/i });

  weatherTab.focus();
  fireEvent.keyDown(weatherTab, { key: "ArrowRight" });
  expect(currencyTab).toHaveAttribute("aria-selected", "true");
  expect(currencyTab).toHaveFocus();

  fireEvent.keyDown(currencyTab, { key: "End" });
  expect(quotesTab).toHaveAttribute("aria-selected", "true");
  expect(quotesTab).toHaveFocus();

  await waitFor(() => {
    expect(screen.getByText(/Hyderabad, India/i)).toBeInTheDocument();
    expect(screen.getByText(/Rates date: 2026-12-29/i)).toBeInTheDocument();
    expect(screen.getByText(/Stay hungry, stay foolish\./i)).toBeInTheDocument();
  });
});
