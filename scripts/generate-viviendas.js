/**
 * generate-viviendas.js
 *
 * Genera páginas estáticas reales en /viviendas/<slug>/index.html para que
 * cada vivienda activa tenga una URL "bonita" (https://conilvacaciones.github.io/viviendas/<slug>/)
 * además de la ya existente /vivienda.html?id=<id interno>.
 *
 * Cómo funciona:
 *  - vivienda.html es una plantilla genérica: carga los datos de la vivienda
 *    en el navegador (vía Supabase) según el id o el slug que detecta en la
 *    URL (?id=... o /viviendas/<slug>/).
 *  - Cada vivienda tiene un id interno inmutable (usado para reservas,
 *    fotos, etc.) y opcionalmente un "slug" editable desde el admin, que es
 *    lo que se usa en la URL bonita si está puesto. Si no tiene slug, se usa
 *    el id interno como slug por defecto.
 *  - Las etiquetas <title>, meta description, og: y twitter: (y canonical)
 *    del <head> se sustituyen por el nombre, descripción y primera foto reales
 *    de cada vivienda, directamente en el HTML que se sube al repo. Esto es
 *    necesario porque apps como WhatsApp o Facebook leen esas etiquetas tal
 *    cual están en el HTML al generar la vista previa al compartir un
 *    enlace, SIN ejecutar JavaScript — así que el relleno dinámico que hace
 *    vivienda.html en el navegador (updateViviendaSocialMeta) nunca llega a
 *    verse en esas vistas previas. El resto de la página (todo el cuerpo,
 *    el comportamiento, los scripts) es idéntico a vivienda.html.
 *  - Las viviendas que ya no están activas, que se han borrado, o a las que
 *    se les ha cambiado el slug, ven su carpeta antigua eliminada
 *    automáticamente, para no dejar páginas huérfanas.
 *
 * Además, este mismo script genera /blog/<slug>/index.html para cada
 * entrada de blog publicada, siguiendo exactamente el mismo patrón que las
 * viviendas (blog/index.html es la plantilla genérica; cada entrada tiene un
 * id interno inmutable y opcionalmente un "slug" editable desde el admin).
 * El sitemap.xml incluye ambos tipos de página.
 *
 * Se ejecuta desde GitHub Actions (ver .github/workflows/sync-viviendas.yml)
 * usando Node 18+ (fetch global ya disponible, sin dependencias externas).
 */

const fs = require("fs");
const path = require("path");

const SUPABASE_URL = "https://bjuxswhdktkvlrnuejuz.supabase.co";
// Misma clave pública ("publishable"/anon) ya embebida en vivienda.html del lado cliente.
const SUPABASE_KEY = "sb_publishable_Z_Mlw0dn2p9uOOpQn4QL4w_wx74m27G";
const SITE_URL = "https://conilvacaciones.github.io";
const FALLBACK_IMAGE = `${SITE_URL}/images/og-logo.png`;

const REPO_ROOT = path.resolve(__dirname, "..");
const TEMPLATE_PATH = path.join(REPO_ROOT, "vivienda.html");
const OUTPUT_DIR = path.join(REPO_ROOT, "viviendas");
const BLOG_TEMPLATE_PATH = path.join(REPO_ROOT, "blog", "index.html");
const BLOG_OUTPUT_DIR = path.join(REPO_ROOT, "blog");
const SITEMAP_PATH = path.join(REPO_ROOT, "sitemap.xml");

// Título genérico del listado /blog/ (≤ 60 caracteres para que Google no lo corte).
// BLOG_TITLE_OLD es el título anterior: se sigue reconociendo y se sustituye por el nuevo.
const BLOG_TITLE = "Qué hacer en Conil de la Frontera | Conil Vacaciones";
const BLOG_TITLE_OLD = "Blog · Conil Vacaciones — Qué hacer y ver en Conil de la Frontera";
const BLOG_TITLE_RE = "(?:Blog · Conil Vacaciones — Qué hacer y ver en Conil de la Frontera|Qué hacer en Conil de la Frontera \\| Conil Vacaciones)";

// Páginas estáticas del sitio (además de las fichas de vivienda, que se añaden
// dinámicamente). cambiar aquí si se añade o se quita alguna página fija.
const STATIC_PAGES = [
  { loc: `${SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
  { loc: `${SITE_URL}/blog/`, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/anunciate-con-nosotros/`, changefreq: "monthly", priority: "0.6" },
  { loc: `${SITE_URL}/quienes-somos/`, changefreq: "monthly", priority: "0.6" },
  { loc: `${SITE_URL}/politica-de-cancelacion/`, changefreq: "yearly", priority: "0.3" },
];

// Guías de playas (herramienta, guía general, fichas y guías por plan): se descubren
// solas buscando carpetas /playa-hoy/, /playas-conil*/ y sus subcarpetas con index.html.
function discoverBeachPages() {
  const out = [];
  const dirs = fs.readdirSync(REPO_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^(playa-hoy|playas-conil[a-z0-9-]*)$/.test(d.name))
    .map((d) => d.name).sort();
  for (const name of dirs) {
    const base = path.join(REPO_ROOT, name);
    if (fs.existsSync(path.join(base, "index.html"))) {
      out.push({ loc: `${SITE_URL}/${name}/`, changefreq: "monthly", priority: name === "playas-conil" ? "0.8" : "0.7" });
    }
    for (const sub of fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
      if (fs.existsSync(path.join(base, sub, "index.html"))) {
        out.push({ loc: `${SITE_URL}/${name}/${sub}/`, changefreq: "monthly", priority: "0.6" });
      }
    }
  }
  return out;
}

