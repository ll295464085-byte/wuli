// Lightweight DOM/canvas wiring test. It checks control paths, not pixel layout.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const bareContext=new Proxy({measureText(s){return {width:String(s).length*6};}},{get(t,k){if(k in t)return t[k];return ()=>{};},set(t,k,v){t[k]=v;return true;}});
class El{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.style={};this.hidden=false;this.value='';this.checked=false;this.classList={toggle:()=>{}};this._inner='';this.textContent='';}
 set innerHTML(v){this._inner=v;this.children=[];} get innerHTML(){return this._inner;}
 append(...els){this.children.push(...els);} replaceChildren(...els){this.children=[...els];}
 setAttribute(){} focus(){} addEventListener(){} showModal(){this.open=true;} close(){this.open=false;}
 querySelector(s){const e=new El('input');e.value='0';return e;}
 getBoundingClientRect(){return {width:440,height:330};} getContext(){return bareContext;}
}
const html=fs.readFileSync('index.html','utf8'),els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
els.speed.value='.25';els['lesson-zoom'].checked=true;els.forces.checked=true;els.velocity.checked=true;els.trail.checked=true;
let callback,clock=0;
const sandbox={console,Physics:require('./physics.js'),Lessons:require('./lessons.js'),MathBoard:require('./mathboard.js'),Practice:require('./practice.js'),document:{getElementById:id=>els[id],createElement:tag=>new El(tag),addEventListener(){},hidden:false},window:{devicePixelRatio:1,addEventListener(){}},localStorage:{getItem(){return null;},setItem(){}},performance:{now:()=>clock},requestAnimationFrame:fn=>{callback=fn;}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('app.js','utf8'),sandbox);
assert.equal(els['exp-title'].textContent,'自由落体');els['mode-lesson'].onclick();assert.equal(els['lesson-controls'].hidden,false);assert.equal(els['free-controls'].hidden,true);assert.ok(els['lesson-title'].textContent);
els['lesson-next'].onclick();assert.ok(els['lesson-title'].textContent.includes('受力'));assert.equal(els['zoom-badge'].hidden,false);assert.ok(els['lesson-basis'].textContent.includes('牛顿'));
els['lesson-play'].onclick();for(let i=0;i<150;i++){clock+=100;callback(clock);}assert.ok(+els['lesson-seek'].value>0);els['lesson-play'].onclick();
els['lesson-seek'].value='1000';els['lesson-seek'].oninput();assert.equal(els['lesson-next'].disabled,true);
for(const id of Object.keys(sandbox.Physics.definitions)){vm.runInContext('setExperiment('+JSON.stringify(id)+')',sandbox);const count=els['lesson-steps'].children.length;assert.ok(count>=4);for(const b of els['lesson-steps'].children){b.onclick();assert.ok(els['lesson-title'].textContent);assert.ok(els['lesson-formulas'].children.length);}}
els['mode-free'].onclick();assert.equal(els['lesson-controls'].hidden,true);assert.equal(els['free-controls'].hidden,false);els['add-marker'].onclick();assert.ok(els['marker-dialog'].open);els['cancel-marker'].onclick();assert.equal(els['marker-dialog'].open,false);
vm.runInContext("setExperiment('cart')",sandbox);els['mode-practice'].onclick();assert.equal(els['practice-panel'].hidden,false);assert.ok(els['practice-title'].textContent);els['practice-load'].onclick();assert.ok(els['question'].textContent.includes('已载入'));els['practice-check'].onclick();assert.ok(els['practice-score'].textContent.includes('0/'));els['practice-hint'].onclick();assert.ok(els['practice-solution'].children.length);assert.ok(els['formula-board-body'].innerHTML.includes('<mfrac>'));els['formula-toggle'].onclick();assert.equal(els['formula-board-body'].hidden,true);
console.log('界面模拟测试：课程进入、播放、跳转、模式切换、知识点弹窗通过（非真实浏览器）');
