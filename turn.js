'use strict';
// Use a temporary canvas only during a turn. The original images remain the reading surface.
const bookTurn=(()=>{
 let active;
 function stop(){
   if(!active)return;
   cancelAnimationFrame(active.frame);
   clearTimeout(active.timer);
   active.layer.remove();
   active.paper.style.visibility='';
   active=null;
 }
 function copyFace(img,mode,width,height){
   const surface=document.createElement('canvas');
   surface.width=Math.round(width);surface.height=Math.round(height);
   const ctx=surface.getContext('2d');
   const sw=img.naturalWidth/(mode==='wide'?1:2);
   ctx.drawImage(img,mode==='right'?sw:0,0,sw,img.naturalHeight,0,0,surface.width,surface.height);
   return surface;
 }
 function prepare(stage,paper,img){
   stop();
   if(!img.complete||!img.naturalWidth||!paper.clientHeight||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const layer=document.createElement('canvas');
   const ctx=layer.getContext('2d');
   if(!ctx)return;
   const scale=Math.min(window.devicePixelRatio||1,1.8,2200/stage.clientWidth,1440/stage.clientHeight);
   layer.width=Math.round(stage.clientWidth*scale);layer.height=Math.round(stage.clientHeight*scale);
   layer.className='turning';layer.setAttribute('aria-hidden','true');
   const face=()=>copyFace(img,paper.className,paper.clientWidth*scale,paper.clientHeight*scale);
   const before=face(), wide=paper.classList.contains('wide');
   const W=layer.width,H=layer.height;
   ctx.translate(W/2,H/2);
   ctx.drawImage(before,-before.width/2,-before.height/2);
   stage.after(layer);paper.style.visibility='hidden';
   const state=active={layer,paper,frame:0,timer:setTimeout(stop,2500)};
   return async forward=>{
     try{
       await img.decode();
       if(active!==state)return;
       const after=face(), double=paper.classList.contains('wide');
       const a=forward?before:after,b=forward?after:before;
       const left=forward?wide:double,right=forward?double:wide;
       const duration=left||right?660:580;
       let start;
       function frame(time){
         if(active!==state)return;
         start??=time;
         const f=Math.min(1,(time-start)/duration);
         if(f>=1){stop();return}
         const u=f*f*(3-2*f),t=forward?u:1-u;
         ctx.clearRect(-W/2,-H/2,W,H);
         ctx.save();
         if(left||right)spreadTurn(ctx,a,b,left,right,t);
         else cornerTurn(ctx,a,b,t);
         ctx.restore();
         state.frame=requestAnimationFrame(frame);
       }
       state.frame=requestAnimationFrame(frame);
     }catch{if(active===state)stop()}
   };
 }
 function shade(c,x,y,w,h,stops){
   const g=c.createLinearGradient(x,0,x+w,0);
   for(const [at,color] of stops)g.addColorStop(at,color);
   c.fillStyle=g;c.fillRect(x,y,w,h);
 }
 // Fold a single sheet across a diagonal crease. Reflect only the lifted part of the page.
 function cornerTurn(c,a,b,t){
   const w=a.width,h=a.height,angle=.20*Math.sin(Math.PI*t)+.055;
   const extent=(w*Math.cos(angle)+h*Math.sin(angle))/2;
   const x=(1-2*t)*extent,span=w+h;
   const draw=img=>c.drawImage(img,-w/2,-h/2,w,h);
   draw(b);
   c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
   c.rotate(angle);
   shade(c,x,-span,w*.15,2*span,[[0,'#07181478'],[.22,'#12291d38'],[1,'#13231900']]);
   c.save();
   c.beginPath();c.rect(x-span,-span,span,2*span);c.clip();
   c.rotate(-angle);draw(a);c.restore();
   c.beginPath();c.rect(x-span,-span,span,2*span);c.clip();
   c.translate(2*x,0);c.scale(-1,1);c.rotate(-angle);
   c.shadowColor='#0c201c70';c.shadowBlur=w*.035;c.shadowOffsetX=-w*.015;
   c.fillStyle='#fafbf5';c.fillRect(-w/2,-h/2,w,h);
   c.shadowColor='transparent';
   c.globalAlpha=.085;draw(a);c.globalAlpha=1;
   c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
   c.rotate(angle);
   shade(c,x,-span,w*.24,2*span,[[0,'#6c756f85'],[.07,'#feffffbd'],[.32,'#ffffff50'],[.8,'#7f8c852b'],[1,'#8b928f00']]);
 }
 // The moving leaf is divided along its length. Each strip follows the angle of
 // the paper at that distance from the binding. Switch textures on the back face.
 function spreadTurn(c,a,b,left,right,t){
   const blend=(x,y)=>x+(y-x)*t;
   const aw=a.width/(left?2:1),bw=b.width/(right?2:1);
   const w=blend(aw,bw),h=blend(a.height,b.height),rise=Math.sin(t*Math.PI);
   const spine=Math.round(blend(left?0:-aw/2,right?0:bw/2)+c.canvas.width/2)-c.canvas.width/2;
   c.translate(spine,0);
   if(left)c.drawImage(a,0,0,aw,a.height,-w,-h/2,w+.4,h);
   if(right)c.drawImage(b,b.width-bw,0,bw,b.height,0,-h/2,w,h);
   for(const sign of [-1,1]){
     if(sign===-1&&!left||sign===1&&!right)continue;
     c.save();c.scale(sign,1);
     const opacity=rise*(sign===1?1-t:t)*.55+.07;
     shade(c,0,-h/2,w*(.06+.67*rise),h,[[0,'rgba(10,23,18,'+opacity+')'],[.45,'rgba(10,23,18,'+opacity*.40+')'],[1,'#10211f00']]);
     c.restore();
   }
   let x=0,z=0;
   const count=84;
   for(let i=0;i<count;i++){
     const s=(i+.5)/count;
     const theta=t*Math.PI+.82*rise*(2*s-1);
     const dx=Math.cos(theta)/count;
     z+=Math.sin(theta)/count;
     const next=x+dx,front=dx>0;
     // Perspective makes the lifted edge slightly taller than the flat sheet.
     const height=h*(1+.085*z);
     // Place adjacent edges on the same device pixel to avoid narrow stripes.
     const edge=Math.round(x*w),end=Math.round(next*w);
     const start=Math.min(edge,end),width=Math.abs(end-edge);
     x=next;
     if(!width)continue;
     const image=front?a:b, sw=front?aw:bw;
     const sx=front?a.width-aw+aw*i/count:bw*(1-(i+1)/count);
     c.drawImage(image,Math.max(0,sx),0,sw/count,image.height,start,-height/2,width,height);
     const dark=.20*Math.sin(theta)**2+.12*rise*(1-s);
     c.fillStyle='rgba(17,29,26,'+dark+')';c.fillRect(start,-height/2,width,height);
   }
 }
 return {prepare,stop};
})();
