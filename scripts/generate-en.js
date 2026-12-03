/**
 * generate-en.js
 *
 * Genera la versión en inglés de la portada (/en/index.html) a partir de index.html (español)
 * y del diccionario i18n/en.json. Se ejecuta desde generate-viviendas.js dentro de un try/catch,
 * así que un fallo aquí NUNCA impide que se sincronicen las páginas en español.
 *
 * Qué hace:
 *  - Traduce los textos y atributos del HTML (por coincidencia exacta con el diccionario).
 *  - Aplica parches de texto al JavaScript de la portada (frases, plurales, meses, mensajes de WhatsApp).
 *  - Crea /en/i18n.js: traduce al vuelo los datos que llegan de la base de datos (servicios, lemas,
 *    distancias, blog, preguntas frecuentes) y, con ?i18n=report, muestra los textos que faltan por traducir.
 *  - Crea copias en inglés de los scripts auxiliares (filtros y avisos de disponibilidad).
 *
 * Mientras PUBLIC sea false, la página lleva noindex y no se enlaza desde ningún sitio.
 */
const fs = require("fs");
const path = require("path");

const PUBLIC = false; // pasar a true cuando la versión en inglés esté lista para publicarse

function normKey(s) {
  return String(s).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
    .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function decode(s) {
  const named = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", larr: "←", rarr: "→", hellip: "…", mdash: "—", ndash: "–", middot: "·", copy: "©", laquo: "«", raquo: "»" };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isNaN(n) ? m : String.fromCodePoint(n); }
    return Object.prototype.hasOwnProperty.call(named, e.toLowerCase()) ? named[e.toLowerCase()] : m;
  });
}
function escHtml(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function escAttr(s) { return escHtml(s).replace(/"/g, "&quot;"); }

function applyPatches(src, patches, label, warnings, silent) {
  for (const [find, repl] of patches) {
    if (!src.includes(find)) { if (!silent) warnings.push(label + ": no se encontró «" + find.slice(0, 80) + "»"); continue; }
    src = src.split(find).join(repl);
  }
  return src;
}

const SPANISH_HINT = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|que|con|para|por|una|un|tu|tus|y|en|se|es)\b/i;

function runtimeScript(dictionary) {
  const D = {};
  for (const [k, v] of Object.entries(dictionary)) D[normKey(k)] = v;
  return `/* Generado por scripts/generate-en.js — no editar a mano */
(function () {
  var D = ${JSON.stringify(D)};
  var RX = [
    [/^a (\\d+) min(?:utos)? en coche de (?:la|las) playas?(?: de (.+))?$/i, function (m) {
      return m[1] + " min by car from the " + (m[2] ? "beaches of " + m[2].replace(/ y /g, " and ") : "beach");
    }]
  ];
  var missing = {};
  function norm(s) {
    return String(s).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\\s+/g, " ").trim()
      .toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  }
  function tr(s) {
    if (typeof s !== "string" || !s.trim()) return s;
    var k = norm(s);
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    for (var i = 0; i < RX.length; i++) { var m = s.match(RX[i][0]); if (m) return RX[i][1](m); }
    if (/[A-Za-zÁ-ú]{3}/.test(s) && !/^https?:/.test(s)) missing[s] = 1;
    return s;
  }
  var FIELDS = {
    viviendas: ["tagline", "descripcion", "zona", "distancia"],
    blog_posts: ["titulo", "resumen"],
    site_settings: ["hero_titulo", "hero_titulo_sub", "hero_subtitulo"],
    faq: ["pregunta", "respuesta"],
    faqs: ["pregunta", "respuesta"]
  };
  function trRow(table, row) {
    if (!row || typeof row !== "object") return row;
    (FIELDS[table] || []).forEach(function (f) { if (typeof row[f] === "string") row[f] = tr(row[f]); });
    if (table === "viviendas") {
      if (Array.isArray(row.badges)) row.badges = row.badges.map(tr);
      if (Array.isArray(row.amenities)) row.amenities = row.amenities.map(function (a) {
        if (typeof a === "string") return tr(a);
        if (a && typeof a.label === "string") { var c = {}; for (var k in a) c[k] = a[k]; c.label = tr(a.label); return c; }
        return a;
      });
    }
    return row;
  }
  function trData(table, data) { return Array.isArray(data) ? data.map(function (r) { return trRow(table, r); }) : trRow(table, data); }
  function wrapBuilder(qb, table) {
    return new Proxy(qb, {
      get: function (t, p) {
        if (p === "then") {
          return function (res, rej) {
            return t.then(function (r) { try { if (r && r.data) r.data = trData(table, r.data); } catch (e) {} return res ? res(r) : r; }, rej);
          };
        }
        var v = t[p];
        if (typeof v === "function") {
          return function () {
            var out = v.apply(t, arguments);
            return (out && typeof out === "object" && typeof out.then === "function") ? wrapBuilder(out, table) : out;
          };
        }
        return v;
      }
    });
  }
  function wrap(sb) {
    return new Proxy(sb, {
      get: function (t, p) {
        if (p === "from") return function (table) { return wrapBuilder(t.from(table), table); };
        var v = t[p];
        return typeof v === "function" ? v.bind(t) : v;
      }
    });
  }
  window.CV_LANG = "en";
  window.CV_I18N = { lang: "en", tr: tr, wrap: wrap, missing: missing };
  if (/[?&]i18n=report/.test(location.search)) {
    window.addEventListener("load", function () {
      setTimeout(function () {
        var list = Object.keys(missing);
        var box = document.createElement("div");
        box.style.cssText = "position:fixed;z-index:99999;left:12px;right:12px;bottom:12px;max-height:60vh;overflow:auto;background:#fff;color:#111;border:2px solid #0b3d5c;border-radius:12px;padding:14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)";
        var t = list.length ? list.join("\\n---\\n") : "No hay textos pendientes de traducir.";
        box.innerHTML = "<b>Textos sin traducir (" + list.length + ")</b><br><textarea readonly style=\\"width:100%;height:200px;margin:8px 0\\"></textarea><button id=\\"cvCopy\\" style=\\"padding:8px 14px;border-radius:8px;border:0;background:#0b3d5c;color:#fff\\">Copiar</button>";
        document.body.appendChild(box);
        var ta = box.querySelector("textarea"); ta.value = t;
        box.querySelector("#cvCopy").onclick = function () { ta.select(); document.execCommand("copy"); this.textContent = "¡Copiado!"; };
      }, 5000);
    });
  }
})();
`;
}

function stripTags(h) { return String(h).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); }

function makeLookup(dict, useData) {
  const htmlDict = dict.html;
  const normAll = {};
  for (const [k, v] of Object.entries(Object.assign({}, dict.data, htmlDict))) normAll[normKey(k)] = v;
  const normKeys = Object.keys(normAll);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  return function lookup(raw) {
    const key = decode(raw).replace(/\s+/g, " ").trim();
    if (has(htmlDict, key)) return htmlDict[key];
    if (!useData) return undefined;
    const nk = normKey(key);
    if (has(normAll, nk)) return normAll[nk];
    // textos recortados con «…» (meta descripciones y datos estructurados): se busca por el principio
    if (/…$/.test(key) && key.length >= 40) {
      const pre = normKey(key.slice(0, -1));
      const hit = normKeys.find((k) => k.startsWith(pre));
      if (hit) return stripTags(normAll[hit]).slice(0, key.length - 1).replace(/\s+\S*$/, "") + "…";
    }
    return undefined;
  };
}

function translatePage(src, dict, o) {
  const warnings = o.warnings, untranslated = o.untranslated;
  const lookup = makeLookup(dict, o.useData);
  const parts = src.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/);
  let inserted = false;
  const out = parts.map((p) => {
    if (p.startsWith("<!--") || p.startsWith("<style")) return p;
    if (p.startsWith("<script")) {
      if (/type="application\/ld\+json"/.test(p)) {
        const m = p.match(/^(<script[^>]*>)([\s\S]*?)(<\/script>)$/);
        try {
          const walk = (v) => {
            if (typeof v === "string") { const t = lookup(v); return t !== undefined ? t : v; }
            if (Array.isArray(v)) return v.map(walk);
            if (v && typeof v === "object") { const r = {}; for (const key of Object.keys(v)) r[key] = key === "inLanguage" ? "en" : walk(v[key]); return r; }
            return v;
          };
          return m[1] + JSON.stringify(walk(JSON.parse(m[2]))).replace(/</g, "\\u003c") + m[3];
        } catch (e) { warnings.push("JSON-LD no traducido: " + e.message); return p; }
      }
      if (/\ssrc="/.test(p.split(">")[0])) {
        return p.replace('src="/casas-conil/filtros.js"', 'src="/en/filtros.js"')
                .replace('src="/alerta-disponibilidad.js', 'src="/en/alerta-disponibilidad.js');
      }
      if (p.includes("window.supabase.createClient")) {
        inserted = true;
        let js = applyPatches(p, dict.js, o.label, warnings, !!o.extraJs);
        if (o.extraJs) js = applyPatches(js, o.extraJs, o.label, warnings, false);
        return '<script src="/en/i18n.js"></script>\n' + js;
      }
      return p;
    }
    let h = p.replace(/>([^<>]+)</g, (m, text) => {
      const key = decode(text).replace(/\s+/g, " ").trim();
      if (!key) return m;
      const t = lookup(text);
      if (t !== undefined) {
        const lead = (text.match(/^\s*/) || [""])[0], trail = (text.match(/\s*$/) || [""])[0];
        return ">" + lead + escHtml(stripTags(t) === t ? t : t) + trail + "<";
      }
      if (/[A-Za-zÁ-ú]{3}/.test(key) && SPANISH_HINT.test(key)) untranslated.push(key);
      return m;
    });
    h = h.replace(/\b(alt|title|placeholder|aria-label|content)="([^"]*)"/g, (m, attr, val) => {
      const t = lookup(val);
      return t !== undefined ? attr + '="' + escAttr(stripTags(t)) + '"' : m;
    });
    h = h.replace(/<title([^>]*)>([\s\S]*?)<\/title>/, (m, a, t) => {
      const r = lookup(t);
      return r !== undefined ? "<title" + a + ">" + escHtml(stripTags(r)) + "</title>" : m;
    });
    return h;
  });
  if (!inserted) warnings.push(o.label + ": no se encontró el script principal");
  let html = out.join("");
  html = applyPatches(html, dict.htmlPatches || [], o.label, warnings, !!o.silentHtml);
  // Secciones de la portada que enlazan a contenido que todavía no existe en inglés
  if (o.isHome) {
    for (const id of ["quehacer", "playas", "anunciateBanner"]) {
      html = html.replace(new RegExp('<section[^>]*\\bid="' + id + '"[^>]*>[\\s\\S]*?</section>\\s*'), "");
    }
  }
  // Enlaces del menú y del pie a páginas sin versión en inglés: se quitan (el listado de casas es la sección de la portada)
  html = html
    .replace(/<li>\s*<a href="\/(?:blog|anunciate-con-nosotros|quienes-somos)\/">[^<]*<\/a>\s*<\/li>\s*/g, "")
    .replace(/^[ \t]*<a href="\/(?:blog|anunciate-con-nosotros|quienes-somos)\/">[^<]*<\/a>[ \t]*\n/gm, "")
    .split('href="/casas-conil/"').join('href="/en/#viviendas"');
  // enlaces internos a la portada en inglés
  html = html.split('href="/"').join('href="/en/"').split('href="/#').join('href="/en/#');
  return html;
}

