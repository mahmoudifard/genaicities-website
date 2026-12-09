/* GenAI Cities sample visuals: 3D grids/towers on canvas, SVG charts with tooltips, sliders. No dependencies. */
(function(){
const V=window.V={};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=V.fmt=(v,d)=>{if(v==null||isNaN(v))return'–';const a=Math.abs(v);if(d!=null)return v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});return a>=1e6?(v/1e6).toFixed(a>=1e7?0:1)+'M':(a<10&&v%1)?v.toFixed(1):Math.round(v).toLocaleString('en-US')};
const RAMP=[[29,78,216],[124,58,237],[219,39,119],[245,158,11]];
V.ramp=function(t){t=Math.max(0,Math.min(1,t));const s=t*(RAMP.length-1),i=Math.min(RAMP.length-2,Math.floor(s)),f=s-i,a=RAMP[i],b=RAMP[i+1];return[0,1,2].map(k=>Math.round(a[k]+(b[k]-a[k])*f))};
const rgb=(c,m)=>`rgb(${c.map(x=>Math.min(255,Math.round(x*m))).join(',')})`;
const hex=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
/* tooltip */
let tip;function T(html,x,y){if(!tip){tip=document.createElement('div');tip.className='vtip';document.body.appendChild(tip)}tip.innerHTML=html;tip.style.display='block';const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.min(innerWidth-w-8,Math.max(8,x+14))+'px';tip.style.top=Math.max(8,y-h-12)+'px'}
function TH(){if(tip)tip.style.display='none'}
V.tip=T;V.untip=TH;
function onResize(el,fn){let t;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(fn,60)}).observe(el)}
/* ---------- 3D bar grid / towers (canvas, orthographic, drag to rotate) ---------- */
V.grid3d=function(el,o){
  const rows=o.rows,cols=o.cols,D=o.data,R=rows.length,C=cols.length;
  let mx=0;D.forEach(r=>r.forEach(v=>mx=Math.max(mx,v||0)));
  const cv=document.createElement('canvas');el.appendChild(cv);const g=cv.getContext('2d');
  let W,H,dpr,yaw=o.yaw??-0.75,pitch=o.pitch??0.62,drag=null,moved=0,grow=reduce?1:0,hover=null,sel=o.selected??null,faces=[],spin=!reduce&&o.spin!==false;
  const gap=o.gap??0.18,hmax=o.hmax??(o.towers?3.2:2.4);
  const color=(r,c,v)=>o.colors?hex(typeof o.colors==='function'?o.colors(r,c,v):o.colors[o.colorBy==='row'?r:c]):V.ramp(v/mx);
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=el.clientWidth;H=el.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px'}
  size();onResize(el,size);
  function P(x,y,z,S,cx,cy){const cy_=Math.cos(yaw),sy=Math.sin(yaw);const xr=x*cy_-z*sy,zr=x*sy+z*cy_;return[cx+xr*S,cy-y*S*Math.cos(pitch)+zr*S*Math.sin(pitch),zr]}
  function draw(){
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const span=Math.max(C,R*(o.rowGap||1));const S=Math.min(W/(span*1.12),H/(span*0.62+hmax*1.1)*(o.zoom||1));
    const cx=W/2,cy=H*(o.cy||0.62);const ox=-C/2,oz=-R*(o.rowGap||1)/2;
    g.lineWidth=1;g.strokeStyle=o.floor||'rgba(160,180,255,.18)';
    for(let i=0;i<=C;i++){const a=P(ox+i,0,oz,S,cx,cy),b=P(ox+i,0,oz+R*(o.rowGap||1),S,cx,cy);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
    for(let j=0;j<=R;j++){const a=P(ox,0,oz+j*(o.rowGap||1),S,cx,cy),b=P(ox+C,0,oz+j*(o.rowGap||1),S,cx,cy);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
    const boxes=[];
    for(let r=0;r<R;r++)for(let c=0;c<C;c++){const v=D[r][c]||0;const h=Math.max(0.02,v/mx*hmax*grow);const x0=ox+c+gap/2,x1=ox+c+1-gap/2,z0=oz+r*(o.rowGap||1)+gap/2,z1=z0+1-gap;
      const ctr=P((x0+x1)/2,0,(z0+z1)/2,S,cx,cy);boxes.push({r,c,v,h,x0,x1,z0,z1,d:ctr[2]})}
    boxes.sort((a,b)=>a.d-b.d);faces=[];
    for(const b of boxes){const col=color(b.r,b.c,b.v);const on=(hover&&hover.r===b.r&&hover.c===b.c)||(sel&&sel.r===b.r&&sel.c===b.c);const dim=(o.dimOthers&&sel&&!on)?.55:1;
      const pts=(x,z,y)=>P(x,y,z,S,cx,cy);
      const sides=[[[b.x0,b.z1],[b.x1,b.z1],0,1],[[b.x1,b.z0],[b.x1,b.z1],1,0],[[b.x0,b.z0],[b.x1,b.z0],0,-1],[[b.x0,b.z0],[b.x0,b.z1],-1,0]];
      for(const[s0,s1,nx,nz]of sides){const nzr=nx*Math.sin(yaw)+nz*Math.cos(yaw);if(nzr<=0)continue;const shade=(.55+.3*Math.abs(nx*Math.cos(yaw)-nz*Math.sin(yaw)))*dim;
        const q=[pts(s0[0],s0[1],0),pts(s1[0],s1[1],0),pts(s1[0],s1[1],b.h),pts(s0[0],s0[1],b.h)];poly(q,rgb(col,shade))}
      const top=[pts(b.x0,b.z0,b.h),pts(b.x1,b.z0,b.h),pts(b.x1,b.z1,b.h),pts(b.x0,b.z1,b.h)];poly(top,rgb(col,(on?1.25:1.05)*dim),on);faces.push({q:top,b});
      if(o.tags&&o.tags(b)){const t=P((b.x0+b.x1)/2,b.h+0.25,(b.z0+b.z1)/2,S,cx,cy);label(o.tags(b),t[0],t[1],on)}}
    g.fillStyle=o.axisInk||'rgba(220,226,255,.8)';g.font='11px Instrument Sans,Arial,sans-serif';g.textAlign='center';
    const ce=o.colEvery||1;for(let c=0;c<C;c+=ce){if(!cols[c])continue;const p=P(ox+c+.5,0,oz+R*(o.rowGap||1)+0.7,S,cx,cy);g.fillText(cols[c],p[0],p[1]+4)}
    if(R>1)for(let r=0;r<R;r++){const p=P(ox-0.8,0,oz+r*(o.rowGap||1)+.5,S,cx,cy);g.fillText(rows[r],p[0],p[1]+4)}
  }
  function poly(q,fill,stroke){g.beginPath();g.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)g.lineTo(q[i][0],q[i][1]);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke?'#fff':'rgba(0,0,0,.18)';g.lineWidth=stroke?1.6:.6;g.stroke()}
  function label(t,x,y,on){g.font='600 12px Instrument Sans,Arial,sans-serif';const w=g.measureText(t).width+12;g.fillStyle=on?'rgba(219,39,119,.92)':'rgba(7,11,26,.8)';g.strokeStyle=on?'#FF5C9A':'rgba(167,139,250,.6)';g.beginPath();g.roundRect?g.roundRect(x-w/2,y-20,w,20,6):g.rect(x-w/2,y-20,w,20);g.fill();g.stroke();g.fillStyle='#fff';g.textAlign='center';g.fillText(t,x,y-6)}
  function inside(q,x,y){let s=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[xi,yi]=q[i],[xj,yj]=q[j];if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))s=!s}return s}
  function pick(e){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(let i=faces.length-1;i>=0;i--)if(inside(faces[i].q,x,y))return faces[i].b;return null}
  cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0;spin=false;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);yaw+=dx*.008;pitch=Math.max(.25,Math.min(1.2,pitch+dy*.005));drag=[e.clientX,e.clientY];TH();return}
    const b=pick(e);hover=b?{r:b.r,c:b.c}:null;cv.style.cursor=b?'pointer':'grab';if(b)T(o.tip?o.tip(b.r,b.c,b.v):`<b>${rows[b.r]} · ${cols[b.c]}</b><br>${fmt(b.v)}`,e.clientX,e.clientY);else TH()});
  cv.addEventListener('pointerup',e=>{drag=null;if(moved<6){const b=pick(e);if(b){sel={r:b.r,c:b.c};o.onPick&&o.onPick(b.r,b.c,b.v)}}});
  cv.addEventListener('pointerleave',()=>{hover=null;TH()});
  (function loop(){if(grow<1)grow=Math.min(1,grow+.025);if(spin)yaw+=.0022;draw();requestAnimationFrame(loop)})();
  return{select(r,c){sel={r,c};},set(d){D.splice(0,D.length,...d);mx=0;D.forEach(r=>r.forEach(v=>mx=Math.max(mx,v||0)))}};
};
/* ---------- SVG helpers ---------- */
const NS='http://www.w3.org/2000/svg';
function svg(el,h){el.innerHTML='';const W=el.clientWidth||600;const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${W} ${h}`);s.setAttribute('width','100%');s.setAttribute('height',h);el.appendChild(s);return[s,W]}
function add(p,t,a,txt){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;p.appendChild(e);return e}
function ticks(max,n){if(!(max>0))max=1;const raw=max/n,p=Math.pow(10,Math.floor(Math.log10(raw))),m=[1,2,2.5,5,10].find(m=>m*p>=raw)*p;const t=[];for(let v=0;v<=max+1e-9;v+=m)t.push(v);if(t[t.length-1]<max)t.push(t[t.length-1]+m);return t}
function legend(el,series){if(series.length<2)return;const L=document.createElement('div');L.className='vleg';L.innerHTML=series.map(s=>`<span><i style="background:${s.color}${s.dash?';background:repeating-linear-gradient(90deg,'+s.color+' 0 4px,transparent 4px 7px)':''}"></i>${s.name}</span>`).join('');el.appendChild(L)}
/* bars (grouped or stacked) */
V.bars=function(el,o){const draw=()=>{const H=o.height||240,[s,W]=svg(el,H);const m={l:44,r:10,t:22,b:26};const L=o.labels,S=o.series;const n=L.length;
  const tot=L.map((_,i)=>o.stack?S.reduce((a,x)=>a+(x.values[i]||0),0):Math.max(...S.map(x=>x.values[i]||0)));const tk=ticks(Math.max(...tot)*1.05,4),top=tk[tk.length-1];
  const y=v=>H-m.b-(v/top)*(H-m.t-m.b),bw=(W-m.l-m.r)/n;
  tk.forEach(v=>{add(s,'line',{x1:m.l,x2:W-m.r,y1:y(v),y2:y(v),stroke:'currentColor','stroke-opacity':.1});add(s,'text',{x:m.l-6,y:y(v)+4,'text-anchor':'end',class:'vax'},o.yfmt?o.yfmt(v):fmt(v))});
  L.forEach((lab,i)=>{const every=o.every||Math.ceil(n/(W/46));if(i%every===0)add(s,'text',{x:m.l+bw*i+bw/2,y:H-8,'text-anchor':'middle',class:'vax'},lab);
    let acc=0;S.forEach((se,k)=>{const v=se.values[i]||0;const w=o.stack?bw*.72:bw*.72/S.length;const x=m.l+bw*i+bw*.14+(o.stack?0:k*w);
      const r=add(s,'rect',{x:x,y:o.stack?y(acc+v)+1:y(v),width:Math.max(1,w-1.5),height:Math.max(0,(o.stack?y(acc)-y(acc+v)-1:y(0)-y(v))),rx:2,fill:typeof se.color==='function'?se.color(i):se.color,'fill-opacity':se.part&&se.part(i)?.45:1});
      if(se.part&&se.part(i))r.setAttribute('stroke',typeof se.color==='function'?se.color(i):se.color);
      if(o.stack)acc+=v;
      r.addEventListener('pointermove',e=>T(`<b>${lab}</b><br>${S.length>1?se.name+': ':''}${o.fmt?o.fmt(v):fmt(v)}${o.stack&&S.length>1?'<br><span class=vmu>Total '+fmt(tot[i])+'</span>':''}`,e.clientX,e.clientY));r.addEventListener('pointerleave',TH)});
    if(o.valueLabels)add(s,'text',{x:m.l+bw*i+bw/2,y:y(tot[i])-6,'text-anchor':'middle',class:'vval'},o.fmt?o.fmt(tot[i]):fmt(tot[i]))});
  if(o.ytitle)add(s,'text',{x:4,y:12,class:'vax'},o.ytitle);
  legend(el,S)};draw();onResize(el,draw)};
/* lines with crosshair */
V.line=function(el,o){const draw=()=>{const H=o.height||260,[s,W]=svg(el,H);const m={l:48,r:14,t:18,b:26};const L=o.labels,S=o.series,n=L.length;
  let mx=0,mn=o.min??0;S.forEach(se=>se.values.forEach(v=>{if(v!=null)mx=Math.max(mx,v)}));const tk=ticks((mx-mn)*1.05,4).map(v=>v+mn),top=tk[tk.length-1];
  const x=i=>m.l+(W-m.l-m.r)*i/(n-1),y=v=>H-m.b-((v-mn)/(top-mn))*(H-m.t-m.b);
  tk.forEach(v=>{add(s,'line',{x1:m.l,x2:W-m.r,y1:y(v),y2:y(v),stroke:'currentColor','stroke-opacity':.1});add(s,'text',{x:m.l-6,y:y(v)+4,'text-anchor':'end',class:'vax'},o.yfmt?o.yfmt(v):fmt(v))});
  if(o.ref!=null){add(s,'line',{x1:m.l,x2:W-m.r,y1:y(o.ref),y2:y(o.ref),stroke:'currentColor','stroke-dasharray':'4 4','stroke-opacity':.5});if(o.refLabel)add(s,'text',{x:W-m.r,y:y(o.ref)-6,'text-anchor':'end',class:'vax'},o.refLabel)}
  const every=o.every||Math.ceil(n/(W/60));L.forEach((l,i)=>{if(i%every===0)add(s,'text',{x:x(i),y:H-8,'text-anchor':'middle',class:'vax'},l)});
  S.forEach(se=>{let d='';se.values.forEach((v,i)=>{if(v==null)return;d+=(d&&se.values[i-1]!=null?'L':'M')+x(i).toFixed(1)+','+y(v).toFixed(1)});
    if(se.area){add(s,'path',{d:d+`L${x(se.values.length-1)},${y(mn)}L${x(se.values.findIndex(v=>v!=null))},${y(mn)}Z`,fill:se.color,'fill-opacity':.12})}
    add(s,'path',{d,fill:'none',stroke:se.color,'stroke-width':2.2,'stroke-dasharray':se.dash?'5 4':'none','stroke-linejoin':'round'})});
  const cr=add(s,'line',{y1:m.t,y2:H-m.b,stroke:'currentColor','stroke-opacity':0});const dots=S.map(se=>add(s,'circle',{r:4,fill:se.color,stroke:'var(--sf,#fff)','stroke-width':2,opacity:0}));
  const hit=add(s,'rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,fill:'transparent'});
  hit.addEventListener('pointermove',e=>{const r=s.getBoundingClientRect(),px=(e.clientX-r.left)*(W/r.width);const i=Math.max(0,Math.min(n-1,Math.round((px-m.l)/((W-m.l-m.r)/(n-1)))));cr.setAttribute('x1',x(i));cr.setAttribute('x2',x(i));cr.setAttribute('stroke-opacity',.3);
    S.forEach((se,k)=>{const v=se.values[i];if(v==null){dots[k].setAttribute('opacity',0);return}dots[k].setAttribute('cx',x(i));dots[k].setAttribute('cy',y(v));dots[k].setAttribute('opacity',1)});
    T(`<b>${L[i]}</b>`+S.filter(se=>se.values[i]!=null).map(se=>`<br><i class=vsw style="background:${se.color}"></i>${se.name}: ${o.fmt?o.fmt(se.values[i]):fmt(se.values[i])}`).join(''),e.clientX,e.clientY)});
  hit.addEventListener('pointerleave',()=>{TH();cr.setAttribute('stroke-opacity',0);dots.forEach(d=>d.setAttribute('opacity',0))});
  if(o.ytitle)add(s,'text',{x:4,y:12,class:'vax'},o.ytitle);legend(el,S)};draw();onResize(el,draw);return{redraw:draw}};
/* 2D heatmap */
V.heat=function(el,o){const draw=()=>{const R=o.rows.length,C=o.cols.length,W0=el.clientWidth||600,cw=Math.max(8,(W0-44)/C),ch=o.cell||22,H=R*ch+24;const[s,W]=svg(el,H);let mx=0;o.data.forEach(r=>r.forEach(v=>mx=Math.max(mx,v)));
  o.data.forEach((row,r)=>{add(s,'text',{x:36,y:r*ch+ch/2+4,'text-anchor':'end',class:'vax'},o.rows[r]);row.forEach((v,c)=>{const col=V.ramp(v/mx);const e=add(s,'rect',{x:40+c*cw,y:r*ch,width:cw-2,height:ch-2,rx:3,fill:`rgb(${col})`,'fill-opacity':.15+.85*(v/mx)});
    e.addEventListener('pointermove',ev=>T(`<b>${o.rows[r]} ${o.cols[c]}</b><br>${o.fmt?o.fmt(v):fmt(v)}`,ev.clientX,ev.clientY));e.addEventListener('pointerleave',TH)})});
  o.cols.forEach((l,c)=>{if(c%(o.colEvery||3)===0)add(s,'text',{x:40+c*cw+cw/2,y:R*ch+16,'text-anchor':'middle',class:'vax'},l)})};draw();onResize(el,draw)};
/* donut */
V.donut=function(el,o){const S=180,r=78,ir=50,tot=o.items.reduce((a,b)=>a+b[1],0);let a0=-Math.PI/2;const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${S} ${S}`);s.setAttribute('width',S);s.setAttribute('height',S);
  o.items.forEach(([lab,v,c])=>{const a1=a0+v/tot*Math.PI*2;const big=a1-a0>Math.PI?1:0;const p=(rr,a)=>[S/2+rr*Math.cos(a),S/2+rr*Math.sin(a)];const[x0,y0]=p(r,a0),[x1,y1]=p(r,a1),[x2,y2]=p(ir,a1),[x3,y3]=p(ir,a0);
    const e=add(s,'path',{d:`M${x0},${y0}A${r},${r} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${ir},${ir} 0 ${big} 0 ${x3},${y3}Z`,fill:c,stroke:'var(--sf,#fff)','stroke-width':2});
    e.addEventListener('pointermove',ev=>T(`<b>${lab}</b><br>${fmt(v)} (${(v/tot*100).toFixed(0)}%)`,ev.clientX,ev.clientY));e.addEventListener('pointerleave',TH);a0=a1});
  add(s,'text',{x:S/2,y:S/2-2,'text-anchor':'middle',class:'vdc'},o.center||fmt(tot));add(s,'text',{x:S/2,y:S/2+16,'text-anchor':'middle',class:'vax'},o.centerSub||'total');
  el.innerHTML='';const w=document.createElement('div');w.className='vdon';w.appendChild(s);const L=document.createElement('div');L.className='vdl';L.innerHTML=o.items.map(([l,v,c])=>`<div><i style="background:${c}"></i>${l}<b>${(v/tot*100).toFixed(0)}%</b></div>`).join('');w.appendChild(L);el.appendChild(w)};
