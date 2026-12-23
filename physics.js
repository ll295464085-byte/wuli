/* 独立物理模型：SI 单位，纵轴向上。 */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const marker=(t,label,detail)=>({t,label,detail});
const definitions={
 fall:{name:'自由落体运动',category:'直线运动',description:'观察静止释放的物体在重力作用下如何加速下落。',params:[['h','释放高度','m',5,40,1,20],['m','物体质量','kg',0.5,5,0.5,1],['g','重力加速度','m/s²',1,15,0.1,9.8]],formula:'h = ½gt²；v = gt',assumption:'忽略空气阻力，物体从静止释放；到达地面时结束，不模拟碰撞。'},
 projectile:{name:'平抛运动',category:'曲线运动',description:'分解水平与竖直运动，理解平抛轨迹与速度方向。',params:[['h','抛出高度','m',5,40,1,20],['v','水平初速度','m/s',1,20,0.5,8],['m','物体质量','kg',0.5,5,0.5,1],['g','重力加速度','m/s²',1,15,0.1,9.8]],formula:'x = v₀t；y = h − ½gt²',assumption:'忽略空气阻力，初速度水平；到达地面时结束，不模拟碰撞。'},
 circle:{name:'竖直圆周运动',category:'曲线运动',description:'改变初速度，观察轻绳拉力、重力和运动轨迹的关系。',params:[['r','绳长 / 半径','m',0.5,3,0.1,1.5],['v','最低点初速度','m/s',0.5,16,0.1,10],['m','小球质量','kg',0.5,5,0.5,1],['g','重力加速度','m/s²',1,15,0.1,9.8]],formula:'T − mg cosθ = mv²/r；v² = v₀² − 2gr(1 − cosθ)',assumption:'轻绳不可伸长、支点固定、忽略阻力；从最低点开始，θ 从竖直向下方向计。若绳松弛，在临界时刻结束；若速度不足以越过侧点，则返回最低点。'}
};
function defaults(id){return Object.fromEntries(definitions[id].params.map(([k,,,,,,v])=>[k,v]));}
function ballistic(id,p){
 const {h,m,g}=p,v0=id==='projectile'?p.v:0,duration=Math.sqrt(2*h/g);
 const state=t=>{t=clamp(t,0,duration);const y=Math.max(0,h-g*t*t/2),vx=v0,vy=-g*t;
 return {t,x:vx*t,y,vx,vy,ax:0,ay:-g,forces:[{name:'重力',x:0,y:-m*g}],kinetic:m*(vx*vx+vy*vy)/2,potential:m*g*y};};
 const markers=[marker(0,id==='fall'?'释放':'抛出',id==='fall'?'初速度为零，物体开始做匀加速直线运动。':'水平方向有初速度，竖直方向初速度为零，仅受重力。'),marker(duration/Math.sqrt(2),'下降至半高','竖直下降距离达到初始高度的一半。'),marker(duration,'到达地面','此时展示碰撞前一瞬的速度和受力，不包含地面碰撞。')];
 return {duration,state,markers,bounds:{xmin:0,xmax:Math.max(1,v0*duration),ymin:0,ymax:h}};
}
function circular(p){
 const {r,v,m,g}=p,w0=v/r,dt=1/1000, TAU=2*Math.PI;
 const deriv=(a,w)=>[w,-g*Math.sin(a)/r];
 function step(a,w,h){const k1=deriv(a,w),k2=deriv(a+h*k1[0]/2,w+h*k1[1]/2),k3=deriv(a+h*k2[0]/2,w+h*k2[1]/2),k4=deriv(a+h*k3[0],w+h*k3[1]);return [a+h*(k1[0]+2*k2[0]+2*k3[0]+k4[0])/6,w+h*(k1[1]+2*k2[1]+2*k3[1]+k4[1])/6];}
 const tension=(a,w)=>m*(r*w*w+g*Math.cos(a));
 let points=[{t:0,a:0,w:w0}],markers=[marker(0,'最低点','拉力向上、重力向下，合力径向分量提供向心加速度。')],turned=false, done=false;
 const sides=[{a:Math.PI/2,label:'右侧点',detail:'重力沿切线，拉力指向圆心。'},{a:Math.PI,label:'最高点',detail:'重力及绳拉力均向下，临界速度为 √(gr)。'},{a:3*Math.PI/2,label:'左侧点',detail:'重力沿切线，速度随下降增大。'}];
 for(let i=0;i<60000&&!done;i++){
  const prev=points.at(-1);let [a,w]=step(prev.a,prev.w,dt),h=dt;
  const crossings=[];
  if(!turned){
   for(const s of sides) if(prev.a<s.a&&a>=s.a)crossings.push({...s,f:(aa)=>aa-s.a});
   if(a>=TAU)crossings.push({label:'完成一圈',detail:'回到最低点；无阻力时速度大小恢复到初始值。',f:aa=>aa-TAU,end:true});
   if(w<=0&&prev.w>0)crossings.push({label:'转折点',detail:'速度减为零，绳仍可保持绷紧，小球随后反向摆动。',f:(aa,ww)=>-ww,turn:true});
  } else if(a<=0)crossings.push({label:'返回最低点',detail:'小球未完成整圈，反向摆回最低点。',f:aa=>-aa,end:true});
  if(tension(a,w)<-1e-8&&tension(prev.a,prev.w)>=-1e-8)crossings.push({label:'绳松弛',detail:'拉力降至零，不能继续假设小球沿圆周运动；本次模型在此结束。',f:(aa,ww)=>-tension(aa,ww),end:true});
  const events=crossings.map(e=>{let lo=0,hi=dt;for(let k=0;k<30;k++){const mid=(lo+hi)/2;if(e.f(...step(prev.a,prev.w,mid))>=0)hi=mid;else lo=mid;}return {...e,h:hi};}).sort((a,b)=>a.h-b.h);
  for(const e of events){markers.push(marker(prev.t+e.h,e.label,e.detail));if(e.turn)turned=true;if(e.end){h=e.h;[a,w]=step(prev.a,prev.w,h);done=true;break;}}
  points.push({t:prev.t+h,a,w});
 }
 const duration=points.at(-1).t;
 if(!done)markers.push(marker(duration,'观察结束','达到最大观察时间。'));
 const state=t=>{t=clamp(t,0,duration);let lo=0,hi=points.length-1;while(hi-lo>1){let mid=(lo+hi)>>1;if(points[mid].t<=t)lo=mid;else hi=mid;}const q=points[lo], [a,w]=step(q.a,q.w,t-q.t),s=Math.sin(a),c=Math.cos(a),T=Math.max(0,tension(a,w)),x=r*s,y=r*(1-c),vx=r*w*c,vy=r*w*s;
 return {t,x,y,vx,vy,ax:-T*s/m,ay:T*c/m-g,angle:a,tension:T,forces:[{name:'重力',x:0,y:-m*g},{name:'绳拉力',x:-T*s,y:T*c}],kinetic:m*(vx*vx+vy*vy)/2,potential:m*g*y};};
 return {duration,state,markers,bounds:{xmin:-r,xmax:r,ymin:0,ymax:2*r}};
}
function create(id,p){return id==='circle'?circular(p):ballistic(id,p);}
const api={definitions,defaults,create,clamp};if(typeof module!=='undefined')module.exports=api;else root.Physics=api;
})(globalThis);