function finalize(html, SITE, urlEn, urlEs) {
  html = html.replace('<html lang="es">', '<html lang="en">')
    .replace(/<meta property="og:locale" content="es_ES">/, '<meta property="og:locale" content="en_GB">')
    .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + urlEn + '">')
    .replace(/<link rel="canonical"([^>]*?)href="[^"]*">/, (m, mid) =>
      '<link rel="canonical"' + mid + 'href="' + urlEn + '">\n' +
      '<link rel="alternate" hreflang="es" href="' + urlEs + '">\n' +
      '<link rel="alternate" hreflang="en" href="' + urlEn + '">\n' +
      '<link rel="alternate" hreflang="x-default" href="' + urlEs + '">');
  if (!html.includes("/lang-switch.js")) html = html.replace("</body>", '<script src="/lang-switch.js" defer></script>\n</body>');
  html = html.replace(/<meta name="robots"[^>]*>\s*/g, "");
  if (!PUBLIC) html = html.replace("</head>", '<meta name="robots" content="noindex, nofollow">\n</head>');
  return html;
}

function generate(opts) {
  const ROOT = opts.REPO_ROOT, SITE = opts.SITE_URL;
  const warnings = [];
  const dict = JSON.parse(fs.readFileSync(path.join(ROOT, "i18n", "en.json"), "utf-8"));
  const untranslated = [];
  const enDir = path.join(ROOT, "en");
  let changed = 0;
  const write = (rel, content) => {
    const f = path.join(enDir, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    const prev = fs.existsSync(f) ? fs.readFileSync(f, "utf-8") : null;
    if (prev !== content) { fs.writeFileSync(f, content, "utf-8"); changed++; }
  };

  // Al publicar, la portada en español necesita cargar el selector de idioma (se añade una sola vez)
  if (PUBLIC) {
    const idx = path.join(ROOT, "index.html");
    const cur = fs.readFileSync(idx, "utf-8");
    if (!cur.includes("/lang-switch.js") && cur.includes("</body>")) {
      const k = cur.lastIndexOf("</body>");
      fs.writeFileSync(idx, cur.slice(0, k) + '<script src="/lang-switch.js" defer></script>\n' + cur.slice(k), "utf-8");
      changed++;
    }
  }

  // Portada
  const home = translatePage(fs.readFileSync(path.join(ROOT, "index.html"), "utf-8"), dict,
    { label: "portada", warnings, untranslated, useData: false, isHome: true });
  write("index.html", finalize(home, SITE, SITE + "/en/", SITE + "/"));

  // Fichas de vivienda: se parte de las páginas en español ya generadas en /viviendas/<slug>/
  const vivDir = path.join(ROOT, "viviendas");
  const slugs = [];
  if (fs.existsSync(vivDir)) {
    for (const d of fs.readdirSync(vivDir, { withFileTypes: true })) {
      const f = path.join(vivDir, d.name, "index.html");
      if (!d.isDirectory() || !fs.existsSync(f)) continue;
      slugs.push(d.name);
      const page = translatePage(fs.readFileSync(f, "utf-8"), dict,
        { label: "ficha " + d.name, warnings, untranslated, useData: true, extraJs: dict.viv || [], silentHtml: true });
      write("viviendas/" + d.name + "/index.html",
        finalize(page, SITE, SITE + "/en/viviendas/" + d.name + "/", SITE + "/viviendas/" + d.name + "/"));
    }
  }
  // quitar fichas en inglés de viviendas que ya no existen
  const enViv = path.join(enDir, "viviendas");
  if (fs.existsSync(enViv)) {
    for (const d of fs.readdirSync(enViv, { withFileTypes: true })) {
      if (d.isDirectory() && !slugs.includes(d.name)) { fs.rmSync(path.join(enViv, d.name), { recursive: true, force: true }); changed++; }
    }
  }

  // Runtime de traducción de datos y scripts auxiliares
  const normAll = Object.assign({}, dict.data, dict.html);
  write("i18n.js", runtimeScript(normAll));
  const aux = [["filtros.js", path.join(ROOT, "casas-conil", "filtros.js"), dict.filtros], ["alerta-disponibilidad.js", path.join(ROOT, "alerta-disponibilidad.js"), dict.alerta]];
  for (const [name, file, patches] of aux) {
    if (!fs.existsSync(file)) { warnings.push("Falta " + file); continue; }
    write(name, applyPatches(fs.readFileSync(file, "utf-8"), patches, name, warnings));
  }
  return { changed, warnings, untranslated: [...new Set(untranslated)], fichas: slugs.length };
}

module.exports = { generate, normKey, PUBLIC };
