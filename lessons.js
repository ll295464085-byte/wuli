/* 课程脚本：理论依据与模型状态分离。时间均为实际仿真时间，秒。 */
(function(root){
'use strict';
const f=n=>Number(n).toFixed(2),speed=s=>Math.hypot(s.vx,s.vy,s.vz||0);
const step=(title,basis,formula,caption,start,end,visual='scene',zoom=1,seconds=10)=>({title,basis,formula,caption,start,end,visual,zoom,seconds:Math.max(seconds,Math.ceil(2+caption.length/4.6))});
function create(id,p,m){
 const D=m.duration,at=x=>D*x,S=m.state,find=pattern=>m.markers.find(x=>pattern.test(x.label)),mark=(pattern,fallback)=>find(pattern)?.t??fallback;
 const grav='牛顿第二定律：ΣF = ma；忽略空气阻力时，重力 mg 是自由飞行阶段唯一的力。';
 const energy='机械能守恒：只有重力做功，理想约束力与位移垂直，不做功。';
 const kin='匀变速直线运动：v = v₀ + at；位移等于速度—时间图像的有符号面积。';
 const eq='运动的独立性：在相互垂直的方向分别应用牛顿第二定律和匀变速运动公式。';
 const a0=S(0),end=S(D);
 if(id==='cart'){
 const c=m.cart,gate=p.device==='gate',samp=m.markers.find(e=>gate?/光电门/.test(e.label):/计数点/.test(e.label))?.t??D*.5;
 return {title:'探究小车速度随时间变化的规律',steps:[
  step('组装仪器','实验设计：小车沿轨道运动，计时装置记录位置与时刻；先启动计时，再释放小车。',[gate?'遮光宽度 d；遮光时间 Δt':'原始点间隔 = 1/f',gate?'v ≈ d/Δt':'计数点间隔 T = k/f'],'观察'+(gate?'光电门与遮光片':p.device==='flash'?'频闪拍摄记录':'打点计时器和纸带')+'，改变槽码质量、摩擦或坡度能改变运动规律。',0,D*.3),
  step('理论与受力分析','沿运动方向应用牛顿第二定律。水平槽码牵引时，取小车与槽码整体消去绳拉力。',[p.drive==='pulley'?'m挂g − μm车g = (m车+m挂)a':p.drive==='incline'?'mg sinθ − μmg cosθ = ma':'−μmg = ma','理论加速度 a = '+f(c.a)+' m/s²'],'这给出理想模型的理论预测；若从静止不能克服摩擦，当前模型保持静止。',0,0,'force',1),
  step('测量瞬时速度','用短时间平均速度近似瞬时速度；匀变速模型中中心差分等于中间时刻瞬时速度。',gate?['v ≈ d/Δt','以遮光中点时刻计时']:['vₙ ≈ (xₙ₊₁−xₙ₋₁)/(2T)','相邻计数点 T = '+f(c.interval)+' s'],'依照计时器记录计算速度，纸带首末点缺少双侧数据时不计算中心差分。',0,samp,'scene'),
  step('描点与直线拟合','匀变速直线运动中速度与时间为一次函数；拟合直线斜率表示加速度。',['v = v₀ + at','a = Δv/Δt','拟合加速度 '+(c.fit===null?'有效数据不足':f(c.fit)+' m/s²')],'查看 v-t 图像的测量点与拟合直线。测量点来自仿真理想数据，而非真实器材测量。',0,D,'cartGraph'),
  step(gate?'比较理论与光电门数据':'逐差法求加速度','相等时间间隔内连续位移差恒定；把多个间隔合并可减小随机测量误差。',gate?['v = d/Δt','a = Δv/Δt']:['sₙ₊₁−sₙ = aT²','a = (s后3 − s前3)/(9T²)'],'对比拟合、理论预测'+(gate?'与光电门测量结果。':'与逐差法结果，至少需要七个计数点进行三段逐差。'),D,D,'cartGraph')
 ]};
 }
 if(id==='fall'){
  const distance=p.division==='distance';
  return {title:distance?'从自由落体推导等距时间比':'从自由落体推导等时位移比',steps:[
   step('观察自由落体','理想模型：静止释放，忽略空气阻力。',['v₀ = 0','G = mg'],'小球从静止释放。先观察下落速度逐渐增大，不把动画当作公式的证明。',0,at(.35)),
   step('由受力推出加速度',grav,['ΣF = ma','mg = ma','a = g（取向下为正）'],'放大小球，重力竖直向下。质量同时出现在两边，因此在近地面理想模型中，下落加速度与质量无关。',at(.35),at(.35),'force',1.65),
   step('推出速度公式',kin,['v = v₀ + gt','v₀ = 0','v = gt'],'加速度恒定，速度每秒增加 g。图中用向下为正，速度与时间成正比。',0,at(.75),'velocity'),
   step('用图像面积推导位移',kin,['s = 三角形面积','s = ½ × t × v','s = ½gt²'],'速度—时间图像下的面积是位移。代入 v = gt，即可得到下落位移公式。',0,D,'velocity',1,13),
   distance?step('推出相等位移的时间比','将位移公式反解为时间；每段位移均为 Δs。',['nΔs = ½gtₙ²','tₙ = √(2nΔs/g)','Δtₙ = √(2Δs/g)(√n−√(n−1))'],'相同位移段所用时间逐渐缩短，所以时间比为 1、√2−1、√3−√2……。',0,D,'segments',1,14):step('推出相等时间的位移比','相邻累计位移之差就是这一时间段的位移。',['sₙ = ½g(nΔt)²','Δsₙ = sₙ − sₙ₋₁','Δsₙ = ½gΔt²(2n−1)'],'每段用时相同，但速度不断增加，连续位移之比为 1∶3∶5∶7……。',0,D,'segments',1,14),
   step('代入当前实验验证','由理论公式预测，再对照仿真输出（不是独立实验验证）。',['T = √(2h/g) = '+f(Math.sqrt(2*p.h/p.g))+' s','v = gT = '+f(p.g*D)+' m/s','s = ½gT² = '+f(p.h)+' m'],'当前高度 '+f(p.h)+' 米，落地所需时间 '+f(D)+' 秒；公式与模型计算一致。',D,D,'summary')
  ]};
 }
 if(id==='upper'){
  const top=mark(/最高点/,at(.5));
  return {title:'竖直上抛：从受力到最高点',steps:[
   step('定义正方向','一维运动建模：竖直向上为正。',['y₀ = h','v₀ > 0'],'小球拥有向上的初速度，上升时速度和重力方向相反。',0,top),
   step('牛顿第二定律',grav,['−mg = ma','a = −g'],'即使速度向上，重力和加速度始终向下。',top/2,top/2,'force',1.65),
   step('速度与位移',kin,['v = v₀ − gt','y = h + v₀t − ½gt²'],'有符号速度图像可跨过时间轴，上升和下降阶段的位移符号不同。',0,D,'velocity'),
   step('最高点条件','最高点瞬间竖直速度为零，但加速度并不为零。',['0 = v₀ − gtₘ','tₘ = v₀/g','Hₘ = h + v₀²/(2g)'],'在最高点暂停放大，仍然只有向下的重力。',top,top,'force',1.65),
   step('能量校验',energy,['½mv₀² + mgh = mgHₘ','Hₘ = h + v₀²/(2g) = '+f(p.h+p.v*p.v/(2*p.g))+' m'],'运动学公式与机械能守恒得到相同最高高度，当前仿真最高点 '+f(S(top).y)+' 米。',top,top,'energy'),
   step('落地与对称性','同一高度处机械能相等，若均处于自由飞行则速率相同；返回原高度的时间为 2v₀/g。',['t返回 = 2v₀/g','v返回 = −v₀','落地速率 = '+f(speed(end))+' m/s'],'回到发射高度不代表运动停止，若地面更低还会继续下降。',top,D,'summary')
  ]};
 }
 if(id==='projectile'){
  const top=mark(/最高点/,0);
  return {title:'抛体运动：分解速度与合成轨迹',steps:[
   step('观察抛物线','理想模型：重力竖直向下，忽略阻力，横向无力。',['v₀ₓ = v₀ cosα','v₀ᵧ = v₀ sinα'],'将初速度分为水平和竖直分量，平抛是仰角为零的特例。',0,at(.25),'force',1.35),
   step('分别列牛顿第二定律',eq,['ΣFₓ = 0 = maₓ','ΣFᵧ = −mg = maᵧ','aₓ = 0；aᵧ = −g'],'放大抛体，重力竖直向下，水平方向没有额外的推力。',at(.3),at(.3),'force',1.65),
   step('水平方向匀速',kin,['vₓ = v₀ cosα','x = v₀ cosα · t'],'沿水平方向速度不变，因此每相同时间水平位移相等。',0,at(.8),'component'),
   step('竖直方向匀变速',kin,['vᵧ = v₀ sinα − gt','y = h + v₀ sinα · t − ½gt²'],'竖直速度随时间线性减小。若有上升阶段，竖直速度在最高点等于零。',0,D,'velocity'),
   step('消去时间得到轨迹','当 v₀ cosα ≠ 0 时，由水平位移式解出时间，再代入竖直位移式。',['t = x/(v₀ cosα)','y = h + x tanα − gx²/(2v₀² cos²α)'],'两方向的运动在同一时间发生，合成得到抛物线，而不是两段分开的运动。',0,D,'component',1,14),
   step('落地条件与射程','地面 y = 0，选择满足飞行时间非负的根。',['T = (v₀ sinα + √(v₀² sin²α + 2gh))/g','R = v₀ cosα · T = '+f(end.x)+' m','当前飞行时间 T = '+f(D)+' s'],'落地位置由模型参数共同决定，在当前参数下水平射程 '+f(end.x)+' 米。',D,D,'summary')
  ]};
 }
 if(id==='bounce'){
  const hit=find(/第 1 次反弹|碰撞后停稳/),first=hit?.t??D,top=find(/第 1 次反弹最高点/)?.t??first,e=p.loss==='energy'?Math.sqrt(p.percent/100):p.percent/100;
  return {title:'落地反弹：能量损失与比例规律',steps:[
   step('自由下落',grav,['mg = ma','a = g','v₀ = √(2gh)'],'碰撞前由重力加速，落地速率也可用机械能守恒求得。',0,first,'energy'),
   step('碰撞与恢复系数','瞬时碰撞损失由题目指定；碰撞期间机械能通常不守恒，不能用有限接触力代替冲量。',['e = v后/v前','K后/K前 = e²','e = '+f(e)],'在碰撞处放大。题目给定的速度保留系数与动能保留系数不能混用。',first,first,'force',1.65),
   step('推出反弹高度',energy,['½mv后² = mgH₁','H₁ = v后²/(2g)','H₁ = e²h = '+f(e*e*p.h)+' m'],'碰撞结束后的上升阶段机械能守恒；反弹高度与碰撞后速度平方成正比。',first,top,'energy'),
   step('连续反弹的速度和高度','每次碰前速度等于上一跳起跳速率，碰后再乘同一 e。',['vₙ = eⁿ√(2gh)','Hₙ = e²ⁿh','相邻跳：速度比 e，高度比 e²'],'各次完整的上升下降中没有额外能量损失；能量只在本模型的碰撞时刻损失。',first,D,'energy'),
   step('推出腾空时间与路程',kin,['Tₙ = 2vₙ/g','路程 Lₙ = 2Hₙ','相邻跳：时间比 e，路程比 e²'],'完整一跳起点终点都是地面，净位移是零；路程却等于两倍最高高度。',D,D,'summary')
  ]};
 }
 if(id==='slope'){
  const far=mark(/距斜面最远/,0),farState=S(far);
  return {title:'斜面抛体：法向距离与垂直撞击',steps:[
   step('选择水平、竖直坐标',eq,['x = v₀ cosα · t','y = h + v₀ sinα · t − ½gt²','斜面：y = x tanβ'],'先用普通抛体方程计算位置，斜面本身不在飞行中给物体施力。',0,at(.35),'force',1.4),
   step('投影到斜面法向','平面几何：法线单位向量 n = (−sinβ, cosβ)，距离是位置向量在法向上的投影。',['d = −x sinβ + y cosβ','d = (y − x tanβ)cosβ'],'图中黄色虚线是垂直于斜面的最短距离，而不是竖直高度。',0,far,'scene'),
   step('推出最远距离条件','法向运动加速度为 −g cosβ；内部极大点的法向速度为零，若不在飞行区间则取端点。',['v法 = vᵧ cosβ − vₓ sinβ','v法 = 0 ⇒ tₘ = (v₀ sinα − v₀ cosα tanβ)/g','实际最大垂距 = '+f(farState.distance)+' m'],'在实际最大垂距点停住；若最大值出现在端点，不要求法向速度为零。',far,far,'scene',1),
   step('垂直撞击的条件','速度与斜面垂直，等价于切向分速度为零。',['v切 = vₓ cosβ + vᵧ sinβ','撞击：d = 0','垂直撞击还需 v切 = 0'],'观察撞击瞬间的速度方向；当前切向速度为 '+f(end.tangentVelocity)+' m/s。',D,D,'component',1.4),
   step('验证当前模型','由斜面交点方程与速度分解共同确定是否满足条件。',['d撞 ≈ '+f(end.distance)+' m','v切 ≈ '+f(end.tangentVelocity)+' m/s','飞行时间 = '+f(D)+' s'],'只有在接触斜面且切向分量为零时才是垂直撞击，参数改变后结果也会变化。',D,D,'summary')
  ]};
 }
 if(id==='sport'){
  const n=find(/过网|擦网|撞网|侧面经过/),nt=n?.t??D;
  return {title:'三维球类：空间分量与过网净空',steps:[
   step('三维速度分解',eq,['vₓ = v cosα cosφ','vᵧ = v sinα','v_z = v cosα sinφ'],'三维模型仍然遵循牛顿运动定律；重力沿高度 y 轴负方向，x、z 两个水平分量保持不变。',0,at(.25),'force'),
   step('写出三个方向方程',kin,['x = vₓt','z = v_z t','y = h + vᵧt − ½gt²'],'指定目标点时，也可以根据目标坐标与飞行时间反求初速度分量。',0,nt,'component'),
   step('过网时刻','球网平面固定在纵向 L/2，用水平匀速公式求到达时刻。',['t网 = L/(2vₓ)','y网 = h + vᵧt网 − ½gt网²','净空 = y网 − 球半径 − 网高'],n?'在模型实际过网事件处暂停：'+n.label+'。判定同时需要横向位置在网宽附近。':'本次运动未在结束前到达球网平面，不能声称已经过网。',nt,nt,'scene'),
   step('判断落点','理想球体落到台面或地面时球心高度为球半径；若撞网则本模型提前停止。',['y落 = 球半径','x落 = vₓT；z落 = v_z T','实际终点 x = '+f(end.x)+' m；z = '+f(end.z)+' m'],m.sport.hit?'当前模型在触网时结束，终点不是实际落点。':'当前模型计算落点，并按场地边界判定是否落在对面场内。',nt,D,'summary')
  ]};
 }
 if(id==='circle'){
  const uni=['string','track'].includes(p.constraint),tube=p.constraint==='tube',
  radial=tube?'N外 − N内':p.constraint==='string'?'T':p.constraint==='track'?'N':'F约',bottom=0,side=find(/90° 侧点|90° 临界转折/),top=find(/^最高点$|临界趋近最高点/),critical=find(/松绳|脱离内轨|转折点|约束力为零/),half=side?.t??Math.min(critical?.t??D,at(.35)),target=top?.t??critical?.t??half;
  return {title:'竖直圆周：受力分解、能量与临界条件',steps:[
   step('认识径向与切向','角度 θ 从最低点计，径向正方向始终指向圆心。',['a径 = v²/r','a切 = −g sinθ'],'向心力不是额外的一种力；它是实际合力指向圆心的分量。',0,half),
   step('最低点受力', '牛顿第二定律沿径向应用，最低点重力向下、向心方向向上。',[radial+' − mg = mv₀²/r',radial+' = m(g + v₀²/r)'],'放大最低点：约束力必须克服重力并提供所需径向加速度。',bottom,bottom,'force',1.6),
   step('任意位置的径向方程','牛顿第二定律：径向重力分量为 −mg cosθ，切向重力分量为 −mg sinθ。',[radial+' − mg cosθ = mv²/r',radial+' = m(v²/r + g cosθ)',tube?'N外 = max(F径约,0)；N内 = max(−F径约,0)':'约束力以指向圆心为正'],'把小球放大，分清重力、径向分量与真实约束力。'+(tube?'外管壁向内推，内管壁向外推，两者不同时非零。':uni?'绳或单侧内轨只能提供向心约束力。':'轻杆可推可拉，约束力符号可变。'),half,half,'force',1.6,12),
   step('机械能守恒推出速率',energy,['h(θ) = r(1−cosθ)','½mv₀² = ½mv² + mgr(1−cosθ)','v² = v₀² − 2gr(1−cosθ)'],'随着高度增加，重力势能增大、动能减小。理想约束只改变速度方向，不做功。',0,target,'energy',1,13),
   step(uni?'90° 侧点及脱离条件':'90° 侧点与约束力反向','90° 时 cosθ = 0，径向重力分量为零。',[radial+' = mv²/r','v² = v₀² − 2gr',uni?'v=0 ⇒ v₀ = √(2gr)':'F径约可正可负，杆管保持约束'],(uni?'当侧点速度恰为零时，是绳和内轨的临界转折。':'侧点径向重力为零，约束力向心；越过侧点后仍可发生约束力反向。')+(side?'当前运动到达侧点，观察此处受力。':'当前参数未到达侧点，画面展示实际可到达位置；公式是理论临界条件。'),half,half,'force',1.65),
   step('最高点的临界条件','最高点 θ=180°，重力指向圆心。把径向方程与机械能守恒联立。',uni?['mg + '+radial+' = mv顶²/r',radial+' ≥ 0 ⇒ v顶² ≥ gr','v₀² = v顶² + 4gr ≥ 5gr','v₀临界 = √(5gr) = '+f(Math.sqrt(5*p.g*p.r))+' m/s']:['mg + '+radial+' = mv顶²/r','v顶² ≥ 0；v₀² = v顶² + 4gr','v₀临界 = √(4gr) = '+f(Math.sqrt(4*p.g*p.r))+' m/s','严格有限时间过顶需 v₀ > √(4gr)'],(top?'当前模型展示'+top.label+'的实际状态。':'当前参数未到达最高点，画面停在实际转折或脱离位置；以下是理论最高点公式。')+(uni?'刚好过顶时约束力为零，顶点速度不为零。':'杆管能向外施力，临界速度趋零时约束力趋向背离圆心。'),target,target,'force',1.6,16),
   step('回到当前实验','依据当前状态而不是强制完成圆周，脱离后只受重力；再次碰撞没有被本模型延伸计算。',['当前 v₀ = '+f(p.v)+' m/s','v₀²/(gr) = '+f(p.v*p.v/(p.g*p.r)),'末状态：'+m.markers.at(-1).label],'播放余下的实际运动过程，观察模型究竟完成一圈、转折，还是脱离约束。',target,D,'summary',1,12)
  ]};
 }
 throw Error('未知课程 '+id);
}
function sampleTime(s,elapsed){const ratio=Math.max(0,Math.min(1,elapsed/Math.max(.1,s.seconds*.68)));return s.start+(s.end-s.start)*ratio;}
const api={create,sampleTime};if(typeof module!=='undefined')module.exports=api;else root.Lessons=api;
})(globalThis);
