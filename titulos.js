/* Pone en verde (cursiva) la última palabra de los titulares que aún no tienen resalte, como en la portada. */
(function(){
  var SEL = ".section-head h1,.section-head h2,.blog-houses-title,.pg .sh h2,.casas-h1";
  function esc(s){ return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  function apply(){
    document.querySelectorAll(SEL).forEach(function(h){
      if(h.querySelector("em") || h.children.length) return;
      var txt = h.textContent.replace(/\s+/g," ").trim();
      if(!txt) return;
      var m = txt.match(/^(.*?)(\S+?)([?!.:,;…]*)$/);
      if(!m) return;
      h.innerHTML = esc(m[1]) + "<em>" + esc(m[2]) + "</em>" + esc(m[3]);
    });
  }
  var t;
  function later(){ clearTimeout(t); t = setTimeout(apply, 60); }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
  if(window.MutationObserver) new MutationObserver(later).observe(document.documentElement, {childList:true, subtree:true});
})();
