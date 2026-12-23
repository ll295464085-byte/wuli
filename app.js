'use strict';
const $=id=>document.getElementById(id), P=Physics, colors={重力:'#dc5159',绳拉力:'#8a57ce',轨道支持力:'#8a57ce',杆作用力:'#8a57ce',管壁作用力:'#8a57ce',外管壁作用力:'#7653c7',内管壁作用力:'#148a91',支持力:'#8a57ce',摩擦力:'#b07535','静摩擦力（平衡）':'#b07535',速度:'#168b76',加速度:'#d58b23'};
let id='fall',params,model,t=0,playing=false,last=0,node=0,custom=[],autoMarkers=[],selectedEvent=null;
let learningMode='free',course=null,courseTime=0,coursePlaying=false,courseIndex=0,courseLocal=0,renderedStep=-1,renderedFormula=-1,spokenStep=-1;
const presets={
 cart:{device:'tape',drive:'pulley',length:2,m:.4,load:.1,mu:0,theta:8,v:.2,g:10,frequency:50,stride:5,flag:10,text:'小车 0.4 kg，槽码 0.1 kg，初速度 0.2 m/s，观察纸带和 v-t 图像。'},
 fall:{h:20,m:2,g:10,n:5,text:'从 20 m 高处静止释放，g=10 m/s²，按选定模式比较五个运动分段。'},
 upper:{h:0,v:10,m:1,g:10,text:'在地面竖直上抛，初速 10 m/s，求最高点、返回时间与速度。'},
 bounce:{h:20,m:1,g:10,loss:'energy',percent:64,n:5,text:'碰撞后保留 64% 动能，速度恢复系数为 0.8，比较五次反弹。'},
 projectile:{h:20,v:10,angle:30,m:1,g:10,text:'初始高度 20 m，初速 10 m/s，仰角 30°，求射程与落地速度。'},
 slope:{h:3.75,v:5,angle:0,beta:45,m:1,g:10,text:'向右水平抛出，斜面45°上坡，竖直初高3.75 m，验证垂直撞击斜面。'},
 sport:{sport:'ping',aim:'target',h:.3,v:5,angle:12,azimuth:0,targetX:75,targetZ:20,flight:.65,g:9.8,text:'从球台一端击球，指定对面纵向75%、横向20%的目标，自动反解发球速度。'},
 circle:{constraint:'string',r:1,v:Math.sqrt(50),m:1,g:10,text:'轻绳长1 m，g=10 m/s²，最低点速度√50 m/s，最高点拉力恰为零。'}
};
const icons={cart:'▣',fall:'↓',upper:'↑',bounce:'↟',projectile:'⌒',slope:'∠',sport:'◇',circle:'◯'};
function markerKey(){return 'wuli:markers:v2:'+id+':'+JSON.stringify(Object.entries(params).filter(([key,val])=>!(id==='fall'&&key==='division'&&val==='time')).sort());}
function readCustom(){try{const result=JSON.parse(localStorage.getItem(markerKey())||'[]');return Array.isArray(result)?result.filter(x=>Number.isFinite(x.t)&&x.t>=0&&x.t<=model.duration&&typeof x.label==='string').slice(0,50):[];}catch{return [];}}
function saveCustom(){try{localStorage.setItem(markerKey(),JSON.stringify(custom));return true;}catch{return false;}}
function setExperiment(key){id=key;params=P.defaults(id);$('question').hidden=true;renderNav();const d=P.definitions[id];$('category').textContent=d.category;$('exp-title').textContent=d.name;$('description').textContent=d.description;$('dimension').textContent=id==='sport'?'三维投影':'二维模型';$('assumption').textContent=d.assumption;renderParams();rebuild();renderPracticeList();}
function renderNav(){$('experiments').replaceChildren();let group='';for(const [key,d] of Object.entries(P.definitions)){if(d.group!==group){group=d.group;const h=document.createElement('div');h.className='nav-group';h.textContent=group;$('experiments').append(h);}const b=document.createElement('button');b.className='nav-item'+(key===id?' active':'');b.innerHTML='<span class="nav-icon">'+icons[key]+'</span><span>'+d.name+'<small>'+d.category+'</small></span>';b.setAttribute('aria-current',key===id?'page':'false');b.onclick=()=>setExperiment(key);$('experiments').append(b);}}
function renderParams(){$('params').replaceChildren();for(const [key,label,unit,min,max,step,initial,items] of P.definitions[id].params){
 if(id==='cart'&&((key==='load'&&params.drive!=='pulley')||(key==='theta'&&params.drive!=='incline')||(key==='flag'&&params.device!=='gate')||(['frequency','stride'].includes(key)&&params.device==='gate')))continue;
 if(id==='sport'&&((params.aim==='target'&&['v','angle','azimuth'].includes(key))||(params.aim==='free'&&['flight'].includes(key))))continue;
 const el=document.createElement('div');el.className='param';
 if(items){const l=document.createElement('label');l.className='select-label';l.textContent=label;const select=document.createElement('select');select.setAttribute('aria-label',label);for(const [value,title] of items){const opt=document.createElement('option');opt.value=value;opt.textContent=title;select.append(opt);}select.value=params[key];select.onchange=()=>{params[key]=select.value;$('question').hidden=true;renderParams();rebuild();};l.append(select);el.append(l);}
 else{el.innerHTML='<div class="param-line"><label for="num-'+key+'">'+label+'</label><div><input type="number" id="num-'+key+'" step="'+(key==='n'?'1':'any')+'" min="'+min+'" max="'+max+'" aria-label="'+label+'"><span class="unit">'+unit+'</span></div></div><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" aria-label="'+label+'">';const num=el.querySelector('input[type=number]'),range=el.querySelector('input[type=range]');num.value=Number(params[key].toFixed(8));range.value=params[key];range.oninput=()=>{params[key]=+range.value;num.value=params[key];$('question').hidden=true;rebuild();};num.onchange=()=>{if(num.value.trim()===''||!Number.isFinite(+num.value))num.value=params[key];let val=P.clamp(+num.value,min,max);params[key]=key==='n'?Math.round(val):val;num.value=params[key];range.value=params[key];$('question').hidden=true;rebuild();};}
 $('params').append(el);}renderSpecialPresets();}