const casasFiltros = require("./casas-filtros");
// ¿Está publicada la versión en inglés? (se decide en scripts/generate-en.js)
let EN_PUBLIC = false;
try { EN_PUBLIC = !!require("./generate-en").PUBLIC; } catch (e) { /* sin versión en inglés */ }
let CASAS_FILTROS_URLS = [];

const SLUG_PATTERN = /^[a-z0-9-]+$/;

function stripHTML(html) {
  if (!html) return "";
  return String(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function escapeText(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Limpia HTML de contenido (por ejemplo pegado desde otras apps) dejando solo
// etiquetas de texto simples, los bloques de maquetación del editor (clases "cv-*"),
// imágenes (con alt/title) y vídeos/mapas incrustados de orígenes conocidos.
function sanitizeContentHtml(html) {
  if (!html) return "";
  const allowed = new Set(["p", "br", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "a", "blockquote", "figure", "figcaption", "img", "iframe"]);
  const attr = (attrs, name) => {
    const m = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i").exec(attrs);
    return m ? (m[1] !== undefined ? m[1] : m[2]) : null;
  };
  const cvClass = (attrs) => {
    const c = attr(attrs, "class");
    return c && /^(cv-[a-z0-9-]+)( cv-[a-z0-9-]+)*$/.test(c.trim()) ? c.trim() : null;
  };
  const okIframe = (src) => /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.youtube\.com\/embed\/|player\.vimeo\.com\/video\/|www\.google\.com\/maps)/i.test(src || "");
  const divStack = [];
  const iframeStack = [];
  let s = String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (m, tag, attrs) => {
    const t = tag.toLowerCase();
    const closing = m.startsWith("</");
    if (t === "div") {
      if (closing) { const kept = divStack.pop(); return kept ? "</div>" : "\n"; }
      const c = cvClass(attrs);
      divStack.push(!!c);
      if (!c) return "";
      const casa = c.includes("cv-casa") ? attr(attrs, "data-casa") : null;
      if (casa && /^[a-zA-Z0-9_-]+$/.test(casa)) return `<div class="${c}" data-casa="${casa}">`;
      const pst = c.includes("cv-post") ? attr(attrs, "data-post") : null;
      if (pst && /^[a-zA-Z0-9_-]+$/.test(pst)) return `<div class="${c}" data-post="${pst}">`;
      return `<div class="${c}">`;
    }
    if (t === "section") return closing ? "\n" : "";
    if (!allowed.has(t)) return "";
    if (t === "iframe" && closing) return iframeStack.pop() ? "</iframe>" : "";
    if (closing) return t === "img" ? "" : `</${t}>`;
    if (t === "a") {
      const h = /href\s*=\s*"(https?:\/\/[^"]*|\/[^"]*)"/i.exec(attrs);
      const ac = cvClass(attrs);
      return h ? `<a${ac ? ` class="${ac}"` : ""} href="${h[1]}"${ac ? ' rel="noopener"' : ""}>` : "<a>";
    }
    if (t === "img") {
      const src = attr(attrs, "src");
      if (!src || !/^https:\/\//i.test(src)) return "";
      const alt = (attr(attrs, "alt") || "").replace(/"/g, "&quot;");
      const title = (attr(attrs, "title") || "").replace(/"/g, "&quot;");
      return `<img src="${src.replace(/"/g, "&quot;")}" alt="${alt}"${title ? ` title="${title}"` : ""} loading="lazy">`;
    }
    if (t === "iframe") {
      const src = attr(attrs, "src");
      if (!okIframe(src)) { iframeStack.push(false); return ""; }
      iframeStack.push(true);
      const title = (attr(attrs, "title") || "Contenido incrustado").replace(/"/g, "&quot;");
      return `<iframe src="${src.replace(/"/g, "&quot;")}" title="${title}" loading="lazy" frameborder="0" allowfullscreen>`;
    }
    if (t === "figure" || t === "figcaption") {
      const c = cvClass(attrs);
      return c ? `<${t} class="${c}">` : `<${t}>`;
    }
    return `<${t}>`;
  });
  return s.replace(/\n{2,}/g, "\n").trim();
}

// Escapa para insertar de forma segura dentro de un atributo HTML (content="...").
function escapeAttr(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function publicStorageUrl(bucket, storagePath) {
  if (!storagePath) return null;
  // Replica el formato de sb.storage.from(bucket).getPublicUrl(path).data.publicUrl
  const encodedPath = String(storagePath).split("/").map(encodeURIComponent).join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${encodedPath}`;
}

function publicPhotoUrl(storagePath) {
  return publicStorageUrl("fotos-viviendas", storagePath);
}

function publicBlogPhotoUrl(storagePath) {
  return publicStorageUrl("fotos-blog", storagePath);
}

async function fetchActiveViviendas() {
  const url = `${SUPABASE_URL}/rest/v1/viviendas?select=id,slug,nombre,tagline,descripcion,fotos,huespedes,dormitorios,banos,zona,amenities,precio,unidad_precio,distancia&activo=eq.true`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Error consultando Supabase: ${res.status} ${res.statusText} - ${await res.text()}`);
  }
  const rows = await res.json();

  const candidates = rows.map((r) => {
    const id = String(r.id || "").trim();
    const slug = String(r.slug || "").trim() || id;
    const fotos = Array.isArray(r.fotos) ? r.fotos : [];
    return {
      id,
      slug,
      nombre: String(r.nombre || "").trim(),
      tagline: String(r.tagline || "").trim(),
      descripcion: stripHTML(r.descripcion),
      descripcionHtml: sanitizeContentHtml(r.descripcion),
      imagen: publicPhotoUrl(fotos[0]) || FALLBACK_IMAGE,
      fotosUrls: fotos.map((f) => publicPhotoUrl(f)).filter(Boolean).slice(0, 10),
      huespedes: Number(r.huespedes) || 0,
      dormitorios: Number(r.dormitorios) || 0,
      banos: Number(r.banos) || 0,
      precio: r.precio != null && r.precio !== "" ? String(r.precio) : "",
      unidadPrecio: r.unidad_precio === "semana" ? "semana" : "noche",
      distancia: r.distancia || "",
      zona: String(r.zona || "").trim(),
      amenities: Array.isArray(r.amenities)
        ? [...new Set(r.amenities.map((a) => String((a && a.label) || "").trim()).filter(Boolean))]
        : [],
    };
  }).filter((r) => r.id.length > 0);

  // Si la vivienda no tiene precio base, usamos el más bajo (por semana) de sus
  // precios mensuales y temporadas, para mostrar "desde X €" en vez de "Consultar precio".
  const minSemana = {};
  for (const tabla of ["precios_mensuales", "temporadas_especiales"]) {
    try {
      const rr = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}?select=vivienda_id,precio_semana`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      });
      if (!rr.ok) continue;
      for (const x of await rr.json()) {
        const n = Number(x.precio_semana);
        if (n > 0 && (minSemana[x.vivienda_id] == null || n < minSemana[x.vivienda_id])) minSemana[x.vivienda_id] = n;
      }
    } catch (e) { console.warn("Aviso: no se pudieron leer precios de " + tabla); }
  }
  for (const c of candidates) {
    if (!c.precio && minSemana[c.id]) { c.precio = String(Math.round(minSemana[c.id])); c.unidadPrecio = "semana"; }
  }

  const invalid = candidates.filter((r) => !SLUG_PATTERN.test(r.slug));
  if (invalid.length > 0) {
    console.warn("Aviso: se ignoran viviendas cuyo slug/id no tiene un formato válido (no [a-z0-9-]+):", invalid.map((r) => r.id));
  }
  const valid = candidates.filter((r) => SLUG_PATTERN.test(r.slug));

  // Si dos viviendas acaban resolviendo al mismo slug (p.ej. alguien puso
  // como slug personalizado el id de otra vivienda), nos quedamos con la
  // primera y avisamos, para no pisar una página con la de otra.
  const seen = new Map();
  const result = [];
  for (const r of valid) {
    if (seen.has(r.slug)) {
      console.warn(`Aviso: el slug "${r.slug}" está repetido (viviendas "${seen.get(r.slug)}" y "${r.id}"). Se usa solo para "${seen.get(r.slug)}".`);
      continue;
    }
    seen.set(r.slug, r.id);
    result.push(r);
  }
  return result;
}

async function fetchPublishedBlogPosts() {
  const url = `${SUPABASE_URL}/rest/v1/blog_posts?select=id,slug,titulo,resumen,portada,contenido,created_at&publicado=eq.true`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Error consultando Supabase (blog_posts): ${res.status} ${res.statusText} - ${await res.text()}`);
  }
  const rows = await res.json();

  const candidates = rows.map((r) => {
    const id = String(r.id || "").trim();
    const slug = String(r.slug || "").trim() || id;
    return {
      id,
      slug,
      titulo: String(r.titulo || "").trim(),
      resumen: stripHTML(r.resumen),
      contenidoHtml: sanitizeContentHtml(r.contenido),
      portadaUrl: publicBlogPhotoUrl(r.portada) || "",
      fecha: r.created_at || "",
      imagen: publicBlogPhotoUrl(r.portada) || FALLBACK_IMAGE,
    };
  }).filter((r) => r.id.length > 0);

  const invalid = candidates.filter((r) => !SLUG_PATTERN.test(r.slug));
  if (invalid.length > 0) {
    console.warn("Aviso: se ignoran entradas de blog cuyo slug/id no tiene un formato válido (no [a-z0-9-]+):", invalid.map((r) => r.id));
  }
  const valid = candidates.filter((r) => SLUG_PATTERN.test(r.slug));

  const seen = new Map();
  const result = [];
  for (const r of valid) {
    if (seen.has(r.slug)) {
      console.warn(`Aviso: el slug de blog "${r.slug}" está repetido (entradas "${seen.get(r.slug)}" y "${r.id}"). Se usa solo para "${seen.get(r.slug)}".`);
      continue;
    }
    seen.set(r.slug, r.id);
    result.push(r);
  }
  return result;
}

// ---------- Datos estructurados (JSON-LD) ----------
const ORG_ID = `${SITE_URL}/#organization`;

function jsonLdScript(obj, id) {
  // "<" escapado para que ningún texto pueda cerrar la etiqueta <script>
  const json = JSON.stringify(obj).replace(/</g, "\\u003c");
  return `<script type="application/ld+json"${id ? ` id="${id}"` : ""}>${json}</script>`;
}

function breadcrumbLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

function viviendaLd(v, pageUrl) {
  const data = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${pageUrl}#alojamiento`,
    name: v.nombre,
    url: pageUrl,
    parentOrganization: { "@id": ORG_ID },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Conil de la Frontera",
      addressRegion: "Cádiz",
      addressCountry: "ES",
    },
  };
  const desc = v.descripcion || v.tagline;
  if (desc) data.description = truncate(desc, 500);
  if (v.fotosUrls && v.fotosUrls.length) data.image = v.fotosUrls;
  if (v.huespedes) data.occupancy = { "@type": "QuantitativeValue", maxValue: v.huespedes };
  if (v.dormitorios) data.numberOfRooms = v.dormitorios;
  const place = { "@type": "Accommodation" };
  if (v.huespedes) place.occupancy = { "@type": "QuantitativeValue", maxValue: v.huespedes };
  if (v.dormitorios) place.numberOfBedrooms = v.dormitorios;
  if (v.banos) place.numberOfBathroomsTotal = v.banos;
  if (Object.keys(place).length > 1) data.containsPlace = place;
  if (v.amenities && v.amenities.length) {
    data.amenityFeature = v.amenities.map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    }));
  }
  // Sin aggregateRating aquí: solo se añade en el navegador cuando hay reseñas reales aprobadas.
  return data;
}

