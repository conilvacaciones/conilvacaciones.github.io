/* Selector de idioma (English / Español). Se muestra solo en las páginas que tienen traducción. */
(function () {
  function targets(pathname) {
    var p = pathname.replace(/index\.html$/, ""), m;
    if (p === "/") return { cur: "es", es: "/", en: "/en/" };
    if (p === "/en/" || p === "/en") return { cur: "en", es: "/", en: "/en/" };
    if ((m = p.match(/^\/viviendas\/([a-z0-9-]+)\/?$/i))) return { cur: "es", es: "/viviendas/" + m[1] + "/", en: "/en/viviendas/" + m[1] + "/" };
    if ((m = p.match(/^\/en\/viviendas\/([a-z0-9-]+)\/?$/i))) return { cur: "en", es: "/viviendas/" + m[1] + "/", en: "/en/viviendas/" + m[1] + "/" };
    return null;
  }
  window.CV_LANG_TARGETS = targets;
  var t = targets(location.pathname);
  if (!t || !document.querySelector) return;

  var FLAG_UK = '<svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true"><clipPath id="cvUkA"><path d="M0,0 v30 h60 v-30 z"/></clipPath><clipPath id="cvUkB"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><g clip-path="url(#cvUkA)"><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#cvUkB)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></g></svg>';
  var FLAG_ES = '<svg viewBox="0 0 750 500" preserveAspectRatio="none" aria-hidden="true"><rect width="750" height="500" fill="#AA151B"/><rect y="125" width="750" height="250" fill="#F1BF00"/></svg>';

  function link(lang, label, flag) {
    var current = t.cur === lang;
    var href = t[lang] + (location.hash || "");
    return '<a href="' + href + '" lang="' + lang + '" hreflang="' + lang + '"' + (current ? ' aria-current="true"' : "") +
      ' aria-label="' + (lang === "en" ? "View this page in English" : "Ver esta página en español") + '">' + flag + "<span>" + label + "</span></a>";
  }

  function mount() {
    if (document.querySelector(".lang-switch")) return;
    var style = document.createElement("style");
    style.textContent =
      ".lang-switch{display:inline-flex;align-items:center;gap:16px;font-size:14px;line-height:1.2}" +
      ".lang-switch a{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--cv-lang-color,inherit);padding:3px 0;border-bottom:2px solid transparent;font-weight:500}" +
      ".lang-switch a:hover{border-bottom-color:currentColor}" +
      '.lang-switch a[aria-current="true"]{border-bottom-color:currentColor;font-weight:700}' +
      ".lang-switch svg{width:24px;height:16px;border-radius:2px;box-shadow:0 0 0 .5px rgba(0,0,0,.3);flex:none;display:block}" +
      ".lang-switch--float{position:fixed;top:10px;right:10px;z-index:9999;background:rgba(255,255,255,.92);padding:6px 10px;border-radius:999px;box-shadow:0 2px 10px rgba(0,0,0,.18);color:#102a43}" +
      "@media (max-width:820px){.lang-switch{gap:10px}.lang-switch a span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}";
    document.head.appendChild(style);
    var box = document.createElement("div");
    box.className = "lang-switch";
    box.setAttribute("role", "navigation");
    box.setAttribute("aria-label", t.cur === "en" ? "Language" : "Idioma");
    box.innerHTML = link("en", "English", FLAG_UK) + link("es", "Español", FLAG_ES);
    var actions = document.querySelector(".header-actions");
    if (actions) {
      actions.insertBefore(box, actions.firstChild);
      var ref = document.querySelector(".main-nav a");
      if (ref) box.style.setProperty("--cv-lang-color", getComputedStyle(ref).color);
    } else {
      box.className += " lang-switch--float";
      document.body.appendChild(box);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
