const assert=require('node:assert/strict'), P=require('./physics.js');
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
for(const id of ['fall','projectile']){
 const p={h:20,m:2,g:10,v:10},model=P.create(id,p),end=model.state(model.duration);
 near(model.duration,2);near(end.y,0);near(end.vy,-20);near(end.x,id==='fall'?0:20);near(end.forces[0].y,-20);
 near(model.state(model.markers[1].t).y,10);
 for(let i=0;i<=100;i++){let a=model.state(model.duration*i/100);near(a.kinetic+a.potential,model.state(0).kinetic+model.state(0).potential);}
}
const base={r:1,m:1,g:10};
for(const v of [1,4,6,Math.sqrt(50),9]){
 const model=P.create('circle',{...base,v});
 const total=model.state(0).kinetic+model.state(0).potential;
 for(let i=0;i<=200;i++){
  const a=model.state(model.duration*i/200);
  near(a.kinetic+a.potential,total,1e-5);near(Math.hypot(a.x,a.y-1),1);
  assert.ok(a.tension>=0);near(a.ax,a.forces.reduce((x,f)=>x+f.x,0));near(a.ay,a.forces.reduce((x,f)=>x+f.y,0));
 }
 const end=model.markers.at(-1);
 if(v===1||v===4)assert.equal(end.label,'返回最低点');
 if(v===6)assert.equal(end.label,'绳松弛');
 if(v>=Math.sqrt(50)){assert.equal(end.label,'完成一圈');const top=model.markers.find(e=>e.label==='最高点');near(model.state(top.t).tension,v*v-50,1e-5);}
}
for(const id of Object.keys(P.definitions)){const p=P.defaults(id);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(P.create(id,p).duration>0);}
console.log('全部物理模型测试通过');