function faqLd(html) {
  const items = [];
  const re = /<div class="cv-faq-item"><h3>([\s\S]*?)<\/h3><div class="cv-faq-a">([\s\S]*?)<\/div><\/div>/g;
  const clean = (t) => t.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  let m;
  while ((m = re.exec(html || ""))) {
    const q = clean(m[1]), a = clean(m[2]);
    if (q && a) items.push({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } });
  }
  return items.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items } : null;
}

function blogPostLd(post, pageUrl) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${pageUrl}#articulo`,
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    headline: truncate(post.titulo, 110),
    inLanguage: "es-ES",
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
  };
  if (post.resumen) data.description = truncate(post.resumen, 300);
  if (post.imagen) data.image = [post.imagen];
  if (post.fecha) {
    const d = new Date(post.fecha);
    if (!isNaN(d.getTime())) data.datePublished = d.toISOString();
  }
  return data;
}

function buildPageContent(template, vivienda) {
  const pageUrl = `${SITE_URL}/viviendas/${encodeURIComponent(vivienda.slug)}/`;
  const title = vivienda.nombre ? `${vivienda.nombre} · Conil Vacaciones` : "Detalle de vivienda · Conil Vacaciones";
  const description = truncate(
    vivienda.tagline || vivienda.descripcion || "Vivienda vacacional en Conil de la Frontera, Cádiz. Fotos, precio, servicios y disponibilidad. Consulta y reserva directamente con el propietario.",
    200
  );
  const image = vivienda.imagen;

  let html = template;

  html = html.replace(
    /<title>Detalle de vivienda · Conil Vacaciones<\/title>/,
    `<title>${escapeAttr(title)}</title>`
  );
  html = html.replace(
    /<meta name="description" content="Vivienda vacacional en Conil de la Frontera, Cádiz\. Fotos, precio, servicios y disponibilidad\. Consulta y reserva directamente con el propietario\.">/,
    `<meta name="description" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta property="og:url" content="https:\/\/conilvacaciones\.github\.io\/vivienda\.html">/,
    `<meta property="og:url" content="${escapeAttr(pageUrl)}">`
  );
  html = html.replace(
    /<meta property="og:title" content="Vivienda en Conil de la Frontera · Conil Vacaciones">/,
    `<meta property="og:title" content="${escapeAttr(title)}">`
  );
  html = html.replace(
    /<meta property="og:description" content="Vivienda vacacional en Conil de la Frontera\. Consulta disponibilidad y contacta directamente con el propietario a través de Conil Vacaciones\.">/,
    `<meta property="og:description" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta property="og:image" content="https:\/\/conilvacaciones\.github\.io\/images\/og-image\.png">/,
    `<meta property="og:image" content="${escapeAttr(image)}">`
  );
  html = html.replace(
    /<meta name="twitter:title" content="Vivienda en Conil de la Frontera · Conil Vacaciones">/,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`
  );
  html = html.replace(
    /<meta name="twitter:description" content="Vivienda vacacional en Conil de la Frontera\. Consulta disponibilidad y contacta directamente con el propietario a través de Conil Vacaciones\.">/,
    `<meta name="twitter:description" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta name="twitter:image" content="https:\/\/conilvacaciones\.github\.io\/images\/og-image\.png">/,
    `<meta name="twitter:image" content="${escapeAttr(image)}">`
  );
  // Contenido real dentro del HTML (para buscadores que no ejecutan JavaScript).
  // El JavaScript de la página lo sustituye al cargar, así que el visitante no nota diferencia.
  if (vivienda.nombre) {
    html = html.replace(
      '<h3 id="modalTitle">Vivienda en Conil de la Frontera</h3>',
      () => `<h3 id="modalTitle">${escapeText(vivienda.nombre)}</h3>`
    );
  }
  if (vivienda.tagline) {
    html = html.replace(
      '<p class="house-tagline" id="modalTagline"></p>',
      () => `<p class="house-tagline" id="modalTagline">${escapeText(vivienda.tagline)}</p>`
    );
  }
  if (vivienda.descripcionHtml) {
    html = html.replace(
      '<div class="modal-desc" id="modalDesc"></div>',
      () => `<div class="modal-desc" id="modalDesc">${vivienda.descripcionHtml}</div>`
    );
  }

  html = html.replace(
    /<link rel="canonical" id="canonicalLink" href="https:\/\/conilvacaciones\.github\.io\/vivienda\.html">/,
    `<link rel="canonical" id="canonicalLink" href="${escapeAttr(pageUrl)}">`
  );

  // Datos estructurados ya dentro del HTML (el navegador los vuelve a generar al cargar, con reseñas reales).
  if (vivienda.nombre) {
    html = html.replace(
      '<script type="application/ld+json" id="viviendaJsonLd"></script>',
      () =>
        jsonLdScript(viviendaLd(vivienda, pageUrl), "viviendaJsonLd") +
        "\n" +
        jsonLdScript(
          breadcrumbLd([
            { name: "Inicio", url: `${SITE_URL}/` },
            { name: vivienda.nombre, url: pageUrl },
          ]),
          "breadcrumbJsonLd"
        )
    );
  }

  if (EN_PUBLIC && !html.includes("/lang-switch.js")) {
    html = html.replace("</body>", '<script src="/lang-switch.js" defer></script>\n</body>');
  }

  return html;
}

