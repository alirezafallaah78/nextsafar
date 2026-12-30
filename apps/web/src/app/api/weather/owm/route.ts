// NS-FIX-v1 — Open-Meteo proxy with OpenWeatherMap-compatible shape (no API key needed)
import { NextRequest, NextResponse } from "next/server";

const WMAP: Record<number, [string, string, string]> = {
  0: ["Clear", "clear sky", "01d"], 1: ["Clouds", "few clouds", "02d"], 2: ["Clouds", "partly cloudy", "03d"],
  3: ["Clouds", "overcast", "04d"], 45: ["Fog", "fog", "50d"], 48: ["Fog", "fog", "50d"],
  51: ["Drizzle", "drizzle", "09d"], 61: ["Rain", "rain", "10d"], 63: ["Rain", "rain", "10d"],
  65: ["Rain", "heavy rain", "10d"], 71: ["Snow", "snow", "13d"], 73: ["Snow", "snow", "13d"],
  75: ["Snow", "heavy snow", "13d"], 80: ["Rain", "showers", "09d"], 95: ["Thunderstorm", "thunderstorm", "11d"],
};
const stale = new Map<string, unknown>();

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon))
    return NextResponse.json({ error: "lat/lon required" }, { status: 400 });
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;
    const r = await fetch(url, { next: { revalidate: 1800 } });
    if (!r.ok) throw new Error(`provider ${r.status}`);
    const j = await r.json();
    const c = j.current ?? {};
    const m = WMAP[c.weather_code as number] ?? WMAP[2];
    const daily = (j.daily?.time ?? []).map((t: string, i: number) => {
      const dm = WMAP[j.daily.weather_code[i] as number] ?? WMAP[2];
      return {
        dt: Math.floor(new Date(t).getTime() / 1000),
        temp: { min: j.daily.temperature_2m_min[i], max: j.daily.temperature_2m_max[i] },
        weather: [{ main: dm[0], description: dm[1], icon: dm[2] }],
      };
    });
    const shaped = {
      coord: { lat: j.latitude, lon: j.longitude },
      weather: [{ main: m[0], description: m[1], icon: m[2] }],
      main: { temp: c.temperature_2m, feels_like: c.apparent_temperature, humidity: c.relative_humidity_2m },
      wind: { speed: c.wind_speed_10m }, daily, dt: Math.floor(Date.now() / 1000), name: "",
    };
    stale.set(key, shaped);
    return NextResponse.json(shaped, { headers: { "Cache-Control": "public, s-maxage=1800" } });
  } catch {
    const last = stale.get(key);
    if (last) return NextResponse.json(last);
    return NextResponse.json({ error: "weather unavailable" }, { status: 503 });
  }
}
