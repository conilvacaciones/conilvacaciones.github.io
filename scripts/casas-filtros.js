/*
 * Páginas de filtros de casas: /casas-conil/ (listado) y /casas-conil/<filtro>/ (una por resultado distinto).
 * Se generan a partir de las viviendas activas de Supabase (las llama generate-viviendas.js) y
 * se escribe /casas-conil/filtros.json para el panel "Filtros" (casas-conil/filtros.js).
 *
 * Filtros: personas (mínimo), dormitorios (mínimo) y equipamiento. Se prueban todas las
 * combinaciones de 1 y 2 filtros; para cada conjunto de casas distinto se crea UNA página
 * (la combinación más simple). El conjunto "todas las casas" es el propio listado.
 */
const fs = require("fs");
const path = require("path");

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// prio: orden de preferencia al elegir la combinación "representante" de un conjunto.
const FILTERS = [
  { key: "p6", group: "personas", min: 6, label: "6 o más personas", slug: "para-6-personas", phrase: "para 6 o más personas", text: "Si viajáis dos familias o una familia numerosa, estas casas tienen capacidad para 6 o más personas." },
  { key: "p4", group: "personas", min: 4, label: "4 o más personas", slug: "para-4-personas", phrase: "para 4 o más personas", text: "Casas con espacio para 4 o más personas, pensadas para familias." },
  { key: "d3", group: "dormitorios", min: 3, label: "3 o más dormitorios", slug: "con-3-dormitorios", phrase: "con 3 o más dormitorios", text: "Casas con 3 o más dormitorios, para que cada pareja o familia tenga su espacio." },
  { key: "d2", group: "dormitorios", min: 2, label: "2 o más dormitorios", slug: "con-2-dormitorios", phrase: "con 2 o más dormitorios", text: "Casas con 2 o más dormitorios: más intimidad para familias con niños o dos parejas." },
  { key: "piscina", group: "equip", re: /piscina priv/, label: "Piscina privada", slug: "con-piscina-privada", phrase: "con piscina privada", text: "Una piscina privada permite bañarse sin compartir espacio ni depender de horarios, algo muy valorado con niños y en los meses de calor." },
  { key: "mascotas", group: "equip", re: /mascota/, label: "Admite mascotas", slug: "que-admiten-mascotas", phrase: "que admiten mascotas", text: "Si viajas con tu perro u otra mascota, estas casas las admiten. Conviene avisar al reservar y confirmar las condiciones con el propietario." },
  { key: "parking", group: "equip", re: /parking|aparcamiento/, label: "Parking", slug: "con-parking", phrase: "con parking", text: "Tener parking propio quita el quebradero de cabeza de aparcar en Conil en temporada alta." },
  { key: "aire", group: "equip", re: /aire acondicionado/, label: "Aire acondicionado", slug: "con-aire-acondicionado", phrase: "con aire acondicionado", text: "El aire acondicionado se agradece en las noches de verano." },
  { key: "calefaccion", group: "equip", re: /calefaccion/, label: "Calefacción", slug: "con-calefaccion", phrase: "con calefacción", text: "Conil se disfruta también fuera del verano. La calefacción hace cómodas las estancias de otoño, invierno y primavera." },
  { key: "barbacoa", group: "equip", re: /barbacoa/, label: "Barbacoa", slug: "con-barbacoa", phrase: "con barbacoa", text: "Una barbacoa propia permite cenar al aire libre sin salir de casa." },
  { key: "jardin", group: "equip", re: /jardin privado/, label: "Jardín privado", slug: "con-jardin-privado", phrase: "con jardín privado", text: "Un jardín privado da espacio para que los niños jueguen y para disfrutar del exterior a cualquier hora." },
].map((f, i) => ({ ...f, prio: i }));

function houseKeys(v) {
  const labels = (v.amenities || []).map(norm);
  const keys = [];
  for (const f of FILTERS) {
    if (f.group === "personas") { if ((v.huespedes || 0) >= f.min) keys.push(f.key); }
    else if (f.group === "dormitorios") { if ((v.dormitorios || 0) >= f.min) keys.push(f.key); }
    else if (labels.some((l) => f.re.test(l))) keys.push(f.key);
  }
  return keys;
}

