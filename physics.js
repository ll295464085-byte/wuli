/* 中学物理运动模型。单位统一为 SI，y 轴向上，模型与界面独立。 */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rad=a=>a*Math.PI/180;
const mk=(t,label,detail,formula)=>({t,label,detail,formula});
const grp={
 h:['h','初始高度','m',0,40,.1,20],m:['m','物体质量','kg',.01,5,.01,1],g:['g','重力加速度','m/s²',10,10,1,10],
 v:['v','初速度','m/s',.1,50,.1,10],angle:['angle','仰角（水平为 0°）','°',-80,80,1,0],
 r:['r','圆周半径','m',.5,10,.1,1.5]
};
const opt=(key,label,items,initial)=>[key,label,'',null,null,null,initial,items];
const definitions={
 cart:{name:'小车速度—时间实验',category:'力学实验',description:'搭建小车、滑轮与纸带实验，测量瞬时速度、描绘速度—时间图像并求加速度。',params:[opt('device','测量方式',[['tape','打点计时器与纸带'],['gate','光电门与遮光片'],['flash','频闪照相']],'tape'),opt('drive','实验变式',[['pulley','水平轨道 · 槽码牵引'],['incline','下倾斜面 · 重力分力'],['coast','水平轨道 · 匀速/摩擦减速']],'pulley'),['length','轨道有效长度','m',.5,3,.1,2],['m','小车质量','kg',.1,2,.05,.5],['load','悬挂槽码质量','kg',.01,.3,.01,.05],['mu','动摩擦因数','',0,.3,.01,0],['theta','斜面倾角','°',1,30,1,8],['v','初速度','m/s',0,2,.05,0],grp.g,['frequency','打点/频闪频率','Hz',10,100,10,50],['stride','每几个间隔取一个计数点','个',1,10,1,5],['flag','遮光片宽度','mm',2,30,1,10]],formula:'vₙ ≈ (xₙ₊₁ − xₙ₋₁)/(2T)；a = Δv/Δt',assumption:'小车及槽码视为质点，轻绳与轻滑轮；槽码有足够下降距离。动摩擦力恒定；若不能启动则保持静止。纸带点位/光电门时间为理想模拟测量数据，不是实测。',group:'力学实验'},

 fall:{name:'自由落体',category:'直线运动',description:'选择等时或等距模式，分别观察自由落体的比例规律。',params:[opt('division','讲解模式',[['time','等时：相等时间的位移比'],['distance','等距：相等位移的时间比']],'time'),['h','释放高度','m',1,20000,1,20],grp.m,grp.g,['timeStep','时间间隔','s',0.01,60,0.01,5],['distanceStep','位移间隔','m',1,2000,1,5]],formula:'s = ½gt²；v = gt',assumption:'静止释放，忽略空气阻力；落地结束。',group:'直线运动'},
 upper:{name:'竖直上抛',category:'直线运动',description:'观察上升、最高点、返回原高度和落地时刻。',params:[grp.h,grp.v,grp.m,grp.g],formula:'y = h + v₀t − ½gt²；v = v₀ − gt',assumption:'忽略空气阻力；重力始终竖直向下，最高点速度为零但加速度不为零。',group:'直线运动'},
 bounce:{name:'落地与反弹',category:'直线运动',description:'自定义反弹损失，比较每次反弹的速度、高度、时间和路程。',params:[['h','释放高度','m',.1,40,.1,20],grp.m,grp.g,opt('loss','反弹保留比例依据',[['speed','速度大小'],['energy','动能']],'speed'),['percent','每次保留比例','%',0,100,1,80],['n','观测反弹次数','次',1,10,1,5]],formula:'e = v后/v前；K后/K前 = e²；Hₙ = H₀e²ⁿ',assumption:'地面固定；碰撞视作瞬时，统一恢复系数；碰撞瞬间不绘制有限接触力，停稳后支持力等于重力。',group:'直线运动'},
 projectile:{name:'抛体运动',category:'二维抛体',description:'设置抛射仰角与高度，平抛、斜上抛和斜下抛统一模拟。',params:[grp.h,grp.v,grp.angle,grp.m,grp.g],formula:'x = v₀cosα·t；y = h + v₀sinα·t − ½gt²',assumption:'忽略空气阻力，地面水平；落地结束。',group:'抛体运动'},
 slope:{name:'斜面抛体',category:'二维抛体',description:'计算与斜面的最大垂直距离以及是否垂直打到斜面。',params:[['h','距斜面原点竖直高度','m',0,20,.1,1],grp.v,grp.angle,['beta','斜面角（上坡为正）','°',-55,65,1,-30],grp.m,grp.g],formula:'d = (y − x tanβ)cosβ；v切 = vx cosβ + vy sinβ',assumption:'无限延伸的直斜面，β 为右方斜率角；抛体在斜面上方飞行，首次接触结束。',group:'抛体运动'},
 sport:{name:'三维球类抛体',category:'三维抛体',description:'乒乓球和网球的理想抛物线，观察过网、擦网、落点与目标。',params:[opt('sport','运动项目',[['ping','乒乓球'],['tennis','网球']],'ping'),opt('aim','发球方式',[['target','指定目标落点'],['free','自由调整方向']],'target'),['h','出球高度（相对台面/场地）','m',.05,3,.01,.3],['v','发球速度（自由）','m/s',.1,60,.1,5],['angle','仰角（自由）','°',-60,75,1,12],['azimuth','水平偏角（自由）','°',-60,60,1,0],['targetX','目标纵向位置（对场百分比）','%',0,100,1,75],['targetZ','目标横向位置（半宽百分比）','%',-100,100,1,0],['flight','目标飞行时间','s',.1,4,.01,.65],grp.g],formula:'x = vx·t；z = vz·t；y = h + vy·t − ½gt²',assumption:'三维质点弹道，球半径用于过网判定；不模拟空气阻力、旋转、球拍碰撞或擦网后的反弹。球网高度简化为常量。',group:'抛体运动'},
 circle:{name:'竖直圆周运动',category:'曲线运动',description:'比较轻绳、内轨道、轻杆和双侧管套，观察受力反向、松绳与脱轨。',params:[opt('constraint','约束类型',[['string','轻绳'],['track','单侧内轨道'],['rod','轻杆'],['tube','双侧管套']],'string'),grp.r,['v','最低点初速度','m/s',.1,20,.01,10],grp.m,grp.g],formula:'F向心约束 − mg cosθ = mv²/r；v² = v₀² − 2gr(1−cosθ)',assumption:'理想光滑固定约束，θ 从最低点开始。轻绳/内轨只可指向圆心施力；轻杆/双侧管套允许双向径向力；管套外管壁向内推，内管壁向外推。',group:'圆周运动'}
};
function defaults(id){return Object.fromEntries(definitions[id].params.map(([k,,,,,,v])=>[k,v]));}
function freeState(t,p,vx=0,vy0=0,vz=0){
 const {h,g}=p,m=p.m??1,y=h+vy0*t-g*t*t/2,vy=vy0-g*t;
 return {t,x:vx*t,y,z:vz*t,vx,vy,vz,ax:0,ay:-g,az:0,forces:[{name:'重力',x:0,y:-m*g,z:0}],kinetic:m*(vx*vx+vy*vy+vz*vz)/2,potential:m*g*y};
}
function rootTime(h,vy,g){return Math.max(0,(vy+Math.sqrt(Math.max(0,vy*vy+2*g*h)))/g);}
function table(headers,rows,note){return {headers,rows,note};}
function fall(p){
 const {h,g}=p,equalTime=p.division!=='distance',duration=rootTime(h,0,g),state=t=>freeState(clamp(t,0,duration),p);
 const interval=equalTime?p.timeStep:p.distanceStep,extent=equalTime?duration:h;
 const formula=equalTime?'Δsₙ = ½gΔt²(2n−1)':'Δtₙ = √(2Δs/g)(√n−√(n−1))',
 note=equalTime?'连续完整等时段的位移比为 1:3:5:…；累计位移比为 1:4:9:…。':'连续完整等距段的时间比为 1:(√2−1):(√3−√2):…；累计时间比为 1:√2:√3:…。';
 const markers=[mk(0,'释放','从静止释放，只有重力。'+note,'v = gt；s = ½gt²；'+formula)],rows=[],divisions=[];
 const count=Math.ceil(extent/interval-1e-10),base=equalTime?g*interval**2/2:Math.sqrt(2*interval/g);
 let previousT=0,previousS=0;
 for(let i=1;i<=count;i++){
  const endpoint=Math.min(extent,i*interval),time=equalTime?endpoint:Math.sqrt(2*endpoint/g),distance=equalTime?g*time*time/2:endpoint;
  const partial=endpoint-(i-1)*interval<interval-1e-9,dt=time-previousT,ds=distance-previousS;
  divisions.push({t:time,y:Math.max(0,h-distance),distance,dt,ds,partial});
  rows.push([i+(partial?'（不足一段）':''),...(equalTime?[dt.toFixed(3),ds.toFixed(3),Number((ds/base).toFixed(4))]:[ds.toFixed(3),dt.toFixed(3),Number((dt/base).toFixed(4))])]);
  if(i<count)markers.push(mk(time,(equalTime?'等时':'等距')+'第 '+i+' 段末','本段用时 '+dt.toFixed(3)+' s，位移 '+ds.toFixed(3)+' m。'+note,formula));
  previousT=time;previousS=distance;
 }
 markers.push(mk(duration,'到达地面','落地用时 '+duration.toFixed(3)+' s，落地速率 '+(g*duration).toFixed(3)+' m/s。'+(divisions.at(-1)?.partial?'末段不足 '+interval+(equalTime?' s':' m')+'，不参与完整等间隔比例规律。':'最后一段为完整等间隔。'), 't = √(2h/g)；v = √(2gh)'));
 return {duration:Math.max(duration,.0001),state,markers,bounds:{xmin:-1,xmax:1,ymin:0,ymax:Math.max(h,1)},division:equalTime?'time':'distance',interval,divisions,tables:[table(equalTime?['段','用时/s','本段位移/m','位移比']:['段','本段位移/m','用时/s','时间比'],rows,note+' 末段不足设定间隔时单独标记。')]};
}
function bounce(p){const {h,g,m}=p,e=p.loss==='energy'?Math.sqrt(p.percent/100):p.percent/100,N=Math.round(p.n),first=rootTime(h,0,g),v0=g*first,segments=[],rows=[],markers=[mk(0,'释放','静止下落。','v = gt')];
 let start=first;for(let i=1;i<=N&&e>0&&v0>0;i++){const v=v0*e**i,H=v*v/(2*g),up=v/g,pre=v0*e**(i-1);segments.push({start,end:start+2*up,v});rows.push([i,pre.toFixed(3),v.toFixed(3),H.toFixed(3),(2*H).toFixed(3),(2*up).toFixed(3),(e**i).toFixed(4),(e**(2*i)).toFixed(4)]);markers.push(mk(start,'第 '+i+' 次反弹','瞬时碰撞后速度向上；碰撞过程未解析。','v后 = e·v前；K后 = e²K前'));markers.push(mk(start+up,'第 '+i+' 次反弹最高点','此时速度为零，高度为 H₀e²ⁿ。','H = v后²/(2g)'));start+=2*up;}
 const duration=Math.max(first,start,.0001);markers.push(mk(duration,e===0?'碰撞后停稳':'观测结束',e===0?'速度降为0，地面支持力平衡重力。':'达到设定的反弹观测次数；末帧为最后一跳落地前。','Tₙ = 2vₙ/g'));
 const state=t=>{t=clamp(t,0,duration);if(t<first-1e-10)return freeState(t,p);if(!segments.length)return {t,x:0,y:0,vx:0,vy:0,ax:0,ay:0,forces:[{name:'重力',x:0,y:-m*g},{name:'支持力',x:0,y:m*g}],kinetic:0,potential:0};let seg=segments.findLast(s=>t>=s.start-1e-10)||segments[0];let a=freeState(clamp(t-seg.start,0,seg.end-seg.start),{...p,h:0},0,seg.v);return {...a,t,y:Math.max(0,a.y)};};
 return {duration,state,markers,bounds:{xmin:-1,xmax:1,ymin:0,ymax:Math.max(h,1)},tables:[table(['反弹次数','碰前速度/m·s⁻¹','碰后速度/m·s⁻¹','最高高度/m','往返路程/m','腾空时间/s','速度/首次碰前','高度/初高'],rows,'速度恢复系数 e = '+e.toFixed(4)+'；相邻反弹速度和腾空时间比 e，高度、往返路程和动能比 e²。首次下落时间 '+first.toFixed(3)+' s；完整一跳净位移为 0。')]};
}
function projectile(p,slope=false){const {h,g,v,angle}=p,b=slope?rad(p.beta):0,k=Math.tan(b),vx=v*Math.cos(rad(angle)),vy=v*Math.sin(rad(angle));const vn=vy-vx*k, valid=h>0||vn>0,duration=valid?Math.max(.0001,rootTime(h,vn,g)):.0001, state=t=>{t=clamp(t,0,duration);let a=freeState(valid?t:0,p,vx,vy);return {...a,t,distance:(a.y-k*a.x)*Math.cos(b),tangentVelocity:a.vx*Math.cos(b)+a.vy*Math.sin(b)};};
 const markers=[mk(0,'抛出','水平方向速度恒定，竖直方向加速度为 −g。','vx=v₀cosα；vy=v₀sinα−gt')], apex=vy/g;
 if(apex>0&&apex<duration&&valid)markers.push(mk(apex,'最高点','竖直速度为零，水平速度不变；重力加速度仍向下。','vy=0；a=−g'));if(vx<1e-8&&2*apex>0&&2*apex<duration)markers.push(mk(2*apex,'返回抛出高度','回到原高度时速率恢复到初始速率，方向向下。','v=−v₀；t=2v₀/g'));
 const far=clamp(vn/g,0,duration);
 if(slope&&valid)markers.push(mk(far,'距斜面最远','法向速度为零（若最大值在端点则取端点），最短距离为垂直距离。','d=(y−x tanβ)cosβ；d′=(vy−vx tanβ)cosβ'));
 const end=state(duration),perp=Math.abs(end.tangentVelocity)<Math.max(.00001,Math.hypot(end.vx,end.vy)*.0001);
 markers.push(mk(valid?duration:0,valid?(slope?(perp?'垂直撞击斜面':'撞击斜面'):'落地'):'初始即接触',valid?(slope?(perp?'末速度与斜面垂直。':'末速度切向分量不为零，未垂直撞击。'):'触地前一瞬。'):'初速度朝向斜面，无有效飞行阶段。',slope?'v切 = vx cosβ + vy sinβ（垂直撞击时为 0）':'y=0；v=√(vx²+vy²)'));
 const maxY=Math.max(h,state(clamp(apex,0,duration)).y,end.y,0);
 const rows=slope?[[state(far).distance.toFixed(4),far.toFixed(4),end.x.toFixed(4),end.tangentVelocity.toFixed(4),perp&&valid?'是':'否']]:[[duration.toFixed(4),end.x.toFixed(4),maxY.toFixed(4),Math.hypot(end.vx,end.vy).toFixed(4)]];
 return {duration,state,markers:markers.sort((a,b)=>a.t-b.t),bounds:{xmin:0,xmax:Math.max(1,end.x),ymin:Math.min(0,end.y),ymax:Math.max(1,maxY)},slope:slope?k:undefined,tables:[slope?table(['最大垂距/m','对应时刻/s','撞击横坐标/m','切向速度/m·s⁻¹','垂直撞击'],rows,'β 正值表示上坡，负值表示下坡。'):table(['飞行时间/s','水平射程/m','最高高度/m','落地速率/m·s⁻¹'],rows,'初始速度分解后由同一组运动方程计算。')]};
}
function sport(p){const ping=p.sport==='ping',L=ping?2.74:23.77,W=ping?1.525:8.23,net=ping?.1525:.914,radius=ping?.02:.0335,{h,g}=p,m=ping?.0027:.057;
 const target={x:L/2+L/2*p.targetX/100,z:W/2*p.targetZ/100},a=rad(p.angle),az=rad(p.azimuth);
 const T=p.flight, aimed=p.aim==='target';
 // 碰台面（地面）以球心到达半径高度为准。
 const vx=aimed?target.x/T:p.v*Math.cos(a)*Math.cos(az),vz=aimed?target.z/T:p.v*Math.cos(a)*Math.sin(az),vy=aimed?(radius-h+.5*g*T*T)/T:p.v*Math.sin(a);
 const raw=t=>freeState(t,{h,g,m},vx,vy,vz), landing=rootTime(Math.max(0,h-radius),vy,g),netT=(L/2)/vx,nominal=raw(landing),netState=raw(netT);
 const within=netT<=landing&&netT>=0&&Math.abs(netState.z)<=W/2+radius,clearance=netState.y-radius-net;
 const hit=within&&clearance<=1e-8&&netState.y+radius>=0,edge=hit&&netState.y+radius>=net-1e-8;
 // 简化为通过球网平面的瞬间判定，不模拟网的形变与球网厚度。
 const duration=Math.max(.0001,hit?netT:landing),state=t=>raw(clamp(t,0,duration)),markers=[mk(0,'出球','重力竖直向下，水平两个分量均匀速。','vx、vz 恒定；vy=vy₀−gt')];
 if(vy/g>0&&vy/g<duration)markers.push(mk(vy/g,'最高点','竖直速度为零。','vy=0'));
 if(netT<=duration+1e-8)markers.push(mk(netT,hit?(edge?'擦网（触网顶）':'撞网'):(within?'成功过网':'从球网侧面经过'),within?'球底与网顶的净距离 '+clearance.toFixed(3)+' m。':'球的横向位置超出球网范围。','净空 = y − 球半径 − 网高'));
 const inside=nominal.x>=L/2&&nominal.x<=L&&Math.abs(nominal.z)<=W/2;
 if(!hit)markers.push(mk(duration,inside?'落在对面场内':'落点出界或未过网','球心到达一个球半径高度；不模拟碰撞后的运动。','x=vx t，z=vz t'));
 return {duration,state,markers:markers.sort((a,b)=>a.t-b.t),bounds:{xmin:0,xmax:Math.max(L,nominal.x),ymin:0,ymax:Math.max(net,h,raw(clamp(vy/g,0,duration)).y)},sport:{L,W,net,radius,target,hit,nominal},tables:[table(['判定','数值'],[['初始速度大小',Math.hypot(vx,vy,vz).toFixed(3)+' m/s'],['仰角',(Math.atan2(vy,Math.hypot(vx,vz))*180/Math.PI).toFixed(2)+'°'],['过网净空',within?clearance.toFixed(4)+' m':'未经过球网范围'],['结果',hit?(edge?'擦网，后续未模拟':'撞网，后续未模拟'):inside?'落在对面场内':'未落在对面场内'],['实际落点',hit?'未到达台面':nominal.x.toFixed(3)+' m，'+nominal.z.toFixed(3)+' m'],['目标误差',hit?'未到达目标':Math.hypot(nominal.x-target.x,nominal.z-target.z).toFixed(4)+' m']],'乒乓球和网球尺寸为名义场地/球台尺寸，网高采用固定近似值；目标模式按指定飞行时间反解初速度，遇网则结束。')]};
}
function circle(p){const {r,v,m,g}=p,type=p.constraint||'string',uni=type==='string'||type==='track',name={string:'绳拉力',track:'轨道支持力',rod:'杆作用力',tube:'管壁作用力'}[type],q=v*v/(g*r),crit=uni?5:4,eps=1e-9;
 const detach=uni&&q>2+eps&&q<5-eps,turn=q<(uni?2:4)-eps||uni&&q<=2+eps,asym=!uni&&Math.abs(q-4)<eps, target=detach?Math.acos((2-q)/3):turn?Math.acos(clamp(1-q/2,-1,1)):asym?Math.PI-1e-4:2*Math.PI;
 const dt=.001,deriv=(a,w)=>[w,-g*Math.sin(a)/r];
 function step(a,w,h){const k1=deriv(a,w),k2=deriv(a+h*k1[0]/2,w+h*k1[1]/2),k3=deriv(a+h*k2[0]/2,w+h*k2[1]/2),k4=deriv(a+h*k3[0],w+h*k3[1]);return [a+h*(k1[0]+2*k2[0]+2*k3[0]+k4[0])/6,w+h*(k1[1]+2*k2[1]+2*k3[1]+k4[1])/6];}
 const raw=(t,a,w)=>{const s=Math.sin(a),c=Math.cos(a),F=m*(r*w*w+g*c),f=uni?Math.max(0,F):F,x=r*s,y=r*(1-c),vx=r*w*c,vy=r*w*s;const outerWall=type==='tube'?Math.max(0,f):0,innerWall=type==='tube'?Math.max(0,-f):0;
 const forces=[{name:'重力',x:0,y:-m*g}];
 if(type==='tube')forces.push({name:'外管壁作用力',x:-outerWall*s,y:outerWall*c},{name:'内管壁作用力',x:innerWall*s,y:-innerWall*c});
 else forces.push({name,x:-f*s,y:f*c});
 return {t,x,y,vx,vy,ax:-f*s/m,ay:f*c/m-g,angle:a,tension:f,outerWall,innerWall,forces,kinetic:m*(vx*vx+vy*vy)/2,potential:m*g*y};};
 const formula=type==='tube'?'N外 − N内 = m(v²/r + g cosθ)；两壁不同时施力':'F = m(v²/r + g cosθ)（正向圆心，负向外）',markers=[mk(0,'最低点','径向向上；重力竖直向下。',formula)],points=[{t:0,a:0,w:v/r}];
 // 精确临界杆/管：θ(t)=2asin(tanh(√(g/r)t))，最高点只能渐近趋近。
 if(asym){const omega=Math.sqrt(g/r),timeAt=a=>Math.atanh(Math.sin(a/2))/omega,duration=timeAt(target),state=t=>{t=clamp(t,0,duration);const a=2*Math.asin(Math.tanh(omega*t)),w=2*omega/Math.cosh(omega*t);return raw(t,a,w);};markers.push(mk(timeAt(Math.PI/2),'90° 侧点','切向为竖直，重力没有径向分量。',formula),mk(duration,'临界趋近最高点','v₀=√(4gr)，理论上无限时间趋近最高点，v→0，约束力向外且大小趋近 mg；超过临界才有限时完成整圈。','v临界=√(4gr)；F顶=−mg'));return {duration,state,markers,bounds:{xmin:-r,xmax:r,ymin:0,ymax:2*r},circle:{type,crit,asym},tables:[circleTable(q,crit,g,r)]};}
 let turned=false,done=false,phase='';const levels=[Math.PI/2,Math.PI,3*Math.PI/2];if(!uni&&q>2&&q<5)levels.push(Math.acos((2-q)/3));levels.sort((a,b)=>a-b);
 function addLevel(a,t){if(Math.abs(a-Math.PI/2)<1e-7)markers.push(mk(t,'90° 侧点','重力完全沿切线，F=mv²/r。绳轨若此处 v=0，则刚好反向而非脱离。','F = mv²/r'));else if(Math.abs(a-Math.PI)<1e-7)markers.push(mk(t,'最高点',uni?'轻绳/内轨要求约束力非负，临界 F=0，v=√gr。':'杆/管可向内或向外施力，取决于速度；临界速度为0。','F顶 = m(v²/r−g)'));else if(Math.abs(a-3*Math.PI/2)<1e-7)markers.push(mk(t,'270° 侧点','重力完全沿切线。','F=mv²/r'));else markers.push(mk(t,'约束力为零',type==='tube'?'内外管壁作用力均为零，随后接触壁切换，质点仍沿圆周运动。':'约束力在该处改变径向方向；杆不脱离。',formula));}
 for(let i=0;i<120000&&!done;i++){
  let prev=points.at(-1),h=dt,[a,w]=step(prev.a,prev.w,h);const events=[];
  if(!turned){
   for(const l of levels)if(prev.a<l&&a>=l)events.push({f:(aa)=>aa-l,level:l});
   if(turn&&prev.w>0&&w<=0)events.push({f:(_,ww)=>-ww,kind:'turn'});
   if(!turn&&a>=target)events.push({f:aa=>aa-target,kind:detach?'detach':'complete'});
  }else if(a<=0)events.push({f:aa=>-aa,kind:'return'});
  const found=events.map(e=>{let lo=0,hi=h;for(let k=0;k<32;k++){const mid=(lo+hi)/2;if(e.f(...step(prev.a,prev.w,mid))>=0)hi=mid;else lo=mid;}return {...e,h:hi};}).sort((a,b)=>a.h-b.h);
  for(const e of found){const et=prev.t+e.h;if(e.level!==undefined){addLevel(e.level,et);continue;}if(e.kind==='turn'){turned=true;if(Math.abs(q-2)<eps&&uni)markers.push(mk(et,'90° 临界转折','v=0 且径向约束力=0，随后反向摆回。','v₀=√(2gr)，F=0'));else markers.push(mk(et,'转折点','速率变为零，随后沿约束反向运动。','v=0'));continue;}h=e.h;[a,w]=step(prev.a,prev.w,h);phase=e.kind;done=true;break;}
  points.push({t:prev.t+h,a,w});
 }
 const end=points.at(-1),C=end.t,atEnd=raw(C,end.a,end.w);
 let duration=C;
 if(phase==='detach'){markers.push(mk(C,type==='string'?'松绳':'脱离内轨','过90°后约束力降到零，随后仅受重力，沿抛体轨迹运动。','F=0；cosθ=(2gr−v₀²)/(3gr)'));duration=C+Math.max(0,4*atEnd.vy/g);markers.push(mk(duration,'再次接触约束边界','自由飞行后再次到达圆周边界，此处可能发生再绷紧或碰撞，本次结束。','x²+(y−r)²=r²'));}
 else markers.push(mk(C,phase==='complete'?'完成一圈':phase==='return'?'返回最低点':'观察结束',phase==='complete'?'完成一周，回到初始高度与速度。':phase==='return'?'未完成一圈，反向回到最低点。':'达到观察时长上限。',formula));
 const state=t=>{t=clamp(t,0,duration);if(t>C){const a=freeState(t-C,{h:atEnd.y,m,g},atEnd.vx,atEnd.vy);return {...a,t,x:atEnd.x+a.x,detached:true,tension:0};}let lo=0,hi=points.length-1;while(hi-lo>1){let mid=(lo+hi)>>1;if(points[mid].t<=t)lo=mid;else hi=mid;}const z=points[lo],[a,w]=step(z.a,z.w,t-z.t);return raw(t,a,w);};
 return {duration,state,markers,bounds:{xmin:-r,xmax:r,ymin:0,ymax:2*r},circle:{type,crit},tables:[circleTable(q,crit,g,r)]};
}
function circleTable(q,crit,g,r){return table(['临界条件','最低点速度','解释'],[['90° 临界',Math.sqrt(2*g*r).toFixed(4)+' m/s','绳/内轨在侧点 v=0、F=0'],['最高点临界',Math.sqrt(crit*g*r).toFixed(4)+' m/s',crit===5?'最高点 F=0、v=√gr；可过顶':'理论极限 v顶=0；严格完成整圈需 v₀>√(4gr)'],['当前 v₀²/(gr)',q.toFixed(4),crit===5?(q<2?'90°前转折':Math.abs(q-2)<1e-9?'90°临界转折':q<5-1e-9?'90°后脱离': '可完成圆周'):(q<4-1e-9?'转折不脱轨':Math.abs(q-4)<1e-9?'渐近最高点':'可完成圆周')]],'约束力正值朝圆心，负值背离圆心；向心力不是额外的一种力。');}
function cart(p){
 const {m,load,mu,g,length,v:v0}=p,b=p.drive==='incline'?rad(p.theta):0,normal=m*g*Math.cos(b),pull=p.drive==='pulley'?load*g:p.drive==='incline'?m*g*Math.sin(b):0,friction=mu*normal,effectiveMass=p.drive==='pulley'?m+load:m;
 const a=(pull-friction)/effectiveMass,stuck=v0===0&&a<=0,acc=stuck?0:a,limit=acc<0?v0/(-acc):Infinity;
 function timeAt(x){if(stuck||x<0)return NaN;if(Math.abs(acc)<1e-12)return v0>0?x/v0:NaN;const d=v0*v0+2*acc*x;return d>=0?2*x/(v0+Math.sqrt(d)||1):NaN;}
 const travel=Math.min(length,acc<0?v0*v0/(-2*acc):length),trackTime=timeAt(travel),duration=stuck?1:Math.max(.001,Math.min(Number.isFinite(trackTime)?trackTime:limit,limit,12));
 const actualTravel=stuck?0:Math.max(0,v0*duration+acc*duration*duration/2);
 const c=Math.cos(b),sn=Math.sin(b),tension=p.drive==='pulley'?load*(g-acc):0;
 const state=t=>{t=clamp(t,0,duration);const x=stuck?0:Math.max(0,v0*t+acc*t*t/2),v=stuck?0:Math.max(0,v0+acc*t),f=stuck?pull:friction;
 const forces=[{name:'重力',x:0,y:-m*g},{name:'支持力',x:normal*sn,y:normal*c}];
 if(p.drive==='pulley')forces.push({name:'绳拉力',x:stuck?pull:tension,y:0});
 forces.push({name:stuck?'静摩擦力（平衡）':'摩擦力',x:-f*c,y:f*sn});
 return {t,x:x*c,y:-x*sn,vx:v*c,vy:-v*sn,ax:acc*c,ay:-acc*sn,along:x,vAlong:v,aAlong:acc,forces,kinetic:m*v*v/2,potential:-m*g*x*sn};};
 const interval=Math.round(p.stride)/p.frequency,raw=[],points=[],rows=[],markers=[mk(0,stuck?'小车未启动':'释放小车',stuck?'牵引分力不足以克服模型中的摩擦，小车保持静止。':'先启动计时装置，再释放小车；相同时间间隔记录位置。','ΣF=ma')];
 if(p.device==='gate'){
  const width=p.flag/1000;
  if(actualTravel>width*2)for(let i=1;i<=4;i++){const x=actualTravel*i/5,ta=timeAt(x-width/2),tb=timeAt(x+width/2);if(Number.isFinite(ta)&&Number.isFinite(tb)&&tb>ta&&tb<=duration+1e-8){const t=(ta+tb)/2,v=width/(tb-ta);points.push({t,x,v,dt:tb-ta});rows.push([i,x.toFixed(3),ta.toFixed(4),tb.toFixed(4),(tb-ta).toFixed(4),v.toFixed(3)]);markers.push(mk(t,'光电门 '+i,'遮光宽度与经过时间的比值近似该位置的速度，时间取遮光过程的中点。','v ≈ d/Δt'));}}
 }else{
  for(let i=0;i<=Math.min(1200,Math.floor(duration*p.frequency+1e-8));i++){const t=i/p.frequency,x=state(t).along;raw.push({t,x,major:i%Math.round(p.stride)===0});}
  const major=raw.filter(d=>d.major);
  for(let i=0;i<major.length;i++){const q=major[i],v=i>0&&i<major.length-1?(major[i+1].x-major[i-1].x)/(2*interval):null;points.push({...q,v});rows.push([i,q.t.toFixed(3),q.x.toFixed(4),i===0?'—':(q.x-major[i-1].x).toFixed(4),v===null?'—':v.toFixed(3)]);}
  if(major.length>2){const q=major[Math.floor(major.length/2)];markers.push(mk(q.t,'计数点瞬时速度','用前后相邻计数点的总位移除以两段时间，中间时刻的速度在匀变速模型中可精确得到。','vₙ ≈ (xₙ₊₁−xₙ₋₁)/(2T)'));}
 }
 const valid=points.filter(d=>d.v!==null),avg=arr=>arr.reduce((s,x)=>s+x,0)/Math.max(1,arr.length),mt=avg(valid.map(q=>q.t)),mv=avg(valid.map(q=>q.v)),den=valid.reduce((s,q)=>s+(q.t-mt)**2,0),fit=valid.length>=2&&den>0?valid.reduce((s,q)=>s+(q.t-mt)*(q.v-mv),0)/den:null;
 const fitIntercept=fit===null?null:mv-fit*mt,major=points.filter(q=>q.major),diff=[];
 if(p.device!=='gate'&&major.length>=7){for(let i=0;i+6<major.length;i+=3){const x=major;diff.push(((x[i+6].x-x[i+3].x)-(x[i+3].x-x[i].x))/(9*interval*interval));}}
 const endLabel=stuck?'观测结束：静止':acc<0&&Math.abs(duration-limit)<1e-6?'小车停下':actualTravel>=length-1e-6?'到达轨道末端':'观测结束';
 markers.push(mk(duration,endLabel,'读取测量数据并拟合 v-t 图像，用斜率计算加速度。','a = Δv/Δt'));
 const note=p.device==='gate'?'每个光电门利用遮光片宽度 ÷ 遮光时间测速度。':'原始相邻点时间间隔 '+(1/p.frequency).toFixed(3)+' s；相邻计数点 T = '+interval.toFixed(3)+' s。端点无双侧数据，不填写中心差分速度。';
 return {duration,state,markers:markers.sort((a,b)=>a.t-b.t),bounds:{xmin:0,xmax:length*c,ymin:-length*sn,ymax:1},cart:{a:acc,b,actualTravel,raw,points,valid,fit,fitIntercept,interval,diff,width:p.flag/1000,stuck,drive:p.drive,device:p.device},tables:[table(p.device==='gate'?['门号','沿轨位移/m','入门/s','出门/s','遮光时间/s','速度/(m/s)']:['计数点','时间/s','沿轨位移/m','本段位移/m','中心差分速度/(m/s)'],rows,note+' 数据为理想模拟。'),table(['分析项目','结果'],[['理论加速度',acc.toFixed(4)+' m/s²'],['拟合加速度',fit===null?'有效速度点不足':fit.toFixed(4)+' m/s²'],['拟合初速度',fitIntercept===null?'—':fitIntercept.toFixed(4)+' m/s'],['逐差法加速度',diff.length?avg(diff).toFixed(4)+' m/s²':'仅适用于至少七个等时计数点']], '拟合采用最小二乘直线；逐差法取前后三个连续相等时间段的位移和之差除以 9T²。')]};
}
function create(id,p){p={...defaults(id),...p,g:10};if(id==='cart')return cart(p);if(id==='fall')return fall(p);if(id==='bounce')return bounce(p);if(id==='upper'||id==='projectile'||id==='slope')return projectile(id==='upper'?{...p,angle:90}:p,id==='slope');if(id==='sport')return sport(p);if(id==='circle')return circle(p);throw Error('未知模型');}
const api={definitions,defaults,create,clamp};if(typeof module!=='undefined')module.exports=api;else root.Physics=api;
})(globalThis);
