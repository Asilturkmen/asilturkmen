// A single picture source carries both the city and the existing profile total.
import { count, isPeek, svgHeaders } from "../count.js";
import { cityVariant, renderCity } from "../city.js";

export default async function handler(req, res) {
  const variant = cityVariant(new URL(req.url || "/", "http://localhost").searchParams.get("v"));
  let views = null;
  try {
    views = await count(isPeek(req) || req.method === "HEAD");
  } catch (error) {
    console.error("city: count:", error.message);
  }
  svgHeaders(res);
  try {
    res.end(renderCity(variant, views));
  } catch (error) {
    console.error("city: render:", error.message);
    res.end(renderCity("dark-desktop", null));
  }
}