function buildCombos(houses) {
  const hk = houses.map((h) => ({ h, keys: new Set(houseKeys(h)) }));
  const setOf = (fs_) => hk.filter((x) => fs_.every((f) => x.keys.has(f.key))).map((x) => x.h.id).sort();
  const out = [];
  const consider = (fs_) => {
    const ids = setOf(fs_);
    if (!ids.length) return;
    out.push({ filters: fs_, ids, cost: fs_.length * 1000 + fs_.reduce((a, f) => a + f.prio, 0) });
  };
  // Una página propia por cada combinación de 1 o 2 filtros que dé resultados
  // (no se combinan dos de personas ni dos de dormitorios).
  for (let i = 0; i < FILTERS.length; i++) {
    consider([FILTERS[i]]);
    for (let j = i + 1; j < FILTERS.length; j++) {
      if (FILTERS[i].group !== "equip" && FILTERS[i].group === FILTERS[j].group) continue;
      consider([FILTERS[i], FILTERS[j]]);
    }
  }
  return out.sort((a, b) => a.cost - b.cost);
}

const slugOf = (fs_) => fs_.map((f) => f.slug).join("-y-").replace(/-y-(con|que|para)-/g, "-y-");
const phraseOf = (fs_) => fs_.map((f) => f.phrase).join(" y ");

