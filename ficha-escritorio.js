/* Ficha de vivienda en ordenador: fondo blanco, fotos grandes y calendario fijo a la derecha.
   Por debajo de 961 px (móvil y tablet en vertical) la página queda como estaba. */
(function(){
  var wrap = document.querySelector('.detail-page-wrap');
  if(!wrap) return;
  var body = wrap.querySelector('.modal-body');
  var gallery = document.getElementById('gallery');
  var booking = document.getElementById('bookingSection');
  if(!body || !gallery || !booking) return;

  var css = document.createElement('style');
  css.textContent = `@media (min-width:961px){
html,body{overflow-x:clip!important;background:#fff!important}
.detail-page-wrap{max-width:1272px!important;padding:16px 24px 60px!important}
.detail-page-wrap .modal{max-width:none!important;width:100%!important;background:#fff!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;transform:none!important;max-height:none!important}
.detail-page-wrap .modal-body{padding:0!important;overflow:visible!important}
.detail-page-wrap .gallery.mosaic{margin:0 0 34px!important;height:clamp(360px,40vw,600px);border-radius:20px}
.ficha-cols{display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:48px;align-items:start}
.ficha-info{min-width:0}
.ficha-info .modal-head{display:block}
.ficha-info .modal-price-box{display:none!important}
.ficha-lado{position:sticky;top:96px;max-height:calc(100vh - 112px);overflow-y:auto;border:1px solid #e3e3e3;border-radius:18px;padding:18px;box-shadow:0 8px 28px -16px rgba(0,0,0,.25)}
.ficha-lado .booking{margin:0!important;padding:0!important;border:0!important}
.ficha-lado .eyebrow,.ficha-lado .cal-legend{display:none!important}
.ficha-lado .cal-shell{display:block!important}
.ficha-lado .summary-box{margin-top:14px}
}
@media (min-width:961px) and (max-height:820px){
.ficha-lado{padding:12px 16px}
.ficha-lado .booking-sub{display:none}
.ficha-lado .booking h4{margin:0 0 6px}
.ficha-lado .cal-grid{gap:2px}
.ficha-lado .cal-grid>*{aspect-ratio:auto!important;height:30px;min-height:0}
.ficha-lado .summary-box{margin-top:8px;padding:12px 16px}
}`;
  document.head.appendChild(css);

  var cols = document.createElement('div'); cols.className = 'ficha-cols';
  var info = document.createElement('div'); info.className = 'ficha-info';
  var lado = document.createElement('aside'); lado.className = 'ficha-lado';
  var mq = window.matchMedia('(min-width:961px)');
  var marca = document.createComment('calendario');

  function colocar(){
    if(mq.matches && !cols.parentNode){
      booking.parentNode.insertBefore(marca, booking);
      Array.prototype.slice.call(body.children).forEach(function(el){
        if(el !== gallery && el !== booking && el.id !== 'lightbox') info.appendChild(el);
      });
      lado.appendChild(booking);
      cols.appendChild(info); cols.appendChild(lado);
      body.appendChild(cols);
    } else if(!mq.matches && cols.parentNode){
      while(info.firstChild) body.appendChild(info.firstChild);
      marca.parentNode.replaceChild(booking, marca);
      cols.remove();
    }
  }
  colocar();
  mq.addEventListener('change', colocar);
})();
