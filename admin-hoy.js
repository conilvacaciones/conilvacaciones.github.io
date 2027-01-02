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

    var html = '<h2 class="cv-t">Tu día <em>hoy</em></h2><p>'+dia(hoy)+'</p><div class="cv-mint"><button type="button" data-ir="buscar">Buscar casa libre</button><button type="button" data-rapido="reserva">Apuntar reserva</button><button type="button" data-rapido="reserva">Bloquear fechas</button><button type="button" data-rapido="hueco">Publicar hueco</button></div><div id="cvElegir"></div><div id="cvStats"></div><h3>Entradas y salidas</h3>';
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

    html += '<h3>Ocupación (por noches)</h3><div id="cvOcu">Cargando calendario…</div>';
    html += '<p style="margin:14px 0 0"><button type="button" class="btn btn-dark btn-sm" id="btnAvisos">Activar avisos en este móvil</button> <small id="avisosMsg"></small></p>';
    box.innerHTML = html;
    casas = rv.data; resumen(casas); ocupacion(casas);
    document.getElementById("btnAvisos").addEventListener("click", activar);
  }

  /* ---- Ocupación: la misma tabla, semana a semana durante 12 meses ---- */
  async function ocupacion(lista){
    var hoy = hoyISO();
    var r = await sb.from("reservas").select("*, reservas_datos(*)").gte("fecha_fin", hoy).order("fecha_inicio",{ascending:true});
    var el = document.getElementById("cvOcu");
    if(!el) return;
    if(r.error){ el.textContent = "No se ha podido cargar el calendario: "+r.error.message; return; }
    var html = "", meses = [];
    for(var w=0; w<53; w++){
      var dias = [0,1,2,3,4,5,6].map(function(n){ return sumar(hoy, w*7+n); });
      var ultimo = dias[6].slice(0,7), nuevo = "";
      if(!meses.some(function(m){ return m.k === ultimo; })){ meses.push({ k:ultimo, t:dia(dias[6],{month:"long",year:"numeric"}) }); nuevo = ' data-mes="'+ultimo+'"'; }
      html += "<div"+nuevo+'><p class="cv-sem">'+dia(dias[0],{day:"numeric",month:"short"})+" – "+dia(dias[6],{day:"numeric",month:"short",year:"numeric"})+'</p><div class="hoy-tabla"><table><tr><th></th>'+
        dias.map(function(f){ return "<th>"+dia(f,{weekday:"short",day:"numeric"})+"</th>"; }).join("")+"</tr>"+
        lista.map(function(v){
          return '<tr><td class="n">'+esc(v.nombre)+"</td>"+dias.map(function(f){
            var x = r.data.find(function(y){ return y.vivienda_id === v.id && y.fecha_inicio <= f && f < y.fecha_fin; });
            if(!x) return "<td>Libre</td>";
            var d = (Array.isArray(x.reservas_datos) ? x.reservas_datos[0] : x.reservas_datos) || {};
            return '<td class="o">'+esc(d.tipo === "bloqueo" ? "Bloq." : (d.huesped||"Ocupado").split(" ")[0])+"</td>";
          }).join("")+"</tr>";
        }).join("")+"</table></div></div>";
    }
    el.innerHTML = '<select aria-label="Ir al mes">'+meses.map(function(m){ return '<option value="'+m.k+'">'+m.t+"</option>"; }).join("")+'</select><div class="cv-semanas">'+html+"</div>";
    var caja = el.querySelector(".cv-semanas");
    el.querySelector("select").onchange = function(){
      var s = caja.querySelector('[data-mes="'+this.value+'"]');
      caja.scrollTop += s.getBoundingClientRect().top - caja.getBoundingClientRect().top;
    };
  }

  var casas = [];
  async function resumen(lista){
    var d0 = new Date(); d0.setHours(0,0,0,0);
    var r = await sb.rpc("estadisticas_resumen", { p_desde: d0.toISOString() });
    var el = document.getElementById("cvStats");
    if(r.error || !el) return;
    var tot = {}, vistas = {}, fichas = 0, top = "", max = 0;
    (r.data.totales||[]).forEach(function(t){ tot[t.tipo] = t.n; });
    (r.data.viviendas||[]).forEach(function(x){
      if(x.tipo !== "visita") return;
      var c = lista.find(function(v){ return v.id === x.vivienda_id || v.slug === x.vivienda_id; });
      fichas += x.n;
      if(c){ vistas[c.nombre] = (vistas[c.nombre]||0) + x.n; if(vistas[c.nombre] > max){ max = vistas[c.nombre]; top = c.nombre; } }
    });
    el.innerHTML = '<h3>Tu web hoy <button type="button" data-ir="stats">Ver todo</button></h3><div class="cv-cifras">'+
      [[tot.visita,"Visitas"],[tot.clic_whatsapp,"WhatsApp"],[fichas,"Fichas vistas"]].map(function(c){ return "<div><b>"+(c[0]||0)+"</b><small>"+c[1]+"</small></div>"; }).join("")+"</div>"+
      (top ? "<p>La más vista: <b>"+esc(top)+"</b></p>" : "");
  }

  /* ---- Menú por apartados: solo recoloca lo que ya existe ---- */
  var TABS = [["hoy","Hoy"],["viv","Viviendas","Tus <em>viviendas</em>"],["msg","Mensajes","Tus <em>mensajes</em>"],["web","Web","Tu <em>web</em>"],["stats","Estadísticas","Tus <em>estadísticas</em>"]];
  var GRUPO = { viviendasList:"viv", alertasList:"msg", solicitudesList:"msg", reviewsAdminList:"msg", "ap-color1":"web", blogList:"web", faqAdminList:"web", "an-titulo":"web", statsBox:"stats" };
  Object.keys(GRUPO).forEach(function(id){ var e = document.getElementById(id), d = e && e.closest("[data-drawer]"); if(d) d.dataset.cv = GRUPO[id]; });
  /* En admin.html algunos apartados quedaron metidos dentro de "Anúnciate": se sacan fuera */
  Array.prototype.slice.call(main.querySelectorAll("[data-drawer] [data-drawer]")).forEach(function(d){ main.appendChild(d); });
  var titulo = document.createElement("h2"); titulo.className = "cv-t"; main.insertBefore(titulo, main.firstChild);
  var nav = document.createElement("nav"); nav.id = "cvNav";
  nav.innerHTML = TABS.map(function(t){ return '<button type="button" data-ir="'+t[0]+'">'+t[1]+"</button>"; }).join("");
  app.appendChild(nav);
  /* Número de avisos ya libres sobre "Mensajes" */
  var aviso = document.getElementById("alertasBadge"), bMsg = nav.querySelector('[data-ir="msg"]');
  function contar(){ var n = aviso.textContent.match(/\d+/); if(n) bMsg.dataset.n = n[0]; else delete bMsg.dataset.n; }
  new MutationObserver(contar).observe(aviso, { childList:true }); contar();
  function ir(k){
    var t = TABS.find(function(x){ return x[0] === k; });
    box.hidden = k !== "hoy"; titulo.hidden = !t || k === "hoy"; titulo.innerHTML = t && t[2] || "";
    busca.hidden = k !== "buscar"; cons.hidden = k !== "msg"; cons.open = false; if(k === "msg") consultas();
    main.querySelectorAll("[data-drawer]").forEach(function(d){
      d.hidden = (d.dataset.cv || "web") !== k;
      if(k === "viv" || k === "stats") d.classList.add("is-open");
      else d.classList.remove("is-open");
    });
    if(k === "stats"){ var sd = document.getElementById("statsDrawer"); sd.querySelector("[data-drawer-toggle]").click(); sd.classList.add("is-open"); }
    nav.querySelectorAll("button").forEach(function(b){ b.classList.toggle("on", b.dataset.ir === (k === "buscar" ? "hoy" : k)); });
    window.scrollTo(0,0);
  }
  app.addEventListener("click", function(e){
    var b = e.target.closest("[data-ir],[data-rapido],[data-casa]");
    if(!b) return;
    if(b.dataset.ir) return ir(b.dataset.ir);
    var zona = document.getElementById("cvElegir");
    if(b.dataset.rapido){
      zona.innerHTML = "<p>¿En qué casa?</p>" + casas.map(function(v){ return '<button type="button" class="btn btn-ghost btn-sm" data-casa="'+esc(v.id)+'" data-para="'+b.dataset.rapido+'">'+esc(v.nombre)+"</button>"; }).join(" ");
      return;
    }
    var f = document.querySelector('[data-fechas="'+b.dataset.casa+'"]');
    if(!f) return;
    zona.innerHTML = ""; f.click();
    if(b.dataset.para === "hueco") document.getElementById("huecoBox").open = true;
  });

  /* ---- Viviendas: Fechas y Precios a la vista, el resto en ⋯ ---- */
  var lista = document.getElementById("viviendasList");
  function puntos(){
    lista.querySelectorAll(".vcard").forEach(function(c){
      if(c.querySelector(".cv-mas")) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "cv-mas"; b.textContent = "⋯"; b.setAttribute("aria-label","Más opciones");
      b.onclick = function(){ c.classList.toggle("mas"); };
      c.appendChild(b);
    });
  }
  new MutationObserver(puntos).observe(lista, { childList:true }); puntos();

  /* ---- Formulario de vivienda por pestañas ---- */
  var form = document.getElementById("viviendaForm"), grid = form.querySelector(".form-grid");
  var PEST = ["Básico","Descripción","Fotos y vídeos","Dormitorios y servicios","Precios"];
  var REGLAS = [[1,"#f-descripcion,#f-tagline,#f-badges"],[2,"#f-fotos,#btnAddVideo"],[3,"#btnAddRoom,#btnAddServicio"],[4,"#f-precio,#f-unidad,#f-noches-min,#f-oferta-descuento,#f-oferta-inicio"]];
  Array.prototype.forEach.call(grid.children, function(c){
    var r = REGLAS.find(function(x){ return c.matches(x[1]) || c.querySelector(x[1]); });
    c.dataset.p = r ? r[0] : 0;
  });
  var barra = document.createElement("div"); barra.className = "cv-pest";
  barra.innerHTML = PEST.map(function(n,i){ return '<button type="button">'+n+"</button>"; }).join("");
  form.insertBefore(barra, grid);
  function pest(i){
    Array.prototype.forEach.call(grid.children, function(c){ c.classList.toggle("cv-no", +c.dataset.p !== i); });
    Array.prototype.forEach.call(barra.children, function(b,j){ b.classList.toggle("on", i === j); });
  }
  Array.prototype.forEach.call(barra.children, function(b,i){ b.onclick = function(){ pest(i); }; });
  form.addEventListener("invalid", function(e){ var c = e.target.closest("[data-p]"); if(c) pest(+c.dataset.p); }, true);
  new MutationObserver(function(){ pest(0); }).observe(document.getElementById("viviendaFormTitle"), { childList:true });
  pest(0);

  /* ---- Subir vídeos desde la galería ---- */
  var caja = document.getElementById("videoInput").parentNode;
  var zonaV = document.createElement("div");
  zonaV.innerHTML = '<button type="button" class="btn btn-primary btn-sm">Subir vídeo desde la galería</button><input type="file" accept="video/*" hidden><p class="slug-hint" role="status">Máximo 50 MB. Al terminar, pulsa «Guardar vivienda».</p>';
  caja.parentNode.insertBefore(zonaV, caja);
  var elegir = zonaV.querySelector("input"), boton = zonaV.querySelector("button"), msgV = zonaV.querySelector("p");
  boton.onclick = function(){ elegir.click(); };
  elegir.onchange = async function(){
    var f = elegir.files[0], id = document.getElementById("f-id").value.trim();
    elegir.value = "";
    if(!f) return;
    if(!/^[a-z0-9-]+$/.test(id)){ msgV.textContent = "Escribe primero el identificador de la vivienda (pestaña Básico)."; return; }
    if(f.size > 50*1024*1024){ msgV.textContent = "Este vídeo pesa "+Math.round(f.size/1048576)+" MB y el máximo son 50 MB. Recórtalo en la galería y vuelve a probar."; return; }
    var ext = (f.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g,"");
    var ruta = "videos/"+id+"/"+Date.now()+"."+ext;
    boton.disabled = true; document.getElementById("btnSaveVivienda").disabled = true;
    msgV.textContent = "Subiendo vídeo… no cierres esta ventana.";
    try{
      var up = await sb.storage.from("fotos-viviendas").upload(ruta, f, { contentType: f.type || "video/mp4" });
      if(up.error) throw up.error;
      if(document.getElementById("f-id").value.trim() !== id) return;
      document.getElementById("videoInput").value = sb.storage.from("fotos-viviendas").getPublicUrl(ruta).data.publicUrl;
      document.getElementById("btnAddVideo").click();
      msgV.textContent = "Vídeo subido. Pulsa «Guardar vivienda» para publicarlo.";
    }catch(e){ msgV.textContent = "No se ha podido subir: "+e.message; }
    finally{ boton.disabled = false; document.getElementById("btnSaveVivienda").disabled = false; }
  };

  /* ---- Buscar casa libre y Consultas ---- */
  function el(h){ var d = document.createElement("div"); d.innerHTML = h; return d.firstChild; }
  var ESTADOS = { pregunto:"Preguntó", senal:"Dio señal", confirmado:"Confirmado", descartado:"Descartado" };
  function campo(n,l,t){ return '<label>'+l+'<input name="'+n+'" type="'+t+'"></label>'; }
  var busca = el('<section class="cv-sec" hidden><h2 class="cv-t">Buscar <em>casa libre</em></h2><form>'+campo("ini","Entrada","date")+campo("fin","Salida","date")+campo("per","Personas","number")+'<button class="btn btn-primary">Buscar</button></form><div></div></section>');
  var cons = el('<details class="cv-sec cv-plegable" hidden><summary>💬 Consultas</summary><form>'+campo("nombre","Nombre","text")+campo("telefono","Teléfono","tel")+campo("fecha_inicio","Entrada","date")+campo("fecha_fin","Salida","date")+campo("personas","Personas","number")+'<label>Casa<select name="vivienda_id"></select></label>'+campo("nota","Nota","text")+'<button class="btn btn-primary">Apuntar consulta</button></form><p role="status"></p><div></div></details>');
  main.appendChild(busca); main.insertBefore(cons, titulo.nextSibling);
  var fb = busca.querySelector("form"), rb = busca.lastChild, fc = cons.querySelector("form"), rc = cons.lastElementChild, msgC = cons.querySelector("p"), textos = [];
  function local(s){ var p = s.split("-"); return new Date(p[0], p[1]-1, p[2]); }
  function iso(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }

  /* Mismo cálculo que la ficha de la web: noche > semana > temporada > mes > precio base */
  function precio(v, ini, fin, P){
    var total = 0, hoy = iso(new Date());
    var global = v.oferta_descuento > 0 && !(v.oferta_inicio && v.oferta_inicio > hoy) && !(v.oferta_fin && v.oferta_fin < hoy) ? v.oferta_descuento : 0;
    var mia = function(r){ return r.vivienda_id === v.id; };
    for(var d = local(ini); iso(d) < fin; d.setDate(d.getDate()+1)){
      var dia_ = iso(d), sab = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay()+1)%7);
      var n = P.noches.find(function(r){ return mia(r) && r.fecha === dia_; }), t = n ? Number(n.precio) : null;
      if(t === null){
        var s = P.semanas.find(function(r){ return mia(r) && r.fecha_inicio === iso(sab); }) ||
          P.temporadas.find(function(r){ return mia(r) && dia_ >= r.fecha_inicio && dia_ <= r.fecha_fin; }) ||
          P.meses.find(function(r){ return mia(r) && r.mes === d.getMonth()+1; });
        var sem = s ? Number(s.precio_semana) : v.precio ? (v.unidad_precio === "semana" ? Number(v.precio) : v.precio*7) : null;
        if(sem === null) return null;
        t = sem/7;
      }
      var pct = global;
      P.ofertas.forEach(function(o){ if(mia(o) && dia_ >= o.fecha_inicio && dia_ < o.fecha_fin && o.descuento > pct) pct = o.descuento; });
      total += t * (1 - pct/100);
    }
    return Math.round(total);
  }
  fb.onsubmit = async function(e){
    e.preventDefault();
    var ini = fb.ini.value, fin = fb.fin.value, per = +fb.per.value || 1;
    if(!ini || !fin || fin <= ini){ rb.innerHTML = "<p>Revisa las fechas: la salida tiene que ser después de la entrada.</p>"; return; }
    rb.innerHTML = "<p>Buscando…</p>";
    var tablas = ["viviendas","reservas","precios_noches","precios_semanas","temporadas_especiales","precios_mensuales","ofertas_fechas"];
    var res = await Promise.all(tablas.map(function(t){ return sb.from(t).select("*"); }));
    var mal = res.find(function(r){ return r.error; });
    if(mal){ rb.innerHTML = "<p>No se ha podido buscar: "+esc(mal.error.message)+"</p>"; return; }
    var D = res.map(function(r){ return r.data || []; });
    var P = { noches:D[2], semanas:D[3], temporadas:D[4], meses:D[5], ofertas:D[6] };
    var noches = Math.round((local(fin)-local(ini))/864e5);
    var libres = D[0].filter(function(v){
      return v.activo !== false && (!v.huespedes || v.huespedes >= per) &&
        !D[1].some(function(r){ return r.vivienda_id === v.id && r.fecha_inicio < fin && r.fecha_fin > ini; });
    });
    textos = [];
    rb.innerHTML = "<h3>"+libres.length+(libres.length === 1 ? " casa libre · " : " casas libres · ")+noches+" noches</h3>" + libres.map(function(v,i){
      var eur = precio(v, ini, fin, P), min = (v.minimos_mes||{})[local(ini).getMonth()+1] || v.noches_minimas || 1;
      var datos = [v.zona && "📍 "+v.zona, v.distancia && "🏖 Playa: "+v.distancia, v.huespedes && "👥 Hasta "+v.huespedes+" personas",
        v.dormitorios && "🛏 "+v.dormitorios+(v.dormitorios == 1 ? " dormitorio" : " dormitorios")+(v.sofa_cama ? " y sofá cama" : ""),
        v.banos && "🚿 "+v.banos+(v.banos == 1 ? " baño" : " baños")].filter(Boolean);
      var extras = (v.amenities||[]).map(function(a){ return a && (a.label || a); }).filter(Boolean);
      var clave = /piscina|aire|wifi|parking|aparcamiento|barbacoa|jard[ií]n|terraza|mascota/i;
      extras = extras.filter(function(x){ return clave.test(x); }).concat(extras.filter(function(x){ return !clave.test(x); })).slice(0,6);
      textos[i] = ["Hola, tenemos libre *"+v.nombre+"* del "+dia(ini)+" al "+dia(fin)+" ("+noches+" noches, "+per+(per === 1 ? " persona" : " personas")+").",
        v.tagline, datos.join("\n"), extras.length && "✅ "+extras.join(", "), eur !== null && "💶 Precio: "+eur+" €",
        "Fotos y más información: https://conilvacaciones.github.io/viviendas/"+(v.slug||v.id)+"/"].filter(Boolean).join("\n\n");
      return '<div class="cv-card"><b>'+esc(v.nombre)+"</b><p>"+(eur === null ? "Sin precio puesto" : eur+" €")+(noches < min ? " · ojo: el mínimo son "+min+" noches" : "")+
        '</p><button type="button" class="btn btn-primary btn-sm" data-copiar="'+i+'">Copiar respuesta</button> <button type="button" class="btn btn-ghost btn-sm" data-consulta="'+esc(v.id)+'">Apuntar consulta</button></div>';
    }).join("");
  };
  async function consultas(){
    var r = await Promise.all([sb.from("consultas").select("*").order("creado",{ascending:false}), sb.from("viviendas").select("id,nombre")]);
    var casa = fc.vivienda_id.value;
    fc.vivienda_id.innerHTML = '<option value="">Sin decidir</option>' + (r[1].data||[]).map(function(v){ return '<option value="'+esc(v.id)+'">'+esc(v.nombre)+"</option>"; }).join("");
    fc.vivienda_id.value = casa;
    if(r[0].error){ rc.innerHTML = "<p>Falta activar las consultas en Supabase (ejecuta consultas.sql).<br><small>"+esc(r[0].error.message)+"</small></p>"; return; }
    var nombres = {}; (r[1].data||[]).forEach(function(v){ nombres[v.id] = v.nombre; });
    rc.innerHTML = (r[0].data||[]).map(function(c){
      var tel = String(c.telefono||"").replace(/\D/g,""); if(tel.length === 9) tel = "34"+tel;
      return '<div class="cv-card"><b>'+esc(c.nombre)+"</b><p>"+
        [c.fecha_inicio && dia(c.fecha_inicio)+(c.fecha_fin ? " al "+dia(c.fecha_fin) : ""), c.personas && c.personas+" personas", nombres[c.vivienda_id], c.nota].filter(Boolean).map(esc).join(" · ")+
        '</p><select data-estado="'+esc(c.id)+'">'+Object.keys(ESTADOS).map(function(k){ return '<option value="'+k+'"'+(k === c.estado ? " selected" : "")+">"+ESTADOS[k]+"</option>"; }).join("")+"</select> "+
        (tel ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/'+tel+'">WhatsApp</a> ' : "")+
        '<button type="button" class="btn btn-ghost btn-sm" data-borrar="'+esc(c.id)+'">Borrar</button></div>';
    }).join("") || "<p>Todavía no has apuntado ninguna consulta.</p>";
  }
  function hecho(r){ msgC.textContent = r.error ? "No se ha podido guardar: "+r.error.message : ""; consultas(); return !r.error; }
  fc.onsubmit = async function(e){
    e.preventDefault();
    var d = {}; new FormData(fc).forEach(function(v,k){ d[k] = v || null; });
    if(!d.nombre){ msgC.textContent = "Pon al menos el nombre."; return; }
    if(hecho(await sb.from("consultas").insert(d))){ fc.reset(); fc.fecha_inicio.value = ""; fc.fecha_fin.value = ""; }
  };
  rc.addEventListener("change", async function(e){
    if(e.target.dataset.estado) hecho(await sb.from("consultas").update({ estado:e.target.value }).eq("id", e.target.dataset.estado));
  });
  rc.addEventListener("click", async function(e){
    var id = e.target.dataset.borrar;
    if(id && confirm("¿Borrar esta consulta?")) hecho(await sb.from("consultas").delete().eq("id", id));
  });
  rb.addEventListener("click", async function(e){
    var b = e.target.closest("button"); if(!b) return;
    if(b.dataset.copiar){
      try{ await navigator.clipboard.writeText(textos[b.dataset.copiar]); b.textContent = "Copiada"; }
      catch(x){ prompt("Copia la respuesta:", textos[b.dataset.copiar]); }
    }
    if(b.dataset.consulta){
      ir("msg"); await consultas();
      fc.fecha_inicio.value = fb.ini.value; fc.fecha_fin.value = fb.fin.value; fc.personas.value = fb.per.value; fc.vivienda_id.value = b.dataset.consulta;
      cons.open = true; cons.scrollIntoView(); fc.nombre.focus();
    }
  });

  /* ---- Mismo calendario que la web, solo en Buscar y Consultas ---- */
  function excluir(){ document.querySelectorAll('input[type="date"]:not([data-cv])').forEach(function(i){ if(!i.closest(".cv-sec")) i.setAttribute("data-cv","fuera"); }); }
  excluir();
  new MutationObserver(excluir).observe(document.body, { childList:true, subtree:true });
  var cal = document.createElement("script"); cal.src = "/fechas-picker.js?v=1"; document.head.appendChild(cal);

  var estilo = document.createElement("style");
  estilo.textContent = `
  #cvOcu select{width:100%;max-width:320px;padding:11px;border:1px solid #DEDFD2;border-radius:12px;background:#fff;font:inherit;font-size:16px;margin-bottom:8px}
  .cv-semanas{max-height:65vh;overflow:auto;border:1px solid #DEDFD2;border-radius:18px;background:#fff;padding:0 10px 10px}.cv-semanas .hoy-tabla{overflow:visible}.cv-semanas table{width:100%;min-width:620px;table-layout:fixed}.cv-semanas th:first-child{width:28%}.cv-semanas td{overflow:hidden;text-overflow:ellipsis}.cv-semanas td.n{white-space:normal;text-align:left}.cv-sem{margin:14px 0 2px;font-weight:800;color:#177268}
  .cv-plegable{background:#fff;border:1px solid #DEDFD2;border-radius:18px;margin-bottom:18px;padding:0 14px}.cv-plegable summary{padding:20px 4px;font-weight:800;font-size:17px;cursor:pointer}.cv-plegable[open]{padding-bottom:14px}.cv-plegable form{border:0;padding:0}
  .cv-sec form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;background:#fff;border:1px solid #DEDFD2;border-radius:18px;padding:14px}.cv-sec label{font-size:12px;font-weight:700;color:#51606B;min-width:0}.cv-sec input,.cv-sec select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #DEDFD2;border-radius:10px;background:#fff;font:inherit;font-size:16px}.cv-sec form button{grid-column:1/-1}
  .cv-card{background:#fff;border:1px solid #DEDFD2;border-radius:18px;padding:14px;margin-top:10px}.cv-card p{margin:4px 0 10px;color:#51606B}.cv-card select{display:inline-block;width:auto;margin:0}
  body{background:#FAFAF7;font-family:Archivo,sans-serif}
  #appView .topbar{background:#fff;border-bottom:1px solid #DEDFD2;padding:10px 0}#appView #btnLogout{color:#0B3D5C!important;border-color:#DEDFD2!important}
  #appView main{padding-bottom:110px}#appView [hidden]{display:none!important}
  #appView .cv-t{font:800 34px/1.05 Archivo,sans-serif;letter-spacing:-.04em;color:#122130;margin:0 0 14px}.cv-t em,#viviendaModalBackdrop h2 em{font-family:Fraunces,serif;font-style:italic;font-weight:600;color:#177268}
  #hoyPanel#hoyPanel{background:none;border:0;padding:0}
  .cv-mint{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:12px;border-radius:20px;background:linear-gradient(120deg,#c4f3e1,#8fe2c4);margin:12px 0}
  .cv-mint button{background:#fff;border:0;border-radius:14px;padding:12px 4px;font-weight:700;color:#0B3D5C;cursor:pointer}
  #cvElegir button{margin:0 0 6px}
  #cvStats h3 button{float:right;background:none;border:0;color:#177268;font-weight:700;cursor:pointer}
  .cv-cifras{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;background:#fff;border:1px solid #DEDFD2;border-radius:18px;padding:12px 0}.cv-cifras b{display:block;font-size:26px}
  #cvNav{position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;justify-content:center;background:#fff;border-top:1px solid #DEDFD2;padding:6px 4px calc(10px + env(safe-area-inset-bottom))}
  #cvNav button{flex:1;max-width:150px;background:none;border:0;border-top:3px solid transparent;padding:10px 0;font:700 11.5px Archivo,sans-serif;color:#8B9AA3;cursor:pointer}#cvNav button.on{color:#177268;border-top-color:#177268}
  #appView .drawer{border-color:#DEDFD2;border-radius:18px}#appView .drawer[data-cv=viv] .drawer-toggle-btn,#appView .drawer[data-cv=stats] .drawer-header{display:none}
  #viviendasList .vcard{position:relative}#viviendasList .cv-mas{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:#E4F1EE;color:#177268;font-size:20px;cursor:pointer}
  #viviendasList .vcard:not(.mas) :is(.v-order,.v-actions-label,.v-actions>button:not([data-fechas]):not([data-precios])){display:none}
  .cv-pest{display:flex;flex-wrap:wrap;gap:4px 18px;border-bottom:1px solid #DEDFD2;margin:10px 0 16px}.cv-pest button{background:none;border:0;border-bottom:3px solid transparent;padding:8px 0;white-space:nowrap;font-weight:700;color:#51606B;cursor:pointer}.cv-pest .on{color:#177268;border-bottom-color:#177268}
  #viviendaForm .cv-no{display:none!important}
  #viviendasList .v-stats{flex-wrap:wrap;gap:8px}#appView .btn-primary,.modal-backdrop .btn-primary{background:#0B3D5C!important;box-shadow:none!important}
  #cvNav button[data-n]::after{content:attr(data-n);margin-left:4px;background:#D6336C;color:#fff;border-radius:99px;padding:1px 6px;font-size:10px}
  .modal-panel .form-grid>*,.modal-panel input{min-width:0;max-width:100%}
  #reservaForm :is(div){min-width:0}#reservaForm input{width:100%;box-sizing:border-box}@media(max-width:640px){#reservaForm .form-grid,#reservaForm>div{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}}
  `;
  document.head.appendChild(estilo);
  ir("hoy");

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