// ---- Tarjetas de casa dentro de las entradas (versión estática; el navegador las refresca con datos en vivo) ----
const CCC_CHIPS = [["piscina", "Piscina privada"], ["jard", "Jardín"], ["barbacoa", "Barbacoa"], ["mascota", "Admite mascotas"], ["aire acondicionado", "Aire acondicionado"], ["wifi", "WiFi"]];
function casaCardStatic(v) {
  const labels = (v.amenities || []).map((a) => String(a).toLowerCase());
  const chips = [];
  for (const [k, label] of CCC_CHIPS) if (chips.length < 4 && labels.some((l) => l.includes(k))) chips.push(label);
  const meta = [];
  if (v.huespedes) meta.push(`${v.huespedes} huéspedes`);
  if (v.dormitorios) meta.push(`${v.dormitorios} ${v.dormitorios === 1 ? "dormitorio" : "dormitorios"}`);
  if (v.banos) meta.push(`${v.banos} ${v.banos === 1 ? "baño" : "baños"}`);
  const foto = v.fotosUrls && v.fotosUrls[0];
  return `<a class="cv-casa-card" href="/viviendas/${encodeURIComponent(v.slug)}/">` +
    `<span class="ccc-photo">${foto ? `<img src="${escapeAttr(foto)}" alt="${escapeAttr(v.nombre)}" loading="lazy">` : ""}</span>` +
    `<span class="ccc-body"><small>Casa vacacional · Conil</small><b>${escapeText(v.nombre)}</b>` +
    `<span class="ccc-meta">${escapeText(meta.join(" · "))}</span>` +
    `<span class="ccc-chips">${chips.map((c) => `<i>${escapeText(c)}</i>`).join("")}</span>` +
    `<span class="ccc-row"><span class="ccc-price">${v.precio ? `desde <strong>${escapeText(v.precio)} €</strong> / ${v.unidadPrecio}` : escapeText(v.distancia || "")}</span>` +
    `<span class="ccc-btn">Ver casa y fechas →</span></span></span></a>`;
}
function expandCasas(html) {
  return html.replace(/<div class="([^"]*\bcv-casa\b[^"]*)" data-casa="([^"]+)"><\/div>/g, (m, cls, id) => {
    const v = GLOBAL_VIVIENDAS.find((x) => x.id === id || x.slug === id);
    return v ? `<div class="${cls}" data-casa="${id}">${casaCardStatic(v)}</div>` : "";
  });
}
let GLOBAL_VIVIENDAS = [];
let GLOBAL_POSTS = [];
function postCardStatic(p) {
  return `<a class="cv-post-card" href="/blog/${encodeURIComponent(p.slug)}/">` +
    `<span class="cpc-photo">${p.portadaUrl ? `<img src="${escapeAttr(p.portadaUrl)}" alt="${escapeAttr(p.titulo)}" loading="lazy">` : ""}</span>` +
    `<span class="cpc-body"><small>Te puede interesar</small><b>${escapeText(p.titulo || "")}</b>` +
    (p.resumen ? `<span class="cpc-text">${escapeText(p.resumen)}</span>` : "") +
    `<span class="cpc-btn">Leer más →</span></span></a>`;
}
function expandPosts(html) {
  return html.replace(/<div class="([^"]*\bcv-post\b[^"]*)" data-post="([^"]+)"><\/div>/g, (m, cls, id) => {
    const p = GLOBAL_POSTS.find((x) => x.slug === id || x.id === id);
    return p ? `<div class="${cls}" data-post="${id}">${postCardStatic(p)}</div>` : "";
  });
}

