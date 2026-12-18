/* Estadísticas anónimas: visitas a páginas y clics en botones. No guarda IP, nombre ni identificadores del visitante.
 * Guarda en Supabase (tabla "eventos") solo: tipo de evento, página, vivienda, origen (dominio de referencia) y móvil/ordenador. */
(function () {
  "use strict";
  var ENDPOINT = "https://bjuxswhdktkvlrnuejuz.supabase.co/rest/v1/eventos";
  var KEY = "sb_publishable_Z_Mlw0dn2p9uOOpQn4QL4w_wx74m27G";
  var UA = navigator.userAgent || "";
  var estado = { vivienda: null };

  /* No contar robots ni las visitas del propietario (si ha iniciado sesión en el admin en este navegador) */
  if (navigator.webdriver || /bot|crawl|spider|slurp|bingpreview|headless|lighthouse|facebookexternalhit|preview|pingdom|monitor|python|curl|wget/i.test(UA)) return;
  try { for (var i = 0; i < localStorage.length; i++) { if (/^sb-.*-auth-token$/.test(localStorage.key(i))) return; } } catch (e) {}

  var dispositivo = /Mobi|Android|iPhone|iPad/i.test(UA) ? "movil" : "ordenador";
  var origen = "";
  try {
    if (document.referrer) {
      var h = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (h && h !== location.hostname) origen = h;
    }
  } catch (e) {}

  function pagina() { return (location.pathname || "/").replace(/index\.html$/, "").slice(0, 300) || "/"; }
  function corto(s, n) { return String(s || "").replace(/\s+/g, " ").trim().slice(0, n); }

  function enviar(tipo, extra) {
    extra = extra || {};
    var fila = {
      tipo: tipo,
      pagina: pagina(),
      vivienda_id: corto(extra.vivienda_id || estado.vivienda, 80) || null,
      destino: corto(extra.destino, 80) || null,
      origen: extra.origen ? corto(extra.origen, 80) : null,
      dispositivo: dispositivo
    };
    try {
      fetch(ENDPOINT, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", "apikey": KEY, "Authorization": "Bearer " + KEY, "Prefer": "return=minimal" },
        body: JSON.stringify(fila)
      }).catch(function () {});
    } catch (e) {}
  }

  /* Una visita por página y pestaña cada 30 minutos (las recargas no cuentan) */
  function visita(viviendaId) {
    if (viviendaId) estado.vivienda = String(viviendaId);
    var k = "cvs:" + pagina() + ":" + (estado.vivienda || "");
    try {
      var t = parseInt(sessionStorage.getItem(k) || "0", 10);
      if (t && Date.now() - t < 30 * 60 * 1000) return;
      sessionStorage.setItem(k, String(Date.now()));
    } catch (e) {}
    enviar("visita", { origen: origen });
  }

  function etiqueta(el) {
    return el.getAttribute("data-stat-d") || el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent;
  }

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-stat],a[href]") : null;
    if (!el) return;
    var stat = el.getAttribute("data-stat");
    if (stat) { enviar(stat, { destino: etiqueta(el) }); return; }
    var href = el.getAttribute("href") || "";
    var m;
    if (/wa\.me|whatsapp\.com/i.test(href)) enviar("clic_whatsapp", { destino: etiqueta(el) });
    else if (/^mailto:|mail\.google\.com|outlook\.(live|office)\.com/i.test(href)) enviar("clic_email", { destino: etiqueta(el) });
    else if (/^tel:/i.test(href)) enviar("clic_telefono", { destino: etiqueta(el) });
    else if ((m = href.match(/\/viviendas\/([a-z0-9-]+)\/?(?:[?#].*)?$/i) || href.match(/vivienda\.html\?id=([^&#]+)/i))) {
      if (m[1] !== estado.vivienda) enviar("clic_ficha", { vivienda_id: decodeURIComponent(m[1]), destino: etiqueta(el) });
    }
  }, true);

  window.cvStats = { visita: visita, evento: enviar };

  /* Las fichas de vivienda llaman a cvStats.visita(id) cuando ya conocen la vivienda */
  if (!window.CV_STATS_MANUAL) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { visita(); });
    else visita();
  }
})();
