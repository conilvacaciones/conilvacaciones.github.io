/*
 * Calendario de fechas de entrada/salida para todos los buscadores de la web (portada, fichas,
 * /casas-conil/ y avisos de disponibilidad). Detecta solo cada pareja de campos <input type="date">.
 * Al elegir la entrada: la salida solo permite fechas posteriores, su calendario se abre en el mes
 * de entrada y el día de entrada aparece marcado. El valor sigue guardándose en el <input> original
 * (formato AAAA-MM-DD), así que el resto del código de la web no cambia.
 */
(function () {
  "use strict";
  if (window.__cvFechas) return;
  window.__cvFechas = true;
  var en = (document.documentElement.lang || "").slice(0, 2) === "en" || location.pathname.indexOf("/en/") === 0;
  var BASE = "/vendor/flatpickr/";
  var T = en ? { cap: "Check-in", inPh: "Check-in", outPh: "Check-out" } : { cap: "Entrada", inPh: "dd/mm/aaaa", outPh: "dd/mm/aaaa" };

  function addCss(href) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
  function addJs(src, cb) { var s = document.createElement("script"); s.src = src; s.onload = cb; s.onerror = function () {}; document.head.appendChild(s); }
  var day = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  var same = function (a, b) { return a && b && a.getTime() === b.getTime(); };
  var plus1 = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var fmt = function (d) { return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear(); };

  var valDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");

  // Para que "input.value = ..." desde el código de la web también actualice el calendario.
  function hookValue(inp, after) {
    var busy = false;
    Object.defineProperty(inp, "value", {
      configurable: true,
      get: function () { return valDesc.get.call(inp); },
      set: function (v) {
        valDesc.set.call(inp, v);
        var fp = inp._flatpickr;
        if (fp && !busy) { busy = true; try { v ? fp.setDate(v, false) : fp.clear(false); } finally { busy = false; } }
        if (after) after();
      }
    });
  }

  function setup(inEl, outEl) {
    var fpIn, fpOut;
    var entry = function () { return fpIn && fpIn.selectedDates[0] ? day(fpIn.selectedDates[0]) : null; };
    var exit = function () { return fpOut && fpOut.selectedDates[0] ? day(fpOut.selectedDates[0]) : null; };
    var loc = (window.flatpickr.l10ns && !en && window.flatpickr.l10ns.es) || "default";
    var common = { dateFormat: "Y-m-d", altInput: true, altFormat: "d/m/Y", altInputClass: "cv-fecha", disableMobile: true, allowInput: false, locale: loc, minDate: "today" };

    function applyEntry() {
      var e = entry();
      fpOut.set("minDate", e ? plus1(e) : "today");
      var x = exit();
      if (e && x && x <= e) fpOut.clear(false);
      if (e) fpOut.jumpToDate(e, true);
      fpOut.redraw();
    }
    function caption() {
      var cal = fpOut.calendarContainer, e = entry(), cap = cal.querySelector(".cv-cap");
      if (!cap) { cap = document.createElement("div"); cap.className = "cv-cap"; cal.insertBefore(cap, cal.firstChild); }
      cap.style.display = e ? "" : "none";
      if (e) cap.innerHTML = "<i></i>" + T.cap + ": " + fmt(e);
    }

    fpIn = window.flatpickr(inEl, Object.assign({}, common, {
      onChange: function () { applyEntry(); },
      onClose: function () { /* la salida se abre cuando el usuario pulse en ella */ }
    }));
    fpOut = window.flatpickr(outEl, Object.assign({}, common, {
      onOpen: function () {
        var e = entry();
        if (e && !exit()) fpOut.jumpToDate(e, true);   // sin salida elegida: abrir en el mes de la entrada
        caption(); fpOut.redraw();
      },
      onChange: function () { fpOut.redraw(); },
      onDayCreate: function (dObj, dStr, fp, dayElem) {
        var e = entry(), x = exit(), d = day(dayElem.dateObj);
        if (e && same(d, e)) { dayElem.classList.add("cv-entry"); dayElem.title = T.cap; }
        else if (e && x && d > e && d < x) dayElem.classList.add("cv-range");
      }
    }));
    if (fpIn.altInput) fpIn.altInput.placeholder = T.inPh;
    if (fpOut.altInput) fpOut.altInput.placeholder = T.outPh;
    hookValue(inEl, applyEntry);
    hookValue(outEl, function () { fpOut.redraw(); });
    if (entry()) applyEntry();
  }

  function scan() {
    if (!window.flatpickr) return;
    var all = [].slice.call(document.querySelectorAll('input[type="date"]:not([data-cv])'));
    all.forEach(function (inp) {
      if (inp.getAttribute("data-cv")) return;
      var box = inp.parentElement;
      while (box && box.querySelectorAll('input[type="date"]').length < 2) box = box.parentElement;
      if (!box) return;
      var pair = box.querySelectorAll('input[type="date"]');
      if (pair.length !== 2) return;
      if (pair[0].getAttribute("data-cv") || pair[1].getAttribute("data-cv")) return;
      pair[0].setAttribute("data-cv", "1"); pair[1].setAttribute("data-cv", "1");
      try { setup(pair[0], pair[1]); } catch (err) { pair[0].removeAttribute("data-cv"); pair[1].removeAttribute("data-cv"); }
    });
  }

  function boot() {
    addCss(BASE + "flatpickr.min.css"); addCss("/fechas-picker.css?v=1");
    addJs(BASE + "flatpickr.min.js", function () {
      var go = function () {
        scan();
        // Formularios que se crean después (p. ej. el aviso de disponibilidad)
        if (window.MutationObserver) new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
      };
      if (!en) addJs(BASE + "es.js", go); else go();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
