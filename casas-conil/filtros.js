/*
 * Buscador de /casas-conil/: casas disponibles por fechas y personas, número de resultados
 * y panel "Filtros" para seguir afinando. Usa /casas-conil/filtros.json (scripts/casas-filtros.js).
 */
(function () {
  "use strict";
  var URL_DB = "https://bjuxswhdktkvlrnuejuz.supabase.co";
  var KEY = "sb_publishable_Z_Mlw0dn2p9uOOpQn4QL4w_wx74m27G";
  var form = document.getElementById("cvSearch"), grid = document.querySelector(".houses-grid");
  if (!form || !grid) return;

  var cards = [].slice.call(grid.querySelectorAll(".house-card"));
  var params = new URLSearchParams(location.search);
  var fe = form.querySelector('[name="e"]'), fs = form.querySelector('[name="s"]'), fp = form.querySelector('[name="p"]');
  var entrada = params.get("entrada") || "", salida = params.get("salida") || "";
  var personas = parseInt(params.get("personas"), 10) || 0;
  var sel = (params.get("f") || "").split(",").filter(Boolean);
  var data = { filters: [], houses: [] }, keysOf = {}, capacity = {}, busy = {};
  var checked = false; // true cuando se ha comprobado la disponibilidad de las fechas
  var panel = null;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function fmt(s) { var p = s.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function validDates(a, b) { return /^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b) && b > a; }

  var style = el("style");
  style.textContent =
    "@media (hover:hover){.house-card .house-photo img{transition:transform .8s cubic-bezier(.2,.7,.2,1),filter .5s ease}.house-card .house-photo::after{content:'';position:absolute;top:0;bottom:0;left:-75%;width:45%;z-index:2;pointer-events:none;opacity:0;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)}.house-card:hover .house-photo img{transform:scale(1.12) rotate(1deg);filter:saturate(1.2) brightness(1.06)}.house-card:hover .house-photo::after{left:135%;opacity:1;transition:left .9s ease}}@media (prefers-reduced-motion:reduce){.house-card .house-photo img,.house-card .house-photo::after{transition:none!important}.house-card:hover .house-photo img{transform:none}.house-card .house-photo::after{display:none}}" +
    "#openFiltros,.flt-applied{display:none!important}" +
    ".res-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 0;scroll-margin-top:90px}" +
    ".res-n{font:800 22px Archivo,system-ui,sans-serif;color:#0B3D5C;margin:0}.res-d{width:100%;margin:0;color:#5b6a74;font-size:14.5px}" +
    ".res-btn{border:1.5px solid #0B3D5C;background:#fff;color:#0B3D5C;border-radius:999px;padding:11px 22px;font:700 15px var(--ff-body,system-ui,sans-serif);cursor:pointer}" +
    ".res-empty{margin:18px 0;padding:18px;background:#f4f6f3;border-radius:14px;color:#0B3D5C}" +
    ".res-free{display:inline-block;margin-top:10px;align-self:flex-start;background:#E4F1EE;color:#177268;border-radius:999px;padding:4px 10px;font-weight:700;font-size:13px}" +
    ".flt-bd{position:fixed;inset:0;background:rgba(8,42,64,.55);z-index:9998;display:flex;align-items:flex-end;justify-content:center}" +
    ".flt-box{background:#fff;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:22px;color:#0B3D5C}" +
    "@media(min-width:700px){.flt-bd{align-items:center}.flt-box{border-radius:22px}}" +
    ".flt-h{display:flex;justify-content:space-between;align-items:center}.flt-h h2{margin:0;font-size:24px}" +
    ".flt-x{background:none;border:0;font-size:28px;cursor:pointer;color:#5b6b78}" +
    ".flt-box b{display:block;margin:16px 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#177268}" +
    ".flt-c{display:flex;flex-wrap:wrap;gap:8px}.flt-chip{border:1.5px solid #e4e1d6;background:#faf9f4;border-radius:999px;padding:9px 14px;font:600 14px system-ui,sans-serif;cursor:pointer;color:#243746}" +
    ".flt-chip[aria-pressed=true]{background:#0B3D5C;border-color:#0B3D5C;color:#fff}" +
    ".flt-f{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:22px;border-top:1px solid #eee;padding-top:14px}" +
    ".flt-clear{background:none;border:0;text-decoration:underline;cursor:pointer;color:#44566a;font-size:14px}" +
    ".flt-go{background:#D6336C;color:#fff;border:0;border-radius:999px;padding:12px 22px;font:700 15px system-ui,sans-serif;cursor:pointer}";
  document.head.appendChild(style);

  var btnOld = document.getElementById("openFiltros");
  if (btnOld) btnOld.remove();

  // Barra de resultados, encima de las casas
  var bar = el("div", "res-bar"), count = el("p", "res-n", "Buscando casas…"), open = el("button", "res-btn", "Filtros"), desc = el("p", "res-d");
  count.setAttribute("aria-live", "polite"); open.type = "button";
  bar.appendChild(count); bar.appendChild(open); bar.appendChild(desc);
  var empty = el("div", "res-empty"); empty.hidden = true;
  grid.parentNode.insertBefore(bar, grid); grid.parentNode.insertBefore(empty, grid);

  // El buscador siempre lleva al listado con todas las casas
  form.onsubmit = function () {
    var a = fe.value, b = fs.value;
    if ((a || b) && !validDates(a, b)) { alert("Elige la fecha de entrada y una fecha de salida posterior."); return false; }
    var q = new URLSearchParams();
    if (a) { q.set("entrada", a); q.set("salida", b); }
    q.set("personas", fp.value || "2");
    if (sel.length) q.set("f", sel.join(","));
    location.href = "/casas-conil/?" + q.toString();
    return false;
  };

  if (personas) {
    if (![].some.call(fp.options, function (o) { return o.value === String(personas); })) fp.appendChild(new Option(personas, personas));
    fp.value = String(personas);
  }
  if (validDates(entrada, salida)) { fe.value = entrada; fs.value = salida; }

  // Casas que cumplen fechas y personas (antes de los filtros)
  function base() {
    return cards.filter(function (c) {
      var id = c.getAttribute("data-id");
      return !(personas && capacity[id] < personas) && !busy[id];
    });
  }
  function withKeys(list, keys) {
    return list.filter(function (c) {
      var k = keysOf[c.getAttribute("data-id")] || [];
      return keys.every(function (x) { return k.indexOf(x) !== -1; });
    });
  }
  function label(n) { return checked ? plural(n, "casa disponible", "casas disponibles") : plural(n, "casa", "casas"); }

  function render() {
    var shown = withKeys(base(), sel);
    cards.forEach(function (c) {
      var ok = shown.indexOf(c) !== -1, id = c.getAttribute("data-id"), tag = c.querySelector(".res-free");
      c.style.display = ok ? "" : "none";
      c.style.order = personas ? (capacity[id] || 0) - personas : "";
      if (checked && !tag) c.querySelector(".house-body").insertBefore(el("span", "res-free", "Libre en tus fechas"), c.querySelector(".house-foot"));
    });
    count.textContent = label(shown.length);
    open.textContent = sel.length ? "Filtros (" + sel.length + ")" : "Filtros";
    var parts = [];
    if (checked) parts.push("Del " + fmt(entrada) + " al " + fmt(salida));
    if (personas) parts.push(plural(personas, "persona", "personas"));
    data.filters.forEach(function (f) { if (sel.indexOf(f.key) !== -1) parts.push(f.label); });
    desc.textContent = parts.join(" · ");
    empty.hidden = shown.length > 0;
    if (!shown.length) empty.textContent = sel.length && base().length
      ? "Ninguna casa cumple todos los filtros. Quita alguno."
      : "No hay casas libres para esa búsqueda. Prueba con otras fechas.";
    if (!shown.length && checked && !base().length) alertForm();
  }

  // "Avísame si se libera", igual que en la portada
  function alertForm() {
    var slot = el("div"); empty.appendChild(slot);
    function mount() {
      if (!window.cvAlerta || !window.supabase || !slot.isConnected) return;
      window.cvAlerta.montar(slot, { sb: window.supabase.createClient(URL_DB, KEY), viviendaId: null, nombreCasa: "",
        getFechas: function () { return { entrada: entrada, salida: salida, personas: personas || 2 }; } });
    }
    if (window.cvAlerta) return mount();
    var s = el("script"); s.src = "/alerta-disponibilidad.js?v=2"; s.onload = mount; document.head.appendChild(s);
  }

  function save() {
    var q = new URLSearchParams(location.search);
    if (sel.length) q.set("f", sel.join(",")); else q.delete("f");
    var s = q.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : ""));
  }

  function openPanel() {
    var pick = sel.slice(), pool = base(), last = document.activeElement;
    panel = el("div", "flt-bd");
    var box = el("div", "flt-box"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Filtros");
    var head = el("div", "flt-h"), x = el("button", "flt-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Cerrar");
    head.appendChild(el("h2", "", "Filtros")); head.appendChild(x); box.appendChild(head);
    var chips = [], go = el("button", "flt-go");
    [["dormitorios", "Dormitorios"], ["equip", "Equipamiento"]].forEach(function (g) {
      var items = data.filters.filter(function (f) { return f.group === g[0] && (withKeys(pool, [f.key]).length || pick.indexOf(f.key) !== -1); });
      if (!items.length) return;
      box.appendChild(el("b", "", g[1]));
      var wrap = el("div", "flt-c"); box.appendChild(wrap);
      items.forEach(function (f) {
        var c = el("button", "flt-chip"); c.type = "button"; wrap.appendChild(c); chips.push({ b: c, f: f });
        c.onclick = function () {
          var i = pick.indexOf(f.key);
          if (i !== -1) pick.splice(i, 1);
          else {
            if (f.group === "dormitorios") pick = pick.filter(function (k) { return !/^d\d/.test(k); });
            pick.push(f.key);
          }
          refresh();
        };
      });
    });
    function refresh() {
      chips.forEach(function (c) {
        var others = pick.filter(function (k) { return k !== c.f.key && !(c.f.group === "dormitorios" && /^d\d/.test(k)); });
        c.b.textContent = c.f.label + " (" + withKeys(pool, others.concat(c.f.key)).length + ")";
        c.b.setAttribute("aria-pressed", pick.indexOf(c.f.key) !== -1);
      });
      var n = withKeys(pool, pick).length;
      go.textContent = n ? "Ver " + plural(n, "casa", "casas") : "Ninguna casa";
    }
    var foot = el("div", "flt-f"), clear = el("button", "flt-clear", "Quitar filtros");
    clear.type = go.type = "button";
    foot.appendChild(clear); foot.appendChild(go); box.appendChild(foot);
    panel.appendChild(box); document.body.appendChild(panel);
    function close() { panel.remove(); panel = null; document.removeEventListener("keydown", esc); if (last) last.focus(); }
    function esc(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", esc);
    panel.onclick = function (e) { if (e.target === panel) close(); };
    x.onclick = close;
    clear.onclick = function () { pick = []; refresh(); };
    go.onclick = function () { sel = pick; save(); close(); render(); };
    refresh(); x.focus();
  }
  open.onclick = openPanel;
  open.disabled = true;

  function get(url, headers) {
    return fetch(url, { headers: headers || {}, cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  var auth = { apikey: KEY, Authorization: "Bearer " + KEY };

  get("/casas-conil/filtros.json").then(function (d) {
    data = d;
    d.houses.forEach(function (h) { keysOf[h.id] = h.keys; });
    sel = sel.filter(function (k) { return d.filters.some(function (f) { return f.key === k && f.group !== "personas"; }); });
    var jobs = [];
    if (personas) jobs.push(get(URL_DB + "/rest/v1/viviendas?select=id,huespedes&activo=eq.true", auth).then(function (rows) {
      rows.forEach(function (r) { capacity[r.id] = r.huespedes; });
    }));
    if (validDates(entrada, salida)) jobs.push(get(URL_DB + "/rest/v1/reservas?select=vivienda_id,fecha_inicio,fecha_fin", auth).then(function (rows) {
      // El día de salida de una reserva queda libre para entrar
      rows.forEach(function (r) { if (entrada < r.fecha_fin && salida > r.fecha_inicio) busy[r.vivienda_id] = true; });
      checked = true;
    }));
    return Promise.all(jobs);
  }).then(function () {
    open.disabled = false;
    render();
    if (personas || entrada) {
      var m = el("meta"); m.name = "robots"; m.content = "noindex,follow"; document.head.appendChild(m);
      bar.scrollIntoView({ block: "start" });
    }
  }).catch(function () {
    busy = {}; capacity = {}; checked = false;
    count.textContent = "No hemos podido comprobar la disponibilidad";
    desc.textContent = "Recarga la página o escríbenos por WhatsApp.";
    open.hidden = true;
  });
})();
