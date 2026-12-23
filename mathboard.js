/* 无 CDN 的 MathML 公式板：分式、根式、上下标均为结构化数学排版。 */
(function(root){
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const row=(...x)=>'<mrow>'+x.join('')+'</mrow>', mi=x=>'<mi>'+esc(x)+'</mi>',n=x=>'<mn>'+esc(x)+'</mn>',op=x=>'<mo>'+esc(x)+'</mo>',tx=x=>'<mtext>'+esc(x)+'</mtext>',sub=(a,b)=>'<msub>'+mi(a)+tx(b)+'</msub>',pow=(a,b)=>'<msup>'+a+n(b)+'</msup>',frac=(a,b)=>'<mfrac>'+row(a)+row(b)+'</mfrac>',sqrt=a=>'<msqrt>'+row(a)+'</msqrt>',eq=(a,b)=>row(a,op('='),b);
const v0=sub('v','0'),vx=sub('v','x'),vy=sub('v','y'),vz=sub('v','z'),v=mi('v'),t=mi('t'),g=mi('g'),m=mi('m'),r=mi('r'),h=mi('h'),a=mi('a'),x=mi('x'),y=mi('y'),z=mi('z'),half=frac(n(1),n(2)),gt2=row(g,pow(t,2)),v2=pow(v,2),energy=(a,b)=>row(half,m,pow(a,2),op('+'),m,g,b),cos=letter=>row(mi('cos'),mi(letter)),sin=letter=>row(mi('sin'),mi(letter)),D=mi('Δ'),dt=mi('Δt'),dx=mi('Δx'),F=mi('F');
const formula=(x)=>'<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">'+x+'</math>';
function board(id,p,model,st){
 const isLesson=!!st,title=st?.title||'',source=isLesson?title:'核心运动公式';
 let arr=[];
 switch(id){
 case 'cart':{
 const T=mi('T'),vn=sub('v','n'),center=eq(vn,frac(row(sub('x','n+1'),op('−'),sub('x','n−1')),row(n(2),T))),gate=eq(v,frac(mi('d'),dt)),slope=title.includes('逐差')?eq(a,frac(row(sub('s','后3'),op('−'),sub('s','前3')),row(n(9),pow(T,2)))):eq(a,frac(mi('Δv'),dt));
 arr=[p.device==='gate'?gate:center,slope,eq(v,row(v0,op('+'),a,t))]; if(title.includes('理论')||title.includes('受力'))arr=[eq(row(op('∑'),F),row(m,a)),p.drive==='pulley'?eq(a,frac(row(sub('m','挂'),g,op('−'),mi('μ'),sub('m','车'),g),row(sub('m','挂'),op('+'),sub('m','车')))):p.drive==='incline'?eq(a,row(g,sin('θ'),op('−'),mi('μ'),g,cos('θ'))):eq(a,row(op('−'),mi('μ'),g)),slope]; break;}
 case 'fall':arr=[eq(v,row(g,t)),eq(mi('s'),row(half,gt2))];if(title.includes('受力'))arr=[eq(row(m,g),row(m,a)),eq(a,g)];if(title.includes('等时'))arr.push(eq(sub('Δs','n'),row(half,g,pow(mi('Δt'),2),op('('),n(2),mi('n'),op('−'),n(1),op(')'))));if(title.includes('等距'))arr.push(eq(sub('t','n'),sqrt(frac(row(n(2),mi('n'),mi('Δs')),g))));break;
 case 'upper':arr=[eq(v,row(v0,op('−'),g,t)),eq(y,row(h,op('+'),v0,t,op('−'),half,gt2))];if(title.includes('最高'))arr=[eq(sub('t','m'),frac(v0,g)),eq(sub('H','m'),row(h,op('+'),frac(pow(v0,2),row(n(2),g))))];break;
 case 'bounce':arr=[eq(mi('e'),frac(sub('v','后'),sub('v','前'))),eq(frac(sub('K','后'),sub('K','前')),pow(mi('e'),2)),eq(sub('H','1'),row(pow(mi('e'),2),h))];if(title.includes('腾空'))arr=[eq(sub('T','n'),frac(row(n(2),sub('v','n')),g)),eq(sub('L','n'),row(n(2),sub('H','n')))];break;
 case 'projectile':arr= title.includes('消去')?[eq(y,row(h,op('+'),x,mi('tan'),mi('α'),op('−'),frac(row(g,pow(x,2)),row(n(2),pow(v0,2),pow(cos('α'),2)))))] :[eq(x,row(v0,cos('α'),t)),eq(y,row(h,op('+'),v0,sin('α'),t,op('−'),half,gt2))];break;
 case 'slope':arr=[eq(mi('d'),row(op('('),y,op('−'),x,mi('tan'),mi('β'),op(')'),cos('β'))),eq(sub('v','法'),row(vy,cos('β'),op('−'),vx,sin('β'))),eq(sub('v','切'),row(vx,cos('β'),op('+'),vy,sin('β')))];break;
 case 'sport':arr=[eq(x,row(vx,t)),eq(z,row(vz,t)),eq(y,row(h,op('+'),sub('v','0y'),t,op('−'),half,gt2))];if(title.includes('过网'))arr=[eq(sub('t','网'),frac(mi('L'),row(n(2),vx))),eq(mi('d'),row(sub('y','网'),op('−'),sub('R','球'),op('−'),sub('H','网')))];break;
 case 'circle':{const radial=p.constraint==='tube'?row(sub('N','外'),op('−'),sub('N','内')):p.constraint==='string'?mi('T'):p.constraint==='rod'?sub('F','约'):mi('N');arr=[eq(row(radial,op('−'),m,g,cos('θ')),frac(row(m,v2),r)),eq(v2,row(pow(v0,2),op('−'),n(2),g,r,op('('),n(1),op('−'),cos('θ'),op(')')))];if(title.includes('最高点'))arr.push(eq(sub('v','0临界'),sqrt(row(n(['string','track'].includes(p.constraint)?5:4),g,r))));break;}
 default:arr=[tx('—')];
 }
 return {source,html:arr.map(formula).join('')};
}
// For authored explanatory text, keep human-readable text and typeset common ½, sqrt and sub/sup symbols.
const sup={'²':'2','³':'3','ⁿ':'n','¹':'1','⁴':'4'},subs={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','ₙ':'n','ₓ':'x','ᵧ':'y','ₘ':'m','₋':'−','₊':'+'};
function inline(str){return '<span class="math-inline">'+esc(str).replace(/½/g,formula(half).replace('display="block"','display="inline"')).replace(/√\(([^()]+)\)/g,(_,s)=>formula(sqrt(tx(s))).replace('display="block"','display="inline"')).replace(/√([\d]+|[a-zA-Z]+)/g,(_,s)=>formula(sqrt(tx(s))).replace('display="block"','display="inline"')).replace(/[²³ⁿ¹⁴]+/g,s=>'<sup>'+[...s].map(c=>sup[c]).join('')+'</sup>').replace(/[₀₁₂₃₄ₙₓᵧₘ₋₊]+/g,s=>'<sub>'+[...s].map(c=>subs[c]).join('')+'</sub>')+'</span>';}
const api={board,inline};if(typeof module!=='undefined')module.exports=api;else root.MathBoard=api;
})(globalThis);
