// A single picture source carries both the city and the existing profile total.
import { count, isPeek, svgHeaders } from "../count.js";
import { cityVariant, renderCity } from "../city.js";
import { conditions, snapshot } from "../signals.js";

export default async function handler(req, res) {
  const variant = cityVariant(new URL(req.url || "/", "http://localhost").searchParams.get("v"));
  const [views, data] = await Promise.all([count(isPeek(req) || req.method === "HEAD").catch(error => {
    console.error("city: count:", error.message);
    return null;
  }), snapshot()]);
  svgHeaders(res);
  try {
    res.end(renderCity(variant, views, conditions(data)));
  } catch (error) {
    console.error("city: render:", error.message);
    // Even a broken seasonal asset should leave the introduction and views intact.
    try {
      res.end(renderCity(variant, views, null));
    } catch {
      res.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 78"><text x="12" y="48" fill="#419d68" font-family="sans-serif" font-size="22">Asil Türkmen · asilturkmen.com</text></svg>');
    }
  }
}
