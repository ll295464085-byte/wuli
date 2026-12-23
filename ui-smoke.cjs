// 模拟 DOM 与 Canvas 控制路径验证，不是浏览器视觉测试。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=new Proxy({measureText(s){return {width:String(s).length*6};}},{get(t,k){if(k in t)return t[k];return (...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),'Canvas '+k+' receives nonfinite coordinate');};},set(t,k,v){t[k]=v;return true;}});
class El{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.style={};this.hidden=false;this.value='';this.checked=false;this.textContent='';}
 append(...els){this.children.push(...els);} replaceChildren(...els){this.children=[...els];}
 setAttribute(){} getBoundingClientRect(){return {width:640,height:380,left:0,top:0};} getContext(){return ctx;}
}
const html=fs.readFileSync('index.html','utf8'),els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
for(const removed of ['实验设置','公式推演','经典题目','知识点新增','实时物理数据','公式板','计算结果'])assert.ok(!html.includes(removed));
els['motion-type'].value='v';els.speed.value='1';els.forces.checked=true;els.velocity.checked=true;els.trail.checked=true;
let callback,clock=0;
const sandbox={console,Physics:require('./physics.js'),document:{getElementById:id=>els[id],createElement:tag=>new El(tag)},window:{devicePixelRatio:1,addEventListener(){}},performance:{now:()=>clock},requestAnimationFrame:fn=>{callback=fn;}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('app.js','utf8'),sandbox);
assert.equal(els['exp-title'].textContent,'自由落体');els.play.onclick();for(let i=0;i<10;i++){clock+=100;callback(clock);}assert.equal(els.time.textContent,'1.00 s');els.play.onclick();els.forward.onclick();assert.equal(els.time.textContent,'1.02 s');els.reset.onclick();assert.equal(els.time.textContent,'0.00 s');
assert.ok(html.includes('<option value="1" selected>1×'));
assert.ok(html.indexOf('id="conditions"')<html.indexOf('class="workspace"'));
assert.ok(html.indexOf('id="timeline-markers"')>html.indexOf('id="seek"'));assert.ok(html.indexOf('id="node-detail"')<html.indexOf('class="side-panels"'));
// Hover at t=1.0 s in the default 2 s free-fall model. The current simulation time must not move.
const motionGraph=els['motion-graph'],motionTip=els['motion-graph-tooltip'];
motionGraph.onpointermove({clientX:49+(640-49-13)/2,clientY:160});
assert.equal(motionTip.hidden,false);assert.equal(motionTip.children[0].children[1].textContent,'(1.00 s, 10.00 m/s)');assert.equal(els.time.textContent,'0.00 s');
els['motion-type'].value='s';els['motion-type'].onchange();assert.equal(motionTip.children[0].children[1].textContent,'(1.00 s, 5.00 m)');
els['motion-type'].value='a';els['motion-type'].onchange();assert.equal(motionTip.children[0].children[1].textContent,'(1.00 s, 10.00 m/s²)');
motionGraph.onpointerleave();assert.equal(motionTip.hidden,true);els['motion-type'].value='v';els['motion-type'].onchange();
els.graph.onpointermove({clientX:65+(640-65-16)/2,clientY:160});assert.equal(els['graph-tooltip'].children.length,3);assert.equal(els['graph-tooltip'].children[0].children[1].textContent,'(1.00 s, 50.00 J)');els.graph.onpointerleave();
const findInput=label=>els.conditions.children.find(e=>e.children[0].textContent===label).children[1].children[0];
const heightInput=findInput('释放高度'),intervalInput=findInput('时间间隔');
assert.equal(heightInput.value,'20');assert.equal(els.duration.textContent,'2.00 s');assert.equal(intervalInput.value,'5');assert.equal(els['interval-body'].children.length,1);assert.equal(els['timeline-markers'].children.length,2);assert.equal(els['node-label'].textContent,'释放');els['timeline-markers'].children[1].onclick();assert.equal(els.time.textContent,'2.00 s');assert.equal(els['node-label'].textContent,'到达地面');assert.match(els['node-detail'].textContent,/末段不足 5 s/);els['node-prev'].onclick();assert.equal(els.time.textContent,'0.00 s');
assert.equal(intervalInput.step,'any');intervalInput.value='0.5';intervalInput.onchange();assert.equal(els['interval-body'].children.length,4);assert.equal(els['timeline-markers'].children.length,5);els['timeline-markers'].children[1].onclick();assert.equal(els.time.textContent,'0.50 s');intervalInput.value='0';intervalInput.onchange();assert.equal(intervalInput.value,'0.5');intervalInput.value='0.001';intervalInput.onchange();assert.equal(intervalInput.value,'0.5');intervalInput.value='5';intervalInput.onchange();
heightInput.value='2000';heightInput.onchange();assert.equal(els['interval-body'].children.length,4);intervalInput.value='4';intervalInput.onchange();assert.equal(els['interval-body'].children.length,5);
// Distance mode: actual event time is not an equally spaced fraction of total time.
els.variant.value='1';els.variant.onchange();
assert.equal(els['timeline-markers'].children.length,5);
els['timeline-markers'].children[1].onclick();assert.equal(els.time.textContent,'1.00 s');assert.match(els['node-label'].textContent,/第 1 段末/);
els['node-next'].onclick();assert.equal(els.time.textContent,'1.41 s');assert.match(els['node-label'].textContent,/第 2 段末/);
els.seek.value='10000';els.seek.oninput();assert.equal(els['node-label'].textContent,'到达地面');
const denseHeight=findInput('释放高度'),denseInterval=findInput('位移间隔');denseHeight.value='20000';denseHeight.onchange();denseInterval.value='1';denseInterval.onchange();assert.ok(els['timeline-markers'].children.length<40);els['timeline-markers'].children[0].onclick();els['node-next'].onclick();assert.match(els['node-label'].textContent,/第 1 段末/);
let count=0;
for(const id of Object.keys(sandbox.Physics.definitions)){vm.runInContext('setExperiment('+JSON.stringify(id)+')',sandbox);for(const o of els.variant.children){els.variant.value=o.value;els.variant.onchange();count++;assert.ok(els.conditions.children.length>0);assert.ok(els['timeline-markers'].children.length>0);assert.ok(els['node-detail'].textContent);els['timeline-markers'].children.at(-1).onclick();assert.ok(els['node-label'].textContent);for(let i=0;i<3;i++){if(!els['node-next'].disabled)els['node-next'].onclick();}assert.ok(els['node-formula'].textContent);for(const row of els.conditions.children.map(e=>e.children[1])){const input=row.children[0];if(input){assert.ok(['1','any'].includes(input.step));if(input.step==='1')assert.ok(Number.isInteger(Number(input.value)));assert.ok(Number(input.value)>=Number(input.min)&&Number(input.value)<=Number(input.max),'预设输入值必须在范围内');const old=input.value;input.value='1.5';input.onchange();assert.equal(input.value,input.step==='any'?'1.5':old);}}for(const type of ['v','s','a']){els['motion-type'].value=type;els['motion-type'].onchange();assert.ok(els['motion-values'].children.length>0);}for(const fraction of [0,2500,5000,7500,10000]){els.seek.value=String(fraction);els.seek.oninput();for(const key of ['kinetic','potential','total'])assert.ok(!/NaN|Infinity/.test(els[key].textContent)&&els[key].textContent.endsWith(' J'));}for(const key of ['forces','velocity','acceleration','trail']){els[key].checked=!els[key].checked;els[key].onchange();}}}
console.log('仿真界面测试：八类实验、'+count+' 种模型、播放、暂停、逐帧、进度拖动、四个图层及能量显示通过。');
const crypto=require('node:crypto');
for(const asset of ['style.css','physics.js','app.js']){
 const hash=crypto.createHash('sha256').update(fs.readFileSync(asset)).digest('hex').slice(0,12);
 assert.ok(html.includes(asset+'?v='+hash),'资源版本号须与文件内容一致: '+asset);
}
console.log('通过静态资源版本签名检查，避免新 HTML 与旧缓存脚本混用。');
