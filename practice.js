/* 原创改编练习。来源链接仅为考点参考，不逐字转载题干或选项。 */
(function(root){
'use strict';
const src={
 cart:'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=42',
 gate:'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/b9b62fbb-f770-4294-906f-12d5aa5d9705.pkg/pdf.pdf#page=24',
 fall:'https://zy.21cnjy.com/26721009',upper:'https://zy.21cnjy.com/26721015',bounce:'https://zy.21cnjy.com/26156303',
 projectile:'https://zy.21cnjy.com/9765810',slope:'https://zy.21cnjy.com/25360129',
 sport:'https://29129398.s21i.faiusr.com/61/ABUIABA9GAAgtY7LoQYojLSm3wM.pdf#page=99',circle:'https://zy.21cnjy.com/8882587'
};
const q=(title,text,params,fields,steps,source)=>({title,text,params,fields:fields.map(([label,unit,answer,tol])=>({label,unit,answer,tol:tol??.025})),steps,source});
const bank={
 cart:[
 q('纸带中心差分','相邻计数点间隔 0.10 s，小车纸带上 A、B、C 三点距起点分别为 3、8、15 cm。求 B 点速度、由这三点求出的加速度。',{device:'tape',drive:'pulley',m:.4,load:.1,g:10,v:.2,frequency:50,stride:5,mu:0},[['B 点速度','m/s',.6],['加速度','m/s²',2]],['v_B = (0.15−0.03)/(2×0.10) = 0.60 m/s。','Δx₁=0.05 m，Δx₂=0.07 m。加速度为两段位移差除以 T²，得到 2.0 m/s²。'],src.cart),
 q('光电门遮光计时','小车经过光电门，遮光片宽 10 mm，遮光时间 0.020 s。求这段平均速度。',{device:'gate',drive:'coast',v:.5,mu:0,flag:10},[['通过速度','m/s',.5]],['d=0.010 m；v≈d/Δt=0.010/0.020=0.50 m/s。','只有遮光片足够窄时才可把平均速度近似视为瞬时速度。'],src.gate),
 q('倾斜轨道加速度','小车从静止沿无摩擦的 30° 斜面下滑，g=10 m/s²。求加速度及 0.4 s 时速率。',{device:'flash',drive:'incline',theta:30,g:10,v:0,mu:0},[['加速度','m/s²',5],['速率','m/s',2]],['沿轨方向 mg sin30°=ma，得 a=5 m/s²。','v=at=2 m/s。'],src.cart),
 q('摩擦减速与停止','小车以 1.2 m/s 沿水平轨道运动，μ=0.10，g=10 m/s²，求停止用时和滑行距离。',{device:'tape',drive:'coast',v:1.2,mu:.1,g:10},[['停止用时','s',1.2],['滑行距离','m',.72]],['a=−μg=−1 m/s²。','停止时 v=0，t=1.2 s，s=½(v₀+v)t=0.72 m。'],src.cart)],
 fall:[q('落地时间与末速度','一颗小球从 20 m 高处静止释放，g=10 m/s²。求落地时间与速度大小。',{h:20,g:10,division:'time'},[['时间','s',2],['速度','m/s',20]],['h=½gt²，t=√(2h/g)=2 s。','v=gt=20 m/s。'],src.fall),q('等时分段','静止释放小球，g=10 m/s²，持续下落的第 1 s、第 2 s 内位移分别是多少？',{h:20,g:10,n:2,division:'time'},[['第 1 秒','m',5],['第 2 秒','m',15]],['累计 s(t)=½gt²。','s₁=5 m；s₂−s₁=20−5=15 m。'],src.fall),q('相等位移时间比','小球从静止下落，连续经过两个相等的 5 m 区间，g=10，求第二段与第一段时间的比值。',{h:10,g:10,n:2,division:'distance'},[['时间比','',Math.SQRT2-1]],['t₁=√(2×5/10)=1 s。','总时间 √2 s，第二段时间比为 √2−1≈0.414。'],src.fall)],
 upper:[q('上抛最高点','从地面以 12 m/s 竖直上抛，g=10，求到最高点时间和高度。',{h:0,v:12,g:10},[['时间','s',1.2],['高度','m',7.2]],['最高点 v=0，t=v₀/g=1.2 s。','H=v₀²/(2g)=7.2 m。'],src.upper),q('同高往返','从 5 m 高处以 8 m/s 竖直上抛，取 g=10，求返回出发高度所需时间及速度大小。',{h:5,v:8,g:10},[['时间','s',1.6],['速率','m/s',8]],['位移为零：v₀t−½gt²=0，非零根 2v₀/g=1.6 s。','返回时竖直速度 −8 m/s，速率 8 m/s。'],src.upper)],
 bounce:[q('碰撞动能保留','小球从 5 m 高处下落，每次碰后动能保留 36%，g=10。求第一次反弹初速和高度。',{h:5,g:10,loss:'energy',percent:36,n:3},[['初速','m/s',6],['高度','m',1.8]],['碰前速率 √(2gh)=10 m/s，速度恢复系数 √0.36=0.6。','H=6²/(2g)=1.8 m。'],src.bounce),q('第二跳高度与时间','小球自 5 m 高处释放，每次碰后速度是碰前的 50%，g=10，求第二跳最大高度和腾空时间。',{h:5,g:10,loss:'speed',percent:50,n:3},[['高度','m',.3125],['时间','s',.5]],['第二次起跳 v₂=10×0.5²=2.5 m/s。','H₂=v₂²/(2g)=0.3125 m，T₂=2v₂/g=0.5 s。'],src.bounce)],
 projectile:[q('水平抛出','从 20 m 高台以 6 m/s 水平抛球，g=10，求飞行时间和水平射程。',{h:20,v:6,angle:0,g:10},[['时间','s',2],['射程','m',12]],['竖直方向自由落体 t=√(2h/g)=2 s。','水平方向 x=v₀t=12 m。'],src.projectile),q('斜抛最高点','从地面以 20 m/s、30° 仰角抛球，g=10，求最高高度、全程时间。',{h:0,v:20,angle:30,g:10},[['最高高度','m',5],['总时间','s',2]],['初始竖直分量 20 sin30°=10 m/s。','H=10²/(2g)=5 m，同高飞行 T=2×10/g=2 s。'],src.projectile)],
 slope:[q('斜面最远垂距','从 30° 下坡的坡顶水平抛球，v₀=10 m/s，g=10。求离斜面最远的垂直距离。',{h:0,v:10,angle:0,beta:-30,g:10},[['垂直距离','m',5/(2*Math.sqrt(3))]],['斜面法向初速度为 10 sin30°=5 m/s，法向加速度为 −g cos30°。','d最大=5²/(2×10 cos30°)≈1.443 m。'],src.slope),q('垂直撞击斜面','从上坡斜面原点上方 3.75 m 处以 5 m/s 水平抛球，斜面倾角 45°，g=10。求垂直撞击所需时间。',{h:3.75,v:5,angle:0,beta:45,g:10},[['时间','s',.5]],['垂直撞击时 v切=5 cos45°−10t sin45°=0。','得 t=0.5 s；代入 y=3.75−5t² 和 x tan45°，二者相等，确实碰面。'],src.slope)],
 sport:[q('过网净空','球台长 2.74 m，中间网高 0.1525 m，球半径 0.020 m。从一端中点、距台面 0.45 m 处以 10 m/s 水平出球，g=9.8。求球底经过网时的净空。',{sport:'ping',aim:'free',h:.45,v:10,angle:0,azimuth:0,g:9.8},[['净空','m',.45-.5*9.8*.137**2-.02-.1525,.005]],['t网=1.37/10=0.137 s。','球底净空=0.45−½gt²−0.020−0.1525≈0.186 m；正值表示过网。'],src.sport),q('指定对面落点','理想乒乓球模型要求 0.5 s 内落到纵向坐标 2.4 m、横向坐标 0.3 m 的目标。求两个水平速度分量。',{sport:'ping',aim:'target',h:.5,targetX:(2.4-1.37)/1.37*100,targetZ:.3/.7625*100,flight:.5},[['纵向速度','m/s',4.8],['横向速度','m/s',.6]],['水平方向均为匀速运动。','vₓ=2.4/0.5=4.8 m/s，v_z=0.3/0.5=0.6 m/s。'],src.sport)],
 circle:[q('轻绳恰好过顶','绳长 2 m，g=10，求恰好过最高点所需最低点速率。',{constraint:'string',r:2,g:10,v:10},[['速率','m/s',10]],['顶点绳拉力为零，有 v顶²=gr。','由机械能守恒 v底²=v顶²+4gr=5gr=100，v底=10 m/s。'],src.circle),q('双侧管套受力','质量 0.5 kg 小球在半径 1 m 的无摩擦双侧圆管内运动，最低点速度 √45 m/s，g=10。求最高点内管壁作用力大小。',{constraint:'tube',m:.5,r:1,v:Math.sqrt(45),g:10},[['作用力','N',2.5]],['机械能守恒得 v顶²=45−4×10=5。','顶点径向取向下，mg−N内=mv顶²/r，N内=5−2.5=2.5 N。'],src.circle)]
};
function check(field,value){return value!==''&&Number.isFinite(Number(value))&&Math.abs(Number(value)-field.answer)<=field.tol;}
const api={bank,check};if(typeof module!=='undefined')module.exports=api;else root.Practice=api;
})(globalThis);
