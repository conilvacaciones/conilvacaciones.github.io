/* Pantalla «Hoy» del admin: entradas, salidas, próximos 7 días, ocupación y avisos al móvil. */
(function(){
  var VAPID = "BKZnjpAOZKH4Vn5Pgs31AkQdDzt8xBpI5MN97P5leDPrz1dYVPRWI40IReXNu-HgYpXQ-3Y1XUPvAkjftRBNdwY";
  var SITIO = "https://conilvacaciones.github.io";
  // Conexión propia: la del admin no es visible desde este archivo.
  var sb = window.supabase.createClient("https://bjuxswhdktkvlrnuejuz.supabase.co", "sb_publishable_Z_Mlw0dn2p9uOOpQn4QL4w_wx74m27G");
  var app = document.getElementById("appView"), main = app.querySelector("main");
  var box = document.createElement("section");
  box.id = "hoyPanel";
  main.insertBefore(box, main.firstChild);
  box.innerHTML = "<h2>Hoy</h2><p>Cargando…</p>";
  var css = document.createElement("style");
  css.textContent = "#hoyPanel{background:#fff;border:1px solid #e3e7e1;border-radius:16px;padding:18px;margin:0 0 22px}#hoyPanel h2{margin:0 0 10px;font-size:20px}#hoyPanel h3{margin:18px 0 6px;font-size:15px}"+
    ".hoy-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:9px 0;border-top:1px solid #eceee9}.hoy-row span.t{flex:1;min-width:180px}.hoy-chip{border-radius:8px;padding:2px 10px;font-weight:700;font-size:13px}"+
    ".hoy-in{background:#e3f4e8;color:#1c6b37}.hoy-out{background:#fdf0d8;color:#8a5a00}.hoy-tabla{overflow-x:auto}.hoy-tabla table{border-collapse:separate;border-spacing:3px;width:100%;min-width:520px;font-size:12px;text-align:center}"+
    ".hoy-tabla td{border-radius:6px;padding:6px 2px;background:#f1f2ea}.hoy-tabla td.n{background:none;text-align:left;font-weight:700}.hoy-tabla td.o{background:#d9e8f5;color:#0B3D5C}.hoy-tabla th{font-weight:600}";
  document.head.appendChild(css);

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#"+c.charCodeAt(0)+";"; }); }
  function hoyISO(){ return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Madrid"}).format(new Date()); }
  function sumar(iso,n){ var d = new Date(iso+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
  function dia(iso, op){ return new Date(iso+"T12:00:00Z").toLocaleDateString("es-ES", op || {weekday:"long",day:"numeric",month:"short"}); }
  function wa(tel, texto){
    var n = String(tel||"").trim(), intl = /^(\+|00)/.test(n);
    n = n.replace(/\D/g,"").replace(/^00/,"");
    if(!intl && n.length === 9) n = "34"+n;
    return n ? "https://wa.me/"+n+"?text="+encodeURIComponent(texto) : "";
  }

  function fila(tipo, r){
    var nombre = r.d.huesped || "Huésped sin nombre", primero = r.d.huesped ? " " + r.d.huesped.split(" ")[0] : "";
    var texto = tipo === "in"
      ? "Hola"+primero+", te damos la bienvenida a Conil. Hoy es tu entrada en "+r.v.nombre+". ¿A qué hora tienes previsto llegar?"
      : "Hola"+primero+", gracias por alojarte en "+r.v.nombre+". ¿Nos dejas una reseña sobre tu estancia? "+SITIO+"/viviendas/"+r.v.slug+"/";
    var url = wa(r.d.telefono, texto);
    return '<div class="hoy-row"><span class="hoy-chip hoy-'+tipo+'">'+(tipo==="in"?"Entra":"Sale")+'</span><span class="t">'+esc(nombre)+" · "+esc(r.v.nombre)+(r.d.personas?" · "+esc(r.d.personas)+" pers.":"")+"</span>"+
      (url ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="'+url+'">'+(tipo==="in"?"Dar la bienvenida":"Pedir reseña")+" por WhatsApp</a>" : '<small>Falta el teléfono</small>')+"</div>";
  }

  async function cargar(){
    var ses = (await sb.auth.getSession()).data.session;
    if(!ses || (await sb.rpc("es_admin")).data === false) return;
    var hoy = hoyISO(), fin = sumar(hoy,7);
    var rv = await sb.from("viviendas").select("id,nombre,slug").eq("activo",true).order("orden",{ascending:true});
    var rr = await sb.from("reservas").select("*, reservas_datos(*)").gte("fecha_fin",hoy).lte("fecha_inicio",fin).order("fecha_inicio",{ascending:true});
    if(rv.error || rr.error){ box.innerHTML = "<h2>Hoy</h2><p>No se han podido cargar las reservas: "+esc((rv.error||rr.error).message)+"</p>"; return; }
    var viv = {}; rv.data.forEach(function(v){ viv[v.id] = v; });
    var res = rr.data.filter(function(r){ return viv[r.vivienda_id]; }).map(function(r){
      return { ini:r.fecha_inicio, fin:r.fecha_fin, v:viv[r.vivienda_id], d:(Array.isArray(r.reservas_datos)?r.reservas_datos[0]:r.reservas_datos)||{} };
    });
    var huespedes = res.filter(function(r){ return r.d.tipo !== "bloqueo"; });

    var html = "<h2>Hoy, "+dia(hoy)+"</h2>";
    var deHoy = huespedes.filter(function(r){ return r.fin === hoy; }).map(function(r){ return fila("out",r); })
      .concat(huespedes.filter(function(r){ return r.ini === hoy; }).map(function(r){ return fila("in",r); }));
    html += deHoy.join("") || '<div class="hoy-row">Hoy no hay entradas ni salidas.</div>';

    var prox = "";
    for(var i=1;i<=7;i++){
      var f = sumar(hoy,i);
      huespedes.forEach(function(r){
        if(r.fin === f){
          var mismo = huespedes.some(function(x){ return x.ini === f && x.v.id === r.v.id; });
          prox += '<div class="hoy-row"><span class="hoy-chip hoy-out">Sale</span><span class="t">'+dia(f)+" · "+esc(r.d.huesped||"Huésped")+" · "+esc(r.v.nombre)+(mismo?" · <b>entra otro el mismo día (limpieza)</b>":"")+"</span></div>";
        }
        if(r.ini === f) prox += '<div class="hoy-row"><span class="hoy-chip hoy-in">Entra</span><span class="t">'+dia(f)+" · "+esc(r.d.huesped||"Huésped")+" · "+esc(r.v.nombre)+"</span></div>";
      });
    }
    html += "<h3>Próximos 7 días</h3>" + (prox || '<div class="hoy-row">Sin movimientos.</div>');

    var dias = [0,1,2,3,4,5,6].map(function(n){ return sumar(hoy,n); });
    html += '<h3>Ocupación (por noches)</h3><div class="hoy-tabla"><table><tr><th></th>'+dias.map(function(f){ return "<th>"+dia(f,{weekday:"short",day:"numeric"})+"</th>"; }).join("")+"</tr>"+
      rv.data.map(function(v){
        return '<tr><td class="n">'+esc(v.nombre)+"</td>"+dias.map(function(f){
          var r = res.find(function(x){ return x.v.id === v.id && x.ini <= f && f < x.fin; });
          return r ? '<td class="o">'+esc(r.d.tipo==="bloqueo" ? "Bloq." : (r.d.huesped||"Ocupado").split(" ")[0])+"</td>" : "<td>Libre</td>";
        }).join("")+"</tr>";
      }).join("")+"</table></div>";
    html += '<p style="margin:14px 0 0"><button type="button" class="btn btn-dark btn-sm" id="btnAvisos">Activar avisos en este móvil</button> <small id="avisosMsg"></small></p>';
    box.innerHTML = html;
    document.getElementById("btnAvisos").addEventListener("click", activar);
  }

  async function activar(){
    var msg = document.getElementById("avisosMsg");
    try{
      if(!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("este navegador no admite avisos. En iPhone, abre el admin desde el icono de la pantalla de inicio.");
      if(await Notification.requestPermission() !== "granted") throw new Error("no has dado permiso para las notificaciones.");
      var reg = await navigator.serviceWorker.ready;
      var clave = Uint8Array.from(atob(VAPID.replace(/-/g,"+").replace(/_/g,"/")), function(c){ return c.charCodeAt(0); });
      var sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:clave });
      var j = sub.toJSON();
      var r = await sb.from("push_suscripciones").upsert({ endpoint:j.endpoint, p256dh:j.keys.p256dh, auth:j.keys.auth });
      if(r.error) throw r.error;
      msg.textContent = "Avisos activados en este móvil.";
    }catch(e){ msg.textContent = "No se han podido activar: " + e.message; }
  }

  sb.auth.onAuthStateChange(function(_, s){ if(s) setTimeout(cargar, 0); });
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) cargar(); });
})();