function buildBlogPageContent(template, post) {
  const pageUrl = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}/`;
  // Título SEO: sin emojis y, si cabe (≤ 65 caracteres), con la marca al final.
  const tituloLimpio = post.titulo ? post.titulo.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim() : "";
  const conMarca = `${tituloLimpio} · Conil Vacaciones`;
  const title = tituloLimpio
    ? (/conil vacaciones/i.test(tituloLimpio) || conMarca.length > 65 ? tituloLimpio : conMarca)
    : BLOG_TITLE;
  const description = truncate(
    post.resumen || "Ideas, playas y planes en Conil de la Frontera contados por quienes vivimos aquí. Descubre qué ver y hacer en la Costa de la Luz, Cádiz.",
    158
  );
  const image = post.imagen;

  let html = template;
  // El texto de guía del listado /blog/ no debe repetirse dentro de cada entrada.
  html = html.replace(/<!--BLOGINTRO-->[\s\S]*?<!--\/BLOGINTRO-->/, "");

  html = html.replace(
    new RegExp('<title id="pageTitle">' + BLOG_TITLE_RE + '</title>'),
    `<title id="pageTitle">${escapeAttr(title)}</title>`
  );
  html = html.replace(
    /<meta name="description" id="pageDescription" content="Ideas, playas y planes en Conil de la Frontera contados por quienes vivimos aquí\. Descubre qué ver y hacer en la Costa de la Luz, Cádiz\.">/,
    `<meta name="description" id="pageDescription" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta property="og:url" content="https:\/\/conilvacaciones\.github\.io\/blog\/">/,
    `<meta property="og:url" content="${escapeAttr(pageUrl)}">`
  );
  html = html.replace(
    new RegExp('<meta property="og:title" id="ogTitle" content="' + BLOG_TITLE_RE + '">'),
    `<meta property="og:title" id="ogTitle" content="${escapeAttr(title)}">`
  );
  html = html.replace(
    /<meta property="og:description" id="ogDescription" content="Playas, planes y recomendaciones en Conil de la Frontera, contados por quienes vivimos aquí\.">/,
    `<meta property="og:description" id="ogDescription" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta property="og:image" content="https:\/\/conilvacaciones\.github\.io\/images\/og-image\.png">/,
    `<meta property="og:image" content="${escapeAttr(image)}">`
  );
  html = html.replace(
    new RegExp('<meta name="twitter:title" id="twitterTitle" content="' + BLOG_TITLE_RE + '">'),
    `<meta name="twitter:title" id="twitterTitle" content="${escapeAttr(title)}">`
  );
  html = html.replace(
    /<meta name="twitter:description" id="twitterDescription" content="Playas, planes y recomendaciones en Conil de la Frontera, contados por quienes vivimos aquí\.">/,
    `<meta name="twitter:description" id="twitterDescription" content="${escapeAttr(description)}">`
  );
  html = html.replace(
    /<meta name="twitter:image" content="https:\/\/conilvacaciones\.github\.io\/images\/og-image\.png">/,
    `<meta name="twitter:image" content="${escapeAttr(image)}">`
  );
  // Texto real de la entrada dentro del HTML (para buscadores que no ejecutan JavaScript).
  // El JavaScript de la página sustituye este bloque al cargar el listado.
  if (post.titulo && post.contenidoHtml) {
    const fechaTxt = post.fecha
      ? new Date(post.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" })
      : "";
    const portada = post.portadaUrl
      ? `<img src="${escapeAttr(post.portadaUrl)}" alt="${escapeAttr(post.titulo)}" title="${escapeAttr(post.titulo)}" loading="lazy" style="max-width:100%;border-radius:12px;margin:12px 0">`
      : "";
    const articulo =
      `<article class="blog-static-post" style="grid-column:1/-1;max-width:760px">` +
      (fechaTxt ? `<p class="blog-date">${escapeText(fechaTxt)}</p>` : "") +
      portada +
      `<div class="blog-modal-content">${expandPosts(expandCasas(post.contenidoHtml))}</div>` +
      `</article>`;
    if (/<!--BLOGLIST-->[\s\S]*?<!--\/BLOGLIST-->/.test(html)) {
      html = html.replace(/<!--BLOGLIST-->[\s\S]*?<!--\/BLOGLIST-->/, () => articulo);
    } else {
      html = html.replace('<p class="blog-empty">Cargando entradas…</p>', () => articulo);
    }
    // Enlaces reales a las demás entradas y a las guías de playas (rastreables sin JavaScript).
    const otras = GLOBAL_POSTS.filter((x) => x.slug !== post.slug);
    const relacionados =
      `<section class="blog-related" style="padding:10px 0 50px"><div class="wrap" style="max-width:760px">` +
      `<h2 style="font-family:var(--ff-display);color:var(--atlantic);font-size:26px;margin:0 0 12px">Sigue leyendo</h2>` +
      `<ul style="line-height:1.9;padding-left:20px;margin:0 0 22px">` +
      otras.map((x) => `<li><a href="/blog/${encodeURIComponent(x.slug)}/">${escapeText(x.titulo || x.slug)}</a></li>`).join("") +
      `</ul>` +
      `<h2 style="font-family:var(--ff-display);color:var(--atlantic);font-size:26px;margin:0 0 12px">Guías de playas de Conil</h2>` +
      `<ul style="line-height:1.9;padding-left:20px;margin:0">` +
      `<li><a href="/playas-conil/">Todas las playas de Conil</a></li>` +
      `<li><a href="/playa-hoy/">¿A qué playa voy hoy?</a></li>` +
      `<li><a href="/playas-conil-levante/">Playas con levante</a></li>` +
      `<li><a href="/playas-conil-poniente/">Playas con poniente</a></li>` +
      `<li><a href="/playas-conil-con-ninos/">Mejores playas para ir con niños</a></li>` +
      `<li><a href="/#viviendas">Ver las casas vacacionales</a></li></ul></div></section>`;
    html = html.replace("<!-- ============ BLOG MODAL ============ -->", () => relacionados + "\n<!-- ============ BLOG MODAL ============ -->");
    // Cada entrada debe tener su propio H1 (y no el genérico del listado).
    html = html.replace(
      /<h1>Qué hacer y qué ver en Conil de la Frontera<\/h1>/,
      () => `<h1>${escapeText(tituloLimpio)}</h1>`
    );
    html = html.replace(
      /<p>Qué hacer y qué ver en Conil: playas, planes y recomendaciones de gente que vive aquí, en Conil de la Frontera\.<\/p>/,
      () => `<p>${escapeText(truncate(post.resumen || description, 200))}</p>`
    );
  }

  html = html.replace(
    /<link rel="canonical" href="https:\/\/conilvacaciones\.github\.io\/blog\/">/,
    `<link rel="canonical" href="${escapeAttr(pageUrl)}">`
  );

  // Datos estructurados del artículo (BlogPosting + migas de pan)
  if (post.titulo) {
    const ld =
      jsonLdScript(blogPostLd(post, pageUrl), "blogPostJsonLd") +
      "\n" +
      jsonLdScript(
        breadcrumbLd([
          { name: "Inicio", url: `${SITE_URL}/` },
          { name: "Blog", url: `${SITE_URL}/blog/` },
          { name: post.titulo, url: pageUrl },
        ]),
        "breadcrumbJsonLd"
      );
    const faq = faqLd(post.contenidoHtml);
    html = html.replace("</head>", () => ld + (faq ? "\n" + jsonLdScript(faq, "faqJsonLd") : "") + "\n</head>");
  }

  return html;
}

function buildSitemap(viviendas, blogPosts) {
  const alt = (es, en) => EN_PUBLIC
    ? `\n    <xhtml:link rel="alternate" hreflang="es" href="${escapeAttr(es)}"/>` +
      `\n    <xhtml:link rel="alternate" hreflang="en" href="${escapeAttr(en)}"/>` +
      `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeAttr(es)}"/>`
    : "";
  const entry = (loc, changefreq, priority, extra) =>
    `  <url>\n    <loc>${escapeAttr(loc)}</loc>${extra || ""}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  const staticEntries = [];
  for (const p of STATIC_PAGES.concat(discoverBeachPages())) {
    if (p.loc === `${SITE_URL}/`) {
      staticEntries.push(entry(p.loc, p.changefreq, p.priority, alt(p.loc, `${SITE_URL}/en/`)));
      if (EN_PUBLIC) staticEntries.push(entry(`${SITE_URL}/en/`, p.changefreq, p.priority, alt(p.loc, `${SITE_URL}/en/`)));
    } else {
      staticEntries.push(entry(p.loc, p.changefreq, p.priority));
    }
  }
  const viviendaEntries = [];
  for (const v of viviendas) {
    const es = `${SITE_URL}/viviendas/${encodeURIComponent(v.slug)}/`;
    const en = `${SITE_URL}/en/viviendas/${encodeURIComponent(v.slug)}/`;
    viviendaEntries.push(entry(es, "weekly", "0.9", alt(es, en)));
    if (EN_PUBLIC) viviendaEntries.push(entry(en, "weekly", "0.9", alt(es, en)));
  }
  const blogEntries = (blogPosts || []).map((p) => entry(`${SITE_URL}/blog/${encodeURIComponent(p.slug)}/`, "monthly", "0.7"));
  const filtroEntries = (CASAS_FILTROS_URLS || []).map((p) => entry(p.loc, p.changefreq, p.priority));
  const entries = staticEntries.concat(viviendaEntries).concat(filtroEntries).concat(blogEntries).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>\n`;
}