function generate(ctx) {
  const { viviendas, template, REPO_ROOT, SITE_URL, h } = ctx;
  const OUT = path.join(REPO_ROOT, "casas-conil");
  const combos = buildCombos(viviendas);
  const byId = new Map(viviendas.map((v) => [v.id, v]));
  const pages = combos.map((c) => ({ slug: slugOf(c.filters), phrase: phraseOf(c.filters), filters: c.filters, ids: c.ids, houses: c.ids.map((id) => byId.get(id)) }));
  // Evita colisiones de slug (poco probable): conserva la primera.
  const seen = new Set();
  const finalPages = pages.filter((p) => (seen.has(p.slug) ? false : (seen.add(p.slug), true)));

  const retag = (html, { title, desc, url }) => {
    html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/, () => `<title>${h.escapeAttr(title)}</title>`);
    html = html.replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${h.escapeAttr(desc)}">`);
    html = html.replace(/<meta property="og:url"[^>]*>/, () => `<meta property="og:url" content="${h.escapeAttr(url)}">`);
    html = html.replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${h.escapeAttr(title)}">`);
    html = html.replace(/<meta property="og:description"[^>]*>/, () => `<meta property="og:description" content="${h.escapeAttr(desc)}">`);
    html = html.replace(/<meta name="twitter:title"[^>]*>/, () => `<meta name="twitter:title" content="${h.escapeAttr(title)}">`);
    html = html.replace(/<meta name="twitter:description"[^>]*>/, () => `<meta name="twitter:description" content="${h.escapeAttr(desc)}">`);
    html = html.replace(/<link rel="canonical"[^>]*>/, () => `<link rel="canonical" href="${h.escapeAttr(url)}">`);
    return html;
  };

  const chips = (current) => {
    const links = finalPages.filter((p) => p.slug !== current).map((p) => `<a href="/casas-conil/${p.slug}/" style="display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--atlantic);font-weight:600;font-size:14px;text-decoration:none">${h.escapeText(p.filters.map((f) => f.label).join(" + "))}</a>`);
    return `<a href="/casas-conil/" style="display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border-radius:999px;background:var(--atlantic);color:#fff;font-weight:600;font-size:14px;text-decoration:none">Todas las casas</a>` + links.join("");
  };

  const FAQCSS = `<style>.faq-list{max-width:900px;display:flex;flex-direction:column;gap:12px}.faq-item{background:var(--card);border:1px solid var(--line);border-radius:var(--radius-md);overflow:hidden;box-shadow:0 8px 20px -16px rgba(11,61,92,.25);transition:box-shadow .2s ease,transform .2s ease}.faq-item:hover{box-shadow:0 14px 28px -16px rgba(11,61,92,.3);transform:translateY(-1px)}.faq-item summary{cursor:pointer;list-style:none;padding:18px 22px;font-family:var(--ff-display);font-weight:600;font-size:16.5px;color:var(--atlantic);display:flex;justify-content:space-between;align-items:center;gap:14px}.faq-item summary::-webkit-details-marker{display:none}.faq-item summary::after{content:"+";font-family:var(--ff-body);font-size:22px;font-weight:400;color:var(--ink-faint);flex-shrink:0;transition:transform .2s ease}.faq-item[open] summary::after{transform:rotate(45deg)}.faq-item .faq-answer{padding:0 22px 20px;margin:0;color:var(--ink-soft);font-size:14.5px;line-height:1.65}</style>`;
  const faqBlock = (qa) => FAQCSS + `<div style="margin-top:34px;max-width:900px"><h2 style="font-family:var(--ff-display);color:var(--atlantic);font-size:26px;margin:0 0 16px">Preguntas frecuentes</h2><div class="faq-list">` +
    qa.map(([q, a]) => `<details class="faq-item"><summary>${h.escapeText(q)}</summary><p class="faq-answer">${h.escapeText(a)}</p></details>`).join("") + `</div></div>`;


  const EMO = [["piscina","🏊"],["jard","🌳"],["terraza","☀️"],["barbacoa","🍖"],["wifi","📶"],["tv","📺"],["aire","❄️"],["calef","🌡️"],["parking","🅿️"],["mascota","🐾"],["lavavajillas","🍽️"],["cocina","🍳"],["lavadora","🧺"],["vistas","🌊"],["playa","🏖️"]];
  const emo = (l) => { const x = String(l).toLowerCase(); for (const [k, e] of EMO) if (x.includes(k)) return e; return "✨"; };
  const ico = (d) => `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    pin: ico('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    users: ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>'),
    bed: ico('<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>'),
    check: ico('<path d="M5 12.5l4.2 4.2L19 7"/>'),
    bath: ico('<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2zM6 12V6a2 2 0 0 1 3.5-1.3M7 19l-1 2M17 19l1 2"/>'),
  };
  const houseCard = (v, eager) => {
    const href = `/viviendas/${encodeURIComponent(v.slug)}/`;
    const foto = v.fotosUrls && v.fotosUrls[0];
    const am = (v.amenities || []);
    const chipsH = am.slice(0, 4).map((a) => `<span>${I.check}${h.escapeText(a)}</span>`).join("") +
      (am.length > 4 ? `<span class="more">+${am.length - 4} más</span>` : "");
    const precio = v.precio
      ? `<div class="hc-pl">Desde</div><div class="hc-pv">${h.escapeText(v.precio)} € <small>/ ${v.unidadPrecio}</small></div>`
      : `<div class="hc-pv nop">Consultar precio</div>`;
    return `<article class="house-card" data-id="${h.escapeAttr(v.id)}"><a href="${href}" class="house-photo" style="display:block;background:linear-gradient(135deg,#0B3D5C,#177268)" aria-label="${h.escapeAttr(v.nombre)}">` +
      (foto ? `<img src="${h.escapeAttr(foto)}" alt="${h.escapeAttr(v.nombre)}, alquiler vacacional en Conil de la Frontera" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>` : "") + `</a>` +
      `<div class="house-body"><h3 class="house-title"><a href="${href}" style="color:inherit;text-decoration:none">${h.escapeText(v.nombre)}</a></h3>` +
      `<div class="house-loc">${I.pin}<span>${h.escapeText(v.zona || "Conil de la Frontera")}</span>${v.distancia ? `<span>${h.escapeText(v.distancia)}</span>` : ""}</div>` +
      `<div class="house-meta"><span>${I.users}${v.huespedes} pers.</span><span>${I.bed}${v.dormitorios} dorm.</span>${v.banos ? `<span>${I.bath}${v.banos} ${v.banos == 1 ? "baño" : "baños"}</span>` : ""}</div>` +
      `<div class="hc-am">${chipsH}</div>` +
      `<div class="house-foot"><div class="hc-price">${precio}</div><a class="house-btn" href="${href}">Más detalles<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"> de ${h.escapeText(v.nombre)}</span></a></div></div></article>`;
  };
  const HCSS = `<style>.houses-grid{display:grid;grid-template-columns:1fr;gap:26px;align-items:stretch}@media(min-width:641px) and (max-width:1024px){.houses-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1025px){.houses-grid{grid-template-columns:repeat(3,1fr)}}.house-card{height:100%;background:#fff;border:1px solid #e3e7e1;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;transition:transform .3s ease,box-shadow .3s ease}.house-card:hover{transform:translateY(-4px);box-shadow:0 18px 40px -22px rgba(11,61,92,.35)}.house-photo{position:relative;aspect-ratio:4/3;overflow:hidden;flex-shrink:0}.house-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.house-body{padding:16px 18px 18px;display:flex;flex-direction:column;flex:1}.house-title{font-family:var(--ff-body);font-size:18px;font-weight:800;letter-spacing:-.015em;color:#0f2330;line-height:1.25;margin:0}.house-loc{display:flex;align-items:center;gap:6px;margin-top:5px;color:#5b6a74;font-size:13.5px}.house-loc span+span::before{content:'· '}.house-loc .icon{width:17px;height:17px}.house-meta{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:14px;padding-top:14px;border-top:1px solid #eceee9;font-size:13.5px;color:#33424d;font-weight:600}.house-meta span{display:flex;align-items:center;gap:6px}.house-meta .icon{width:17px;height:17px}.hc-am{display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;margin-top:14px;font-size:13.5px;color:#33424d}.hc-am span{display:flex;gap:6px;align-items:center;min-width:0}.hc-am .icon{width:15px;height:15px;color:#177268;stroke-width:2.4;flex:none}.hc-am .more{color:#177268;font-weight:700}.house-foot{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-top:auto;padding-top:16px}.hc-pl{font-size:12px;color:#7a8791;font-weight:600}.hc-pv{font-size:22px;font-weight:800;color:#0B3D5C;line-height:1.1}.hc-pv.nop{font-size:18px;white-space:nowrap}.hc-pv small{font-size:13px;color:#5b6a74;font-weight:500}.house-btn{border:1.5px solid #0B3D5C;color:#0B3D5C;font:700 14px var(--ff-body);padding:10px 16px;border-radius:10px;white-space:nowrap;text-decoration:none}.house-btn:hover{background:#0B3D5C;color:#fff}</style>`;


  const SEARCH = `<style>.cv-search{background:#fff;border:1px solid #e3e7e1;border-radius:22px;padding:22px 26px;margin:22px 0 8px;box-shadow:0 24px 50px -28px rgba(11,61,92,.35);color:#0B3D5C}.cv-search h2{font-family:Archivo,sans-serif;font-weight:800;font-size:20px;margin:0 0 4px;color:#0B3D5C}.cv-search p{margin:0 0 16px;font-size:14.5px;color:#5b6a74}.cv-search .row{display:grid;grid-template-columns:1.2fr 1.2fr .7fr auto;gap:16px;align-items:end}.cv-search label{display:block;font-size:11px;font-weight:800;color:#177268;margin-bottom:6px;text-transform:uppercase;letter-spacing:.1em}.cv-search input{box-sizing:border-box;width:100%;min-height:50px;padding:12px 14px;border:1px solid #e3e7e1;border-radius:12px;background:#f4f6f3;font:inherit;font-size:16px;color:var(--ink)}.cv-search select{-webkit-appearance:none;appearance:none;box-sizing:border-box;width:100%;min-height:50px;padding:12px 34px 12px 14px;border:1px solid #e3e7e1;border-radius:12px;background:#f4f6f3 url('data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%230B3D5C' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E') no-repeat right 14px center/12px;font:inherit;font-size:16px;color:var(--ink);cursor:pointer}.cv-search .acts{display:flex;gap:12px;flex-wrap:wrap}.cv-search .btn{white-space:nowrap;padding:14px 24px;font-size:15.5px}.cv-search .acts{gap:10px;flex-wrap:nowrap;align-items:center}.cv-search .btn{border:0;border-radius:999px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.cv-search .btn-s{background:#0B3D5C;color:#fff;padding:17px 32px;box-shadow:none}.cv-search .btn-o{background:#eef1ee;color:#0B3D5C;padding:17px 22px}.cv-search .btn-t{background:transparent;color:#0B3D5C;padding:17px 14px;font-weight:600}@media(max-width:900px){.cv-search .row{grid-template-columns:1fr 1fr}.cv-search .acts{grid-column:1/3}}@media(max-width:560px){.cv-search{padding:18px 16px}.cv-search .row{grid-template-columns:minmax(0,1fr)}.cv-search .acts{grid-column:1;flex-wrap:wrap}.cv-search .btn-s{order:0;flex:1 1 100%}.cv-search .btn-o,.cv-search .btn-t{order:1;flex:1 1 0}}</style>` +
    `<form class="cv-search" id="cvSearch" onsubmit="var f=this;var q=new URLSearchParams();if(f.e.value)q.set('entrada',f.e.value);if(f.s.value)q.set('salida',f.s.value);q.set('personas',f.p.value||2);location.href='/casas-conil/?'+q.toString();return false"><h2>Encuentra tu casa ideal</h2><p>Dinos tus fechas y cuántos sois, y te recomendamos las casas que mejor encajan.</p>` +
    `<div class="row"><div><label for="cvE">Entrada</label><input type="date" id="cvE" name="e"></div><div><label for="cvS">Salida</label><input type="date" id="cvS" name="s"></div><div><label for="cvP">Personas</label><select id="cvP" name="p"><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option><option value="7">7</option><option value="8">8</option><option value="9">9</option><option value="10">10</option></select></div>` +
    `<div class="acts"><a href="/casas-conil/" class="btn btn-t">Ver todas</a><button type="submit" class="btn btn-s">Buscar casa</button></div></div></form>`;

  const banner = (fs_) => fs_ && fs_.length
    ? `<div class="flt-applied" data-keys="${fs_.map((f) => f.key).join(",")}"><span class="fa-l">Filtros aplicados:</span>${fs_.map((f) => `<span class="fa-c">${h.escapeText(f.label)}</span>`).join("")}<a class="fa-x" href="/casas-conil/">Quitar filtros</a></div>`
    : `<div class="flt-applied" data-keys="" hidden></div>`;
  const BCSS = `<style>.flt-applied{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 14px;padding:12px 14px;background:#E4F1EE;border:1px solid #bfe0da;border-radius:14px;color:#0B3D5C}.flt-applied[hidden]{display:none}.fa-l{font-weight:800;font-size:13px;margin-right:2px}.fa-c{background:#177268;color:#fff;border-radius:999px;padding:5px 12px;font-weight:600;font-size:13.5px}.fa-x{margin-left:auto;font-size:13.5px;color:#0B3D5C;text-decoration:underline;font-weight:600}</style>`;

  const section = (h1, intro, cards, current, qa, fs_, extra) =>
    `<section class="blog-section" id="casas" style="padding:36px 0 60px"><div class="wrap" style="max-width:1180px">` +
    `<span class="eyebrow">Casas vacacionales en Conil</span>` +
    `<h1 class="casas-h1" style="font-size:clamp(30px,5vw,46px);margin:10px 0 14px">${h.escapeText(h1)}</h1>` +
    `<p style="color:var(--ink-soft);font-size:17px;line-height:1.6;max-width:720px;margin:0 0 18px">${intro}</p>` +
    `${SEARCH}` +
    `${BCSS}${banner(fs_)}` +
    `${HCSS}<div class="houses-grid" style="margin-top:18px">${cards}</div>` +
    `` +
    faqBlock(qa) +
    `<div style="margin-top:34px;max-width:900px;background:var(--atlantic);color:#fff;border-radius:20px;padding:26px"><h2 style="font-family:var(--ff-display);font-size:26px;margin:0 0 8px">Reserva directa, sin comisiones</h2><p style="margin:0 0 16px;color:rgba(255,255,255,.85);line-height:1.55">Escríbenos por WhatsApp y te confirmamos disponibilidad y precio para tus fechas.</p><a class="btn btn-primary" href="https://wa.me/34650283373" target="_blank" rel="noopener">Consultar por WhatsApp</a></div>` +
    (extra || "") +
    `<p style="margin-top:22px;font-size:14px;color:var(--ink-soft);line-height:1.9;max-width:900px">Ver también: ${finalPages.filter((p) => p.filters.length === 1 && p.slug !== current).map((p) => `<a href="/casas-conil/${p.slug}/" style="color:inherit">${h.escapeText(p.filters.map((f) => f.label).join(" + "))}</a>`).join(" · ")}${current ? ` · <a href="/casas-conil/" style="color:inherit">Todas las casas</a>` : ""}</p>` +
    `<p style="margin-top:14px"><a href="/playas-conil/" style="color:var(--atlantic);font-weight:600">Guía de playas de Conil</a> · <a href="/#viviendas" style="color:var(--atlantic);font-weight:600">Ver todas desde la portada</a></p>` +
    `</div><div class="blog-grid" id="blogGrid" style="display:none!important" hidden></div></section>`;

  const build = ({ slug, h1, title, desc, intro, houses, qa, filters, extra }) => {
    const url = slug ? `${SITE_URL}/casas-conil/${slug}/` : `${SITE_URL}/casas-conil/`;
    let html = retag(template, { title, desc, url });
    // La plantilla es la del blog: se cambia el mensaje del botón flotante de WhatsApp para que no diga "vengo del blog".
    const waText = encodeURIComponent("Hola, estoy viendo las casas de Conil Vacaciones y quiero información sobre alojamiento");
    html = html.replace(/(<a class="blog-wa" href=")[^"]*(")/, (m, a, b) => `${a}https://wa.me/34650283373?text=${waText}${b}`);
    // Imagen principal: foto de la primera vivienda (en vez del logo), para que Google pueda mostrarla junto al resultado.
    const photos = houses.map((v) => v.fotosUrls && v.fotosUrls[0]).filter(Boolean);
    const hero = photos[0];
    if (hero) {
      html = html.replace(/(<meta property="og:image" content=")[^"]*(")/, (m, a, b) => a + h.escapeAttr(hero) + b)
        .replace(/(<meta name="twitter:image" content=")[^"]*(")/, (m, a, b) => a + h.escapeAttr(hero) + b);
      html = html.replace(/(<meta property="og:image" content="[^"]*">)/, (m) => m + `\n<meta property="og:image:alt" content="${h.escapeAttr(h1)}">`);
    }
    html = html.replace("</head>", () => `<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">\n<link rel="image_src" href="${h.escapeAttr(hero || SITE_URL + "/images/og-logo.png")}">\n</head>`);
    const cards = houses.map((v, i) => houseCard(v, i === 0)).join("");
    html = html.replace(/<section class="blog-section" id="blog">[\s\S]*?<\/section>/, () => section(h1, intro, cards, slug, qa, filters, extra));
    const ld = h.jsonLdScript({ "@context": "https://schema.org", "@type": "CollectionPage", name: h1, url, description: desc,
      ...(hero ? { image: photos.slice(0, 3), primaryImageOfPage: { "@type": "ImageObject", url: hero, contentUrl: hero, caption: h1 } } : {}),
      mainEntity: { "@type": "ItemList", itemListElement: houses.map((v, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/viviendas/${v.slug}/`, name: v.nombre, ...(v.fotosUrls && v.fotosUrls[0] ? { image: v.fotosUrls[0] } : {}) })) } }) + "\n" +
      h.jsonLdScript(h.breadcrumbLd([{ name: "Inicio", url: `${SITE_URL}/` }, { name: "Casas en Conil", url: `${SITE_URL}/casas-conil/` }].concat(slug ? [{ name: h1, url }] : []))) + "\n" +
      h.jsonLdScript({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
    html = html.replace("</head>", () => ld + "\n</head>");
    html = html.replace("</body>", () => `<script src="/casas-conil/filtros.js" defer></script>\n<script src="/fechas-picker.js?v=1" defer></script>\n</body>`);
    return html;
  };

  const list = (vs) => vs.map((v) => v.nombre).join(", ");
  const extraQa = [
    ["¿Dónde alojarse en Conil de la Frontera?", "Depende de lo que busques: el centro de Conil para ir andando a tiendas y restaurantes, la zona de Los Bateles y La Fontanilla para tener la playa cerca, o la zona de Roche si prefieres algo más tranquilo y cerca de las calas. Cada ficha incluye un mapa con la ubicación exacta."],
    ["¿Cuánto cuesta alquilar una casa en Conil?", "El precio depende de la vivienda, de las fechas y de la temporada: en agosto y Semana Santa suele ser más alto que en temporada baja. Escríbenos por WhatsApp con tus fechas y cuántos sois y te confirmamos el precio."],
  ];
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const prev = fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : null;
    if (prev !== content) { fs.writeFileSync(file, content, "utf-8"); return true; }
    return false;
  };
  let changed = 0;

  // Listado principal
  const mainQa = [
    ["¿Cuántas casas vacacionales tenéis en Conil?", `Ahora mismo hay ${viviendas.length} casas disponibles: ${list(viviendas)}.`],
    ["¿Cómo reservo una casa?", "Escríbenos por WhatsApp con tus fechas y el número de personas: te confirmamos disponibilidad y precio directamente, sin comisiones de intermediarios."],
    ["¿Qué filtros puedo usar?", "Puedes filtrar por número de personas, dormitorios y equipamiento (piscina privada, mascotas, parking, aire acondicionado, calefacción, barbacoa y jardín)."],
  ];

  for (const p of finalPages) {
    const Hh = `Alquiler de casas vacacionales en Conil ${p.phrase}`;
    const intro = h.escapeText(`Estas son las casas vacacionales de Conil de la Frontera ${p.phrase}. `) + p.filters.map((f) => h.escapeText(f.text)).join(" ") + " " + h.escapeText(`Ahora mismo hay ${p.houses.length} ${p.houses.length === 1 ? "casa" : "casas"}: ${list(p.houses)}.`);
    const qa = [
      [`¿Qué casas vacacionales hay en Conil ${p.phrase}?`, `${list(p.houses)}. Todas se reservan directamente con el propietario.`],
      ["¿Puedo combinar este filtro con otros?", "Sí: usa el botón Filtros para añadir personas, dormitorios o equipamiento y ver las casas que cumplen todo a la vez."],
    ];
    changed += write(path.join(OUT, p.slug, "index.html"), build({
      slug: p.slug, h1: Hh,
      title: h.truncate(`Alquiler de casas en Conil ${p.phrase} · Conil Vacaciones`, 70),
      desc: h.truncate(`Alquiler de casas vacacionales en Conil ${p.phrase}: ${list(p.houses)}. Reserva directa con el propietario.`, 158),
      intro, houses: p.houses, qa: qa.concat(extraQa), filters: p.filters })) ? 1 : 0;
  }

  // Páginas de búsquedas turísticas (scripts/casas-landings.js)
  const taken = new Set(finalPages.map((p) => p.slug));
  // Se descartan las búsquedas cuyo título coincida con el de una página de filtros ya existente (títulos duplicados).
  const takenTitles = new Set(finalPages.map((p) => h.truncate(`Alquiler de casas en Conil ${p.phrase} · Conil Vacaciones`, 70)));
  const landPages = require("./casas-landings").buildLandings(viviendas).filter((p) => !taken.has(p.slug) && !takenTitles.has(p.title));
  const linkPill = (p) => `<a href="/casas-conil/${p.slug}/" style="display:inline-block;margin:0 6px 6px 0;padding:6px 12px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--atlantic);font-size:13px;text-decoration:none">${h.escapeText(p.h1)}</a>`;
  const relatedFor = (p) => {
    const rel = landPages.filter((x) => x.slug !== p.slug && ((p.q && x.q === p.q) || (p.type && x.type === p.type && !x.q && !x.s) || (p.s && x.s === p.s)));
    return rel.slice(0, 14);
  };
  for (const p of landPages) {
    const rel = relatedFor(p);
    const extra = rel.length ? `<div style="margin-top:30px;max-width:900px"><h2 style="font-family:var(--ff-display);color:var(--atlantic);font-size:22px;margin:0 0 12px">Búsquedas relacionadas</h2>${rel.map(linkPill).join("")}</div>` : "";
    changed += write(path.join(OUT, p.slug, "index.html"), build({
      slug: p.slug, h1: p.h1, title: p.title, desc: h.truncate(p.desc, 158),
      intro: h.escapeText(p.intro), houses: p.houses, qa: p.qa.concat(extraQa), extra })) ? 1 : 0;
  }
  console.log(`Páginas de búsquedas turísticas: ${landPages.length}`);
  changed += write(path.join(OUT, "index.html"), build({
    slug: "", h1: "Alquiler de casas vacacionales en Conil de la Frontera",
    // Título y descripción propios y distintos de los de cada página de filtro (p. ej. ".../con-piscina-privada/"),
    // que si no comparten el mismo texto que esta página general.
    title: "Casas vacacionales en Conil de la Frontera · Conil Vacaciones",
    desc: h.truncate(`Casas vacacionales en Conil de la Frontera: ${list(viviendas)}. Con piscina privada, admiten mascotas y cerca de la playa. Reserva directa con el propietario.`, 158),
    intro: `Alquiler de casas vacacionales en Conil de la Frontera: casas con piscina privada, que admiten mascotas y cerca de la playa, para familias y parejas. Filtra por personas, dormitorios o equipamiento para encontrar la que mejor encaja con tu viaje.`,
    houses: viviendas, qa: mainQa.concat(extraQa) })) ? 1 : 0;

  // Páginas huérfanas (combinaciones que ya no existen)
  const active = new Set(finalPages.map((p) => p.slug).concat(landPages.map((p) => p.slug)));
  if (fs.existsSync(OUT)) {
    for (const d of fs.readdirSync(OUT, { withFileTypes: true })) {
      if (d.isDirectory() && !active.has(d.name)) { fs.rmSync(path.join(OUT, d.name), { recursive: true, force: true }); changed++; }
    }
  }

  // Datos para el panel de filtros del navegador
  const manifest = {
    filters: FILTERS.map(({ key, group, label }) => ({ key, group, label })),
    houses: viviendas.map((v) => ({ id: v.id, nombre: v.nombre, url: `/viviendas/${v.slug}/`, keys: houseKeys(v) })),
    pages: finalPages.map((p) => ({ url: `/casas-conil/${p.slug}/`, ids: p.ids })),
    combos: Object.fromEntries(finalPages.map((p) => [p.filters.map((f) => f.key).sort().join(","), `/casas-conil/${p.slug}/`])),
    labels: Object.fromEntries(FILTERS.map((f) => [f.key, f.phrase])),
    all: "/casas-conil/",
  };
  changed += write(path.join(OUT, "filtros.json"), JSON.stringify(manifest)) ? 1 : 0;

  const imgsOf = (hs) => (hs || []).map((v) => v.fotosUrls && v.fotosUrls[0]).filter(Boolean).slice(0, 3);
  const urls = [{ loc: `${SITE_URL}/casas-conil/`, changefreq: "weekly", priority: "0.8", images: imgsOf(viviendas) }].concat(finalPages.map((p) => ({ loc: `${SITE_URL}/casas-conil/${p.slug}/`, changefreq: "weekly", priority: "0.6", images: imgsOf(p.houses) })), landPages.map((p) => ({ loc: `${SITE_URL}/casas-conil/${p.slug}/`, changefreq: "weekly", priority: "0.5", images: imgsOf(p.houses) })));
  return { pages: finalPages, urls, changed };
}

module.exports = { generate, FILTERS, buildCombos, houseKeys };
