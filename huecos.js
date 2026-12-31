/* Aviso "Se ha quedado libre": huecos publicados desde el admin (tabla huecos_libres). */
(function () {
  "use strict";
  var MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  var intentos = 0;
  var t = setInterval(function () {
    if (++intentos > 80) return clearInterval(t);
    if (!window.cvHuecosDatos || !window.HOUSES || !HOUSES.length) return;
    clearInterval(t);
    pintar();
  }, 250);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function txt(d) { return d.getDate() + " de " + MES[d.getMonth()]; }

  function pintar() {
    var header = document.getElementById("siteHeader");
    var hoy = new Date(); hoy.setHours(0,0,0,0);
    var soloId = window.currentHouse ? currentHouse.id : null;
    var tarjetas = window.cvHuecosDatos.map(function (h) {
      var casa = HOUSES.find(function (c) { return c.id === h.vivienda_id; });
      if (!casa || (soloId && casa.id !== soloId)) return "";
      var ini = parseISO(h.fecha_inicio), fin = parseISO(h.fecha_fin);
      var ocupado = (casa.occupied || []).some(function (o) { return h.fecha_inicio < o[1] && h.fecha_fin > o[0]; });
      if (ini < hoy || ocupado) return "";
      var total = 0, falta = false;
      for (var d = new Date(ini); d < fin; d.setDate(d.getDate() + 1)) {
        var r = getNightlyRateForDate(casa, d);
        if (r == null) { falta = true; break; }
        total += applyOfferDiscount(casa, r);
      }
      var pct = h.descuento || 0, final = Math.round(total * (1 - pct / 100));
      var precio = falta ? (pct ? '<b class="hl-p">−' + pct + ' %</b>' : "")
        : (pct ? "<s>" + Math.round(total) + " €</s> " : "") + '<b class="hl-p">' + final + " €</b>" + (pct ? " <b>−" + pct + " %</b>" : "");
      var msg = "Hola, me interesa " + casa.name + " del " + txt(ini) + " al " + txt(fin) + (pct ? " con la oferta del " + pct + " %" : "") + ".";
      return '<article class="hl-c"><strong class="hl-t">🔔 ¡Se ha quedado libre!</strong><span><b>' + esc(casa.name) + "</b><br>Del " + txt(ini) + " al " + txt(fin) + "</span><span>" + precio + "</span>" +
        '<span class="hl-b"><a class="hl-w" target="_blank" rel="noopener" href="https://wa.me/34650283373?text=' + encodeURIComponent(msg) + '">Reservar por WhatsApp</a>' +
        (soloId ? "" : '<a href="/viviendas/' + encodeURIComponent(casa.slug || casa.id) + '/">Ver casa</a>') + "</span></article>";
    }).join("");
    if (!header || !tarjetas) return;
    var st = document.createElement("style");
    st.textContent = ".hl{display:flex;gap:12px;overflow-x:auto;padding:14px 16px;scroll-snap-type:x mandatory;justify-content:safe center}" +
      ".hl-c{flex:0 0 min(340px,100%);scroll-snap-align:start;display:grid;gap:8px;align-content:start;background:#fff;border:2px solid #D6336C;border-radius:18px;padding:16px;color:#16242e;text-align:left}" +
      ".hl-t{color:#0B3D5C;font-size:18px}.hl-p{font-size:22px;color:#D6336C}.hl s{color:#8a949c}" +
      ".hl-b{display:flex;gap:8px;flex-wrap:wrap}.hl-b a{flex:1;text-align:center;border:1.5px solid #0B3D5C;color:#0B3D5C;border-radius:999px;padding:10px 12px;font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap}" +
      ".hl-b a.hl-w{background:#D6336C;border-color:#D6336C;color:#fff}";
    document.head.appendChild(st);
    var box = document.createElement("section");
    box.className = "hl"; box.setAttribute("aria-label", "Huecos libres"); box.innerHTML = tarjetas;
    header.insertAdjacentElement("afterend", box);
    // la cabecera flota sobre la página: dejamos sitio para que no tape el aviso
    if (getComputedStyle(header).position === "fixed") box.style.paddingTop = (header.offsetTop + header.offsetHeight + 12) + "px";
  }
})();
