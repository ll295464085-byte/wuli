const assert=require('node:assert/strict'),P=require('./physics.js');
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const p={h:20,g:10,m:2,n:5};
let f=P.create('fall',p);near(f.duration,2);near(f.state(2).vy,-20);near(f.state(2).y,0);assert.deepEqual(f.tables[0].rows.map(r=>r[3]),[1,3,5,7,9]);assert.equal(f.tables.length,1);assert.equal(f.markers.length,6);assert.ok(f.markers.slice(1,-1).every(m=>m.label.includes('等时')));f.divisions.forEach((d,i)=>{near(d.t,2*(i+1)/5);near(f.state(d.t).y,d.y);});
let dist=P.create('fall',{...p,division:'distance'});assert.equal(dist.tables.length,1);near(+dist.tables[0].rows[1][3],Math.sqrt(2)-1,1e-4);assert.equal(dist.markers.length,6);assert.ok(dist.markers.slice(1,-1).every(m=>m.label.includes('等距')));dist.divisions.forEach((d,i)=>{near(d.y,20-4*(i+1));near(dist.state(d.t).y,d.y);});
let u=P.create('upper',{h:0,v:10,g:10,m:1});near(u.duration,2);near(u.state(1).y,5);near(u.state(1).vy,0);near(u.state(1).ay,-10);
let b=P.create('bounce',{...p,loss:'energy',percent:64,n:3});near(b.state(2).vy,16);near(b.state(3.6).y,12.8);near(b.state(5.2).vy,12.8);near(b.duration,2+3.2+2.56+2.048);let stop=P.create('bounce',{...p,loss:'speed',percent:0});near(stop.state(stop.duration).vy,0);near(stop.state(stop.duration).ay,0);
const pr=P.create('projectile',{h:0,v:10,angle:30,m:1,g:10});near(pr.duration,1);near(pr.state(.5).vy,0);near(pr.state(1).x,Math.sqrt(75));
let sl=P.create('slope',{h:3.75,v:5,angle:0,beta:45,m:1,g:10});near(sl.duration,.5);near(sl.state(sl.duration).tangentVelocity,0);near(sl.state(sl.duration).distance,0);assert.ok(sl.markers.some(m=>m.label==='垂直撞击斜面'));
sl=P.create('slope',{h:0,v:10,angle:0,beta:-30,m:1,g:10});const far=sl.markers.find(m=>m.label==='距斜面最远');near(far.t,1/Math.sqrt(3));near(sl.state(far.t).vy-10*Math.tan(-Math.PI/6),0);
const sp=P.create('sport',{sport:'ping',aim:'target',h:.3,flight:.65,targetX:75,targetZ:20,g:9.8});assert.equal(sp.sport.hit,false);near(sp.state(sp.duration).x,sp.sport.target.x);near(sp.state(sp.duration).z,sp.sport.target.z);near(sp.state(sp.duration).y,.02);
const hit=P.create('sport',{sport:'ping',aim:'target',h:.1,flight:.15,targetX:75,targetZ:0,g:9.8});assert.equal(hit.sport.hit,true);assert.ok(hit.duration<.15);
const graze=P.create('sport',{sport:'ping',aim:'free',h:.3,v:5,angle:0,azimuth:0,g:2*(.3-.1525-.02)/(.274**2)});assert.ok(graze.markers.some(m=>m.label.includes('擦网')));
for(const constraint of ['string','track','rod','tube'])for(const speed of [1,Math.sqrt(20),6,Math.sqrt(40),Math.sqrt(45),Math.sqrt(50),9]){
 const model=P.create('circle',{constraint,r:1,v:speed,m:1,g:10}),E=model.state(0).kinetic+model.state(0).potential;
 for(let i=0;i<=200;i++){const a=model.state(model.duration*i/200);near(a.kinetic+a.potential,E,1e-4);if(!a.detached)near(Math.hypot(a.x,a.y-1),1);near(a.ax,a.forces.reduce((n,f)=>n+f.x,0));near(a.ay,a.forces.reduce((n,f)=>n+f.y,0));if(['string','track'].includes(constraint))assert.ok(a.tension>=0);if(constraint==='tube'){assert.ok(a.outerWall>=0&&a.innerWall>=0);assert.equal(a.outerWall*a.innerWall,0);near(a.outerWall-a.innerWall,a.tension);assert.ok(a.forces.some(f=>f.name==='外管壁作用力'));assert.ok(a.forces.some(f=>f.name==='内管壁作用力'));}}
 if(['string','track'].includes(constraint)){
  if(speed===6){assert.ok(model.markers.some(m=>m.label==='松绳'||m.label==='脱离内轨'));assert.ok(model.state(model.duration).detached);near(Math.hypot(model.state(model.duration).x,model.state(model.duration).y-1),1,1e-4);}
  if(speed===Math.sqrt(20))assert.ok(model.markers.some(m=>m.label==='90° 临界转折'));
  if(speed===Math.sqrt(50)){let top=model.markers.find(e=>e.label==='最高点');near(model.state(top.t).tension,0,1e-4);}
 }else{
  if(speed===Math.sqrt(40))assert.ok(model.markers.some(m=>m.label==='临界趋近最高点'));
  if(speed===Math.sqrt(45)){const top=model.markers.find(m=>m.label==='最高点');near(model.state(top.t).tension,-5,1e-4);if(constraint==='tube'){near(model.state(top.t).innerWall,5,1e-4);near(model.state(top.t).outerWall,0);near(model.state(0).innerWall,0);near(model.state(0).outerWall,55);near(model.state(top.t).forces.find(f=>f.name==='内管壁作用力').y,5,1e-4);}}
 }
}
for(const id of Object.keys(P.definitions)){const m=P.create(id,P.defaults(id));assert.ok(m.duration>0);for(const e of m.markers)assert.ok(e.t>=0&&e.t<=m.duration+1e-7);}
console.log('全部七类模型、比例规律、反弹、斜面、三维球类、圆周临界状态测试通过');

