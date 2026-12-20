/*
 * Páginas de "búsquedas" (landings SEO): una página por cada forma en que un turista busca
 * alojamiento en Conil ("apartamentos turísticos en Conil", "casas con piscina en Conil en septiembre"...).
 * Las llama casas-filtros.js y salen en /casas-conil/<slug>/. Solo se crea una página si hay
 * viviendas reales que la cumplan, y cada texto incluye los datos reales de esas viviendas.
 *
 * Para añadir o quitar búsquedas edita HEADS, QUALS, SEASONS, BASE o COMBOS (más abajo).
 * Ajustes rápidos: ECON_MAX_SEMANA y TODAS_EN_ROCHE.
 */
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const slugify = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const ECON_MAX_SEMANA = 950;   // "económicos" = precio semanal equivalente igual o inferior (€)
const TODAS_EN_ROCHE = true;   // todas las viviendas están en la zona de Roche
const BRAND = " · Conil Vacaciones";

const semanal = (v) => { const n = Number(v.precio); if (!n) return null; return v.unidadPrecio === "noche" ? n * 7 : n; };

function tagsOf(v) {
  const nm = norm(v.nombre), am = (v.amenities || []).map(norm), has = (re) => am.some((l) => re.test(l));
  const t = new Set();
  if (/apartamento/.test(nm)) t.add("apartamento"); else if (/bungalow/.test(nm)) t.add("bungalow"); else t.add("casa");
  if (has(/piscina priv/)) t.add("piscina");
  if (t.has("casa") && t.has("piscina")) t.add("chalet");
  if (has(/mascota/)) t.add("mascotas");
  if (has(/parking|aparcamiento/)) t.add("parking");
  if (has(/aire acondicionado/)) t.add("aire");
  if (has(/barbacoa/)) t.add("barbacoa");
  if (has(/jardin privado/)) t.add("jardin");
  if (has(/calefaccion/)) t.add("calefaccion");
  if (TODAS_EN_ROCHE || /roche/.test(norm(v.zona))) t.add("roche");
  if (/playa/.test(norm(v.distancia))) t.add("playa");
  if ((v.huespedes || 0) >= 4) t.add("familias");
  if ((v.huespedes || 0) >= 4) t.add("p4");
  if ((v.huespedes || 0) >= 6) t.add("p6");
  if ((v.dormitorios || 0) <= 1) t.add("parejas");
  const s = semanal(v); if (s != null && s <= ECON_MAX_SEMANA) t.add("economico");
  return t;
}

// Cómo se llama cada tipo de alojamiento en las búsquedas (la primera frase es la "principal").
const HEADS = {
  all: { text: "Estas son las viviendas vacacionales que gestionamos en Conil de la Frontera, en la zona de Roche, y que se reservan directamente con el propietario.",
    names: [["Alquiler vacacional", "económico"], ["Alojamientos turísticos", "económicos"], ["Alquiler de viviendas particulares", "económico"]] },
  casa: { text: "Casas vacacionales en la zona de Roche, con más espacio que un hotel y pensadas para disfrutar en familia.",
    names: [["Casas de alquiler vacacional", "económicas"], ["Casas de vacaciones", "económicas"], ["Alquiler de casas", "económico"]] },
  apartamento: { text: "Apartamento vacacional en la zona de Roche, una opción cómoda para vacaciones en Conil.",
    names: [["Apartamentos de alquiler vacacional", "económicos"], ["Apartamentos turísticos", "económicos"], ["Alquiler de apartamentos", "económico"]] },
  bungalow: { text: "Bungalows vacacionales en la zona de Roche, con la tranquilidad de una casa y todo lo necesario para unos días de playa.",
    names: [["Bungalows de alquiler vacacional", "económicos"], ["Alquiler de bungalows", "económico"]] },
  chalet: { text: "Si buscas un chalet en Conil, estas casas vacacionales con piscina privada son lo más parecido que ofrecemos.",
    names: [["Chalets de alquiler vacacional", "económicos"], ["Alquiler de chalets", "económico"]] },
};

