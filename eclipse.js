/* Simulador del eclipse del 2 de agosto de 2027. Se inserta donde el texto del blog diga [simulador-eclipse] */
(function(){
var CSS='.sim{max-width:560px;max-width:clamp(300px,calc((100vh - 280px) * 1.18),560px);margin-left:auto!important;margin-right:auto!important}.sim{background:#070d1d;color:#fff;border-radius:18px;overflow:hidden;font-family:Arial,sans-serif;margin:24px 0}.sim canvas{display:block;width:100%}.sim .d{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:12px 6px}.sim .d b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.sim .d small{color:#93a3bd;font-size:11px}.sim .k{padding:0 16px 16px}.sim input{width:100%;accent-color:#D6336C}.sim .f{display:flex;gap:6px;margin-top:8px}.sim button{flex:1;background:#17213a;color:#fff;border:1px solid #2c3a5c;border-radius:999px;padding:10px 2px;font:700 12px Arial}.sim button.p{background:#D6336C;border-color:#D6336C}',HTML='<div class="sim"><canvas data-c width="900" height="760"></canvas>\n<div class="d"><div><b data-h></b><small>hora en Conil</small></div><div><b data-o></b><small>Sol tapado</small></div><div><b data-n></b><small>para la totalidad</small></div></div>\n<div class="k"><input data-r type="range" aria-label="Hora del eclipse"><div class="f"><button type="button" class="p" data-play>▶ Reproducir</button><button type="button" data-t="34800">Inicio</button><button type="button" data-t="38701">Anillo</button><button type="button" data-t="38820">Totalidad</button><button type="button" data-t="43200">Final</button></div></div></div>';
function montar(marca){
if(!document.getElementById("sim-css")){var st=document.createElement("style");st.id="sim-css";st.textContent=CSS;document.head.appendChild(st)}
var tmp=document.createElement("div");tmp.innerHTML=HTML;var box=tmp.firstChild;marca.replaceWith(box);
var q_=function(s){return box.querySelector(s)},cv=q_('[data-c]'),x=cv.getContext('2d'),W=900,H=760,logo=new Image();logo.src="/icons/logo-white.png";
var C1=34800,C2=38701,MX=38822,C3=38942,C4=43200,S=92,M=97,r=q_('[data-r]');r.min=C1;r.max=C4;r.value=36900;
var st=[];for(var i=0;i<110;i++)st.push([Math.abs(Math.sin(i*12.9898)*43758.5453)%1*W,Math.abs(Math.sin(i*78.233)*12543.123)%1*430,(i%3)*.6+.6]);
function off(t){var K=[[C1,-(S+M)],[C2,-(M-S)],[MX,0],[C3,M-S],[C4,S+M]];for(var i=1;i<5;i++)if(t<=K[i][0])return K[i-1][1]+(K[i][1]-K[i-1][1])*(t-K[i-1][0])/(K[i][0]-K[i-1][0]);return S+M}
function cover(d){d=Math.abs(d);if(d>=S+M)return 0;if(d<=M-S)return 1;var a=S*S*Math.acos((d*d+S*S-M*M)/(2*d*S)),b=M*M*Math.acos((d*d+M*M-S*S)/(2*d*M)),k=.5*Math.sqrt((-d+S+M)*(d+S-M)*(d-S+M)*(d+S+M));return (a+b-k)/(Math.PI*S*S)}
function mix(a,b,k){return 'rgb('+a.map(function(v,i){return Math.round(v+(b[i]-v)*k)})+')'}
function circ(cx,cy,R,f){x.fillStyle=f;x.beginPath();x.arc(cx,cy,R,0,7);x.fill()}
function glow(cx,cy,r0,r1,c){var g=x.createRadialGradient(cx,cy,r0,cx,cy,r1);g.addColorStop(0,c);g.addColorStop(1,'rgba(255,255,255,0)');circ(cx,cy,r1,g)}
function draw(){var t=+r.value,d=off(t),c=cover(d),total=t>=C2&&t<=C3,k=total?1:Math.pow(c,5)*.82,cx=450,cy=300,i;
var g=x.createLinearGradient(0,0,0,600);g.addColorStop(0,mix([38,110,190],[3,7,24],k));g.addColorStop(1,mix([170,212,240],[190,105,60],k));x.fillStyle=g;x.fillRect(0,0,W,H);
if(k>.6){x.globalAlpha=(k-.6)*2.5;st.forEach(function(s){circ(s[0],s[1],s[2],'#fff')});circ(150,420,4,'#fff');x.globalAlpha=1}
if(total){glow(cx,cy,M,330,'rgba(215,230,255,.55)');glow(cx,cy,M,170,'rgba(255,255,255,.9)');x.lineCap='round';for(i=0;i<140;i++){var a=i*.0449*(1+(i%5)*.002),L=25+(i*37%90)*(1+Math.abs(Math.cos(a))*1.2);x.strokeStyle='rgba(235,242,255,.13)';x.lineWidth=2+i%4;x.beginPath();x.moveTo(cx+Math.cos(a)*M,cy+Math.sin(a)*M);x.quadraticCurveTo(cx+Math.cos(a)*(M+L*.6),cy+Math.sin(a)*(M+L*.6),cx+Math.cos(a+.09)*(M+L),cy+Math.sin(a+.09)*(M+L));x.stroke()}}
else{glow(cx,cy,S*.8,S*2.6,'rgba(255,240,200,'+(.8*(1-c*.8))+')');var sg=x.createRadialGradient(cx,cy,0,cx,cy,S);sg.addColorStop(0,'#fffdf0');sg.addColorStop(.75,'#ffe27a');sg.addColorStop(1,'#ffab2e');circ(cx,cy,S,sg)}
if(total||c>.0){x.save();if(!total&&c<.9){x.beginPath();x.arc(cx,cy,S+1,0,7);x.clip()}circ(cx+d,cy,M,total?'#02040a':mix([30,50,80],[2,4,10],c));x.restore()}
var ring=Math.min(Math.abs(t-C2),Math.abs(t-C3));if(ring<12){var dx=t<MX?M:-M;glow(cx+dx,cy,3,75,'rgba(255,255,255,'+(1-ring/14)+')');circ(cx+dx,cy,9,'#fff')}
x.fillStyle=mix([35,120,160],[14,22,45],k);x.fillRect(0,600,W,100);for(i=0;i<40;i++){x.fillStyle='rgba(255,255,255,'+(.22*(1-k*.6))+')';x.fillRect((i*233)%880,610+(i*47)%80,20+i%5*9,2)}
x.fillStyle=mix([214,178,120],[24,18,22],k);x.beginPath();x.moveTo(0,760);x.lineTo(0,650);x.bezierCurveTo(130,640,230,700,420,695);x.bezierCurveTo(600,690,700,720,900,700);x.lineTo(900,760);x.fill();
x.save();x.translate(450,330);x.rotate(-.42);x.globalAlpha=.13;x.fillStyle='#fff';x.font='bold 62px Arial';x.textAlign='center';x.fillText('CONIL VACACIONES',0,190);x.fillText('CONIL VACACIONES',0,-190);x.restore();
x.globalAlpha=.9;if(logo.width)x.drawImage(logo,24,24,76,76*logo.height/logo.width);x.fillStyle='#fff';x.font='bold 26px Arial';x.textAlign='right';x.fillText('conilvacaciones.github.io',876,742);x.globalAlpha=1;
x.textAlign='center';x.font='bold 30px Arial';x.fillText(total?'TOTALIDAD':c>0?'Fase parcial':'Sin eclipse',450,62);
function p(v){return ('0'+v).slice(-2)}q_('[data-h]').textContent=p(t/3600|0)+':'+p((t/60|0)%60)+':'+p(t%60);q_('[data-o]').textContent=(total?100:Math.min(99,Math.floor(c*100)))+' %';
var q=C2-t;q_('[data-n]').textContent=q>0?(q/60|0)+':'+p(q%60)+' min':total?'¡Ahora!':'Ya pasó'}
var timer;r.oninput=draw;logo.onload=draw;draw();
q_('[data-play]').onclick=function(){var b=this;if(timer){clearInterval(timer);timer=0;b.textContent='▶ Reproducir';return}if(+r.value>=C4)r.value=C1;b.textContent='❚❚ Pausa';timer=setInterval(function(){if(!box.isConnected){clearInterval(timer);return}var t=+r.value,step=(t>C2-40&&t<C3+40)?3:45;r.value=t+step;draw();if(t>=C4)b.click()},50)};
box.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){r.value=b.dataset.t;draw()}});
}
function buscar(){document.querySelectorAll("p").forEach(function(p){if(p.textContent.trim()==="[simulador-eclipse]")montar(p)})}
new MutationObserver(buscar).observe(document.body,{childList:true,subtree:true});
buscar();
})();