// Genera páginas /dir/<slug>/index.html a partir de una plantilla, y elimina
// las carpetas huérfanas que ya no correspondan a ningún elemento activo.
// Devuelve { slugs, created, updated, removed }.
function generateStaticPages(items, template, outputDir, buildContentFn) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  let created = 0;
  let updated = 0;
  const slugs = [];
  for (const item of items) {
    slugs.push(item.slug);
    const dir = path.join(outputDir, item.slug);
    const outFile = path.join(dir, "index.html");
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const content = buildContentFn(template, item);
    const existing = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf-8") : null;
    if (existing !== content) {
      fs.writeFileSync(outFile, content, "utf-8");
      if (existing === null) created++; else updated++;
    }
  }

  const existingDirs = fs.readdirSync(outputDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const activeSet = new Set(slugs);
  let removed = 0;
  for (const dirName of existingDirs) {
    if (!activeSet.has(dirName)) {
      fs.rmSync(path.join(outputDir, dirName), { recursive: true, force: true });
      removed++;
    }
  }

  return { slugs, created, updated, removed };
}

function main() {
  Promise.all([fetchActiveViviendas(), fetchPublishedBlogPosts()])
    .then(([viviendas, blogPosts]) => {
      GLOBAL_VIVIENDAS = viviendas;
      GLOBAL_POSTS = blogPosts;
      let viviendaStats = { slugs: [], created: 0, updated: 0, removed: 0 };
      if (viviendas.length === 0) {
        console.log("No hay viviendas activas en Supabase. No se generan páginas de viviendas (y no se borra nada por seguridad).");
      } else {
        if (!fs.existsSync(TEMPLATE_PATH)) {
          throw new Error(`No se encuentra la plantilla en ${TEMPLATE_PATH}`);
        }
        const template = fs.readFileSync(TEMPLATE_PATH, "utf-8");
        viviendaStats = generateStaticPages(viviendas, template, OUTPUT_DIR, buildPageContent);
        console.log(`Viviendas activas: ${viviendaStats.slugs.length}`);
        console.log(`Páginas de viviendas creadas: ${viviendaStats.created}, actualizadas: ${viviendaStats.updated}, eliminadas: ${viviendaStats.removed}`);
      }

      let blogStats = { slugs: [], created: 0, updated: 0, removed: 0 };
      if (blogPosts.length === 0) {
        console.log("No hay entradas de blog publicadas en Supabase. No se generan páginas de blog (y no se borra nada por seguridad).");
      } else {
        if (!fs.existsSync(BLOG_TEMPLATE_PATH)) {
          throw new Error(`No se encuentra la plantilla en ${BLOG_TEMPLATE_PATH}`);
        }
        const blogTemplate = fs.readFileSync(BLOG_TEMPLATE_PATH, "utf-8");
        // No tocar el index.html genérico de /blog/ como si fuera una "carpeta huérfana":
        // generateStaticPages solo crea/borra subcarpetas, así que esto es seguro.
        blogStats = generateStaticPages(blogPosts, blogTemplate, BLOG_OUTPUT_DIR, buildBlogPageContent);
        console.log(`Entradas de blog publicadas: ${blogStats.slugs.length}`);
        console.log(`Páginas de blog creadas: ${blogStats.created}, actualizadas: ${blogStats.updated}, eliminadas: ${blogStats.removed}`);
      }

      // Listado estático de entradas en /blog/ (enlaces reales para buscadores; el JavaScript lo sustituye por las tarjetas).
      if (blogPosts.length > 0 && fs.existsSync(BLOG_TEMPLATE_PATH)) {
        const idxHtml = fs.readFileSync(BLOG_TEMPLATE_PATH, "utf-8");
        const lista = "<!--BLOGLIST-->" +
          blogPosts.map((p) => `<article class="blog-card"><a href="/blog/${encodeURIComponent(p.slug)}/" style="display:block;color:inherit;text-decoration:none">` +
            `<div class="blog-card-body"><h3>${escapeText(p.titulo || p.slug)}</h3>` +
            (p.resumen ? `<p>${escapeText(truncate(p.resumen, 160))}</p>` : "") +
            `<span class="blog-readmore">Leer más →</span></div></a></article>`).join("") +
          "<!--/BLOGLIST-->";
        const nuevo = idxHtml
          .replace(/<!--BLOGLIST-->[\s\S]*?<!--\/BLOGLIST-->/, () => lista)
          .split(BLOG_TITLE_OLD).join(BLOG_TITLE);
        if (nuevo !== idxHtml) fs.writeFileSync(BLOG_TEMPLATE_PATH, nuevo, "utf-8");
      }

      // Páginas de filtros de casas (/casas-conil/...)
      if (viviendas.length > 0 && fs.existsSync(BLOG_TEMPLATE_PATH)) {
        const r = casasFiltros.generate({
          viviendas, template: fs.readFileSync(BLOG_TEMPLATE_PATH, "utf-8"), REPO_ROOT, SITE_URL,
          h: { escapeAttr, escapeText, truncate, casaCardStatic, jsonLdScript, breadcrumbLd },
        });
        CASAS_FILTROS_URLS = r.urls;
        console.log(`Páginas de filtros de casas: ${r.pages.length} (+ listado). Archivos modificados: ${r.changed}`);
      }

      // Versión en inglés de la portada. Si algo falla aquí, el resto de la sincronización sigue igual.
      try {
        const en = require("./generate-en").generate({ REPO_ROOT, SITE_URL });
        console.log(`Versión en inglés: ${en.changed} archivo(s) actualizados, ${en.warnings.length} aviso(s).`);
        en.warnings.forEach((w) => console.warn("  [en] " + w));
      } catch (e) {
        console.warn("Aviso: no se pudo generar la versión en inglés:", e.message || e);
      }

      // Mantiene sitemap.xml sincronizado con las páginas fijas, las viviendas activas y el blog.
      const sitemap = buildSitemap(viviendas, blogPosts);
      const existingSitemap = fs.existsSync(SITEMAP_PATH) ? fs.readFileSync(SITEMAP_PATH, "utf-8") : null;
      if (existingSitemap !== sitemap) {
        fs.writeFileSync(SITEMAP_PATH, sitemap, "utf-8");
        console.log("sitemap.xml actualizado.");
      } else {
        console.log("sitemap.xml ya estaba al día.");
      }
    })
    .catch((err) => {
      console.error("Error generando páginas estáticas:", err.message || err);
      process.exit(1);
    });
}

main();
