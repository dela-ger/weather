require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const TEMP_BUCKETS = {
  freezing: { min: -100, max: 2 },
  cold: { min: 2, max: 11 },
  cool: { min: 11, max: 18 },
  mild: { min: 18, max: 26 },
  hot: { min: 26, max: 100 }
};

const STYLE_PROFILES = {
  casual: {
    label: "Casual",
    tops: {
      freezing: "thermal base layer with a heavyweight sweater",
      cold: "long-sleeve tee with a cozy knit",
      cool: "light sweater or overshirt",
      mild: "relaxed tee or breathable blouse",
      hot: "cotton tee or sleeveless top"
    },
    layers: {
      freezing: "insulated parka",
      cold: "wool coat",
      cool: "utility jacket",
      mild: "light cardigan",
      hot: "no extra layer needed"
    },
    bottoms: {
      freezing: "lined pants or thick denim",
      cold: "dark jeans",
      cool: "chinos or jeans",
      mild: "relaxed trousers or skirt",
      hot: "shorts or airy skirt"
    },
    footwear: {
      freezing: "water-resistant boots",
      cold: "ankle boots or sturdy sneakers",
      cool: "trainers",
      mild: "sneakers or loafers",
      hot: "canvas sneakers or sandals"
    },
    accessories: {
      freezing: "beanie, scarf, and gloves",
      cold: "scarf",
      cool: "crossbody bag and sunglasses",
      mild: "sunglasses",
      hot: "cap and sunglasses"
    }
  },
  sporty: {
    label: "Sporty",
    tops: {
      freezing: "thermal performance top with a fleece",
      cold: "long-sleeve active layer",
      cool: "quarter-zip performance top",
      mild: "breathable training tee",
      hot: "moisture-wicking tank or tee"
    },
    layers: {
      freezing: "puffer jacket",
      cold: "windproof shell",
      cool: "track jacket",
      mild: "light zip hoodie",
      hot: "no extra layer needed"
    },
    bottoms: {
      freezing: "lined joggers",
      cold: "performance joggers",
      cool: "track pants",
      mild: "stretch shorts or leggings",
      hot: "athletic shorts"
    },
    footwear: {
      freezing: "insulated trainers",
      cold: "running shoes",
      cool: "running shoes",
      mild: "lightweight trainers",
      hot: "breathable trainers"
    },
    accessories: {
      freezing: "beanie and gloves",
      cold: "cap",
      cool: "fitness watch",
      mild: "cap and sunglasses",
      hot: "cooling cap and sunglasses"
    }
  },
  smart: {
    label: "Smart",
    tops: {
      freezing: "fine-gauge knit over a crisp shirt",
      cold: "button-up with a knit layer",
      cool: "structured blouse or oxford shirt",
      mild: "tailored shirt or polished knit top",
      hot: "lightweight short-sleeve shirt or blouse"
    },
    layers: {
      freezing: "tailored wool overcoat",
      cold: "structured coat",
      cool: "blazer",
      mild: "unlined blazer",
      hot: "no extra layer needed"
    },
    bottoms: {
      freezing: "wool trousers",
      cold: "tailored trousers",
      cool: "ankle trousers or midi skirt",
      mild: "tailored trousers or skirt",
      hot: "lightweight trousers or breezy midi skirt"
    },
    footwear: {
      freezing: "leather boots",
      cold: "loafers or boots",
      cool: "loafers",
      mild: "loafers or flats",
      hot: "sleek loafers or sandals"
    },
    accessories: {
      freezing: "leather gloves and scarf",
      cold: "structured bag",
      cool: "minimal jewelry",
      mild: "watch or delicate jewelry",
      hot: "sunglasses and a structured tote"
    }
  }
};

const CONDITION_ICONS = {
  Clear: "sun",
  Clouds: "cloud",
  Rain: "umbrella",
  Drizzle: "umbrella",
  Thunderstorm: "storm",
  Snow: "snow",
  Mist: "fog",
  Smoke: "fog",
  Haze: "fog",
  Dust: "wind",
  Fog: "fog",
  Sand: "wind",
  Ash: "wind",
  Squall: "wind",
  Tornado: "storm"
};

function getTempBucket(tempC) {
  return Object.entries(TEMP_BUCKETS).find(([, range]) => tempC >= range.min && tempC < range.max)?.[0] || "mild";
}

function normalizeStyle(style) {
  return STYLE_PROFILES[style] ? style : "casual";
}

