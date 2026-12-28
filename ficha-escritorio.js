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
  css.textContent = `.detail-page-wrap .summary-box{background:#EAF5F0!important;color:#0B3D5C!important;border:1px solid #CFE7DC;height:auto}
.detail-page-wrap .summary-box h5{color:#0B3D5C}
.detail-page-wrap .summary-placeholder{color:#0B3D5C}
.detail-page-wrap .summary-row{border-bottom-color:#BFDCCF}
.detail-page-wrap .summary-total b{color:#177268}
.detail-page-wrap .summary-total s,.detail-page-wrap #summaryDates p[style*="font-size:11px"]{color:#56666f!important}
.detail-page-wrap .summary-warning{background:#FFF3DC;border-color:#E7B15C;color:#7A4E00}
.detail-page-wrap .booking-note{color:#56666f}
.detail-page-wrap #mailBtn{background:#fff;color:#0B3D5C!important;border:1.5px solid #0B3D5C!important}
@media (min-width:961px){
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

/* Servicios con iconos de línea (iconos Lucide, licencia ISC) */
(function(){
  var lista = document.getElementById('modalAmenities');
  if(!lista) return;
  var P = {"sprout": "<path d=\"M7 20h10\" /> <path d=\"M10 20c5.5-2.5.8-6.4 3-10\" /> <path d=\"M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z\" /> <path d=\"M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z\" />", "check": "<path d=\"M20 6 9 17l-5-5\" />", "microwave": "<rect width=\"20\" height=\"15\" x=\"2\" y=\"4\" rx=\"2\" /> <rect width=\"8\" height=\"7\" x=\"6\" y=\"8\" rx=\"1\" /> <path d=\"M18 8v7\" /> <path d=\"M6 19v2\" /> <path d=\"M18 19v2\" />", "sandwich": "<path d=\"m2.37 11.223 8.372-6.777a2 2 0 0 1 2.516 0l8.371 6.777\" /> <path d=\"M21 15a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-5.25\" /> <path d=\"M3 15a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h9\" /> <path d=\"m6.67 15 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2\" /> <rect width=\"20\" height=\"4\" x=\"2\" y=\"11\" rx=\"1\" />", "umbrella": "<path d=\"M22 12a10.06 10.06 1 0 0-20 0Z\" /> <path d=\"M12 12v8a2 2 0 0 0 4 0\" /> <path d=\"M12 2v1\" />", "wifi": "<path d=\"M12 20h.01\" /> <path d=\"M2 8.82a15 15 0 0 1 20 0\" /> <path d=\"M5 12.859a10 10 0 0 1 14 0\" /> <path d=\"M8.5 16.429a5 5 0 0 1 7 0\" />", "flame-kindling": "<path d=\"M12 2c1 3 2.5 3.5 3.5 4.5A5 5 0 0 1 17 10a5 5 0 1 1-10 0c0-.3 0-.6.1-.9a2 2 0 1 0 3.3-2C8 4.5 11 2 12 2Z\" /> <path d=\"m5 22 14-4\" /> <path d=\"m5 18 14 4\" />", "cctv": "<path d=\"M16.75 12h3.632a1 1 0 0 1 .894 1.447l-2.034 4.069a1 1 0 0 1-1.708.134l-2.124-2.97\" /> <path d=\"M17.106 9.053a1 1 0 0 1 .447 1.341l-3.106 6.211a1 1 0 0 1-1.342.447L3.61 12.3a2.92 2.92 0 0 1-1.3-3.91L3.69 5.6a2.92 2.92 0 0 1 3.92-1.3z\" /> <path d=\"M2 19h3.76a2 2 0 0 0 1.8-1.1L9 15\" /> <path d=\"M2 21v-4\" /> <path d=\"M7 9h.01\" />", "fire-extinguisher": "<path d=\"M15 6.5V3a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3.5\" /> <path d=\"M9 18h8\" /> <path d=\"M18 3h-3\" /> <path d=\"M11 3a6 6 0 0 0-6 6v11\" /> <path d=\"M5 13h4\" /> <path d=\"M17 10a4 4 0 0 0-8 0v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2Z\" />", "sofa": "<path d=\"M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3\" /> <path d=\"M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /> <path d=\"M4 18v2\" /> <path d=\"M20 18v2\" /> <path d=\"M12 4v9\" />", "shower-head": "<path d=\"m4 4 2.5 2.5\" /> <path d=\"M13.5 6.5a4.95 4.95 0 0 0-7 7\" /> <path d=\"M15 5 5 15\" /> <path d=\"M14 17v.01\" /> <path d=\"M10 16v.01\" /> <path d=\"M13 13v.01\" /> <path d=\"M16 10v.01\" /> <path d=\"M11 20v.01\" /> <path d=\"M17 14v.01\" /> <path d=\"M20 11v.01\" />", "arrow-up-down": "<path d=\"m21 16-4 4-4-4\" /> <path d=\"M17 20V4\" /> <path d=\"m3 8 4-4 4 4\" /> <path d=\"M7 4v16\" />", "coffee": "<path d=\"M10 2v2\" /> <path d=\"M14 2v2\" /> <path d=\"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1\" /> <path d=\"M6 2v2\" />", "flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\" />", "bed": "<path d=\"M2 4v16\" /> <path d=\"M2 8h18a2 2 0 0 1 2 2v10\" /> <path d=\"M2 17h20\" /> <path d=\"M6 8v9\" />", "trees": "<path d=\"M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z\" /> <path d=\"M7 16v6\" /> <path d=\"M13 19v3\" /> <path d=\"M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5\" />", "droplet": "<path d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z\" />", "waves": "<path d=\"M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\" /> <path d=\"M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\" /> <path d=\"M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\" />", "refrigerator": "<path d=\"M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6Z\" /> <path d=\"M5 10h14\" /> <path d=\"M15 7v6\" />", "scroll": "<path d=\"M19 17V5a2 2 0 0 0-2-2H4\" /> <path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\" />", "thermometer": "<path d=\"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z\" />", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />", "accessibility": "<circle cx=\"16\" cy=\"4\" r=\"1\" /> <path d=\"m18 19 1-7-6 1\" /> <path d=\"m5 8 3-3 5.5 3-2.36 3.5\" /> <path d=\"M4.24 14.5a5 5 0 0 0 6.88 6\" /> <path d=\"M13.76 17.5a5 5 0 0 0-6.88-6\" />", "utensils-crossed": "<path d=\"m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8\" /> <path d=\"M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7\" /> <path d=\"m2.1 21.8 6.4-6.3\" /> <path d=\"m19 5-7 7\" />", "bed-double": "<path d=\"M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8\" /> <path d=\"M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4\" /> <path d=\"M12 4v6\" /> <path d=\"M2 18h20\" />", "bath": "<path d=\"M10 4 8 6\" /> <path d=\"M17 19v2\" /> <path d=\"M2 12h20\" /> <path d=\"M7 19v2\" /> <path d=\"M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5\" />", "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />", "car": "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /> <circle cx=\"7\" cy=\"17\" r=\"2\" /> <path d=\"M9 17h6\" /> <circle cx=\"17\" cy=\"17\" r=\"2\" />", "bug": "<path d=\"m8 2 1.88 1.88\" /> <path d=\"M14.12 3.88 16 2\" /> <path d=\"M9 7.13v-1a3.003 3.003 0 1 1 6 0v1\" /> <path d=\"M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6\" /> <path d=\"M12 20v-9\" /> <path d=\"M6.53 9C4.6 8.8 3 7.1 3 5\" /> <path d=\"M6 13H2\" /> <path d=\"M3 21c0-2.1 1.7-3.9 3.8-4\" /> <path d=\"M20.97 5c0 2.1-1.6 3.8-3.5 4\" /> <path d=\"M22 13h-4\" /> <path d=\"M17.2 17c2.1.1 3.8 1.9 3.8 4\" />", "cooking-pot": "<path d=\"M2 12h20\" /> <path d=\"M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8\" /> <path d=\"m4 8 16-4\" /> <path d=\"m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8\" />", "spray-can": "<path d=\"M3 3h.01\" /> <path d=\"M7 5h.01\" /> <path d=\"M11 7h.01\" /> <path d=\"M3 7h.01\" /> <path d=\"M7 9h.01\" /> <path d=\"M3 11h.01\" /> <rect width=\"4\" height=\"4\" x=\"15\" y=\"5\" /> <path d=\"m19 9 2 2v10c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V11l2-2\" /> <path d=\"m13 14 8-2\" /> <path d=\"m13 19 8-2\" />", "layers": "<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\" /> <path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\" /> <path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\" />", "monitor": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\" /> <line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\" /> <line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\" />", "wine": "<path d=\"M8 22h8\" /> <path d=\"M7 10h10\" /> <path d=\"M12 15v7\" /> <path d=\"M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z\" />", "briefcase-medical": "<path d=\"M12 11v4\" /> <path d=\"M14 13h-4\" /> <path d=\"M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2\" /> <path d=\"M18 6v14\" /> <path d=\"M6 6v14\" /> <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />", "wind": "<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\" /> <path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\" /> <path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\" />", "fan": "<path d=\"M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z\" /> <path d=\"M12 12v.01\" />", "snowflake": "<line x1=\"2\" x2=\"22\" y1=\"12\" y2=\"12\" /> <line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"22\" /> <path d=\"m20 16-4-4 4-4\" /> <path d=\"m4 8 4 4-4 4\" /> <path d=\"m16 4-4 4-4-4\" /> <path d=\"m8 20 4-4 4 4\" />", "cup-soda": "<path d=\"m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8\" /> <path d=\"M5 8h14\" /> <path d=\"M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0\" /> <path d=\"m12 8 1-6h2\" />", "washing-machine": "<path d=\"M3 6h3\" /> <path d=\"M17 6h.01\" /> <rect width=\"18\" height=\"20\" x=\"3\" y=\"2\" rx=\"2\" /> <circle cx=\"12\" cy=\"13\" r=\"5\" /> <path d=\"M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5\" />", "shirt": "<path d=\"M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z\" />", "glass-water": "<path d=\"M5.116 4.104A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .994 1.105L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.79z\" /> <path d=\"M6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0\" />", "toilet": "<path d=\"M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.598a.5.5 0 0 0-.424.765l1.544 2.47a.5.5 0 0 1-.424.765H5.402a.5.5 0 0 1-.424-.765L7 18\" /> <path d=\"M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8\" />", "utensils": "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" /> <path d=\"M7 2v20\" /> <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7\" />", "volume-x": "<path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" /> <line x1=\"22\" x2=\"16\" y1=\"9\" y2=\"15\" /> <line x1=\"16\" x2=\"22\" y1=\"9\" y2=\"15\" />", "tv": "<rect width=\"20\" height=\"15\" x=\"2\" y=\"7\" rx=\"2\" ry=\"2\" /> <polyline points=\"17 2 12 7 7 2\" />", "paw-print": "<circle cx=\"11\" cy=\"4\" r=\"2\" /> <circle cx=\"18\" cy=\"8\" r=\"2\" /> <circle cx=\"20\" cy=\"16\" r=\"2\" /> <path d=\"M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z\" />", "blinds": "<path d=\"M3 3h18\" /> <path d=\"M20 7H8\" /> <path d=\"M20 11H8\" /> <path d=\"M10 19h10\" /> <path d=\"M8 15h12\" /> <path d=\"M4 3v14\" /> <circle cx=\"4\" cy=\"19\" r=\"2\" />", "alarm-smoke": "<path d=\"M11 21c0-2.5 2-2.5 2-5\" /> <path d=\"M16 21c0-2.5 2-2.5 2-5\" /> <path d=\"m19 8-.8 3a1.25 1.25 0 0 1-1.2 1H7a1.25 1.25 0 0 1-1.2-1L5 8\" /> <path d=\"M21 3a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z\" /> <path d=\"M6 21c0-2.5 2-2.5 2-5\" />", "door-closed": "<path d=\"M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14\" /> <path d=\"M2 20h20\" /> <path d=\"M14 12v.01\" />", "piscina": "<path d=\"M8 15V5a2.5 2.5 0 0 1 5 0\"/><path d=\"M16 15V5a2.5 2.5 0 0 1 5 0\"/><path d=\"M8 7h8M8 11h8\"/><path d=\"M2 18c1.7-1.5 3.3-1.5 5 0s3.3 1.5 5 0 3.3-1.5 5 0 3.3 1.5 5 0\"/><path d=\"M2 22c1.7-1.5 3.3-1.5 5 0s3.3 1.5 5 0 3.3-1.5 5 0 3.3 1.5 5 0\"/>", "lavavajillas": "<rect x=\"3\" y=\"2\" width=\"18\" height=\"20\" rx=\"2\"/><path d=\"M3 7h18M7 4.5h.01M10 4.5h.01\"/><path d=\"M7 12a5 5 0 0 0 10 0Z\"/><path d=\"M12 17v2\"/>", "percha": "<path d=\"M10 6a2 2 0 1 1 3.2 1.6c-.8.6-1.2 1-1.2 2v.6\"/><path d=\"M12 10.2 3 16.5c-1 .8-.5 2.5.9 2.5h16.2c1.4 0 1.9-1.7.9-2.5Z\"/>", "secador": "<path d=\"M9 3a6 6 0 1 0 0 12c4 0 8-2.500 12-3V6c-4-.5-8-3-12-3Z\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m8 15 1.500 6h3.500l-1-6.200\"/>"};
  var M = [["secador", "secador"], ["limpieza", "spray-can"], ["champú", "droplet"], ["gel", "droplet"], ["agua caliente", "shower-head"], ["toallas", "layers"], ["papel", "scroll"], ["bañera", "bath"], ["bidé", "toilet"], ["lavadora", "washing-machine"], ["secadora", "wind"], ["perchas", "percha"], ["ropa de cama", "bed-double"], ["almohadas", "bed"], ["persianas", "blinds"], ["plancha", "shirt"], ["armario", "door-closed"], ["cocina", "utensils"], ["nevera", "refrigerator"], ["frigor", "refrigerator"], ["microondas", "microwave"], ["horno", "cooking-pot"], ["placa", "flame"], ["lavavajillas", "lavavajillas"], ["cafetera", "coffee"], ["tostadora", "sandwich"], ["hervidor", "cup-soda"], ["utensilios", "cooking-pot"], ["comedor exterior", "wine"], ["mesa de comedor", "utensils-crossed"], ["aire", "snowflake"], ["calefac", "thermometer"], ["chimenea", "flame-kindling"], ["ventilador", "fan"], ["insonor", "volume-x"], ["mosquitera", "bug"], ["vistas al mar", "waves"], ["vistas al jard", "sprout"], ["piscina", "piscina"], ["jardín", "trees"], ["terraza", "sun"], ["barbacoa", "flame"], ["mobiliario", "umbrella"], ["entrada privada", "key-round"], ["wifi", "wifi"], ["tv", "tv"], ["televis", "tv"], ["estar", "sofa"], ["escritorio", "monitor"], ["humo", "alarm-smoke"], ["extintor", "fire-extinguisher"], ["botiquín", "briefcase-medical"], ["cámaras", "cctv"], ["mascota", "paw-print"], ["parking", "car"], ["aparcamiento", "car"], ["ascensor", "arrow-up-down"], ["silla de ruedas", "accessibility"]];
  var css = document.createElement('style');
  css.textContent = `#amenSection .modal-amenities,#amenSection .amenity-group-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 32px}