function renderSpecialPresets(){const box=$('special-presets');box.replaceChildren();const choices=id==='cart'?[['槽码牵引',()=>({drive:'pulley',device:'tape',v:0,mu:0})],['斜面加速',()=>({drive:'incline',device:'flash',v:0,mu:0})],['光电门',()=>({device:'gate',drive:'pulley',v:0,mu:0})],['水平匀速',()=>({drive:'coast',v:1,mu:0})],['摩擦减速',()=>({drive:'coast',v:1.5,mu:.1})]]:id==='circle'?[['90° 临界',()=>({v:Math.sqrt(2*params.g*params.r)})],['最高点临界',()=>({v:Math.sqrt((['string','track'].includes(params.constraint)?5:4)*params.g*params.r)})],['略低于过顶临界',()=>({v:Math.sqrt((['string','track'].includes(params.constraint)?4.8:3.8)*params.g*params.r)})]]:id==='slope'?[['下坡最大垂距',()=>({h:0,v:10,angle:0,beta:-30,g:10})],['垂直撞击斜面',()=>({h:3.75,v:5,angle:0,beta:45,g:10})]]:id==='sport'?[['成功过网',()=>({sport:'ping',aim:'target',h:.3,flight:.65,targetX:75,targetZ:20,g:9.8})],['擦网顶',()=>({sport:'ping',aim:'free',h:.3,v:5,angle:0,azimuth:0,g:2*(.3-.1525-.02)/(.274**2)})],['撞网',()=>({sport:'ping',aim:'target',h:.1,flight:.15,targetX:75,targetZ:0,g:9.8})]]:[];for(const [label,get] of choices){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{params={...params,...get()};$('question').textContent='临界演示：'+label;$('question').hidden=false;renderParams();rebuild();};box.append(b);}}
function renderTables(){$('tables').replaceChildren();for(const item of model.tables||[]){const wrap=document.createElement('div');wrap.className='result-wrap';const note=document.createElement('p');note.textContent=item.note;wrap.append(note);const sc=document.createElement('div');sc.className='table-scroll';const table=document.createElement('table'),head=document.createElement('thead'),tr=document.createElement('tr');for(const label of item.headers){const th=document.createElement('th');th.textContent=label;tr.append(th);}head.append(tr);table.append(head);const body=document.createElement('tbody');for(const row of item.rows){const r=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=value;r.append(td);}body.append(r);}table.append(body);sc.append(table);wrap.append(sc);$('tables').append(wrap);}}
function renderMarkers(){model.markers=[...autoMarkers,...custom].sort((a,b)=>a.t-b.t);$('markers').replaceChildren();$('node-links').replaceChildren();$('custom-list').replaceChildren();$('node-count').textContent=model.markers.length+' 个节点';model.markers.forEach((event,i)=>{const b=document.createElement('button');b.className='marker'+(event.custom?' custom-marker':'');b.style.left=(event.t/model.duration*100)+'%';b.title=event.label+' · '+event.t.toFixed(3)+' 秒';b.setAttribute('aria-label',b.title);b.onclick=()=>jump(event.t,event);$('markers').append(b);const link=document.createElement('button');link.textContent=event.label;link.className=event.custom?'custom-link':'';link.onclick=()=>jump(event.t,event);$('node-links').append(link);});custom.forEach(e=>{const r=document.createElement('div');r.className='custom-row';const label=document.createElement('button');label.textContent=e.t.toFixed(3)+' s · '+e.label;label.onclick=()=>jump(e.t,e);const del=document.createElement('button');del.textContent='删除';del.onclick=()=>{custom=custom.filter(x=>x!==e);saveCustom();renderMarkers();render();};r.append(label,del);$('custom-list').append(r);});}
function rebuild(){$('marker-toast').hidden=true;playing=false;t=0;node=0;selectedEvent=null;model=P.create(id,params);autoMarkers=model.markers.slice();custom=readCustom();$('duration').textContent=model.duration.toFixed(2)+' 秒';$('marker-time').max=model.duration;$('marker-time').value='0';$('marker-message').textContent='';renderMarkers();renderTables();rebuildCourse();render();}
$('use-current').onclick=()=>{$('marker-time').value=String(t);};
$('add-marker').onclick=()=>{playing=false;render();$('marker-time').value=String(t);$('marker-name').value='';$('marker-detail').value='';$('marker-formula').value='';$('marker-message').textContent='';$('marker-dialog').showModal();$('marker-name').focus();};
for(const key of ['close-marker','cancel-marker'])$(key).onclick=()=>$('marker-dialog').close();
$('marker-form').onsubmit=e=>{e.preventDefault();const time=+$('marker-time').value,label=$('marker-name').value.trim();if(!Number.isFinite(time)||time<0||time>model.duration+1e-7||!label||custom.length>=50){$('marker-message').textContent='请输入有效时刻与名称（最多50个自定义标记）。';return;}custom.push({t:P.clamp(time,0,model.duration),label,detail:$('marker-detail').value.trim()||'教师自定义知识点。',formula:$('marker-formula').value.trim(),custom:true});const saved=saveCustom();$('marker-name').value='';$('marker-detail').value='';$('marker-formula').value='';$('marker-dialog').close();$('marker-toast').textContent=saved?'已新增知识点：'+label:'标记已添加，但浏览器不允许持久保存。';$('marker-toast').hidden=false;renderMarkers();jump(time,custom.at(-1));};
function jump(value,event=null){if(learningMode==='lesson')setLearningMode('free',false);playing=false;selectedEvent=event;t=P.clamp(value,0,model.duration);render();}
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
 const zoom=lessonZoom(),scale=Math.min(Math.max(35,w-margin*2)/wx,Math.max(35,h-margin*2)/wy)*zoom,cx=zoom>1?s.x:vertical?0:(b.xmax+b.xmin)/2,cy=zoom>1?s.y:(b.ymax+b.ymin)/2;
 const X=x=>w/2+(x-cx)*scale,Y=y=>h/2-(y-cy)*scale;
 const interval=Math.pow(10,Math.floor(Math.log10(48/scale))),grid=48/scale/interval>5?interval*5:48/scale/interval>2?interval*2:interval;
 const minx=cx-w/(2*scale),maxx=cx+w/(2*scale),miny=cy-h/(2*scale),maxy=cy+h/(2*scale);
 for(let x=Math.floor(minx/grid)*grid;x<=maxx;x+=grid)line(c,X(x),0,X(x),h,'#e3ebf3');
 for(let y=Math.floor(miny/grid)*grid;y<=maxy;y+=grid){line(c,0,Y(y),w,Y(y),'#e3ebf3');if(Y(y)>35&&Y(y)<h-20)text(c,Number(y.toFixed(3))+'',9,Y(y)-4);}
 if(id==='slope'){const k=model.slope;const left=Math.max(minx,0),right=maxx;c.beginPath();c.moveTo(X(left),Y(k*left));c.lineTo(X(right),Y(k*right));c.lineTo(X(right),h);c.lineTo(X(left),h);c.closePath();c.fillStyle='#dce6ee';c.fill();line(c,X(left),Y(k*left),X(right),Y(k*right),'#7893aa',2);const px=(s.x+k*s.y)/(1+k*k),py=k*px;line(c,X(s.x),Y(s.y),X(px),Y(py),'#c28d22',1.5,[4,3]);text(c,'垂距 '+format(s.distance)+' m',P.clamp(X((s.x+px)/2)+5,10,w-100),P.clamp(Y((s.y+py)/2)-5,18,h-20),'#9c6c19');}
 else if(id!=='circle'){c.fillStyle='#dce6ee';c.fillRect(0,Y(0),w,Math.max(0,h-Y(0)));line(c,0,Y(0),w,Y(0),'#8ea7bc',2);text(c,'地面',14,Y(0)+20);line(c,X(0),Y(params.h),X(0),Y(0),'#8ea7bc',1,[4,4]);text(c,'起点',X(0)+12,Y(params.h)-12);
 if(id==='fall'){const equalTime=model.division==='time',col=equalTime?'#327ac0':'#b87e21';text(c,equalTime?'等时分段 · 相等时间的位移变化':'等距分段 · 相等位移的时间变化',P.clamp(X(0)-90,8,w-220),22,col,12);
 model.divisions.forEach((d,i)=>{const yy=Y(d.y);line(c,X(0)-43,yy,X(0)-13,yy,col,2);text(c,(i+1)+' 段末',X(0)-90,yy+4,col,10);});}}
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
function drawGraph(s){if(id==='cart'){$('graph-title').textContent='速度—时间图像';$('graph-legend').textContent='蓝点：模拟测量值 · 蓝线：拟合';cartGraph($('graph'),s);return;}$('graph-title').textContent='能量变化';$('graph-legend').innerHTML='<i class="dot kinetic"></i> 动能 <i class="dot potential"></i> 重力势能';const {c,w,h}=fit($('graph')),L=42,R=16,T=12,B=28, W=w-L-R,H=h-T-B;
 const samples=Array.from({length:131},(_,i)=>model.state(model.duration*i/130));const low=Math.min(0,...samples.map(a=>a.potential)),high=Math.max(1,...samples.flatMap(a=>[a.kinetic,a.potential]));const Y=e=>T+H*(high-e)/(high-low),X=t=>L+W*t/model.duration;
 for(let i=0;i<=2;i++){const e=low+(high-low)*i/2;line(c,L,Y(e),w-R,Y(e),'#e4ebf3');text(c,format(e),3,Y(e)+4);}
 text(c,'能量 / J',3,10);text(c,'0',L,h-8);text(c,model.duration.toFixed(2)+' s',w-R-38,h-8);
 for(const [key,color] of [['kinetic','#1671c9'],['potential','#db8e27']]){c.beginPath();for(let i=0;i<=130;i++){const tt=model.duration*i/130,a=model.state(tt);if(i===0)c.moveTo(X(tt),Y(a[key]));else c.lineTo(X(tt),Y(a[key]));}c.strokeStyle=color;c.lineWidth=2;c.stroke();}
 line(c,X(t),T,X(t),h-B,'#718499',1,[3,4]);for(const [key,color] of [['kinetic','#1671c9'],['potential','#db8e27']]){c.beginPath();c.arc(X(t),Y(s[key]),4,0,Math.PI*2);c.fillStyle=color;c.fill();}
}
function render(){if(!model)return;const s=model.state(t);$('play').textContent=playing?'Ⅱ 暂停':'▶ 播放';$('status').textContent=playing?'仿真进行中':t>=model.duration-1e-8?'仿真结束':t===0?'等待播放':'已暂停';$('time').textContent=format(t)+' s';$('seek').value=Math.round(t/model.duration*10000);
 node=0;model.markers.forEach((e,i)=>{if(e.t<=t+1e-8)node=i;});if(selectedEvent&&model.markers.includes(selectedEvent)&&Math.abs(selectedEvent.t-t)<1e-8)node=model.markers.indexOf(selectedEvent);const event=model.markers[node],formula=event.formula||P.definitions[id].formula;$('node-title').textContent=event.label;$('node-detail').textContent=event.detail;$('formula').textContent=formula;
 Array.from($('markers').children).forEach((el,i)=>el.classList.toggle('active',i===node));Array.from($('node-links').children).forEach((el,i)=>el.classList.toggle('active',i===node));
 const speed=Math.hypot(s.vx,s.vy,s.vz||0),rows=[['速度大小',speed,'m/s'],['高度',s.y,'m'],['水平位置',s.x,'m'],['加速度大小',Math.hypot(s.ax,s.ay,s.az||0),'m/s²'],['竖直速度',s.vy,'m/s'],['水平速度',s.vx,'m/s'],['动能',s.kinetic,'J'],['重力势能',s.potential,'J']];
 if(id==='cart')rows.push(['沿轨位移',s.along,'m'],['沿轨速度',s.vAlong,'m/s'],['理论加速度',s.aAlong,'m/s²'],['拟合加速度',model.cart.fit,'m/s²']);
 if(id==='circle'){rows.push(['径向约束力（带符号）',s.tension||0,'N'],['角度',s.detached?null:s.angle*180/Math.PI,'°']);if(model.circle.type==='tube')rows.push(['外管壁作用力（向心）',s.outerWall||0,'N'],['内管壁作用力（向外）',s.innerWall||0,'N']);}
 if(id==='slope')rows.push(['距斜面垂距',s.distance,'m'],['切向速度',s.tangentVelocity,'m/s']);
 if(id==='sport')rows.push(['横向坐标 z',s.z,'m'],['横向速度 vz',s.vz,'m/s']);
 $('data').innerHTML=rows.map(([name,val,unit])=>'<div class="metric"><span>'+name+'</span><strong>'+(val===null?'—':format(val))+'</strong><small>'+unit+'</small></div>').join('');
 $('snapshot-label').textContent=playing?'随时间更新':'暂停观察 · '+format(t)+' s';$('snapshot-title').textContent=event.label;$('snapshot-data').textContent='当前速率 '+format(speed)+' m/s；vx '+format(s.vx)+'，vy '+format(s.vy)+' m/s；高度 '+format(s.y)+' m；动能 '+format(s.kinetic)+' J；'+s.forces.map(f=>f.name+' '+format(Math.hypot(f.x,f.y,f.z||0))+' N').join('；')+(id==='circle'?'；径向约束力 '+format(s.tension||0)+' N':id==='slope'?'；垂距 '+format(s.distance)+' m':id==='sport'?'；横向位置 '+format(s.z)+' m':'');$('snapshot-formula').textContent=formula;
 const items=[];if(showForces())items.push(...s.forces.map(f=>f.name));if(showVelocity())items.push('速度');if($('acceleration').checked)items.push('加速度');$('legend').innerHTML=items.map(name=>'<span><i class="dot" style="background:'+colors[name]+'"></i>'+name+'</span>').join('');$('legend').hidden=items.length===0;
 drawScene(s);drawGraph(s);updateFormulaBoard();if(learningMode==='lesson')renderCourse(s);
}
$('play').onclick=()=>{if(t>=model.duration-1e-8)t=0;playing=!playing;selectedEvent=null;last=performance.now();render();};
$('reset').onclick=()=>jump(0);$('back').onclick=()=>jump(t-1/60);$('forward').onclick=()=>jump(t+1/60);$('seek').oninput=()=>jump(+$('seek').value/10000*model.duration);
$('defaults').onclick=()=>{params=P.defaults(id);$('question').hidden=true;renderParams();rebuild();};
$('preset').onclick=()=>{const {text,...p}=presets[id];params={...p,...(id==='fall'?{division:params.division}: {})};$('question').hidden=false;$('question').textContent=text;renderParams();rebuild();};
for(const key of ['forces','velocity','acceleration','trail','autopause'])$(key).onchange=render;
function animate(now){if(learningMode==='lesson'&&coursePlaying){const delta=Math.min(.1,Math.max(0,(now-last)/1000));setCourseTime(courseTime+delta);if(courseTime>=course.total-1e-8){coursePlaying=false;stopNarration();}render();}else if(playing){let next=Math.min(model.duration,t+Math.min(.1,Math.max(0,(now-last)/1000))*+$('speed').value);if($('autopause').checked){const mark=model.markers.find(e=>e.t>t+1e-8&&e.t<=next+1e-8);if(mark){next=mark.t;selectedEvent=mark;playing=false;}}t=next;if(t>=model.duration-1e-8)playing=false;render();}last=now;requestAnimationFrame(animate);}
window.addEventListener('resize',render);document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;coursePlaying=false;stopNarration();render();}});
// 教学播放器的时间与实际实验时间分开：可慢放、停留、回看同一状态。
function activeLesson(){return learningMode==='lesson'&&course?course.steps[courseIndex]:null;}
function lessonZoom(){const st=activeLesson();return st&&$('lesson-zoom').checked&&id!=='sport'?st.zoom:1;}
function showForces(){return $('forces').checked||activeLesson()?.visual==='force';}
function showVelocity(){return $('velocity').checked||activeLesson()?.visual==='component';}
function mmss(sec){return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(Math.floor(sec%60)).padStart(2,'0');}
function stopNarration(){if('speechSynthesis' in window)speechSynthesis.cancel();spokenStep=-1;}
function narrate(){if(!coursePlaying||!$('lesson-voice').checked||spokenStep===courseIndex)return;if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){$('voice-status').textContent='浏览器不支持语音朗读，字幕仍可正常播放。';return;}speechSynthesis.cancel();spokenStep=courseIndex;const st=course.steps[courseIndex],u=new SpeechSynthesisUtterance(st.caption);u.lang='zh-CN';u.rate=.95;const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('zh'));if(voice)u.voice=voice;u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')$('voice-status').textContent='语音不可用或被浏览器限制，请继续阅读字幕。';};speechSynthesis.speak(u);}
function rebuildCourse(){stopNarration();coursePlaying=false;course=Lessons.create(id,params,model);let offset=0;course.steps.forEach(x=>{x.offset=offset;offset+=x.seconds;});course.total=offset;courseTime=0;courseIndex=0;courseLocal=0;renderedStep=-1;renderedFormula=-1;$('lesson-steps').replaceChildren();course.steps.forEach((st,i)=>{const button=document.createElement('button');button.type='button';button.textContent=(i+1)+'. '+st.title;button.onclick=()=>goStep(i);$('lesson-steps').append(button);});if(learningMode==='lesson')setCourseTime(0);}
function setCourseTime(value){courseTime=P.clamp(value,0,course.total);let index=course.steps.findLastIndex(st=>st.offset<=courseTime+1e-8);if(index<0)index=0;courseIndex=index;const st=course.steps[index];courseLocal=P.clamp(courseTime-st.offset,0,st.seconds);t=P.clamp(Lessons.sampleTime(st,courseLocal),0,model.duration);selectedEvent=null;}
function goStep(index){coursePlaying=false;stopNarration();const st=course.steps[P.clamp(index,0,course.steps.length-1)];setCourseTime(st.offset);t=st.end;render();}
function setLearningMode(mode,update=true){playing=false;coursePlaying=false;stopNarration();learningMode=mode;const lesson=mode==='lesson',practice=mode==='practice';$('mode-practice').classList.toggle('active',practice);$('mode-practice').setAttribute('aria-pressed',String(practice));$('practice-panel').hidden=!practice;$('mode-free').classList.toggle('active',mode==='free');$('mode-free').setAttribute('aria-pressed',String(mode==='free'));$('mode-lesson').classList.toggle('active',lesson);$('mode-lesson').setAttribute('aria-pressed',String(lesson));$('mode-help').textContent=lesson?'跟随理论、实验和公式的讲解步骤；改变参数会从课程起点重新开始。':practice?'先作答，再载入题目参数并对照仿真。':'自行调整实验条件，观察物理量变化。';$('free-controls').hidden=lesson;for(const key of ['lesson-top','lesson-visual','lesson-controls'])$(key).hidden=!lesson;$('scene-layout').classList.toggle('teaching',lesson);$('zoom-badge').hidden=true;if(lesson){setCourseTime(courseTime);renderedStep=-1;renderedFormula=-1;}if(update)render();}
$('mode-free').onclick=()=>setLearningMode('free');$('mode-lesson').onclick=()=>setLearningMode('lesson');
$('lesson-play').onclick=()=>{if(courseTime>=course.total-1e-8)setCourseTime(0);coursePlaying=!coursePlaying;last=performance.now();if(!coursePlaying)stopNarration();render();};
$('lesson-prev').onclick=()=>goStep(courseIndex-1);$('lesson-next').onclick=()=>goStep(courseIndex+1);$('lesson-reset').onclick=()=>{coursePlaying=false;stopNarration();setCourseTime(0);render();};
$('lesson-seek').oninput=()=>{coursePlaying=false;stopNarration();setCourseTime(+$('lesson-seek').value/1000*course.total);render();};
$('lesson-zoom').onchange=render;$('lesson-voice').onchange=()=>{stopNarration();$('voice-status').textContent='';if($('lesson-voice').checked&&!('speechSynthesis' in window))$('voice-status').textContent='浏览器不支持中文语音，仍可查看字幕。';narrate();};
function visualInfo(title,hint,rows){$('visual-title').textContent=title;$('visual-hint').textContent=hint;$('visual-values').replaceChildren();for(const [label,value] of rows){const line=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');line.className='visual-value-row';l.textContent=label;v.textContent=value;line.append(l,v);$('visual-values').append(line);}}
function dotBall(c,x,y,r=8){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#216dcc';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();}
function drawLessonVisual(s,st){
 const {c,w,h}=fit($('lesson-canvas'));c.fillStyle='#f7faff';c.fillRect(0,0,w,h);const fmt=(n,u='')=>format(n)+(u?' '+u:'');
 if(st.visual==='cartGraph'){cartGraph($('lesson-canvas'),s);visualInfo('小车 v-t 拟合','蓝点为模拟计算的测量速度，拟合斜率表示加速度。',[['拟合加速度',model.cart.fit===null?'数据不足':format(model.cart.fit)+' m/s²'],['理论加速度',format(model.cart.a)+' m/s²']]);return;}
 if(st.visual==='velocity'){
  const vertical=id==='fall'?-1:1,vy=a=>vertical*a.vy,points=Array.from({length:101},(_,i)=>model.state(model.duration*i/100)),min=Math.min(0,...points.map(vy)),max=Math.max(.01,...points.map(vy)),L=36,R=13,T=22,B=29,X=tt=>L+(w-L-R)*tt/model.duration,Y=v=>T+(h-T-B)*(max-v)/Math.max(max-min,.01);
  for(let i=0;i<3;i++){const v=min+(max-min)*i/2;line(c,L,Y(v),w-R,Y(v),'#dfe9f2');text(c,format(v),2,Y(v)+3,'#6d849b',10);}
  line(c,L,T,L,h-B,'#8aa0b6');line(c,L,Y(0),w-R,Y(0),'#8aa0b6');text(c,'v / m·s⁻¹',L,T-8);text(c,'t / s',w-R-27,h-7);
  c.beginPath();c.moveTo(X(0),Y(0));for(let i=0;i<=80;i++){const tt=t*i/80;c.lineTo(X(tt),Y(vy(model.state(tt))));}c.lineTo(X(t),Y(0));c.closePath();c.fillStyle='#93c5fd88';c.fill();
  c.beginPath();points.forEach((a,i)=>i?c.lineTo(X(a.t),Y(vy(a))):c.moveTo(X(a.t),Y(vy(a))));c.strokeStyle='#216dcc';c.lineWidth=2.2;c.stroke();line(c,X(t),T,X(t),h-B,'#7d97b1',1,[4,3]);dotBall(c,X(t),Y(vy(s)),4);
  visualInfo('速度—时间图像','蓝色面积为有符号位移；'+(id==='fall'?'向下为正。':'竖直向上为正。'),[['当前速度',fmt(vy(s),'m/s')],['面积 / 位移',fmt(vertical*(s.y-model.state(0).y),'m')],['当前时刻',fmt(t,'s')]]);return;
 }
 if(st.visual==='force'){
  const x=w*.45,y=h*.48,fs=s.forces||[],magnitudes=fs.map(f=>Math.hypot(f.x,f.y,f.z||0)),Fmax=Math.max(.01,...magnitudes),k=Math.min(w*.25,h*.30)/Fmax;
  line(c,12,y,w-12,y,'#d9e5f0',1,[4,4]);line(c,x,13,x,h-13,'#d9e5f0',1,[4,4]);dotBall(c,x,y,14);
  fs.forEach((f,i)=>arrow(c,x,y,f.x,-f.y,colors[f.name]||'#8a57ce',f.name,k,w,h,i===0?0:i*8));
  if(id==='circle'&&!s.detached&&Number.isFinite(s.angle)){
   const rx=-Math.sin(s.angle),ry=-Math.cos(s.angle);line(c,x-rx*38,y-ry*38,x+rx*75,y+ry*75,'#607e9c',1,[4,4]);text(c,'径向（向心）',P.clamp(x+rx*75-36,4,w-90),P.clamp(y+ry*75-5,15,h-15),'#55758e',10);
  }
  const rows=fs.map((f,i)=>[f.name,fmt(magnitudes[i],'N')]);rows.push(['合力大小',fmt(Math.hypot(fs.reduce((n,f)=>n+f.x,0),fs.reduce((n,f)=>n+f.y,0),fs.reduce((n,f)=>n+(f.z||0),0)),'N')]);
  visualInfo('受力放大图','只绘制真实力，箭头按本时刻最大力统一缩放；不额外绘制向心力。',rows);return;
 }
 if(st.visual==='component'){
  const x=w*.18,y=h*.50,k=Math.min(w*.52,h*.30)/Math.max(.1,Math.hypot(s.vx,s.vy)),ex=x+s.vx*k,ey=y-s.vy*k;
  line(c,10,y,w-10,y,'#99afc4',1,[4,3]);line(c,x,10,x,h-10,'#99afc4',1,[4,3]);line(c,ex,y,ex,ey,'#acbfcf',1,[4,3]);line(c,x,ey,ex,ey,'#acbfcf',1,[4,3]);
  arrow(c,x,y,s.vx,0,'#2563eb','vₓ',k,w,h);arrow(c,x,y,0,-s.vy,'#d58b23','vᵧ',k,w,h);arrow(c,x,y,s.vx,-s.vy,'#168b76','v',k,w,h);dotBall(c,x,y,6);
  const rows=[['水平分量 vₓ',fmt(s.vx,'m/s')],['竖直分量 vᵧ',fmt(s.vy,'m/s')]];if(id==='sport')rows.push(['横向分量 v_z',fmt(s.vz,'m/s')]);
  visualInfo('速度分解','箭头表示 x-y 平面投影；'+(id==='sport'?'第三方向分量见下方数据。':'水平、竖直分量相互垂直。'),rows);return;
 }
 if(st.visual==='segments'){
  const div=model.divisions||[],equal=model.division==='time',max=equal?params.h:params.h,origin=30,span=h-53,x=w*.45;
  line(c,x,origin,x,origin+span,'#a5bbcf',1,[4,4]);dotBall(c,x,origin,5);text(c,'起点',x+9,origin+3);
  div.forEach((d,i)=>{const y=origin+span*(params.h-d.y)/Math.max(.1,max);dotBall(c,x,y,4);text(c,(i+1)+' 段',x+10,y+4,'#2e679c',10);});
  dotBall(c,x,origin+span*(params.h-s.y)/Math.max(.1,max),7);
  visualInfo(equal?'等时位置对比':'等距位置对比',equal?'分段时间相等，连续位移增大。':'连续位移相等，分段时间逐渐缩短。',[['分段数量',String(div.length)],['当前下落距离',fmt(params.h-s.y,'m')],['当前时刻',fmt(t,'s')]]);return;
 }
 if(st.visual==='energy'){
  const initial=model.state(0),total=Math.max(.001,initial.kinetic+initial.potential,s.kinetic,s.potential),baseline=h-28,barH=h-58,bw=Math.min(42,w*.22);
  [[s.kinetic,'动能','#1671c9'],[s.potential,'重力势能','#db8e27'],[s.kinetic+s.potential,'机械能','#668b76']].forEach(([val,label,col],i)=>{const x=w*(i+1)/4,y=barH*Math.max(0,val)/total;c.fillStyle=col;c.fillRect(x-bw/2,baseline-y,bw,y);text(c,label,x-19,baseline+15,'#52708c',10);text(c,format(val),x-16,Math.max(15,baseline-y-6),col,10);});line(c,14,baseline,w-14,baseline,'#9bb1c6');
  visualInfo('机械能对比','以当前模型零势能面为基准；碰撞时机械能可减少。',[['动能',fmt(s.kinetic,'J')],['重力势能',fmt(s.potential,'J')],['机械能',fmt(s.kinetic+s.potential,'J')]]);return;
 }
 // 普通步骤用模型实况的速度、高度、时间作为辅助观察数据。
 const values=[['速率',Math.hypot(s.vx,s.vy,s.vz||0),'m/s'],['高度',s.y,'m'],['经过时间',t,'s']];
 values.forEach(([label,v,u],i)=>{const yy=30+i*(h-35)/3;text(c,label,15,yy,'#607c99',12);text(c,fmt(v,u),15,yy+25,'#1d5c9c',19);if(i<2)line(c,15,yy+37,w-15,yy+37,'#e2ebf3');});
 visualInfo('当前物理状态','数据实时取自同一物理模型。',[]);
}
function renderCourse(s){
 if(!course)return;const st=course.steps[courseIndex],zoom=lessonZoom();$('zoom-badge').textContent='画面放大 '+zoom.toFixed(1)+'×';$('zoom-badge').hidden=zoom<=1;$('lesson-scene-time').textContent='仿真时刻 '+format(t)+' s';
 $('status').textContent=coursePlaying?'推演播放中':courseTime>=course.total-1e-8?'推演结束':'推演已暂停';$('snapshot-label').textContent='公式推演 · 仿真 '+format(t)+' s';$('snapshot-title').textContent=st.title;$('snapshot-formula').textContent=st.formula.at(-1);$('lesson-play').textContent=coursePlaying?'Ⅱ 暂停推演':'▶ 播放推演';$('lesson-prev').disabled=courseIndex===0;$('lesson-next').disabled=courseIndex===course.steps.length-1;$('lesson-seek').value=Math.round(courseTime/course.total*1000);$('lesson-elapsed').textContent=mmss(courseTime);$('lesson-total').textContent=mmss(course.total);$('lesson-progress-label').textContent='第 '+(courseIndex+1)+' / '+course.steps.length+' 步';
 if(renderedStep!==courseIndex){renderedStep=courseIndex;renderedFormula=-1;$('lesson-chapter').textContent=course.title+' · 第 '+(courseIndex+1)+' 步';$('lesson-title').textContent=st.title;$('lesson-basis').textContent=st.basis;$('lesson-caption').textContent=st.caption;Array.from($('lesson-steps').children).forEach((b,i)=>b.classList.toggle('active',i===courseIndex));}
 const revealed=coursePlaying?Math.min(st.formula.length,1+Math.floor(courseLocal/st.seconds*st.formula.length)):st.formula.length;
 if(renderedFormula!==revealed){renderedFormula=revealed;$('lesson-formulas').replaceChildren();st.formula.forEach((formula,i)=>{const div=document.createElement('div');div.className='formula-line'+(i===revealed-1?' current':i>=revealed?' pending':'');if(i<revealed)div.innerHTML=MathBoard.inline(formula);else div.textContent='下一行公式将在讲解中展示';$('lesson-formulas').append(div);});}
 drawLessonVisual(s,st);narrate();
}
// 小车装置、原始测量记录和实时 v-t 图像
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
 const bottom=h-49,offset=20,usable=w-40,plotScale=usable/Math.max(L,d.actualTravel,.1);c.fillStyle='#fffdf4';c.fillRect(offset,bottom-25,usable,35);c.strokeStyle='#daccb5';c.strokeRect(offset,bottom-25,usable,35);
 if(d.device!=='gate'){for(const q of d.raw){if(q.t>t+1e-8)continue;const xx=offset+q.x*plotScale;c.beginPath();c.arc(xx,bottom-10,q.major?2.4:1,0,Math.PI*2);c.fillStyle=q.major?'#245c91':'#7f8c98';c.fill();if(q.major&&Math.round(q.t/d.interval)%Math.max(1,Math.ceil(d.points.length/9))===0)text(c,q.t.toFixed(2),xx-7,bottom+5,'#617a92',8);}text(c,d.device==='flash'?'频闪位置记录（等时）':'纸带点迹（大点为计数点）',offset,bottom-31,'#37618b',11);}
 else {for(const q of d.points){const xx=offset+q.x*plotScale;line(c,xx,bottom-23,xx,bottom+7,'#8bb5b2',2);if(q.t<=t)dotBall(c,xx,bottom-7,4);}text(c,'光电门触发记录（依次测速）',offset,bottom-31,'#37618b',11);}
}
function cartGraph(canvas,s){
 const {c,w,h}=fit(canvas),d=model.cart,L=34,R=15,T=15,B=25,X=tt=>L+(w-L-R)*tt/model.duration,max=Math.max(.05,model.state(0).vAlong,model.state(model.duration).vAlong,...d.valid.map(q=>q.v)),Y=v=>h-B-(h-T-B)*v/max;
 c.fillStyle='#f7faff';c.fillRect(0,0,w,h);for(let i=0;i<3;i++){let v=max*i/2;line(c,L,Y(v),w-R,Y(v),'#e1eaf4');text(c,v.toFixed(2),2,Y(v)+3,'#62819d',10);}line(c,L,T,L,h-B,'#7c94ad');line(c,L,h-B,w-R,h-B,'#7c94ad');text(c,'v / m·s⁻¹',L,12);text(c,'t / s',w-36,h-6);text(c,model.duration.toFixed(2),w-45,h-13,'#7890a9',9);
 const measured=d.valid.filter(q=>q.t<=s.t+1e-8);if(measured.length>=2){const first=measured[0],last=measured.at(-1),a=d.fit??0,b=d.fitIntercept??0;line(c,X(first.t),Y(a*first.t+b),X(last.t),Y(a*last.t+b),'#367bcb',1.7);}
 measured.forEach(q=>dotBall(c,X(q.t),Y(q.v),3.2));line(c,X(s.t),T,X(s.t),h-B,'#a0b4ca',1,[3,3]);
}
let practiceIndex=0,practiceInputs=[],practiceCurrent=null,formulaCache='';
function renderPracticeList(){const items=Practice.bank[id]||[];practiceIndex=0;$('practice-select').replaceChildren();items.forEach((q,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+q.title;$('practice-select').append(o);});$('practice-select').value='0';showPractice(0);}
function showPractice(index){const items=Practice.bank[id];practiceIndex=P.clamp(index,0,items.length-1);const q=items[practiceIndex];practiceCurrent=q;$('practice-title').textContent=q.title;$('practice-text').textContent=q.text;$('practice-fields').replaceChildren();practiceInputs=[];q.fields.forEach(f=>{const label=document.createElement('label'),input=document.createElement('input'),unit=document.createElement('span');label.className='practice-field';label.textContent=f.label;input.type='number';input.step='any';input.placeholder='输入数值';input.setAttribute('aria-label',f.label);unit.textContent=f.unit;label.append(input,unit);$('practice-fields').append(label);practiceInputs.push(input);});$('practice-score').textContent='';$('practice-solution').hidden=true;$('practice-source').href=q.source;}
$('practice-select').onchange=()=>showPractice(+$('practice-select').value);
$('mode-practice').onclick=()=>{setLearningMode('practice');};
$('practice-load').onclick=()=>{if(!practiceCurrent)return;params={...P.defaults(id),...practiceCurrent.params};$('question').hidden=false;$('question').textContent='已载入练习条件：'+practiceCurrent.title;renderParams();rebuild();};
$('practice-check').onclick=()=>{if(!practiceCurrent)return;let total=0;practiceCurrent.fields.forEach((f,i)=>{const ok=Practice.check(f,practiceInputs[i].value);practiceInputs[i].classList.toggle('correct',ok);practiceInputs[i].classList.toggle('wrong',!ok);total+=Number(ok);});$('practice-score').textContent='答对 '+total+'/'+practiceInputs.length+' 项'+(total===practiceInputs.length?'，全部正确！':'，可重新作答或查看解析。');};
$('practice-hint').onclick=()=>{if(!practiceCurrent)return;$('practice-solution').replaceChildren();practiceCurrent.steps.forEach((s,i)=>{const p=document.createElement('p');p.textContent=(i+1)+'. '+s;$('practice-solution').append(p);});$('practice-solution').hidden=false;};
function updateFormulaBoard(){const board=MathBoard.board(id,params,model,activeLesson()),key=board.source+board.html;if(key!==formulaCache){formulaCache=key;$('formula-board-body').innerHTML=board.html;}}
$('formula-toggle').onclick=()=>{const hidden=!$('formula-board-body').hidden;$('formula-board-body').hidden=hidden;$('formula-board').classList.toggle('collapsed',hidden);$('formula-toggle').setAttribute('aria-expanded',String(!hidden));$('formula-toggle').textContent=hidden?'公式板 ＋':'公式板 −';};
setExperiment('fall');requestAnimationFrame(animate);
