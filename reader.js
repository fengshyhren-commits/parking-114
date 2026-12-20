'use strict';
const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const stage=$('#stage'), paper=$('#paper'), page=$('#page'), seek=$('#seek');
const auto=matchMedia('(max-aspect-ratio: 11/10)');
const entries=[
 [-1,'','封面'],[0,'','扉頁'],[1,'','城市小綠洲'],[2,'','綠化模組總覽'],
 [3,'A','實體綠'],[5,'A1','複層植栽邊界綠帶'],[7,'A2','生態滲透緩衝綠帶'],
 [9,'A3','線形綠帶（綠籬）'],[11,'A4','連續型分隔島綠帶'],[13,'A5','角隅綠化'],
 [15,'A6','點狀樹穴'],[17,'A7','全車格綠化'],[19,'A8','局部車格綠化（含車輪檔後）'],
 [21,'B','低碳綠'],[23,'B1','透水鋪面'],[24,'B2','植草磚'],[25,'B3','雨水滲透與保（集）水系統'],
 [26,'B4','環保建材與在地工法'],[27,'B5','自行車轉乘友善設施'],[28,'B6','公共運輸與搭乘共享運具接駁設施'],
 [29,'C','節能綠'],[31,'C1','LED 節能照明與分區智慧感應'],[32,'C2、C3','智慧停車導引與管理支付系統、電動車充電設施'],
 [33,'C4','緣石圓角與緩坡設計'],[34,'C5','人行道與步行導引設計'],[35,'','綠美化考核自評平台'],[36,'','結語'],[37,'','封底']
];
function file(n){return 'pages/'+(n===-1||n===37?1:n===0?2:Math.ceil(n/2)+4)+'.webp'}
const topic=n=>entries.findLast(e=>e[0]<=n);
let single=auto.matches, n=-1, zoom=false, steps=[], index=0;
function spread(p){return !single && p>=1 && p<=36}
function first(p){return spread(p)&&p%2===0?p-1:p}
function label(p){
 if(p<1||p===37)return topic(p)[2];
 return (spread(p)?first(p)+'–'+(first(p)+1):p)+' / 36';
}
function fit(){
 const w=stage.clientWidth,h=stage.clientHeight;
 const ratio=(spread(n)?2999:1499.5)/1571;
 const space=innerWidth>860&&innerHeight>510?160:12;
 let width=Math.min(w-space,(h-(innerHeight<=510?14:innerWidth<=660?22:40))*ratio);
 if(zoom)width*=2.25;
 paper.style.width=width+'px';
 paper.style.height=width/ratio+'px';
}
function setZoom(active,point){
 if(active)bookTurn.stop();
 const box=paper.getBoundingClientRect();
 let x=point?point.clientX-box.left:box.width/2,y=point?point.clientY-box.top:box.height/2;
 zoom=active;document.body.classList.toggle('big',zoom);
 $('#enlarge').setAttribute('aria-pressed',String(zoom));
 $('#enlarge span').textContent=zoom?'還原':'放大';
 $('#enlarge').title=zoom?'還原':'放大';
 $('#enlarge use').setAttribute('href',zoom?'#cross':'#zoom');
 fit();
 stage.scrollLeft=zoom?x*2.25-stage.clientWidth/2:0;
 stage.scrollTop=zoom?y*2.25-stage.clientHeight/2:0;
}
function go(p,animate=false){
 if(!Number.isInteger(p)||p< -1||p>37)return;
 bookTurn.stop();
 const old=n;
 const flip=animate&&!zoom&&first(old)!==first(p)?bookTurn.prepare(stage,paper,page):null;
 n=p;
 steps=Array.from({length:39},(_,i)=>i-1).filter(i=>i===first(i));
 index=steps.indexOf(first(n));
 const wide=spread(n),current=first(n);
 const cur=topic(current),other=wide?topic(current+1):cur;
 const title=cur[1]+' '+cur[2]+(cur===other?'':'、'+other[1]+' '+other[2]);
 paper.className=wide?'wide':n>0&&n%2===1?'left':'right';
 if(page.getAttribute('src')!==file(n)){
   $('#error').hidden=true;page.src=file(n);
 }
 page.alt=label(n)+' '+title;
 $('#context').textContent=n>0&&n<37?(cur===other?title:current===1?'城市小綠洲':current===35?'綠美化考核自評平台':current<29?'B　低碳綠':'C　節能綠'):'';
 $('#number').textContent=label(n);
 seek.max=steps.length-1;seek.value=index;seek.setAttribute('aria-valuetext',label(n));
 seek.style.setProperty('--done',100*index/(steps.length-1)+'%');
 $('button#layout span').textContent=single?'跨頁':'單頁';
 $('#layout').title=single?'切換為跨頁':'切換為單頁';
 $('#layout').setAttribute('aria-label',$('#layout').title);
 all('.prev').forEach(b=>b.disabled=index===0);
 all('.next').forEach(b=>b.disabled=index===steps.length-1);
 all('#items button').forEach((b,i)=>b.toggleAttribute('aria-current',entries[i]===cur||entries[i]===other));
 setZoom(false);
 if(flip)flip(old<n);
 if(index+1<steps.length){const preload=new Image();preload.src=file(steps[index+1])}
}
function turn(dir){go(steps[index+dir],true)}
for(const [p,code,title] of entries){
 const b=document.createElement('button');
 if(code.length===1)b.className='chapter';
 if(code){const tag=document.createElement('b');tag.textContent=code;b.append(tag)}
 b.append(title);
 if(p>=1&&p<=36){const num=document.createElement('small');num.textContent=p;b.append(num)}
 b.onclick=()=>{$('#toc').close();go(p,true)};
 $('#items').append(b);
}
$('#menu').onclick=()=>{
 $('#toc').showModal();$('#items [aria-current]')?.scrollIntoView({block:'center'});
 if(n<2)$('#toc').scrollTop=0;
};
$('#sharing').onclick=()=>{$('#url').hidden=true;$('#copy').textContent='複製連結';$('#info').showModal()};
$('#copy').onclick=async()=>{
 const link=new URL('./', location.href).href;
 try{await navigator.clipboard.writeText(link);$('#copy').textContent='已複製連結'}
 catch{$('#url').value=link;$('#url').hidden=false;$('#url').select();$('#copy').textContent='請複製下方連結'}
};
all('dialog').forEach(d=>{
 d.querySelector('.bar button').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
});
all('.prev').forEach(b=>b.onclick=()=>turn(-1));
all('.next').forEach(b=>b.onclick=()=>turn(1));
$('#home').onclick=()=>go(-1,true);
$('#layout').onclick=()=>{single=!single;go(n)};
$('#enlarge').onclick=()=>setZoom(!zoom);
$('#retry').onclick=()=>{page.src=file(n)};
page.onerror=()=>$('#error').hidden=false;
page.onload=()=>$('#error').hidden=true;
seek.oninput=()=>go(steps[+seek.value]);
auto.onchange=()=>{single=auto.matches;go(n)};
new ResizeObserver(()=>{bookTurn.stop();fit()}).observe(stage);
let start=null,swiped=0;
stage.addEventListener('touchstart',e=>{start=e.touches.length===1&&!zoom&&(!window.visualViewport||visualViewport.scale<=1)?e.touches[0]:null},{passive:true});
stage.addEventListener('touchcancel',()=>start=null);
stage.addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
 start=null;
 if(Math.abs(dx)>38&&Math.abs(dx)>1.3*Math.abs(dy)){swiped=Date.now();turn(dx<0?1:-1)}
},{passive:true});
paper.onclick=e=>{if(Date.now()-swiped>350)setZoom(!zoom,e)};
document.addEventListener('keydown',e=>{
 if($('dialog[open]')||e.target===seek||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'&&zoom)setZoom(false);
 if(zoom)return;
 if(['ArrowRight','PageDown'].includes(e.key))turn(1);
 if(['ArrowLeft','PageUp'].includes(e.key))turn(-1);
 if(e.key==='Home')go(-1);
 if(e.key==='End')go(37);
});
const p = Number(new URLSearchParams(location.search).get('p'));
go(Number.isInteger(p) && p>=1 && p<=36 ? p : -1);
if(page.complete&&!page.naturalWidth)$('#error').hidden=false;