const QUALS = {
  piscina: { phrase: "con piscina privada", text: "Una piscina privada permite bañarse sin compartir espacio ni depender de horarios, algo muy valorado con niños y en los meses de calor.", faq: ["¿Tienen piscina privada?", "Sí, en esta página solo aparecen alojamientos con piscina privada."] },
  mascotas: { phrase: "que admiten mascotas", text: "Si viajas con tu perro u otra mascota, estos alojamientos las admiten. Conviene avisar al reservar y confirmar las condiciones con el propietario.", faq: ["¿Puedo ir con mi mascota?", "Estos alojamientos admiten mascotas. Avísanos al reservar y confirmamos las condiciones."] },
  parking: { phrase: "con parking", text: "Tener parking propio quita el quebradero de cabeza de aparcar en Conil en temporada alta.", faq: ["¿Hay parking?", "Sí, estos alojamientos cuentan con parking."] },
  aire: { phrase: "con aire acondicionado", text: "El aire acondicionado se agradece en las noches de verano.", faq: ["¿Tienen aire acondicionado?", "Sí, todos los alojamientos de esta página tienen aire acondicionado."] },
  barbacoa: { phrase: "con barbacoa", text: "Una barbacoa propia permite cenar al aire libre sin salir de casa.", faq: ["¿Tienen barbacoa?", "Sí, estos alojamientos tienen barbacoa."] },
  jardin: { phrase: "con jardín privado", text: "Un jardín privado da espacio para que los niños jueguen y para disfrutar del exterior a cualquier hora.", faq: ["¿Tienen jardín?", "Sí, estos alojamientos tienen jardín privado."] },
  calefaccion: { phrase: "con calefacción", text: "Conil se disfruta también fuera del verano. La calefacción hace cómodas las estancias de otoño, invierno y primavera.", faq: ["¿Tienen calefacción?", "Sí, los alojamientos de esta página tienen calefacción."] },
  playa: { phrase: "cerca de la playa", text: "Estos alojamientos están a pocos minutos de las playas de Conil y de las calas de Roche.", faq: null },
  roche: { phrase: "en Roche", text: "Roche es una zona residencial y tranquila de Conil, junto a las calas y con acceso fácil a las playas y al pueblo.", faq: ["¿Dónde está Roche?", "Roche es una zona de Conil de la Frontera, en la Costa de la Luz (Cádiz), conocida por sus calas y su ambiente tranquilo."] },
  roche2: { tag: "roche", phrase: "cerca de las Calas de Roche", text: "Todas nuestras viviendas están en la zona de Roche, cerca de las Calas de Roche y a pocos minutos de las playas de Conil.", faq: ["¿Están cerca de las Calas de Roche?", "Sí, todas nuestras viviendas están en la zona de Roche, a pocos minutos en coche de las calas."] },
  familias: { phrase: "para familias", text: "Alojamientos con espacio para 4 o más personas, pensados para familias.", faq: ["¿Son adecuados para familias?", "Sí, todos tienen capacidad para 4 o más personas."] },
  ninos: { tag: "familias", phrase: "para ir con niños", text: "Con niños se agradece tener casa propia, cocina y, sobre todo, un espacio exterior donde puedan jugar.", faq: ["¿Son buenos para ir con niños?", "Sí, son alojamientos pensados para familias, con espacio de sobra y la playa a pocos minutos."] },
  parejas: { phrase: "para parejas", text: "Viviendas de un dormitorio, ideales para una escapada en pareja o para familias pequeñas.", faq: ["¿Hay opciones para parejas?", "Sí, las viviendas de un dormitorio son perfectas para parejas."] },
  p4: { phrase: "para 4 personas", text: "Alojamientos con capacidad para 4 o más personas.", faq: null },
  p6: { phrase: "para 6 personas", text: "Alojamientos con capacidad para 6 personas, para familias numerosas o dos familias.", faq: null },
  economico: { economico: true, text: "Las opciones con el precio semanal más bajo de nuestro catálogo, sin comisiones de intermediarios.", faq: ["¿Cuánto cuestan?", "Los precios dependen de la fecha y la temporada. Aquí tienes los alojamientos más económicos; escríbenos por WhatsApp y te confirmamos el precio de tus fechas."] },
};
const QUAL_ORDER = ["piscina", "mascotas", "parking", "aire", "barbacoa", "jardin", "calefaccion", "playa", "roche", "roche2", "familias", "ninos", "parejas", "p4", "p6", "economico"];
const CORE_QUALS = ["piscina", "playa", "familias"]; // estas se combinan con TODAS las variantes del nombre

