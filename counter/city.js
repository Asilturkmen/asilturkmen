import { readFileSync } from "node:fs";
import { formatCount } from "./render.js";
import { conditions } from "./signals.js";
import { landscape } from "./landscape.js";

const badge = JSON.parse(readFileSync(new URL("./glyphs.json", import.meta.url), "utf8")).badge;
const variants = /^(dark|light)-(desktop|mobile)(-still)?$/;
const templates = new Map();

function cityTemplate(variant) {
  if (!variants.test(variant)) throw new Error("Unknown city variant");
  if (!templates.has(variant)) {
    const path = new URL(`./city/district-${variant}.svg`, import.meta.url);
    templates.set(variant, readFileSync(path, "utf8"));
  }
  return templates.get(variant);
}

// The stepped eyelids mirror the contribution squares in the city.
function pixelEye(color, still) {
  const blink = still ? "" :
    '<animateTransform attributeName="transform" type="scale" values="1 1;1 .14;1 1;1 1" keyTimes="0;.018;.04;1" dur="5s" begin="3s" repeatCount="indefinite"/>';
  return `<g fill="${color}">${blink}
    <path d="M0-3h3v-3h4v-2h10v2h4v3h3v6h-3v3h-4v2H7V6H3V3H0Z M3-3v6h4v2h10V3h4v-6h-4v-2H7v2Z" fill-rule="evenodd"/>
    <path d="M9-3h6v6H9Z"/></g>`;
}

function overlay(text, variant) {
  const mobile = variant.includes("mobile");
  const light = variant.startsWith("light");
  const ink = light ? "#172332" : "#f0f6fc";
  const soft = light ? "#46586a" : "#a5b2c2";
  const accent = light ? "#14783e" : "#56df91";
  const size = 21 / badge.units;
  const label = 20 / badge.units;
  const baseline = (badge.cap * size / 2).toFixed(2);
  let x = 33;
  const digits = [...text].map(ch => {
    const glyph = badge.digits[ch];
    const path = `<path transform="translate(${x.toFixed(2)} ${baseline}) scale(${size})" d="${glyph.d}"/>`;
    x += glyph.adv * size;
    return path;
  }).join("");
  x += 6;
  const width = x + badge.label.w * label;
  const scale = mobile ? Math.min(.85, 155 / width) : Math.min(1, 165 / width);
  const left = mobile ? 425 - width * scale : 159;
  const separator = mobile ? "" : `<path d="M138 206v16" stroke="${light ? "#d1d9e0" : "#30363d"}" stroke-width="2"/>`;
  const svg = `${separator}<g transform="translate(${left.toFixed(2)} ${mobile ? 25 : 214}) scale(${scale.toFixed(4)})" fill="${ink}">
    ${pixelEye(accent, variant.endsWith("-still"))}${digits}
    <path transform="translate(${x.toFixed(2)} ${baseline}) scale(${label})" d="${badge.label.d}" fill="${soft}"/>
  </g>`;
  return { svg, width: width * scale };
}

export function renderCity(variant, count, state = conditions()) {
  const svg = cityTemplate(variant);
  const text = Number.isFinite(count) ? formatCount(count) : null;
  const badge = text ? overlay(text, variant) : { svg: "", width: 0 };
  const layers = state ? landscape(variant, state, badge.width) : { city: "", sky: "" };
  const title = `<title>Asil Türkmen${text ? ' — ' + text + ' profile views' : ''}</title>`;
  const desc = state ? `<desc>Commit City · Cyprus ${state.time} · ${state.phase}, ${state.season}. ${state.weeks ? 'Weekly contributions, oldest first: ' + state.weeks.join(', ') + '.' : ''} ${state.today == null ? '' : state.today + ' contributions today.'} Weather adapted from Open-Meteo (https://open-meteo.com), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/</desc>` : "";
  if (!state) return svg.slice(0, svg.indexOf('<!--CITY-->')).replace('><image', '>' + title + '<image') + badge.svg + '</svg>';
  return svg.replace("><image", `>${title}${desc}<image`)
    .replace("<!--CITY-->", () => layers.city)
    .replace("<!--SKY-->", () => layers.sky)
    .replace(/<\/svg>\s*$/, badge.svg + "</svg>");
}

export function cityVariant(value) {
  return variants.test(value) ? value : "dark-desktop";
}
