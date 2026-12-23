'use strict';
const $=id=>document.getElementById(id),P=Physics,colors={重力:'#dc5159',绳拉力:'#8a57ce',轨道支持力:'#8a57ce',杆作用力:'#8a57ce',管壁作用力:'#8a57ce',外管壁作用力:'#7653c7',内管壁作用力:'#148a91',支持力:'#8a57ce',摩擦力:'#b07535','静摩擦力（平衡）':'#b07535',速度:'#168b76',加速度:'#d58b23'};
let id='fall',params,model,t=0,playing=false,last=0,samples=[],markerGroups=[],markerIndex=-1,markerPin=null;
const icons={cart:'▣',fall:'↓',upper:'↑',bounce:'↟',projectile:'⌒',slope:'∠',sport:'◇',circle:'◯'};
const variants={
 cart:[...['tape','gate','flash'].flatMap((device,i)=>[['槽码牵引',{drive:'pulley',device}],['斜面加速',{drive:'incline',device}],['水平匀速',{drive:'coast',device,v:1,mu:0}],['摩擦减速',{drive:'coast',device,v:1.5,mu:.1}]].map(([label,p])=>[['纸带','光电门','频闪'][i]+' · '+label,p]))],
 fall:[['等时间隔',{division:'time',h:20}],['等位移间隔',{division:'distance',h:20}]],
 upper:[['竖直上抛',{}]],
 bounce:[['速度保留 80%',{loss:'speed',percent:80}],['动能保留 50%',{loss:'energy',percent:50}],['完全弹性碰撞',{loss:'speed',percent:100}],['落地不反弹',{loss:'speed',percent:0}]],
 projectile:[['平抛',{}],['斜上抛',{angle:30}],['斜下抛',{angle:-30}]],
 slope:[['下坡抛体',{h:0,v:10,angle:0,beta:-30,g:10}],['垂直撞击斜面',{h:15,v:10,angle:0,beta:45,g:10}],['一般斜面抛体',{}]],
 sport:[['乒乓球 · 过网',{sport:'ping',aim:'target',h:.3,flight:.65,targetX:75,targetZ:20,g:10}],['乒乓球 · 擦网',{sport:'ping',aim:'free',h:.54,v:5,angle:0,azimuth:0,g:10}],['乒乓球 · 撞网',{sport:'ping',aim:'target',h:.1,flight:.15,targetX:75,targetZ:0,g:10}],['网球 · 过网',{sport:'tennis',aim:'target',h:1.2,flight:1.5,targetX:75,targetZ:20}]],
 circle:[...['string','track','rod','tube'].flatMap((constraint,i)=>{const name=['轻绳','单侧内轨','轻杆','双侧管套'][i],unilateral=i<2;return [[name+' · 完整圆周',{constraint}],[name+' · 最高点临界',{constraint,r:unilateral?2:10,g:10,v:unilateral?10:20}],[name+' · '+(unilateral?'侧点临界':'转折不脱轨'),{constraint,r:5,g:10,v:10}],[name+' · '+(unilateral?'过侧点脱离':'双向约束力'),{constraint,r:2,g:10,v:unilateral?8:9}]];})]
};
function setExperiment(key){id=key;const d=P.definitions[id];$('exp-title').textContent=d.name;$('variant').replaceChildren();variants[id].forEach(([label],i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=label;$('variant').append(o);});$('variant').value='0';$('variant-wrap').hidden=variants[id].length<=1;renderNav();rebuild();}
function renderNav(){$('experiments').replaceChildren();let group='';for(const [key,d] of Object.entries(P.definitions)){if(d.group!==group){group=d.group;const h=document.createElement('div');h.className='nav-group';h.textContent=group;$('experiments').append(h);}const b=document.createElement('button');b.className='nav-item'+(key===id?' active':'');b.innerHTML='<span class="nav-icon">'+icons[key]+'</span><span>'+d.name+'</span>';b.setAttribute('aria-current',key===id?'page':'false');b.onclick=()=>setExperiment(key);$('experiments').append(b);}}
function unitSpec(key,unit){
 if(key==='mu')return [100,'%'];
 if(key==='flight')return [1000,'ms'];
 if(key==='m'&&id==='cart'||key==='load')return [1000,'g'];
 if(key==='length'||key==='r'||key==='h'&&id==='sport')return [100,'cm'];
 if(key==='v'&&id==='cart')return [100,'cm/s'];
 if(key==='h'&&id==='bounce')return [1,'m'];
 if(key==='m')return [1,'kg'];
 return [1,unit];
}
function renderConditions(){
 const rows=$('conditions');rows.replaceChildren();
 for(const [key,label,unit,lo,hi,step,init,items] of P.definitions[id].params){
  if(id==='cart'&&((key==='load'&&params.drive!=='pulley')||(key==='theta'&&params.drive!=='incline')||(key==='flag'&&params.device!=='gate')||(['frequency','stride'].includes(key)&&params.device==='gate')))continue;
  if(id==='sport'&&((['v','angle','azimuth'].includes(key)&&params.aim==='target')||(['flight','targetX','targetZ'].includes(key)&&params.aim==='free')))continue;
  if(id==='fall'&&((key==='timeStep'&&params.division==='distance')||(key==='distanceStep'&&params.division==='time')))continue;
  if(items)continue;
  const term=document.createElement('dt'),value=document.createElement('dd'),field=document.createElement('div');field.className='parameter-field';term.textContent=label;field.append(term,value);rows.append(field);
  if(key==='g'){value.textContent='10 m/s²（固定）';continue;}
  const [factor,displayUnit]=unitSpec(key,unit),input=document.createElement('input'),decimal=key==='timeStep';
  const shownValue=()=>String(decimal?params[key]*factor:Math.round(params[key]*factor));
  input.type='number';input.step=decimal?'any':'1';input.min=String(decimal?lo*factor:Math.ceil(lo*factor-1e-9));input.max=String(decimal?hi*factor:Math.floor(hi*factor+1e-9));input.value=shownValue();input.setAttribute('aria-label',label+' '+displayUnit);
  input.onchange=()=>{const v=Number(input.value);if(input.value.trim()===''||!Number.isFinite(v)||(!decimal&&!Number.isInteger(v))||v<Number(input.min)||v>Number(input.max)){input.value=shownValue();$('parameter-status').textContent='请输入 '+input.min+' 至 '+input.max+' 的'+(decimal?'数值':'整数')+'。';return;}
   params[key]=v/factor;$('parameter-status').textContent='';buildModel();};
  const suffix=document.createElement('span');suffix.textContent=displayUnit;value.append(input,suffix);
 }
 $('assumption').textContent=P.definitions[id].assumption;
 $('energy-scope').textContent=id==='cart'?'仅小车 · 初始高度为势能零点':id==='sport'?'台面 / 场地为势能零点':id==='slope'?'斜面原点高度为势能零点':'地面 / 最低点为势能零点';
}
function renderFallData(){
 const panel=$('interval-panel');panel.hidden=id!=='fall';if(id!=='fall')return;
 const data=model.tables[0],head=$('interval-head'),body=$('interval-body');head.replaceChildren();body.replaceChildren();
 const hr=document.createElement('tr');for(const a of data.headers){const th=document.createElement('th');th.textContent=a;hr.append(th);}head.append(hr);
 // Keep very large simulations responsive while retaining all underlying interval calculations.
 const visible=data.rows.length>200?[...data.rows.slice(0,100),['…','…','…','…'],...data.rows.slice(-100)]:data.rows;
 for(const r of visible){const tr=document.createElement('tr');for(const a of r){const td=document.createElement('td');td.textContent=String(a);tr.append(td);}body.append(tr);}
 $('interval-note').textContent=data.note+(data.rows.length>200?' 表格展示首尾各100段，共 '+data.rows.length+' 段。':'');
}
function buildTimeline(){
 const track=$('timeline-markers');track.replaceChildren();markerGroups=[];markerIndex=-1;
 const width=Math.max(1,track.getBoundingClientRect().width-16),gap=Math.min(.25,26/width);
 const markers=model.markers;
 for(let i=0;i<markers.length;i++){
  const x=P.clamp(markers[i].t/model.duration,0,1),previous=markerGroups.at(-1);
  if(previous&&x-previous.x<gap){previous.last=i;continue;}
  markerGroups.push({x,first:i,last:i});
 }
 for(const [position,group] of markerGroups.entries()){
  const m=markers[group.first],button=document.createElement('button'),dot=document.createElement('span'),caption=document.createElement('span'),count=group.last-group.first+1;
  button.type='button';button.className='timeline-node';button.style.left=(group.x*100)+'%';button.setAttribute('aria-label',format(m.t)+' s '+m.label+(count>1?'，此处共 '+count+' 个节点':''));
  button.title=format(m.t)+' s · '+m.label+(count>1?'（另有 '+(count-1)+' 个相邻节点）':'');
  dot.className='node-dot';dot.textContent=count>1?String(count):'';
  caption.className='node-caption';caption.textContent=count>1?count+' 个节点':m.label;
  const before=position>0?(group.x-markerGroups[position-1].x)*width:Infinity,after=position+1<markerGroups.length?(markerGroups[position+1].x-group.x)*width:Infinity;
  if(Math.min(before,after)<Math.max(86,caption.textContent.length*12+14))caption.className+=' compact-caption';
  if(group.x<.04)caption.className+=' leading-caption';if(group.x>.96)caption.className+=' trailing-caption';
  button.append(dot,caption);button.onclick=()=>selectMarker(group.first);group.button=button;track.append(button);
 }
 renderTimeline();
}
function selectMarker(i){if(!model||!model.markers.length)return;markerPin=P.clamp(i,0,model.markers.length-1);playing=false;t=P.clamp(model.markers[markerPin].t,0,model.duration);render();}
function renderTimeline(){
 const list=model.markers;if(!list.length)return;
 // Use the most recent event passed; when explicitly clicked, preserve that exact node.
 let lo=0,hi=list.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].t<=t+1e-8)lo=mid+1;else hi=mid;}
 const i=markerPin===null?Math.max(0,lo-1):markerPin;if(i===markerIndex)return;
 markerIndex=i;const m=list[i];$('node-time').textContent=format(m.t)+' s';$('node-label').textContent=m.label;
 $('node-detail').textContent=m.detail;$('node-formula').textContent=m.formula;
 $('node-prev').disabled=i===0;$('node-next').disabled=i===list.length-1;
 for(const group of markerGroups){const selected=i>=group.first&&i<=group.last;group.button.className='timeline-node'+(selected?' active':'');group.button.setAttribute('aria-pressed',String(selected));}
}
function buildModel(){playing=false;t=0;markerPin=null;plotHover['motion-graph']=null;plotHover.graph=null;model=P.create(id,params);const times=Array.from({length:241},(_,i)=>model.duration*i/240);
 if(id==='bounce')for(const e of model.markers.filter(e=>/次反弹$|碰撞后停稳/.test(e.label)))times.push(Math.max(0,e.t-1e-7),e.t);
 samples=times.sort((a,b)=>a-b).map(tt=>model.state(tt));$('duration').textContent=model.duration.toFixed(2)+' s';renderFallData();buildTimeline();render();
}
function rebuild(){params={...P.defaults(id),...variants[id][Number($('variant').value)||0][1],g:10};$('parameter-status').textContent='';renderConditions();buildModel();}
function jump(value){playing=false;markerPin=null;t=P.clamp(value,0,model.duration);render();}
function showForces(){return $('forces').checked;}
function showVelocity(){return $('velocity').checked;}
function format(n){return (Math.abs(n)<0.0005?0:n).toFixed(2);}
function fit(canvas){const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),dpr=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);return {c,w,h};}
function line(c,x,y,X,Y,color,width=1,dash=[]){c.beginPath();c.setLineDash(dash);c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);}
function text(c,txt,x,y,color='#617c96',size=11){c.font=size+'px "Microsoft YaHei",sans-serif';c.fillStyle=color;c.fillText(txt,x,y);}
function arrow(c,x,y,dx,dy,color,label,k,w,h,offset=0){let n=Math.hypot(dx,dy);if(n<1e-7)return;let len=n*k;let ux=dx/n,uy=dy/n;let ox=-uy*offset,oy=ux*offset;let ex=x+ox+ux*len,ey=y+oy+uy*len;line(c,x+ox,y+oy,ex,ey,color,2.6);let head=Math.min(9,len*.45);c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-ux*head-uy*head*.55,ey-uy*head+ux*head*.55);c.lineTo(ex-ux*head+uy*head*.55,ey-uy*head-ux*head*.55);c.closePath();c.fillStyle=color;c.fill();c.font='11px sans-serif';const tw=c.measureText(label).width;let tx=P.clamp(ex+6,4,Math.max(4,w-tw-6)),ty=P.clamp(ey+(uy>0?14:-7),16,h-35);c.fillStyle='#ffffffea';c.fillRect(tx-2,ty-11,tw+4,15);text(c,label,tx,ty,color);}
function drawSport(s){
 const {c,w,h}=fit($('scene')),d=model.sport,{L,W,net,radius}=d;
 const maxZ=Math.max(W/2,Math.abs(d.nominal.z),Math.abs(s.z||0)),maxX=Math.max(L,d.nominal.x),maxY=Math.max(model.bounds.ymax,.2);
 const projectRaw=(x,y,z)=>[x+.48*z,-y+.38*z], bounds=[];
 for(const x of [0,maxX])for(const y of [0,maxY])for(const z of [-maxZ,maxZ])bounds.push(projectRaw(x,y,z));
 const minX=Math.min(...bounds.map(p=>p[0])),mx=Math.max(...bounds.map(p=>p[0])),minY=Math.min(...bounds.map(p=>p[1])),my=Math.max(...bounds.map(p=>p[1])),k=Math.min((w-65)/(mx-minX),(h-95)/(my-minY)),pr=(x,y,z)=>{const [a,b]=projectRaw(x,y,z);return [w/2+(a-(minX+mx)/2)*k,h/2+(b-(minY+my)/2)*k];};
 const polygon=(pts,fill,stroke)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();};
 c.fillStyle='#f7faff';c.fillRect(0,0,w,h);
 polygon([[0,0,-W/2],[L,0,-W/2],[L,0,W/2],[0,0,W/2]].map(p=>pr(...p)),'#398d8f','#f5ffff');line(c,...pr(0,0,0),...pr(L,0,0),'#c9f5eb',1,[4,4]);
 polygon([[L/2,0,-W/2],[L/2,net,-W/2],[L/2,net,W/2],[L/2,0,W/2]].map(p=>pr(...p)),'#e5edf0aa','#748e9e');for(let i=0;i<=12;i++){const z=-W/2+W*i/12;line(c,...pr(L/2,0,z),...pr(L/2,net,z),'#90a4b5',.7);}line(c,...pr(L/2,net,-W/2),...pr(L/2,net,W/2),'#fff',3);
 let [tx,ty]=pr(d.target.x,0,d.target.z);c.beginPath();c.arc(tx,ty,7,0,Math.PI*2);c.strokeStyle='#ffdd65';c.lineWidth=2.5;c.stroke();line(c,tx-10,ty,tx+10,ty,'#ffdd65');line(c,tx,ty-10,tx,ty+10,'#ffdd65');text(c,'目标',tx+10,ty-5,'#73510d');
 if($('trail').checked){c.beginPath();for(let i=0;i<=100;i++){const a=model.state(t*i/100),pos=pr(a.x,a.y,a.z);i?c.lineTo(...pos):c.moveTo(...pos);}c.lineWidth=2.5;c.strokeStyle='#276dcc';c.stroke();}
 const [x,y]=pr(s.x,s.y,s.z),[sx,sy]=pr(s.x,0,s.z);line(c,x,y,sx,sy,'#82939f',1,[3,4]);c.beginPath();c.arc(x,y,Math.max(5,Math.min(11,radius*k)),0,Math.PI*2);c.fillStyle='#f3ac32';c.fill();c.strokeStyle='#fff';c.stroke();
 const cap=Math.min(45,w*.10,h*.12),v0=Math.hypot(model.state(0).vx,model.state(0).vy,model.state(0).vz),m=model.state(0).forces[0].y/(-params.g);
 if(showForces())arrow(c,x,y,0,1,colors.重力,'重力 '+(m*params.g).toFixed(3)+' N',cap,w,h);
 if(showVelocity())arrow(c,x,y,s.vx+.48*s.vz,-s.vy+.38*s.vz,colors.速度,'速度',cap/Math.max(v0,Math.hypot(s.vx,s.vy,s.vz),1),w,h,-7);
 if($('acceleration').checked)arrow(c,x,y,0,1,colors.加速度,'加速度',cap,w,h,12);
 text(c,'纵向 x / 横向 z / 高度 y · 斜投影（球体示意放大）',12,h-13);
}
function drawScene(s){if(id==='cart'){drawCart(s);return;}if(id==='sport'){drawSport(s);return;}const {c,w,h}=fit($('scene')),b=model.bounds,m=params.m,g=params.g,margin=64;
 c.fillStyle='#f7faff';c.fillRect(0,0,w,h);
 const vertical=['fall','upper','bounce'].includes(id),wx=vertical?Math.max(b.ymax*.65,1):Math.max(.3,b.xmax-b.xmin),wy=Math.max(.3,b.ymax-b.ymin);
 const zoom=1,scale=Math.min(Math.max(35,w-margin*2)/wx,Math.max(35,h-margin*2)/wy)*zoom,cx=zoom>1?s.x:vertical?0:(b.xmax+b.xmin)/2,cy=zoom>1?s.y:(b.ymax+b.ymin)/2;
 const X=x=>w/2+(x-cx)*scale,Y=y=>h/2-(y-cy)*scale;
 const interval=Math.pow(10,Math.floor(Math.log10(48/scale))),grid=48/scale/interval>5?interval*5:48/scale/interval>2?interval*2:interval;
 const minx=cx-w/(2*scale),maxx=cx+w/(2*scale),miny=cy-h/(2*scale),maxy=cy+h/(2*scale);
 for(let x=Math.floor(minx/grid)*grid;x<=maxx;x+=grid)line(c,X(x),0,X(x),h,'#e3ebf3');
 for(let y=Math.floor(miny/grid)*grid;y<=maxy;y+=grid){line(c,0,Y(y),w,Y(y),'#e3ebf3');if(Y(y)>35&&Y(y)<h-20)text(c,Number(y.toFixed(3))+'',9,Y(y)-4);}
 if(id==='slope'){const k=model.slope;const left=Math.max(minx,0),right=maxx;c.beginPath();c.moveTo(X(left),Y(k*left));c.lineTo(X(right),Y(k*right));c.lineTo(X(right),h);c.lineTo(X(left),h);c.closePath();c.fillStyle='#dce6ee';c.fill();line(c,X(left),Y(k*left),X(right),Y(k*right),'#7893aa',2);const px=(s.x+k*s.y)/(1+k*k),py=k*px;line(c,X(s.x),Y(s.y),X(px),Y(py),'#c28d22',1.5,[4,3]);text(c,'垂距 '+format(s.distance)+' m',P.clamp(X((s.x+px)/2)+5,10,w-100),P.clamp(Y((s.y+py)/2)-5,18,h-20),'#9c6c19');}
 else if(id!=='circle'){c.fillStyle='#dce6ee';c.fillRect(0,Y(0),w,Math.max(0,h-Y(0)));line(c,0,Y(0),w,Y(0),'#8ea7bc',2);text(c,'地面',14,Y(0)+20);line(c,X(0),Y(params.h),X(0),Y(0),'#8ea7bc',1,[4,4]);text(c,'起点',X(0)+12,Y(params.h)-12);
 if(id==='fall'){const equalTime=model.division==='time',col=equalTime?'#327ac0':'#b87e21';text(c,(equalTime?'每 '+model.interval+' s 标记':'每 '+model.interval+' m 标记'),P.clamp(X(0)-90,8,w-220),22,col,12);
 let lastY=-Infinity;model.divisions.forEach((d,i)=>{const yy=Y(d.y);if(Math.abs(yy-lastY)<19&&i!==model.divisions.length-1)return;lastY=yy;line(c,X(0)-43,yy,X(0)-13,yy,col,2);text(c,d.partial?'末段不足':equalTime?format(d.t)+' s':Number(d.distance.toFixed(2))+' m',X(0)-100,yy+4,col,10);});}}
 else{const r=params.r,type=model.circle.type;if(type==='tube'){
 const centerX=X(0),centerY=Y(r),R=r*scale,gap=13;
 const ring=(radius,color,width,from=0,to=Math.PI*2)=>{c.beginPath();c.arc(centerX,centerY,radius,from,to);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 ring(R,'#dce9f3',2*gap);ring(R+gap,'#7653c7',3);ring(Math.max(1,R-gap),'#148a91',3);c.setLineDash([4,5]);ring(R,'#93a7b9',1);c.setLineDash([]);
 const phi=Math.PI/2-s.angle; // Canvas y 向下，最低点的极角为 π/2
 if(!s.detached&&Number.isFinite(phi)){if(s.outerWall>1e-7)ring(R+gap,'#7653c7',6,phi-.13,phi+.13);if(s.innerWall>1e-7)ring(Math.max(1,R-gap),'#148a91',6,phi-.13,phi+.13);}
 const labelX=P.clamp(centerX+R+32,8,w-115),outerY=centerY-R*.63,innerY=centerY-R*.38;
 line(c,centerX+(R+gap)*Math.sqrt(1-.63**2),outerY,labelX-4,outerY,'#7653c7',1);text(c,'外管壁',labelX,outerY+4,'#7653c7',12);
 line(c,centerX+Math.sqrt(Math.max(0,(R-gap)**2-(R*.38)**2)),innerY,labelX-4,innerY,'#148a91',1);text(c,'内管壁',labelX,innerY+4,'#148a91',12);
 }else{c.beginPath();c.arc(X(0),Y(r),r*scale,0,Math.PI*2);c.strokeStyle='#98b2c9';c.setLineDash(['string','rod'].includes(type)?[6,5]:[]);c.lineWidth=2;c.stroke();c.setLineDash([]);}if(['string','rod'].includes(type)){line(c,X(0)-10,Y(r),X(0)+10,Y(r),'#7f99b1');line(c,X(0),Y(r)-10,X(0),Y(r)+10,'#7f99b1');text(c,'支点',X(0)+12,Y(r)-9);if(!s.detached)line(c,X(0),Y(r),X(s.x),Y(s.y),'#7a90a7',type==='rod'?4:2);}text(c,'最高点 180°',X(0)+11,Y(2*r)-10);text(c,'90°',X(r)+5,Y(r)-10);text(c,'最低点',X(0)+11,Y(0)+19);}
 if($('trail').checked){c.beginPath();for(let i=0;i<=120;i++){let a=model.state(t*i/120),x=X(a.x),y=Y(a.y);if(!i)c.moveTo(x,y);else c.lineTo(x,y);}c.lineWidth=3;c.strokeStyle='#6fa8dc';c.stroke();}
 const x=X(s.x),y=Y(s.y);c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fillStyle='#216dcc';c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();
 const maxV=id==='circle'?params.v:Math.hypot(params.v||0,Math.sqrt(2*g*Math.max(params.h,0))),maxF=id==='circle'?m*(params.v**2/params.r+g):m*g,cap=Math.min(65,h*.15,w*.13);
 if(showForces())s.forces.forEach((f,i)=>arrow(c,x,y,f.x,-f.y,colors[f.name]||'#8a57ce',f.name+' '+format(Math.hypot(f.x,f.y))+' N',cap/Math.max(maxF,1),w,h,i===0?0:7));
 if(showVelocity())arrow(c,x,y,s.vx,-s.vy,colors.速度,'速度',cap/Math.max(maxV,1),w,h,-9);
 if($('acceleration').checked)arrow(c,x,y,s.ax,-s.ay,colors.加速度,'加速度',cap/Math.max(maxF/m+g,1),w,h,15);
}
function dotBall(c,x,y,r=8){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#216dcc';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();}
function drawCart(s){
 const {c,w,h}=fit($('scene')),d=model.cart,b=d.b,cs=Math.cos(b),sn=Math.sin(b),L=params.length,base=Math.min(h*.32,105),left=34,right=w-45,span=Math.max(40,right-left),k=Math.min(span/L,(h*.39)/Math.max(.01,L*sn)),X=x=>left+x*k*cs,Y=x=>base+x*k*sn;
 c.fillStyle='#f7faff';c.fillRect(0,0,w,h);
 line(c,X(0)-12,Y(0)+14,X(L)+18,Y(L)+14,'#a9bdce',8);line(c,X(0)-12,Y(0)+8,X(L)+18,Y(L)+8,'#536e87',2);
 for(let q=0;q<=L+1e-9;q+=L/10){line(c,X(q),Y(q)+13,X(q),Y(q)+19,'#7791a9');text(c,q.toFixed(1),X(q)-6,Y(q)+32,'#7089a1',9);}
 const px=X(s.along),py=Y(s.along)-8,cartWidth=Math.max(25,Math.min(44,k*.18));
 c.save();c.translate(px,py);c.rotate(b);c.fillStyle='#2c76c8';c.fillRect(-cartWidth/2,-18,cartWidth,19);c.fillStyle='#dceaf8';c.fillRect(-cartWidth/2+4,-15,cartWidth-8,7);for(const off of [-cartWidth/3,cartWidth/3]){c.beginPath();c.arc(off,5,5,0,Math.PI*2);c.fillStyle='#3c5268';c.fill();}c.restore();text(c,'小车',px-11,py-23,'#265b93',11);
 if(d.drive==='pulley'){const rx=X(L)+18,ry=Y(L);c.beginPath();c.arc(rx,ry,11,0,Math.PI*2);c.strokeStyle='#607c92';c.lineWidth=3;c.stroke();line(c,px+cartWidth/2,py-4,rx,ry-11,'#5e7185',1.5);const drop=Math.min(h*.32,15+s.along/L*h*.24);line(c,rx+11,ry,rx+11,ry+drop,'#5e7185',1.5);c.fillStyle='#c89a53';c.fillRect(rx+3,ry+drop,16,22);text(c,'槽码',Math.max(5,rx-28),ry+drop+33,'#93652c',10);}
 if(d.device==='tape'){c.fillStyle='#fff';c.fillRect(12,base-13,Math.max(12,px-12),8);line(c,12,base-13,px,base-13,'#cebd9a');c.fillStyle='#819db5';c.fillRect(9,base-23,22,22);text(c,'打点计时器',8,base-29,'#586f85',10);}
 if(d.device==='gate'){for(const p of d.points){const gx=X(p.x),gy=Y(p.x);line(c,gx,gy+7,gx,gy-35,'#3d8c88',3);line(c,gx,gy-35,gx+13,gy-35,'#3d8c88',3);text(c,'门',gx-5,gy-39,'#3d8c88',10);}}
 const cap=Math.min(42,h*.11,w*.11),maxF=Math.max(params.m*params.g,...s.forces.map(f=>Math.hypot(f.x,f.y)),.01);if(showForces())s.forces.forEach((f,i)=>arrow(c,px,py,f.x,-f.y,colors[f.name]||'#795e95',f.name,cap/maxF,w,h,i*4));if(showVelocity())arrow(c,px,py,s.vx,-s.vy,colors.速度,'速度',cap/Math.max(.1,params.v,Math.abs(model.state(model.duration).vAlong)),w,h,7);
 if($('acceleration').checked)arrow(c,px,py,s.ax,-s.ay,colors.加速度,'加速度',cap/Math.max(.1,Math.abs(d.a)),w,h,14);
 if($('trail').checked)line(c,X(0),Y(0)-2,px,py+6,'#6fa8dc',2,[4,3]);
 const bottom=h-49,offset=20,usable=w-40,plotScale=usable/Math.max(L,d.actualTravel,.1);c.fillStyle='#fffdf4';c.fillRect(offset,bottom-25,usable,35);c.strokeStyle='#daccb5';c.strokeRect(offset,bottom-25,usable,35);
 if(d.device!=='gate'){for(const q of d.raw){if(q.t>t+1e-8)continue;const xx=offset+q.x*plotScale;c.beginPath();c.arc(xx,bottom-10,q.major?2.4:1,0,Math.PI*2);c.fillStyle=q.major?'#245c91':'#7f8c98';c.fill();if(q.major&&Math.round(q.t/d.interval)%Math.max(1,Math.ceil(d.points.length/9))===0)text(c,q.t.toFixed(2),xx-7,bottom+5,'#617a92',8);}text(c,d.device==='flash'?'频闪位置记录（等时）':'纸带点迹（大点为计数点）',offset,bottom-31,'#37618b',11);}
 else {for(const q of d.points){const xx=offset+q.x*plotScale;line(c,xx,bottom-23,xx,bottom+7,'#8bb5b2',2);if(q.t<=t)dotBall(c,xx,bottom-7,4);}text(c,'光电门触发记录（依次测速）',offset,bottom-31,'#37618b',11);}
}
// Hover is independent of playback: read the physical state at the pointer's horizontal time.
const plotHover={'motion-graph':null,graph:null};
const energyNames={kinetic:'动能',potential:'重力势能',total:'机械能'};
function hoverCoordinate(n){return Math.abs(n)<.00001?'0.00':Math.abs(n)<.01?n.toPrecision(3):format(n);}
function drawPlotHover(id,c,w,h,L,T,W,H,X,Y,series,unit){
 const pointer=plotHover[id],tip=$(id+'-tooltip');
 if(!pointer||pointer.x<L||pointer.x>L+W||pointer.y<T||pointer.y>T+H){tip.hidden=true;return;}
 const tt=P.clamp((pointer.x-L)/W*model.duration,0,model.duration),at=model.state(tt),xx=X(tt);
 const nodes=series.map(([label,color,value])=>({label,color,v:value(at)})).filter(q=>Number.isFinite(q.v));
 if(!nodes.length){tip.hidden=true;return;}
 const nearest=nodes.reduce((a,b)=>Math.abs(Y(a.v)-pointer.y)<=Math.abs(Y(b.v)-pointer.y)?a:b);
 line(c,xx,T,xx,T+H,'#7b99b5',1,[4,3]);
 line(c,L,Y(nearest.v),L+W,Y(nearest.v),'#a7bacd',1,[3,4]);
 tip.replaceChildren();
 for(const q of nodes){
  c.beginPath();c.arc(xx,P.clamp(Y(q.v),T,T+H),4.5,0,Math.PI*2);c.fillStyle=q.color;c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();
  const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('span');
  name.className='plot-tooltip-name';name.style.color=q.color;name.textContent=q.label;
  value.className='plot-tooltip-value';value.textContent='('+hoverCoordinate(tt)+' s, '+hoverCoordinate(q.v)+' '+unit+')';
  row.append(name,value);tip.append(row);
 }
 tip.hidden=false;
 const rect=tip.getBoundingClientRect(),tw=Math.min(w-8,rect.width),th=rect.height;
 tip.style.left=P.clamp(xx+12+tw<=w-4?xx+12:xx-12-tw,4,Math.max(4,w-tw-4))+'px';
 tip.style.top=P.clamp(pointer.y+12+th<=h-4?pointer.y+12:pointer.y-12-th,4,Math.max(4,h-th-4))+'px';
}
function bindPlotHover(id,draw){
 const canvas=$(id);
 canvas.onpointermove=e=>{if(!model)return;const r=canvas.getBoundingClientRect();plotHover[id]={x:e.clientX-r.left,y:e.clientY-r.top};draw(model.state(t));};
 canvas.onpointerleave=canvas.onpointercancel=()=>{plotHover[id]=null;$(id+'-tooltip').hidden=true;if(model)draw(model.state(t));};
}
const energySeries=[['kinetic','#1671c9',a=>a.kinetic],['potential','#db8e27',a=>a.potential],['total','#168b76',a=>a.kinetic+a.potential]];
function energyFormat(n){return (Math.abs(n)<1e-10?'0':Math.abs(n)<.001?n.toExponential(2):Number(n.toFixed(3)).toString())+' J';}
function drawGraph(s){
 const {c,w,h}=fit($('graph')),L=65,R=16,T=22,B=28,W=Math.max(1,w-L-R),H=Math.max(1,h-T-B);
 const es=samples.flatMap(a=>energySeries.map(series=>series[2](a))),low=Math.min(0,...es),high=Math.max(.001,...es),Y=e=>T+H*(high-e)/(high-low),X=tt=>L+W*tt/model.duration;
 text(c,'能量 / J',7,12);
 for(let i=0;i<=4;i++){const e=low+(high-low)*i/4;line(c,L,Y(e),w-R,Y(e),'#e4ebf3');text(c,Number(e.toPrecision(3)).toString(),4,Y(e)+4);}
 for(let i=0;i<=4;i++){const tt=model.duration*i/4;text(c,tt.toFixed(2),X(tt)-(i===4?24:8),h-9);}
 text(c,'时间 / s',Math.max(L,w-82),12);
 for(const [key,color,value] of energySeries){c.beginPath();samples.forEach((a,i)=>{const x=X(a.t),y=Y(value(a));i?c.lineTo(x,y):c.moveTo(x,y);});c.strokeStyle=color;c.lineWidth=2;c.setLineDash(key==='total'?[5,4]:[]);c.stroke();c.setLineDash([]);$(key).textContent=energyFormat(value(s));}
 line(c,X(t),T,X(t),h-B,'#718499',1,[3,4]);for(const [,color,value] of energySeries){c.beginPath();c.arc(X(t),Y(value(s)),3.5,0,Math.PI*2);c.fillStyle=color;c.fill();}
 drawPlotHover('graph',c,w,h,L,T,W,H,X,Y,energySeries.map(([key,color,value])=>[energyNames[key],color,value]),'J');
}
function motionSeries(){
 const type=$('motion-type').value||'v';
 const keys=type==='v'?['vx','vy','vz']:type==='a'?['ax','ay','az']:['x','y','z'];
 const unit=type==='v'?'m/s':type==='a'?'m/s²':'m';
 const labels=type==='v'?['vₓ','vᵧ','v_z']:type==='a'?['aₓ','aᵧ','a_z']:['x','y','z'];
 let series;
 if(id==='cart'){series=[[type==='v'?'v 沿轨':type==='a'?'a 沿轨':'s 沿轨','#1671c9',s=>s[type==='v'?'vAlong':type==='a'?'aAlong':'along']]];}
 else if(id==='fall'){series=[[type==='v'?'v 向下':type==='a'?'a 向下':'s 向下','#1671c9',s=>type==='s'?params.h-s.y:-(s[keys[1]]||0)]];}
 else if(['upper','bounce'].includes(id)){series=[[labels[1]+' 向上','#1671c9',s=>s[keys[1]]||0]];}
 else {series=keys.slice(0,id==='sport'?3:2).map((key,i)=>[labels[i],['#1671c9','#d17824','#168b76'][i],s=>s[key]||0]);}
 return {series,unit,type};
}
function drawMotion(s){
 const {c,w,h}=fit($('motion-graph')),L=49,R=13,T=16,B=30,W=Math.max(1,w-L-R),H=Math.max(1,h-T-B),{series,unit,type}=motionSeries();
 const values=samples.flatMap(a=>series.map(q=>q[2](a))),min=Math.min(0,...values),max=Math.max(0,...values),pad=Math.max((max-min)*.08,.01),low=min-pad,high=max+pad;
 const X=tt=>L+W*tt/model.duration,Y=v=>T+H*(high-v)/(high-low);
 text(c,unit,4,11);text(c,'t / s',w-35,h-4);
 for(let i=0;i<=4;i++){let v=low+(high-low)*i/4;line(c,L,Y(v),w-R,Y(v),'#e4ebf3');text(c,Number(v.toPrecision(3)).toString(),3,Y(v)+4,'#617c96',10);}
 line(c,L,Y(0),w-R,Y(0),'#9cb0c3');line(c,L,T,L,h-B,'#9cb0c3');
 for(let i=0;i<=4;i++){let tt=model.duration*i/4;text(c,Number(tt.toPrecision(3)).toString(),X(tt)-(i===4?23:i===0?0:9),h-15,'#617c96',10);}
 for(const [label,color,value] of series){c.beginPath();samples.forEach((a,i)=>{const x=X(a.t),y=Y(value(a));i?c.lineTo(x,y):c.moveTo(x,y);});c.strokeStyle=color;c.lineWidth=2;c.stroke();}
 if(id==='cart'&&type==='v')for(const q of model.cart.valid){c.beginPath();c.arc(X(q.t),Y(q.v),2.5,0,Math.PI*2);c.fillStyle='#d17824';c.fill();}
 line(c,X(t),T,X(t),h-B,'#718499',1,[3,4]);$('motion-values').replaceChildren();
 for(const [label,color,value] of series){c.beginPath();c.arc(X(t),Y(value(s)),4,0,Math.PI*2);c.fillStyle=color;c.fill();const span=document.createElement('span');span.style.color=color;span.textContent=label+' '+format(value(s))+' '+unit;$('motion-values').append(span);}
 drawPlotHover('motion-graph',c,w,h,L,T,W,H,X,Y,series,unit);
 $('motion-caption').textContent=id==='cart'&&type==='v'?'橙色点为模拟测速值；曲线为理论值。':id==='fall'?'规定竖直向下为正方向。':['upper','bounce'].includes(id)?'规定竖直向上为正方向。':'x 水平，y 竖直向上'+(id==='sport'?'，z 横向。':'。');
}
function render(){if(!model)return;const s=model.state(t);$('play').textContent=playing?'Ⅱ 暂停':'▶ 播放';$('status').textContent=playing?'播放中':t>=model.duration-1e-8?'仿真结束':t===0?'等待播放':'已暂停';$('time').textContent=format(t)+' s';$('seek').value=Math.round(t/model.duration*10000);drawScene(s);drawGraph(s);drawMotion(s);renderTimeline();}
function animate(now){if(playing){t=Math.min(model.duration,t+Math.min(.1,Math.max(0,(now-last)/1000))*Number($('speed').value));if(t>=model.duration-1e-8)playing=false;render();}last=now;requestAnimationFrame(animate);}
$('variant').onchange=rebuild;$('motion-type').onchange=render;$('play').onclick=()=>{if(!playing&&t>=model.duration-1e-8)t=0;playing=!playing;markerPin=null;last=performance.now();render();};
$('node-prev').onclick=()=>selectMarker(markerIndex-1);$('node-next').onclick=()=>selectMarker(markerIndex+1);$('reset').onclick=()=>jump(0);$('back').onclick=()=>jump(t-1/60);$('forward').onclick=()=>jump(t+1/60);$('seek').oninput=()=>jump(Number($('seek').value)/10000*model.duration);
for(const key of ['forces','velocity','acceleration','trail'])$(key).onchange=render;
bindPlotHover('motion-graph',drawMotion);bindPlotHover('graph',drawGraph);window.addEventListener('resize',()=>{if(model){plotHover['motion-graph']=null;plotHover.graph=null;buildTimeline();render();}});setExperiment('fall');requestAnimationFrame(animate);