const SEASONS = {
  verano: { phrase: "en verano", text: "El verano es la época de más ambiente en Conil: playa, chiringuitos y largos días de sol. También es la de más demanda, así que conviene reservar con antelación." },
  junio: { phrase: "en junio", text: "Junio inaugura la temporada de playa, con días largos y algo menos de gente que en pleno verano." },
  julio: { phrase: "en julio", text: "Julio es pleno verano en la Costa de la Luz: mucho sol, ambiente en la costa y demanda alta." },
  agosto: { phrase: "en agosto", text: "Agosto es el mes de mayor afluencia en Conil. Las fechas se reservan con mucha antelación." },
  septiembre: { phrase: "en septiembre", text: "Septiembre sigue dejando buen tiempo y baños en el mar con menos gente que en agosto, y es una época muy buscada por quienes prefieren más tranquilidad." },
  octubre: { phrase: "en octubre", text: "Octubre es una época tranquila para Conil, con temperaturas suaves y playas con mucho espacio." },
  semanasanta: { phrase: "en Semana Santa", text: "Las fechas de Semana Santa cambian cada año y la demanda es alta, por lo que conviene consultar disponibilidad cuanto antes." },
  navidad: { phrase: "en Navidad", text: "Pasar la Navidad o el fin de año en la costa gaditana es una alternativa tranquila. Consulta disponibilidad y precios para esas fechas." },
  otono: { phrase: "en otoño", text: "Conil se disfruta también fuera del verano: paseos por la costa, playas tranquilas y temperaturas suaves." },
  invierno: { phrase: "en invierno", text: "Los inviernos de la costa gaditana son suaves. Es una época tranquila para desconectar, pasear por la playa y disfrutar del pueblo sin multitudes." },
  primavera: { phrase: "en primavera", text: "En primavera Conil se llena de luz y los días ya invitan a la playa, con tranquilidad y buenos precios frente al verano." },
};
const SEASON_TYPES = ["all", "casa", "apartamento", "bungalow"];
// Combinaciones de época + característica (más cercanas a lo que se busca): [época, característica, tipos]
const COMBOS = [];
for (const s of ["verano", "agosto", "septiembre", "semanasanta"]) for (const q of ["piscina", "familias"]) for (const t of ["all", "casa"]) COMBOS.push([s, q, t]);

// Páginas generales con su propio título (sin combinar).
const BASE = [
  { h1: "Dónde alojarse en Conil de la Frontera", type: "all", text: "Conil de la Frontera es un pueblo de la Costa de la Luz (Cádiz) con playas, calas y mucho ambiente. Nuestras viviendas están en la zona de Roche: tranquilas, cerca de las calas y a pocos minutos del pueblo." },
  { h1: "Dónde dormir en Conil de la Frontera", type: "all", text: "Si buscas dónde dormir en Conil, aquí tienes casas, bungalows y un apartamento en la zona de Roche, con reserva directa con el propietario." },
  { h1: "Hospedaje en Conil de la Frontera", type: "all", text: "Alojamientos vacacionales en la zona de Roche, en Conil de la Frontera, con reserva directa." },
  { h1: "Alquiler directo con el propietario en Conil", type: "all", text: "Reserva directa con el propietario, sin comisiones de intermediarios." },
  { h1: "Alquiler de casas en Conil sin comisiones", type: "casa", text: "Reserva directa con el propietario, sin comisiones de intermediarios." },
  { h1: "Casas y apartamentos para vacaciones en Conil", type: "all", text: "Casas, bungalows y un apartamento de alquiler vacacional en la zona de Roche." },
];

function distRange(hs) {
  const n = [];
  for (const v of hs) { const m = /(\d+)\s*min/.exec(norm(v.distancia)); if (m) n.push(+m[1]); }
  if (!n.length) return "";
  const a = Math.min(...n), b = Math.max(...n);
  return a === b ? `${a}` : `${a}-${b}`;
}
const detail = (v) => `${v.nombre} (${v.huespedes} personas, ${v.dormitorios} ${v.dormitorios === 1 ? "dormitorio" : "dormitorios"}${v.precio ? `, desde ${v.precio} € por ${v.unidadPrecio}` : ""})`;