// V0.3 课程时间、物理状态、理论内容和关键条件检查
const Lessons=require('./lessons.js');
for(const id of Object.keys(P.definitions)){
 const variants=[P.defaults(id)];
 if(id==='fall')variants.push({...variants[0],division:'distance'});
 if(id==='projectile')variants.push({...variants[0],angle:-45,h:0});
 if(id==='slope')variants.push({...variants[0],h:0,beta:45,angle:0});
 if(id==='bounce')variants.push({...variants[0],percent:0});
 if(id==='sport')variants.push({...variants[0],sport:'ping',aim:'target',h:.1,flight:.15});
 if(id==='circle')for(const constraint of ['string','track','rod','tube'])for(const v of [1,Math.sqrt(20),6,Math.sqrt(40),Math.sqrt(45),Math.sqrt(50),9])variants.push({...variants[0],constraint,v,r:1,g:10});
 for(const p of variants){
  const model=P.create(id,p),c=Lessons.create(id,p,model);assert.ok(c.title&&c.steps.length>=4);
  assert.ok(c.steps.some(s=>s.basis.includes('牛顿')||s.basis.includes('运动的独立性')));
  for(const st of c.steps){assert.ok(st.title&&st.basis&&st.caption&&st.formula.length);assert.ok(Number.isFinite(st.start)&&Number.isFinite(st.end)&&st.start>=0&&st.end>=0&&st.start<=model.duration+1e-8&&st.end<=model.duration+1e-8);assert.ok(st.seconds>0);near(Lessons.sampleTime(st,0),st.start);near(Lessons.sampleTime(st,st.seconds),st.end);for(const frac of [0,.25,.5,1]){const state=model.state(Lessons.sampleTime(st,st.seconds*frac));assert.ok([state.x,state.y,state.vx,state.vy,state.kinetic].every(Number.isFinite));}assert.ok(st.formula.every(s=>typeof s==='string'&&!/NaN|Infinity/.test(s)));}
  if(id==='circle'&&!model.markers.some(e=>/^最高点$|临界趋近最高点/.test(e.label)))assert.ok(c.steps.find(s=>s.title==='最高点的临界条件').caption.includes('未到达最高点'));
 }
}
console.log('七类课程、参数变体、推演时序及最高点不可达分支通过');

const Practice=require('./practice.js'),MathBoard=require('./mathboard.js');
for(const drive of ['pulley','incline','coast'])for(const device of ['tape','flash','gate']){
 const p={...P.defaults('cart'),drive,device,v:drive==='coast'?1:0,mu:0},model=P.create('cart',p),c=model.cart;
 assert.ok(c.valid.length>=2);near(c.fit,c.a,1e-8);near(c.fitIntercept,p.v,1e-8);
 for(const t of [0,model.duration*.3,model.duration]){const s=model.state(t);near(s.ax,s.forces.reduce((n,f)=>n+f.x,0)/p.m);near(s.ay,s.forces.reduce((n,f)=>n+f.y,0)/p.m);}
 if(drive==='pulley')near(c.a,p.load*p.g/(p.m+p.load));
 if(drive==='incline')near(c.a,p.g*Math.sin(p.theta*Math.PI/180));
 if(device!=='gate')c.diff.forEach(a=>near(a,c.a,1e-8));
}
const dec=P.create('cart',{drive:'coast',v:1.2,mu:.1,g:10});near(dec.duration,1.2);near(dec.state(dec.duration).along,.72);near(dec.state(dec.duration).vAlong,0);
const stuck=P.create('cart',{drive:'pulley',m:1,load:.01,mu:.3,v:0});assert.ok(stuck.cart.stuck);near(stuck.state(1).along,0);
for(const id of Object.keys(P.definitions)){
 const qs=Practice.bank[id];assert.ok(qs.length>=2);for(const q of qs){assert.ok(q.source.startsWith('https://'));const p={...P.defaults(id),...q.params},m=P.create(id,p);assert.ok(m.duration>0);q.fields.forEach(f=>{assert.ok(Number.isFinite(f.answer));assert.ok(Practice.check(f,String(f.answer)));assert.ok(!Practice.check(f,''));assert.ok(!Practice.check(f,String(f.answer+100)));});assert.ok(MathBoard.board(id,p,m,null).html.includes('<math'));}
}
assert.ok(MathBoard.board('fall',P.defaults('fall'),P.create('fall',{}),null).html.includes('<mfrac>'));
assert.ok(MathBoard.board('circle',P.defaults('circle'),P.create('circle',{}),{title:'最高点'}).html.includes('<msqrt>'));
console.log('小车九种组合、受力、拟合、逐差、减速、静止与八类练习/MathML 测试通过');
