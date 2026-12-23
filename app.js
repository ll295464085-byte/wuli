'use strict';
const $=id=>document.getElementById(id), P=Physics, colors={重力:'#dc5159',绳拉力:'#8a57ce',速度:'#168b76',加速度:'#d58b23'};
let id='fall',params,model,t=0,playing=false,last=0,node=0;
const presets={fall:{h:20,m:2,g:10,text:'质量 2 kg 的物体从 20 m 高处由静止释放，g = 10 m/s²。求落地前速度与下落时间。'},projectile:{h:20,v:10,m:1,g:10,text:'从 20 m 高处以 10 m/s 的水平速度抛出物体，g = 10 m/s²。观察落地时间、水平位移和速度。'},circle:{r:1,v:Math.sqrt(50),m:1,g:10,text:'长 1 m 的轻绳系着 1 kg 小球，从最低点以 √50 m/s 的速度出发，g = 10 m/s²。观察最高点绳拉力是否为零。'}};
const icons={fall:'↓',projectile:'⌒',circle:'◯'};
function setExperiment(key){id=key;params=P.defaults(id);$('question').hidden=true;renderNav();const d=P.definitions[id];$('category').textContent=d.category;$('exp-title').textContent=d.name;$('description').textContent=d.description;$('formula').textContent=d.formula;$('assumption').textContent=d.assumption;renderParams();rebuild();}
function renderNav(){$('experiments').replaceChildren();for(const [key,d] of Object.entries(P.definitions)){const b=document.createElement('button');b.className='nav-item'+(key===id?' active':'');b.innerHTML='<span class="nav-icon">'+icons[key]+'</span><span>'+d.name+'<small>'+d.category+'</small></span>';b.setAttribute('aria-current',key===id?'page':'false');b.onclick=()=>setExperiment(key);$('experiments').append(b);}}
function renderParams(){$('params').replaceChildren();for(const [key,label,unit,min,max,step] of P.definitions[id].params){const el=document.createElement('div');el.className='param';el.innerHTML='<div class="param-line"><label for="num-'+key+'">'+label+'</label><div><input type="number" id="num-'+key+'" step="any" min="'+min+'" max="'+max+'" aria-label="'+label+'"><span class="unit">'+unit+'</span></div></div><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" aria-label="'+label+'">';const num=el.querySelector('input[type=number]'),range=el.querySelector('input[type=range]');num.value=Number(params[key].toFixed(6));range.value=params[key];range.oninput=()=>{params[key]=+range.value;num.value=params[key];$('question').hidden=true;rebuild();};num.onchange=()=>{if(num.value.trim()===''||!Number.isFinite(+num.value))num.value=params[key];params[key]=P.clamp(+num.value,min,max);num.value=params[key];range.value=params[key];$('question').hidden=true;rebuild();};$('params').append(el);}}
function rebuild(){playing=false;t=0;node=0;model=P.create(id,params);$('duration').textContent=model.duration.toFixed(2)+' 秒';$('markers').replaceChildren();$('node-links').replaceChildren();$('node-count').textContent=model.markers.length+' 个节点';model.markers.forEach((event,i)=>{const b=document.createElement('button');b.className='marker';b.style.left=(event.t/model.duration*100)+'%';b.title=event.label+' · '+event.t.toFixed(3)+' 秒';b.setAttribute('aria-label',b.title);b.onclick=()=>jump(event.t);$('markers').append(b);const link=document.createElement('button');link.textContent=event.label;link.onclick=()=>jump(event.t);$('node-links').append(link);});render();}
function jump(value){playing=false;t=P.clamp(value,0,model.duration);render();}
function format(n){return (Math.abs(n)<0.0005?0:n).toFixed(2);}
function fit(canvas){const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),dpr=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);return {c,w,h};}
function line(c,x,y,X,Y,color,width=1,dash=[]){c.beginPath();c.setLineDash(dash);c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);}
function text(c,txt,x,y,color='#617c96',size=11){c.font=size+'px "Microsoft YaHei",sans-serif';c.fillStyle=color;c.fillText(txt,x,y);}
function arrow(c,x,y,dx,dy,color,label,k,w,h,offset=0){let n=Math.hypot(dx,dy);if(n<1e-7)return;let len=n*k;let ux=dx/n,uy=dy/n;let ox=-uy*offset,oy=ux*offset;let ex=x+ox+ux*len,ey=y+oy+uy*len;line(c,x+ox,y+oy,ex,ey,color,2.6);let head=Math.min(9,len*.45);c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-ux*head-uy*head*.55,ey-uy*head+ux*head*.55);c.lineTo(ex-ux*head+uy*head*.55,ey-uy*head-ux*head*.55);c.closePath();c.fillStyle=color;c.fill();let tx=P.clamp(ex+6,4,w-95),ty=P.clamp(ey+(uy>0?14:-7),16,h-35);c.font='11px sans-serif';const tw=c.measureText(label).width;c.fillStyle='#ffffffea';c.fillRect(tx-2,ty-11,tw+4,15);text(c,label,tx,ty,color);}
function drawScene(s){const {c,w,h}=fit($('scene')),b=model.bounds,m=params.m,g=params.g,margin=64;
 c.fillStyle='#f7faff';c.fillRect(0,0,w,h);
 const wx=id==='fall'?Math.max(b.ymax*.8,1):b.xmax-b.xmin, wy=b.ymax-b.ymin;
 const scale=Math.min(Math.max(35,w-margin*2)/wx,Math.max(35,h-margin*2)/wy),cx=id==='fall'?0:(b.xmax+b.xmin)/2,cy=(b.ymax+b.ymin)/2;
 const X=x=>w/2+(x-cx)*scale,Y=y=>h/2-(y-cy)*scale;
 const interval=Math.pow(10,Math.floor(Math.log10(48/scale)));const grid=48/scale/interval>5?interval*5:48/scale/interval>2?interval*2:interval;
 const minx=cx-w/(2*scale),maxx=cx+w/(2*scale),miny=cy-h/(2*scale),maxy=cy+h/(2*scale);
 for(let x=Math.floor(minx/grid)*grid;x<=maxx;x+=grid){line(c,X(x),0,X(x),h,'#e3ebf3');if(X(x)>25&&X(x)<w-20)text(c,Number(x.toFixed(3))+'',X(x)+3,Y(0)+14);}
 for(let y=Math.max(0,Math.floor(miny/grid)*grid);y<=maxy;y+=grid){line(c,0,Y(y),w,Y(y),'#e3ebf3');if(Y(y)>35&&Y(y)<h-20)text(c,Number(y.toFixed(3))+'',9,Y(y)-4);}
 if(id!=='circle'){c.fillStyle='#dce6ee';c.fillRect(0,Y(0),w,Math.max(0,h-Y(0)));line(c,0,Y(0),w,Y(0),'#8ea7bc',2);text(c,'地面',14,Y(0)+20);line(c,X(0),Y(params.h),X(0),Y(0),'#8ea7bc',1,[4,4]);if(id==='projectile'){c.fillStyle='#b8c9d8';c.fillRect(X(0)-22,Y(params.h),22,Math.max(0,Y(0)-Y(params.h)));}text(c,'起点',X(0)+12,Y(params.h)-12);}
 else{const r=params.r;c.beginPath();c.arc(X(0),Y(r),r*scale,0,Math.PI*2);c.strokeStyle='#b1c5d8';c.setLineDash([6,5]);c.lineWidth=1.5;c.stroke();c.setLineDash([]);line(c,X(0)-10,Y(r),X(0)+10,Y(r),'#7f99b1');line(c,X(0),Y(r)-10,X(0),Y(r)+10,'#7f99b1');text(c,'支点',X(0)+12,Y(r)-9);text(c,'最高点',X(0)+11,Y(2*r)-10);text(c,'最低点',X(0)+11,Y(0)+19);line(c,X(0),Y(r),X(s.x),Y(s.y),'#7a90a7',2);}
 if($('trail').checked){c.beginPath();for(let i=0;i<=100;i++){let a=model.state(t*i/100),x=X(a.x),y=Y(a.y);if(!i)c.moveTo(x,y);else c.lineTo(x,y);}c.lineWidth=3;c.strokeStyle='#6fa8dc';c.stroke();}
 const x=X(s.x),y=Y(s.y);c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fillStyle='#216dcc';c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();
 const maxV=id==='circle'?params.v:Math.hypot(params.v||0,Math.sqrt(2*g*params.h));const maxF=id==='circle'?m*(params.v**2/params.r+g):m*g;const cap=Math.min(65,h*.15,w*.13);
 if($('forces').checked){s.forces.forEach((f,i)=>arrow(c,x,y,f.x,-f.y,colors[f.name],f.name+' '+format(Math.hypot(f.x,f.y))+' N',cap/Math.max(maxF,1),w,h,i===0?0:7));}
 if($('velocity').checked)arrow(c,x,y,s.vx,-s.vy,colors.速度,'速度',cap/Math.max(maxV,1),w,h,-9);
 if($('acceleration').checked)arrow(c,x,y,s.ax,-s.ay,colors.加速度,'加速度',cap/Math.max(maxF/m+g,1),w,h,15);
}
function drawGraph(s){const {c,w,h}=fit($('graph')),L=42,R=16,T=12,B=28, W=w-L-R,H=h-T-B;
 const total=model.state(0).kinetic+model.state(0).potential||1;const Y=e=>T+H*(1-e/total),X=t=>L+W*t/model.duration;
 for(let i=0;i<=2;i++){const e=total*i/2;line(c,L,Y(e),w-R,Y(e),'#e4ebf3');text(c,format(e),3,Y(e)+4);}
 text(c,'能量 / J',3,10);text(c,'0',L,h-8);text(c,model.duration.toFixed(2)+' s',w-R-38,h-8);
 for(const [key,color] of [['kinetic','#1671c9'],['potential','#db8e27']]){c.beginPath();for(let i=0;i<=130;i++){const tt=model.duration*i/130,a=model.state(tt);if(i===0)c.moveTo(X(tt),Y(a[key]));else c.lineTo(X(tt),Y(a[key]));}c.strokeStyle=color;c.lineWidth=2;c.stroke();}
 line(c,X(t),T,X(t),h-B,'#718499',1,[3,4]);for(const [key,color] of [['kinetic','#1671c9'],['potential','#db8e27']]){c.beginPath();c.arc(X(t),Y(s[key]),4,0,Math.PI*2);c.fillStyle=color;c.fill();}
}
function render(){if(!model)return;const s=model.state(t);$('play').textContent=playing?'Ⅱ 暂停':'▶ 播放';$('status').textContent=playing?'仿真进行中':t>=model.duration-1e-8?'仿真结束':t===0?'等待播放':'已暂停';$('time').textContent=format(t)+' s';$('seek').value=Math.round(t/model.duration*10000);
 node=0;model.markers.forEach((e,i)=>{if(e.t<=t+1e-8)node=i;});const event=model.markers[node];$('node-title').textContent=event.label;$('node-detail').textContent=event.detail;
 Array.from($('markers').children).forEach((el,i)=>el.classList.toggle('active',i===node));Array.from($('node-links').children).forEach((el,i)=>el.classList.toggle('active',i===node));
 const rows=[['速度大小',Math.hypot(s.vx,s.vy),'m/s'],['高度',s.y,'m'],['水平位置',s.x,'m'],['加速度大小',Math.hypot(s.ax,s.ay),'m/s²'],['重力',params.m*params.g,'N'],id==='circle'?['绳拉力',s.tension,'N']:['竖直速度',s.vy,'m/s']];
 $('data').innerHTML=rows.map(([name,val,unit])=>'<div class="metric"><span>'+name+'</span><strong>'+format(val)+'</strong><small>'+unit+'</small></div>').join('');
 const items=[];if($('forces').checked)items.push(...s.forces.map(f=>f.name));if($('velocity').checked)items.push('速度');if($('acceleration').checked)items.push('加速度');$('legend').innerHTML=items.map(name=>'<span><i class="dot" style="background:'+colors[name]+'"></i>'+name+'</span>').join('');$('legend').hidden=items.length===0;
 drawScene(s);drawGraph(s);
}
$('play').onclick=()=>{if(t>=model.duration-1e-8)t=0;playing=!playing;last=performance.now();render();};
$('reset').onclick=()=>jump(0);$('back').onclick=()=>jump(t-1/60);$('forward').onclick=()=>jump(t+1/60);$('seek').oninput=()=>jump(+$('seek').value/10000*model.duration);
$('defaults').onclick=()=>{params=P.defaults(id);$('question').hidden=true;renderParams();rebuild();};
$('preset').onclick=()=>{const {text,...p}=presets[id];params=p;$('question').hidden=false;$('question').textContent=text;renderParams();rebuild();};
for(const key of ['forces','velocity','acceleration','trail','autopause'])$(key).onchange=render;
function animate(now){if(playing){let next=Math.min(model.duration,t+Math.min(.1,Math.max(0,(now-last)/1000))*+$('speed').value);if($('autopause').checked){const mark=model.markers.find(e=>e.t>t+1e-8&&e.t<=next+1e-8);if(mark){next=mark.t;playing=false;}}t=next;if(t>=model.duration-1e-8)playing=false;render();}last=now;requestAnimationFrame(animate);}
window.addEventListener('resize',render);document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;render();}});
setExperiment('fall');requestAnimationFrame(animate);