function buildLandings(houses) {
  const tagged = houses.map((v) => ({ v, t: tagsOf(v) }));
  const pick = (type, qKeys) => tagged.filter((x) => (type === "all" || x.t.has(type)) && qKeys.every((k) => x.t.has(k))).map((x) => x.v);
  const out = [], seen = new Set();

  const add = (o) => {
    const hs = o.houses;
    if (!hs.length) return;
    const slug = slugify(o.h1);
    if (!slug || seen.has(slug)) return;
    seen.add(slug);
    const dist = distRange(hs);
    const list = hs.map((v) => v.nombre).join(", ");
    const intro = [o.lead, o.qualText, o.seasonText,
      `Ahora mismo hay ${hs.length} ${hs.length === 1 ? "alojamiento" : "alojamientos"}: ${hs.map(detail).join("; ")}.`].filter(Boolean).join(" ");
    const qa = [[`¿Qué opciones hay: ${o.h1.charAt(0).toLowerCase() + o.h1.slice(1)}?`, `${list}. Todas se reservan directamente con el propietario.`]];
    if (o.qualFaq) qa.push(o.qualFaq);
    if (o.season) qa.push([`¿Cuándo conviene reservar ${o.season.phrase}?`, "Cuanto antes mejor, sobre todo en las fechas de más demanda. Escríbenos por WhatsApp con tus fechas y cuántos sois y te confirmamos disponibilidad y precio."]);
    if (dist) qa.push(["¿A qué distancia está la playa?", `Los alojamientos están en la zona de Roche, a ${dist} minutos en coche de las playas de Conil y Roche, según la vivienda.`]);
    const title = (o.h1.length + BRAND.length <= 65) ? o.h1 + BRAND : o.h1;
    out.push({ slug, h1: o.h1, title, desc: `${o.h1}: ${list}. Reserva directa con el propietario, sin comisiones.`, intro, houses: hs, qa, type: o.type, q: o.q, s: o.s });
  };

  // 1) Páginas generales
  for (const b of BASE) add({ h1: b.h1, lead: b.text, houses: pick(b.type, []), type: b.type });
  // 2) Nombre del tipo (todas sus variantes) sin característica + con cada característica
  for (const [type, H] of Object.entries(HEADS)) {
    H.names.forEach(([name, eco], i) => {
      const base = i === 0 ? "en Conil de la Frontera" : "en Conil de la Frontera";
      add({ h1: `${name} ${base}`, lead: H.text, houses: pick(type, []), type });
      for (const qk of QUAL_ORDER) {
        if (i > 0 && !CORE_QUALS.includes(qk)) continue;
        const Q = QUALS[qk], tag = Q.tag || qk;
        const h1 = Q.economico ? `${name} ${eco} en Conil de la Frontera` : `${name} en Conil ${Q.phrase}`;
        add({ h1, lead: H.text, qualText: Q.text, qualFaq: Q.faq, houses: pick(type, [tag]), type, q: qk });
      }
    });
  }
  // 3) Épocas del año
  for (const type of SEASON_TYPES) {
    const [name] = HEADS[type].names[0];
    for (const [sk, S] of Object.entries(SEASONS)) {
      const hs = pick(type, []);
      let extra = "";
      const pis = hs.filter((v) => tagsOf(v).has("piscina")), cal = hs.filter((v) => tagsOf(v).has("calefaccion")), aa = hs.filter((v) => tagsOf(v).has("aire"));
      if (["verano", "junio", "julio", "agosto", "septiembre"].includes(sk) && pis.length) extra = `${pis.length === hs.length ? "Todos" : `${pis.length} de ${hs.length}`} tienen piscina privada${aa.length ? ` y ${aa.length === hs.length ? "todos" : aa.length} aire acondicionado` : ""}.`;
      if (["otono", "invierno", "primavera", "navidad"].includes(sk) && cal.length) extra = `${cal.length === hs.length ? "Todos" : `${cal.length} de ${hs.length}`} tienen calefacción: ${cal.map((v) => v.nombre).join(", ")}.`;
      add({ h1: `${name} en Conil ${S.phrase}`, lead: HEADS[type].text, seasonText: `${S.text} ${extra}`.trim(), season: S, houses: hs, type, s: sk });
    }
  }
  // 4) Época + característica
  for (const [sk, qk, type] of COMBOS) {
    const S = SEASONS[sk], Q = QUALS[qk], [name] = HEADS[type].names[0];
    add({ h1: `${name} en Conil ${Q.phrase} ${S.phrase}`, lead: HEADS[type].text, qualText: Q.text, seasonText: S.text, qualFaq: Q.faq, season: S, houses: pick(type, [Q.tag || qk]), type, q: qk, s: sk });
  }
  return out;
}

module.exports = { buildLandings, tagsOf };