function getConditionFlags(weatherMain, windSpeed, rainVolume) {
  const rainy = ["Rain", "Drizzle", "Thunderstorm"].includes(weatherMain) || rainVolume > 0;
  const snowy = weatherMain === "Snow";
  const windy = windSpeed >= 9;
  const bright = weatherMain === "Clear";

  return { rainy, snowy, windy, bright };
}

function buildOutfitRecommendation(weather, preferences = {}) {
  const styleKey = normalizeStyle(preferences.style);
  const styleProfile = STYLE_PROFILES[styleKey];
  const tempC = weather.main.temp;
  const feelsLikeC = weather.main.feels_like;
  const tempBucket = getTempBucket(feelsLikeC);
  const weatherMain = weather.weather?.[0]?.main || "Clear";
  const weatherDescription = weather.weather?.[0]?.description || "clear skies";
  const rainVolume = weather.rain?.["1h"] || weather.rain?.["3h"] || 0;
  const flags = getConditionFlags(weatherMain, weather.wind.speed, rainVolume);

  const cards = [
    {
      id: "top",
      title: "Top",
      icon: "shirt",
      item: styleProfile.tops[tempBucket]
    },
    {
      id: "layer",
      title: "Layer",
      icon: flags.rainy ? "umbrella" : styleProfile.layers[tempBucket] === "no extra layer needed" ? "sun" : "jacket",
      item: flags.rainy
        ? `${styleProfile.layers[tempBucket] === "no extra layer needed" ? "packable rain shell" : `${styleProfile.layers[tempBucket]} with a rain shell`}`
        : styleProfile.layers[tempBucket]
    },
    {
      id: "Bottoms",
      title: "Bottoms",
      icon: "pants",
      item: styleProfile.bottoms[tempBucket]
    },
    {
      id: "Footwear",
      title: "Footwear",
      icon: flags.rainy || flags.snowy ? "boots" : "shoe",
      item: flags.rainy || flags.snowy ? "water-friendly shoes or boots" : styleProfile.footwear[tempBucket]
    },
    {
      id: "Accessories",
      title: "Accessories",
      icon: flags.windy ? "wind" : flags.bright ? "sun" : "spark",
      item: [
        styleProfile.accessories[tempBucket],
        flags.rainy ? "compact umbrella" : null,
        flags.windy ? "wind-resistant outer layer" : null,
        preferences.alwaysCarry ? preferences.alwaysCarry : null
      ].filter(Boolean).join(", ")
    }
  ];

  const highlights = [
    `Feels like ${Math.round(feelsLikeC)} C with ${weatherDescription}.`,
    flags.rainy ? "Rain-ready layers are prioritized." : "Dry-weather pieces will stay comfortable.",
    flags.windy ? "Wind protection is recommended." : "Wind is mild enough for lighter styling.",
    preferences.colorPalette ? `Suggested palette: ${preferences.colorPalette}.` : `Style direction: ${styleProfile.label}.`
  ];

  const summary = `${styleProfile.label} look for ${Math.round(tempC)} C weather: ${cards[0].item}, ${cards[1].item}, ${cards[2].item}, and ${cards[3].item}.`;

  return {
    generatedAt: new Date().toISOString(),
    location: `${weather.name}, ${weather.sys.country}`,
    style: styleKey,
    weather: {
      temperatureC: tempC,
      feelsLikeC,
      humidity: weather.main.humidity,
      windSpeed: weather.wind.speed,
      condition: weatherMain,
      description: weatherDescription,
      icon: CONDITION_ICONS[weatherMain] || "cloud"
    },
    summary,
    highlights,
    cards
  };
}

async function fetchWeatherByCity(city) {
  if (!OPENWEATHER_API_KEY) {
    const error = new Error("Missing OPENWEATHER_API_KEY.");
    error.statusCode = 500;
    throw error;
  }

  const searchParams = new URLSearchParams({
    q: city,
    appid: OPENWEATHER_API_KEY,
    units: "metric"
  });

  const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?${searchParams.toString()}`);
  const data = await response.json();
  console.log(data)

  if (!response.ok) {
    const error = new Error(data.message || "Unable to fetch weather.");
    error.statusCode = response.status;
    throw error;
  }

  return data;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, stateless: true });
});

app.post("/api/recommendation", async (req, res) => {
  const { city, preferences } = req.body || {};

  if (!city || typeof city !== "string") {
    return res.status(400).json({ error: "A city is required." });
  }

  try {
    const weather = await fetchWeatherByCity(city.trim());
    const recommendation = buildOutfitRecommendation(weather, preferences || {});
    res.json(recommendation);
  } catch (error) {
    res.status(error.statusCode || 500).json({
      error: error.message || "Failed to build recommendation."
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Weather outfit engine listening on http://localhost:${PORT}`);
});
