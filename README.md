# WeatherWear Studio

Weather-powered outfit recommendation engine — local rule-based styling with optional AI image generation.

## Features

- Generates outfit recommendations from live OpenWeather data (tops, layers, bottoms, footwear, accessories)
- Optional Pixazo image generation per item (if PIXAZO_API_KEY provided)
- Offline-capable frontend: saves last recommendation and preferences to localStorage
- Simple Express backend with a single POST API endpoint

## Tech stack

- Node.js + Express
- Vanilla JavaScript frontend (public/)
- Dependencies: dotenv, express, @google/generative-ai (listed)

## Prerequisites

- Node.js 16+ installed
- OpenWeather API key (required)
- Pixazo API key (optional, for generated images)

## Installation

1. Clone the repository
2. Install dependencies:

   npm install

## Configuration

Create a `.env` file in the project root (do NOT commit secrets):

```
OPENWEATHER_API_KEY=your_openweather_api_key_here
PIXAZO_API_KEY=your_pixazo_api_key_here  # optional; leave blank or placeholder to disable images
PORT=3000
```

## Running

Start the server:

```
npm start
```

Then open http://localhost:3000 in a browser.

## API

POST /api/recommendation

Request JSON:

```json
{
  "city": "Reykjavik",
  "preferences": {
    "style": "casual",
    "colorPalette": "neutral tones",
    "alwaysCarry": "umbrella if rainy"
  }
}
```

Response: JSON recommendation containing `generatedAt`, `location`, `style`, `aiPowered` (false for local logic), `weather` (temperatureC, feelsLikeC, humidity, windSpeed, condition, description, icon), `summary`, `highlights[]`, and `cards[]` (each card includes `id`, `title`, `item`, and `imageUrl` or null).

Example curl:

```
curl -X POST http://localhost:3000/api/recommendation \
  -H "Content-Type: application/json" \
  -d '{"city":"Reykjavik","preferences":{"style":"casual"}}'
```
- To visit and use this app, it is hosted on render. Use this link: https://weather-vl5h.onrender.com/

## Notes & Troubleshooting

- The server requires `OPENWEATHER_API_KEY` and will throw an error if missing.
- Pixazo image generation is optional; if `PIXAZO_API_KEY` is unset or a placeholder, the app skips image requests and the frontend falls back to emoji icons.
- The frontend caches the last recommendation in localStorage and loads it when offline.
- package.json lists `@google/generative-ai` but the current server uses local rule-based logic + optional Pixazo. Remove or integrate Gemini/Generative AI if planning model-driven recommendations.

## Contributing

Open issues or PRs. Keep `.env` out of commits. Follow existing code style and add tests for new features.

## License

MIT