/* horizontal bars */
V.hbar=function(el,o){const mx=Math.max(...o.items.map(i=>i[1]));el.innerHTML=o.items.map(([l,v,h],i)=>`<div class="vhr${h?' hot':''}" data-i="${i}"><span>${l}</span><i><b style="width:${v/mx*100}%"></b></i><em>${o.fmt?o.fmt(v):fmt(v)}</em></div>`).join('');
  if(o.onPick)el.querySelectorAll('.vhr').forEach(r=>r.addEventListener('click',()=>{el.querySelectorAll('.vhr').forEach(x=>x.classList.remove('sel'));r.classList.add('sel');o.onPick(+r.dataset.i)}))};
/* count-up */
V.count=function(){document.querySelectorAll('[data-count]').forEach(e=>{const t=+e.dataset.count,d=+(e.dataset.dec||0),pre=e.dataset.pre||'',suf=e.dataset.suf||'';if(reduce){e.textContent=pre+fmt(t,d)+suf;return}let s=null;const step=ts=>{s=s||ts;const p=Math.min(1,(ts-s)/1200),v=t*(1-Math.pow(1-p,3));e.textContent=pre+fmt(v,d)+suf;if(p<1)requestAnimationFrame(step)};
  new IntersectionObserver((en,ob)=>{if(en[0].isIntersecting){requestAnimationFrame(step);ob.disconnect()}}).observe(e)})};
/* sliders: bind range inputs to outputs and a compute fn */
V.bind=function(ids,fn){const els=ids.map(i=>document.getElementById(i));const run=()=>fn(...els.map(e=>+e.value));els.forEach(e=>e.addEventListener('input',run));run()};
document.addEventListener('DOMContentLoaded',()=>V.count());
})();
