# InfoHub

An animated, responsive daily dashboard combining **Weather**, **Currency Conversion**, and **Daily Quotes** in a unified glassmorphic React UI.

## Features

- **Weather**
  - Search any city worldwide (powered by [Open-Meteo](https://open-meteo.com/)) with quick city presets
  - Dynamic temperature-reactive animated background
  - Current conditions card with `°C` / `°F` toggle, feels-like temp, humidity, wind, precipitation, and sunrise/sunset
  - 24-hour temperature area chart (Recharts) and responsive 7-day forecast strip with proportional range bars
- **Currency Converter**
  - Live multi-currency conversion powered by [Frankfurter](https://frankfurter.dev/) (no API key required)
  - Supports `INR`, `USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, and `SGD` with quick amount presets and one-click base currency switching
  - Recent exchange-rate trend chart comparing your selected currency pair
- **Quotes**
  - Random inspirational quotes powered by [DummyJSON](https://dummyjson.com/docs/quotes) with a built-in offline fallback collection
  - Smooth animated transitions, copy-to-clipboard button, and saved favorites persisted in `localStorage`
- **Accessibility & Responsiveness**
  - Keyboard-navigable tabs (`ArrowLeft`, `ArrowRight`, `Home`, `End`)
  - Reduced motion support (`<MotionConfig reducedMotion="user">` and CSS `@media (prefers-reduced-motion)`)
  - Mobile-friendly layouts across all views

## Serverless API Routes (`api/`)

When deployed to Vercel (or any compatible serverless platform), the `/api` handlers are available directly:

- `GET /api/weather?city=Hyderabad` — geocoding + current, hourly, and 7-day Open-Meteo forecast
- `GET /api/currency?amount=100&from=INR&to=USD,EUR,GBP` — live rates and converted amounts via Frankfurter
- `GET /api/quote` — random quote via DummyJSON with graceful fallback

The frontend uses `/api/*` when available and automatically falls back to direct browser requests against the keyless public APIs during local `npm start` or static hosting.

## Local Development

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Testing & Build

```bash
# Run tests once
CI=true npm test

# Create a production build
npm run build
```

## Deployment

Push to GitHub and connect the repository to **Vercel** for automatic React + `/api` serverless deployment. No API keys or environment variables are required.
