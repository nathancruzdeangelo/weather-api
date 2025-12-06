import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

interface WeatherCache {
  [city: string]: {
    data: any;
    timestamp: number;
  };
}

const cache: WeatherCache = {};
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Simulated weather data (replace with real API in production)
const generateWeatherData = (city: string) => {
  const temps = [-5, 0, 5, 10, 15, 20, 25, 30, 35];
  const conditions = ['Sunny', 'Cloudy', 'Rainy', 'Snowy', 'Windy'];
  
  return {
    city,
    temperature: temps[Math.floor(Math.random() * temps.length)],
    condition: conditions[Math.floor(Math.random() * conditions.length)],
    humidity: Math.floor(Math.random() * 100),
    windSpeed: Math.floor(Math.random() * 50),
    timestamp: new Date().toISOString()
  };
};

// Middleware for logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

// Get weather for a city
app.get('/api/weather/:city', (req: Request, res: Response) => {
  const city = req.params.city.toLowerCase();
  const now = Date.now();
  
  // Check cache
  if (cache[city] && (now - cache[city].timestamp) < CACHE_DURATION) {
    return res.json({
      ...cache[city].data,
      cached: true
    });
  }
  
  // Generate new data
  const weatherData = generateWeatherData(city);
  cache[city] = {
    data: weatherData,
    timestamp: now
  };
  
  res.json({
    ...weatherData,
    cached: false
  });
});

// Get weather for multiple cities
app.post('/api/weather/batch', (req: Request, res: Response) => {
  const { cities } = req.body;
  
  if (!cities || !Array.isArray(cities)) {
    return res.status(400).json({ error: 'Cities array is required' });
  }
  
  const results = cities.map(city => {
    const cityLower = city.toLowerCase();
    const now = Date.now();
    
    if (cache[cityLower] && (now - cache[cityLower].timestamp) < CACHE_DURATION) {
      return { ...cache[cityLower].data, cached: true };
    }
    
    const data = generateWeatherData(cityLower);
    cache[cityLower] = { data, timestamp: now };
    return { ...data, cached: false };
  });
  
  res.json(results);
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Weather API running on http://localhost:${PORT}`);
});
