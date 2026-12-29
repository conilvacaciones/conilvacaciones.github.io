/* Informe de respuestas rápidas de cada vivienda (solo en el panel de administración) */
(function(){
  "use strict";
  if(!window.supabase) return;
  var sb = window.supabase.createClient("https://bjuxswhdktkvlrnuejuz.supabase.co", "sb_publishable_Z_Mlw0dn2p9uOOpQn4QL4w_wx74m27G");
  var T = "Temporada ";
  var BAJA = T+"baja (noviembre, diciembre, enero, febrero y marzo): ", MEDIA = T+"media (abril, mayo, junio, septiembre y octubre): ", ALTA = T+"alta (julio y agosto): ";
  function si(b){ return b ? "Sí" : "No"; }
  function serv(v, re){ return v && (v.amenities||[]).map(function(a){ return typeof a === "string" ? a : (a.label || a.nombre || ""); }).filter(function(a){ return re.test(a); }).join(", "); }
  function camas(v){ return v && (v.dormitorios_detalle||[]).map(function(r){ return [r.nombre, r.camas].filter(Boolean).join(": "); }).join("; "); }
  function f(k, nombre, pregunta, dato, general){ return { k:k, nombre:nombre, q:pregunta, dato:dato, general:general }; }
  function col(c){ return function(v){ return v[c]; }; }
  /* k = clave guardada; q = pregunta del cuestionario; dato = lo que ya tiene la web */
  var SECCIONES = [
    ["Lo básico", [
      f("huespedes","Huéspedes máximo","Máximo de huéspedes",col("huespedes")),
      f("dormitorios","Dormitorios","Dormitorios",col("dormitorios")),
      f("banos","Baños","Baños",col("banos")),
      f("camas","Camas","Distribución de las camas",camas),
      f("sofa","Sofá cama","¿Tiene sofá cama?",function(v){ return v.sofa_cama == null ? "" : si(v.sofa_cama); }),
      f("metros","Metros cuadrados","Metros cuadrados (aprox.)",col("area")),
      f("zona","Zona","Zona o urbanización",col("zona")),
      f("playa","Distancia a la playa","Distancia a la playa",col("distancia")),
      f("mapa","Ubicación","Dirección o enlace de Google Maps",col("ubicacion")),
      f("registro","Número de registro (VUT)","Número de registro turístico (VUT)",col("numero_registro")),
      f("ninos","Niños y bebés","¿Admite niños y bebés?"),
      f("acceso","Planta y accesibilidad","Planta y accesibilidad")
    ]],
    ["Precios y pagos", [
      f("precios","Precios por semana",null,function(v){ return v.__precios; }),
      f("baja","Temporada baja",null,null),
      f("media","Temporada media",null,null),
      f("alta","Temporada alta",null,null),
      f("especiales","Precios especiales","Precios especiales o cambios dentro de una temporada"),
      f("minimo","Mínimo de noches","Estancia mínima (noches)",col("noches_minimas")),
      f("deposito","Depósito","Depósito o señal para reservar"),
      f("pago","Cómo se paga","Cómo se paga el depósito"),
      f("resto","Resto del pago",null,null,"A la llegada"),
      f("fianza","Fianza","Fianza por daños"),
      f("devfianza","Devolución de la fianza","Cuándo se devuelve la fianza"),
      f("limpieza","Limpieza final","Limpieza final"),
      f("luz","Luz y agua","Luz y agua"),
      f("cancelacion","Cancelación","Política de cancelación",null,"Más de 30 días antes se devuelve el 100 % del depósito; con menos de 30 días no se devuelve.")
    ]],
    ["Estancia", [
      f("entrada","Hora de entrada","Hora de entrada (check-in)",col("checkin")),
      f("salida","Hora de salida","Hora de salida (check-out)",col("checkout")),
      f("mascotas","Mascotas","Mascotas",function(v){ return serv(v, /mascota/i); }),
      f("normas","Normas","Normas de la casa",null,"No fumar dentro. No se admiten fiestas. Música baja a partir de las 00:00."),
      f("otras","Otras condiciones","Otras condiciones o aclaraciones")
    ]],
    ["Equipamiento", [
      f("piscina","Piscina",null,function(v){ return serv(v, /piscina/i); }),
      f("medidas","Medidas de la piscina","Medidas de la piscina"),
      f("meses","Meses de piscina","Meses con piscina disponible"),
      f("ropa","Sábanas y toallas","Sábanas y toallas"),
      f("aire","Aire acondicionado","Dónde hay aire acondicionado",function(v){ return serv(v, /aire/i); }),
      f("parking","Aparcamiento",null,function(v){ return serv(v, /parking|aparcamiento/i); }),
      f("servicios","Todos los servicios",null,function(v){ return serv(v, /./); }),
      f("cerca","Qué hay cerca","Qué hay cerca")
    ]],
    ["Solo para ti (privado)", [
      f("propietario","Propietario","Nombre y apellidos"),
      f("telefono","Teléfono del propietario","Teléfono (con WhatsApp)"),
      f("email","Email del propietario","Email"),
      f("urgencias","Urgencias","Contacto para urgencias durante la estancia"),
      f("llaves","Entrega de llaves","Entrega de llaves y entrada"),
      f("wifi","Clave del WiFi"),
      f("notas","Notas")
    ]]
  ];
  var PRIVADA = "Solo para ti (privado)";

  var css = document.createElement("style");
  css.textContent = ".inf-fondo{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.5);display:flex;justify-content:center;align-items:flex-start;padding:20px;overflow:auto}"
   + ".inf-caja{background:#fff;color:#0E2233;border-radius:18px;width:100%;max-width:820px;padding:22px}"
   + ".inf-caja h2{margin:0 0 6px;font-size:20px}.inf-caja h3{margin:22px 0 4px;font-size:15px;color:#177268}"
   + ".inf-botones{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}"
   + ".inf-caja button,.inf-abrir{font:inherit;font-size:13px;border-radius:999px;border:1px solid #cfd8de;background:#fff;color:#0B3D5C;padding:7px 14px;cursor:pointer}"
   + ".inf-caja button.inf-fuerte{background:#0B3D5C;color:#fff;border-color:#0B3D5C}"
   + ".inf-fila{display:grid;grid-template-columns:170px 1fr auto;gap:10px;align-items:start;padding:6px 0;border-bottom:1px solid #eee}"
   + ".inf-fila label{font-size:13px;color:#667;padding-top:8px}"
   + ".inf-caja textarea{font:inherit;font-size:14px;width:100%;border:1px solid #e1e5e8;border-radius:8px;padding:7px 9px;resize:vertical;color:#0E2233;background:#fff}"
   + ".inf-caja textarea.falta{background:#FFF6DC;border-color:#E0B44C;border-style:dashed}"
   + ".inf-caja select{font:inherit;padding:7px;border-radius:8px;border:1px solid #cfd8de;max-width:100%}"
   + "@media(max-width:600px){.inf-fila{grid-template-columns:1fr auto}.inf-fila label{grid-column:1/-1;padding:0}}";
  document.head.appendChild(css);

  function el(tag, attrs, texto){
    var e = document.createElement(tag);
    for(var a in attrs||{}) e.setAttribute(a, attrs[a]);
    if(texto != null) e.textContent = texto;
    return e;
  }
  function normal(t){ return (t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim(); }
  function copiar(texto, boton){
    var antes = boton.textContent;
    function marca(t){ boton.textContent = t; setTimeout(function(){ boton.textContent = antes; }, 1500); }
    navigator.clipboard.writeText(texto).then(function(){ marca("Copiado"); }, function(){ marca("No se pudo"); });
  }

  async function abrir(viviendaId, solicitudId){
    var rv = await sb.from("viviendas").select("*").order("orden", { ascending:true });
    var rs = await sb.from("solicitudes_propietarios").select("*").order("created_at", { ascending:false });
    if(rv.error || rs.error){ alert("No se han podido cargar los datos: " + (rv.error || rs.error).message); return; }
    var casas = rv.data || [], sols = (rs.data || []).filter(function(s){ return s.ficha && Object.keys(s.ficha).length; });
    var sol = sols.find(function(s){ return String(s.id) === String(solicitudId); });
    var v = casas.find(function(c){ return String(c.id) === String(viviendaId); });
    if(!v && sol) v = casas.find(function(c){ return normal(c.nombre) === normal(sol.vivienda_nombre); });
    var clave = v ? "v:" + v.id : "s:" + solicitudId;

    var claves = [clave]; if(v && solicitudId) claves.push("s:" + solicitudId);
    var ri = await sb.from("informes_vivienda").select("clave,datos").in("clave", claves);
    var sinTabla = !!ri.error;
    var guardado = {};
    (ri.data || []).sort(function(a){ return a.clave === clave ? 1 : -1; }).forEach(function(r){ Object.assign(guardado, r.datos); });
    /* cuestionario enlazado: el elegido, el guardado o el que se llama igual */
    if(!sol && guardado.__solicitud) sol = sols.find(function(s){ return String(s.id) === guardado.__solicitud; });
    if(!sol && v && guardado.__solicitud !== "") sol = sols.find(function(s){ return normal(s.vivienda_nombre) === normal(v.nombre); });

    if(v){
      var rp = await sb.from("precios_mensuales").select("mes,precio_semana").eq("vivienda_id", v.id).order("mes");
      var meses = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
      v.__precios = (rp.data || []).filter(function(p){ return p.precio_semana; }).map(function(p){ return meses[p.mes-1] + " " + p.precio_semana + " €"; }).join(" · ");
    }

    function automatico(c){
      var ficha = (sol && sol.ficha) || {};
      var val = v && c.dato ? c.dato(v) : "";
      if(!val && c.q) val = ficha[c.q];
      var temporada = { baja:BAJA, media:MEDIA, alta:ALTA }[c.k];
      if(temporada) val = [["Precio por noche"," €/noche"],["Precio por semana"," €/semana"]].map(function(x){ var p = ficha[temporada + x[0]]; return p ? p.replace("€","").trim() + x[1] : ""; }).filter(Boolean).join(" · ");
      if(c.k === "servicios" && !val) val = Object.keys(ficha).filter(function(k){ return /^Servicios|Otros servicios/.test(k); }).map(function(k){ return ficha[k]; }).join(", ");
      if(c.k === "limpieza" && !val) val = ficha["Fianza, limpieza final y otras tasas (si hay)"];
      return String(val || c.general || "");
    }

    var fondo = el("div", { "class":"inf-fondo" }), caja = el("div", { "class":"inf-caja", role:"dialog", "aria-modal":"true" });
    fondo.appendChild(caja);
    var nombre = v ? v.nombre : ((sol && sol.vivienda_nombre) || "Vivienda nueva");
    caja.appendChild(el("h2", {}, "Informe · " + nombre));
    caja.appendChild(el("div", {}, "Amarillo: falta el dato. Puedes escribir o corregir cualquiera y pulsar Guardar."));
    if(sinTabla) caja.appendChild(el("p", { style:"color:#b00" }, "Para poder guardar falta ejecutar informes.sql en Supabase."));
    var select = el("select", { "aria-label":"Cuestionario del propietario" });
    select.appendChild(el("option", { value:"" }, "Sin cuestionario del propietario"));
    sols.forEach(function(s){ select.appendChild(el("option", { value:s.id }, "Cuestionario: " + (s.vivienda_nombre || "sin nombre") + " (" + s.nombre + ")")); });
    select.value = sol ? sol.id : "";
    var barra = el("div", { "class":"inf-botones" });
    var bGuardar = el("button", { type:"button", "class":"inf-fuerte" }, "Guardar");
    var bResumen = el("button", { type:"button" }, "Copiar resumen para WhatsApp");
    var bCerrar = el("button", { type:"button" }, "Cerrar");
    barra.append(bGuardar, bResumen, bCerrar);
    caja.append(select, barra);

    var campos = [], cambiado = false;
    SECCIONES.forEach(function(sec){
      caja.appendChild(el("h3", {}, sec[0]));
      sec[1].forEach(function(c){
        var fila = el("div", { "class":"inf-fila" }), area = el("textarea", { rows:"1", "aria-label":c.nombre });
        var bc = el("button", { type:"button" }, "Copiar");
        var item = { c:c, area:area, privado: sec[0] === PRIVADA, auto:"" };
        function alto(){ area.style.height = "auto"; area.style.height = (area.scrollHeight + 2) + "px"; }
        item.pintar = function(valor){ area.value = valor; area.classList.toggle("falta", !valor); alto(); };
        item.alto = alto;
        area.addEventListener("input", function(){ cambiado = true; area.classList.toggle("falta", !area.value); alto(); });
        bc.addEventListener("click", function(){ if(area.value) copiar(c.nombre + ": " + area.value, bc); });
        fila.append(el("label", {}, c.nombre), area, bc);
        caja.appendChild(fila); campos.push(item);
      });
    });
    function rellenar(){
      campos.forEach(function(i){
        i.auto = automatico(i.c);
        i.pintar(Object.prototype.hasOwnProperty.call(guardado, i.c.k) ? guardado[i.c.k] : i.auto);
      });
    }
    var elegido = null;
    select.addEventListener("change", function(){
      sol = sols.find(function(s){ return String(s.id) === select.value; }); elegido = select.value; cambiado = true;
      campos.forEach(function(i){ var propio = i.area.value !== i.auto; i.auto = automatico(i.c); if(!propio) i.pintar(i.auto); });
    });
    bGuardar.addEventListener("click", async function(){
      var datos = {};
      /* solo se guarda lo corregido a mano: lo demás se sigue actualizando solo */
      campos.forEach(function(i){ if(i.area.value !== i.auto) datos[i.c.k] = i.area.value; });
      var idSol = elegido !== null ? elegido : guardado.__solicitud;
      if(idSol != null) datos.__solicitud = idSol;
      var r = await sb.from("informes_vivienda").upsert({ clave:clave, datos:datos, actualizado:new Date().toISOString() });
      if(r.error){ alert("No se ha podido guardar: " + r.error.message); return; }
      guardado = datos; cambiado = false; bGuardar.textContent = "Guardado"; setTimeout(function(){ bGuardar.textContent = "Guardar"; }, 1500);
    });
    bResumen.addEventListener("click", function(){
      var publicos = ["huespedes","dormitorios","banos","camas","zona","playa","precios","minimo","deposito","fianza","limpieza","entrada","salida","mascotas","piscina","cancelacion"];
      var lineas = campos.filter(function(i){ return !i.privado && publicos.indexOf(i.c.k) > -1 && i.area.value; }).map(function(i){ return "• " + i.c.nombre + ": " + i.area.value; });
      copiar("*" + nombre + "*\n" + lineas.join("\n"), bResumen);
    });
    function cerrar(){ if(cambiado && !confirm("Hay cambios sin guardar. ¿Cerrar igualmente?")) return; fondo.remove(); document.body.style.overflow = ""; }
    bCerrar.addEventListener("click", cerrar);
    document.body.appendChild(fondo); document.body.style.overflow = "hidden";
    rellenar();
  }

  /* botón "Informe" en cada vivienda y en cada cuestionario recibido */
  function botones(cajaId, selector, atributo, esSolicitud){
    var lista = document.getElementById(cajaId);
    if(!lista) return;
    function poner(){
      lista.querySelectorAll(selector).forEach(function(b){
        if(b.parentNode.querySelector(".inf-abrir")) return;
        var n = el("button", { type:"button", "class":"inf-abrir" }, "📋 Informe");
        n.addEventListener("click", function(){ var id = b.getAttribute(atributo); abrir(esSolicitud ? null : id, esSolicitud ? id : null); });
        b.parentNode.insertBefore(n, b);
      });
    }
    new MutationObserver(poner).observe(lista, { childList:true, subtree:true });
    poner();
  }
  botones("viviendasList", "[data-editar]", "data-editar", false);
  botones("solicitudesList", "[data-ver-solicitud]", "data-ver-solicitud", true);
})();