#amenSection .modal-amenities .amenity-group{grid-column:1/-1}
#amenSection .modal-amenities .amenity-chip{background:none;border:0;border-radius:0;padding:11px 0;gap:16px;font-size:15.5px;font-weight:400;color:#222}
#amenSection .modal-amenities .amenity-chip .em{width:26px;height:26px;font-size:0;flex:none}
#amenSection .modal-amenities .amenity-chip .em svg{width:26px;height:26px;display:block}
@media (max-width:520px){#amenSection .modal-amenities,#amenSection .amenity-group-items{grid-template-columns:1fr}}`;
  document.head.appendChild(css);
  function poner(){
    lista.querySelectorAll('.amenity-chip .em:not([data-ico])').forEach(function(em){
      var t = em.parentNode.textContent.toLowerCase(), icono = 'check';
      for(var i=0;i<M.length;i++){ if(t.indexOf(M[i][0]) > -1){ icono = M[i][1]; break; } }
      em.setAttribute('data-ico', icono); em.setAttribute('aria-hidden','true');
      em.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + P[icono] + '</svg>';
    });
  }
  /* Ventana "Ver todos los servicios" */
  var estilo = document.createElement('style');
  estilo.textContent = `.serv-fondo{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px}
.serv-caja{position:relative;background:#fff;color:#222;width:100%;max-width:780px;height:min(86vh,820px);border-radius:28px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.serv-x{align-self:flex-end;margin:14px 16px 0 0;width:40px;height:40px;flex:none;border:0;border-radius:50%;background:none;font-size:28px;line-height:1;color:#222;cursor:pointer}
.serv-x:hover{background:#f2f2f2}
.serv-scroll{overflow-y:auto;padding:4px 32px 32px}
.serv-caja h2{margin:0 0 20px;font-size:28px;color:#222;font-family:inherit}
.serv-buscar{display:flex;align-items:center;gap:12px;border:1px solid #999;border-radius:999px;padding:0 20px;position:sticky;top:0;background:#fff}
.serv-buscar svg{width:20px;height:20px;flex:none}
.serv-buscar input{border:0;outline:0;background:none;width:100%;padding:14px 0;font:inherit;font-size:16px;color:#222}
.serv-caja h3{margin:28px 0 4px;font-size:18px;color:#222;font-family:inherit}
.serv-fila{display:flex;align-items:center;gap:18px;padding:22px 0;border-bottom:1px solid #e5e5e5;font-size:16px}
.serv-fila svg{width:28px;height:28px;flex:none}
@media (max-width:600px){.serv-fondo{padding:0;align-items:flex-end}.serv-caja{height:92vh;border-radius:24px 24px 0 0}.serv-scroll{padding:4px 20px 24px}.serv-caja h2{font-size:22px}}`;
  document.head.appendChild(estilo);
  function svg(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  function iconoDe(t){
    t = t.toLowerCase();
    for(var i=0;i<M.length;i++){ if(t.indexOf(M[i][0]) > -1) return P[M[i][1]]; }
    return P.check;
  }
  function limpio(t){ return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function abrir(grupos){
    var fondo = document.createElement('div'); fondo.className = 'serv-fondo';
    fondo.innerHTML = '<div class="serv-caja" role="dialog" aria-modal="true" aria-label="Servicios del alojamiento"><button type="button" class="serv-x" aria-label="Cerrar">&times;</button><div class="serv-scroll"><h2>¿Qué hay en este alojamiento?</h2><label class="serv-buscar">' + svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>') + '<input type="search" placeholder="Busca servicios" aria-label="Busca servicios"></label><div class="serv-lista"></div></div></div>';
    var lista2 = fondo.querySelector('.serv-lista');
    Object.keys(grupos).forEach(function(c){
      var g = document.createElement('section'), h = document.createElement('h3');
      h.textContent = c; g.appendChild(h);
      grupos[c].forEach(function(t){
        var f = document.createElement('div'), n = document.createElement('span');
        f.className = 'serv-fila'; f.innerHTML = svg(iconoDe(t)); n.textContent = t; f.appendChild(n); g.appendChild(f);
      });
      lista2.appendChild(g);
    });
    var nada = document.createElement('p'); nada.textContent = 'No hay ningún servicio con ese nombre.'; nada.hidden = true; lista2.appendChild(nada);
    fondo.querySelector('input').addEventListener('input', function(){
      var q = limpio(this.value.trim()), total = 0;
      lista2.querySelectorAll('section').forEach(function(g){
        var vistos = 0;
        g.querySelectorAll('.serv-fila').forEach(function(f){
          var si = limpio(f.textContent).indexOf(q) > -1;
          f.style.display = si ? '' : 'none'; if(si) vistos++;
        });
        g.style.display = vistos ? '' : 'none'; total += vistos;
      });
      nada.hidden = total > 0;
    });
    var antes = document.body.style.overflow;
    function cerrar(){ fondo.remove(); document.body.style.overflow = antes; document.removeEventListener('keydown', tecla); var v = document.getElementById('btnToggleAmenities'); if(v) v.focus(); }
    function tecla(e){ if(e.key === 'Escape') cerrar(); }
    fondo.addEventListener('click', function(e){ if(e.target === fondo) cerrar(); });
    fondo.querySelector('.serv-x').addEventListener('click', cerrar);
    document.addEventListener('keydown', tecla);
    document.body.appendChild(fondo); document.body.style.overflow = 'hidden';
    fondo.querySelector('.serv-x').focus();
  }
  /* La ficha agrupa sus servicios al pulsar el botón: se leen de ahí y se vuelve a la lista corta */
  document.addEventListener('click', function(e){
    if(!(e.target.closest && e.target.closest('#btnToggleAmenities'))) return;
    setTimeout(function(){
      var volver = document.getElementById('btnToggleAmenitiesBack');
      if(!volver) return;
      var grupos = {};
      lista.querySelectorAll('.amenity-group').forEach(function(g){
        grupos[g.querySelector('.amenity-group-title').textContent] = Array.prototype.map.call(g.querySelectorAll('.amenity-chip'), function(c){
          var copia = c.cloneNode(true); copia.querySelector('.em').remove(); return copia.textContent.trim();
        });
      });
      volver.click();
      abrir(grupos);
    }, 0);
  }, true);
  new MutationObserver(poner).observe(lista, {childList:true, subtree:true});
  poner();
})();

/* Datos de la vivienda (huéspedes, dormitorios...) sin cápsulas, en columnas */
(function(){
  var datos = document.getElementById('modalStats');
  if(!datos) return;
  var css = document.createElement('style');
  css.textContent = `#modalStats.datos-col{display:flex;flex-wrap:wrap;gap:0;margin-top:16px;padding:0;border:0;max-width:540px}
#modalStats.datos-col .dato{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 4px;margin:0;background:none;border:0;border-radius:0;border-left:1px solid #e9e9e9;text-align:center}
#modalStats.datos-col .dato:first-child{border-left:0}
#modalStats.datos-col .dato .icon{width:22px;height:22px;padding:0;background:none;border-radius:0;color:#0B3D5C}
#modalStats.datos-col .dato b{font-family:Georgia,serif;font-size:17px;font-weight:600;color:#0B3D5C;margin-top:3px}
#modalStats.datos-col .dato small{font-size:12px;font-weight:400;color:#6b7780}
#modalStats.datos-col .lugar{flex:0 0 100%;display:flex;align-items:center;gap:8px;margin-top:12px;padding:0;background:none;border:0;border-radius:0;font-size:14px;font-weight:400;color:#5b6b75}
#modalStats.datos-col .lugar .icon{width:18px;height:18px;padding:0;background:none;color:#177268;flex:none}`;
  document.head.appendChild(css);
  function ordenar(){
    var items = datos.querySelectorAll(':scope > span');
    if(!items.length || items[0].className) return;
    datos.classList.add('datos-col');
    Array.prototype.forEach.call(items, function(el, i){
      var texto = el.textContent.trim();
      /* el último es siempre la distancia o la zona */
      if(i === items.length - 1){ el.className = 'lugar'; return; }
      var partes = texto.match(/^(\d+)\s+(.*)$/);
      var icono = el.querySelector('svg');
      var num = document.createElement('b'), nombre = document.createElement('small');
      num.textContent = partes ? partes[1] : '1';
      nombre.textContent = partes ? partes[2] : texto.toLowerCase();
      el.className = 'dato'; el.textContent = '';
      if(icono) el.appendChild(icono);
      el.appendChild(num); el.appendChild(nombre);
    });
    /* el sofá cama va justo después de los dormitorios */
    var todos = Array.prototype.slice.call(datos.querySelectorAll('.dato'));
    var buscar = function(t){ return todos.filter(function(el){ return el.querySelector('small').textContent.indexOf(t) === 0; })[0]; };
    var sofa = buscar('sofá'), cuarto = buscar('dormitorio');
    if(sofa && cuarto) datos.insertBefore(sofa, cuarto.nextSibling);
  }
  new MutationObserver(ordenar).observe(datos, {childList:true});
  ordenar();
})();
