import * as k from './iso-kit.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { orderSurfaces, auditSurfaceOrder } from './surface-order.mjs';
import { makeContourLighting } from './contour-light.mjs';
export const LINE_STYLE=`.iso[data-theme="light"]{--anatomy-paper:#f5f6f7;--anatomy-top:#f5f6f7;--anatomy-shade-0:#f5f6f7;--anatomy-shade-1:#f5f6f7;--anatomy-shade-2:#f5f6f7;--anatomy-shade-3:#f5f6f7;--anatomy-mid:#383e43;--anatomy-lo:#596168;--anatomy-hi:#292e32;--anatomy-face:#f5f6f7;--anatomy-lit-top:#f5f6f7;--anatomy-lit-shade:#f5f6f7;--anatomy-lit:#292e32;--anatomy-weight:1.05px;--anatomy-halo-opacity:0}.iso-shade,.iso-top,.iso-bevel,.iso-halo{display:none}.iso-dots circle{opacity:.7}`;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function scene(bounds,label,options={}){
 const angle=(options.rotation||0)*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),mirrorX=options.mirrorX?-1:1,mirror=options.mirrorY?-1:1;
 const transform=([x,y,z])=>[c*x*mirrorX-sn*y*mirror,sn*x*mirrorX+c*y*mirror,z];
 const transformed=options.rotation || options.mirrorX || options.mirrorY;
 const fixedCanvas=options.fixedCanvas;
 const P=k.fitProjection(bounds.map(transform),760,500,{pad:20,azimuth:55,elevation:31});
 const a=55*Math.PI/180,e=31*Math.PI/180;
 const toward=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)];
 const boxes=[],triangles=[],edges=[],dots=[],surfaces=[],routes=[];
 let visibilityTiles=null;
 let count=0;
 const at=p=>k.iso(p,P);
 const edge=(a,b,weight=1.05)=>edges.push({a:transform(a),b:transform(b),weight});
 const face=(pts)=>{count++;pts.forEach((p,i)=>edge(p,pts[(i+1)%pts.length]));};
 const occluder=(pts,options={})=>{pts=pts.map(transform);const normals=options.normals?.map(transform);surfaces.push({pts,material:"steel",...options,...(normals?{normals}:{})});for(let i=1;i<pts.length-1;i++)triangles.push([pts[0],pts[i],pts[i+1]]);};
 const panel=(pts)=>{occluder(pts);face(pts);};
 const box=(x,y,w,d,z,h,options={})=>{
  if(transformed){
   count++;
   const bottom=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],top=bottom.map(p=>add(p,[0,0,h]));
   occluder(bottom,options);occluder(top,options);
   for(let i=0;i<4;i++){const j=(i+1)%4;occluder([bottom[i],bottom[j],top[j],top[i]],options);edge(bottom[i],bottom[j]);edge(top[i],top[j]);edge(bottom[i],top[i]);}
   return;
  }
  count++;boxes.push({min:[x,y,z],max:[x+w,y+d,z+h]});
  const bottom=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
  const top=bottom.map(p=>add(p,[0,0,h]));
  const material=z+h<20?'graphite':Math.min(w,d)<=6 && h>15?'frame':'steel';
  surfaces.push({pts:top,material});
  for(let i=0;i<4;i++)surfaces.push({pts:[bottom[i],bottom[(i+1)%4],top[(i+1)%4],top[i]],material});
  for(let i=0;i<4;i++){edge(bottom[i],bottom[(i+1)%4]);edge(top[i],top[(i+1)%4]);edge(bottom[i],top[i]);}
 };
 const point=(p,r=.8)=>dots.push({p:transform(p),r});
 const ring=(x,y,r,z)=>{const pts=Array.from({length:24},(_,i)=>[x+Math.cos(i/24*2*Math.PI)*r,y+Math.sin(i/24*2*Math.PI)*r,z]);pts.forEach((p,i)=>edge(p,pts[(i+1)%24],.9));};
 const cable=(pts,physical=true)=>{if(physical)routes.push(pts.map(transform));pts.slice(1).forEach((p,i)=>edge(pts[i],p,2));};
 const localToward=[mirrorX*(c*toward[0]+sn*toward[1]),mirror*(-sn*toward[0]+c*toward[1]),toward[2]];
 const revolve=(x,y,z,profile,options={})=>{
  count++;
  const mesh=k.revolvedMesh(profile,{origin:[x,y,z],toward:localToward,...options});
  for(const {pts,...rest} of mesh.surfaces)occluder(pts,rest);
  for(const [a,b] of mesh.edges)edge(a,b);
 };
 const tube=(points,r=.8,options={})=>{
  for(let i=1;i<points.length;i++){
   const a=points[i-1],axis=sub(points[i],a),length=Math.hypot(...axis);
   if(length>1e-8)revolve(...a,[[0,0],[r,0],[r,length],[0,length]],{segments:24,...options,axis});
  }
 };
 const feet=(x,y,w,d)=>{for(const [a,b] of k.corners({x,y,w,d,r:0},9)){box(a-6,b-5,12,10,0,3);box(a-4,b-3,8,6,3,9);}};
 const table=(x,y,w,d,h=65)=>{
  for(const [a,b] of k.corners({x,y,w,d,r:0},6)){box(a-4,b-4,8,8,3,h-8);box(a-6,b-6,12,12,0,3);}
  box(x,y,w,5,h-15,10);box(x,y,5,d,h-15,10);box(x,y,w,d,h-5,5);
 };
 const cabinet=(x,y,w=58,d=58,h=92)=>{
  feet(x,y,w,d);box(x,y,w,d,12,h-12);
  box(x+3,y+d,w-6,1,20,h-27);box(x+w-9,y+d+1,3,2,h/2,13);
  box(x+8,y+8,w-16,d-16,h,1);
  for(let i=0;i<5;i++)box(x+7+i*(w-14)/5,y+d+1,3,1,25,8);
 };
 function blocked(p){
  // Cast a ray toward the shared isometric camera. Hidden edges are omitted,
  // so visibility is independent of the order in which parts are constructed.
  for(const b of boxes){
   let enter=-Infinity,leave=Infinity;
   for(let j=0;j<3;j++){
    let t0=(b.min[j]-p[j])/toward[j],t1=(b.max[j]-p[j])/toward[j];
    if(t0>t1)[t0,t1]=[t1,t0];enter=Math.max(enter,t0);leave=Math.min(leave,t1);
   }
   if(leave>Math.max(enter,.045)+.02)return true;
  }
   const screen=visibilityTiles?at(p):null;
   const candidates=visibilityTiles?(visibilityTiles.get(`${Math.floor(screen[0]/24)},${Math.floor(screen[1]/24)}`)||[]):triangles;
   for(const [v0,v1,v2] of candidates){
   const e1=sub(v1,v0),e2=sub(v2,v0),h=cross(toward,e2),det=dot(e1,h);
   if(Math.abs(det)<1e-8)continue;
   const s=sub(p,v0),u=dot(s,h)/det;if(u<-.0001||u>1.0001)continue;
   const q=cross(s,e1),v=dot(toward,q)/det;if(v<-.0001||u+v>1.0001)continue;
   if(dot(e2,q)/det>.065)return true;
  }
  return false;
 }
  function finish(slug, outputPath, options={}){
   if(transformed && edges.length)Object.assign(P,k.fitProjection(edges.flatMap(({a,b})=>[a,b]),760,500,{pad:20,azimuth:55,elevation:31}));
  if(process.env.ANATOMY_SCENE_EXPORT){
   const origin=at([0,0,0]);
   const axes=[[1,0,0],[0,1,0],[0,0,1]].map(p=>sub(at(p),origin));
   const exportTarget=process.env.ANATOMY_SCENE_EXPORT;
   if(!exportTarget.endsWith('.json'))mkdirSync(exportTarget,{recursive:true});
   const exportFile=exportTarget.endsWith('.json')?exportTarget:join(exportTarget,`${slug}.json`);
   const linePath=outputPath || `src/assets/technologies/${slug}-schematic.svg`;
   writeFileSync(exportFile,JSON.stringify({surfaces,routes,toward,origin,axes,linePath}));
  }
   // Rotated assemblies use triangle occluders instead of axis-aligned boxes.
   // Index their screen bounds so detailed revolved parts do not require an
   // all-triangles ray test for every sub-pixel sample. The ray test is exact.
   if(transformed){
    visibilityTiles=new Map();
    for(const triangle of triangles){
     const points=triangle.map(at),xs=points.map(p=>p[0]/24),ys=points.map(p=>p[1]/24);
     for(let x=Math.floor(Math.min(...xs)-1e-5);x<=Math.floor(Math.max(...xs)+1e-5);x++)for(let y=Math.floor(Math.min(...ys)-1e-5);y<=Math.floor(Math.max(...ys)+1e-5);y++){
      const key=`${x},${y}`;
      if(!visibilityTiles.has(key))visibilityTiles.set(key,[]);
      visibilityTiles.get(key).push(triangle);
     }
    }
   }
   const paths=[],seen=new Set();
  const lighting=options.relief?makeContourLighting(edges,surfaces,toward,at,typeof options.relief==='object'?options.relief:{}):null;
  let ikeaLookup=null;
  if(options.ikeaWeights){
   // High-res 2x occupancy grid so thin frame beams are never bridged when probing exterior silhouette.
   const S=2,W=760*S,H=500*S,occ=new Uint8Array(W*H);
   const triFill=(p0,p1,p2)=>{
    const x0=p0[0]*S,y0=p0[1]*S,x1=p1[0]*S,y1=p1[1]*S,x2=p2[0]*S,y2=p2[1]*S;
    const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2)));
    const minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)));
    const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
    if(Math.abs(area)<1e-6)return;
    const inv=1/area;
    for(let y=minY;y<=maxY;y++){
     for(let x=minX;x<=maxX;x++){
      const px=x+.5,py=y+.5;
      const w0=((x1-px)*(y2-py)-(x2-px)*(y1-py))*inv;
      const w1=((x2-px)*(y0-py)-(x0-px)*(y2-py))*inv;
      const w2=1-w0-w1;
      if(w0>=-1e-4&&w1>=-1e-4&&w2>=-1e-4)occ[y*W+x]=1;
     }
    }
   };
   for(const {pts} of surfaces){
    if(pts.length<3)continue;
    const sPts=pts.map(at);
    for(let i=1;i<pts.length-1;i++)triFill(sPts[0],sPts[i],sPts[i+1]);
   }
   // Flood-fill exterior background connected to the frame border.
   const outside=new Uint8Array(W*H),queue=new Int32Array(W*H);
   let head=0,tail=0;
   const push=(x,y)=>{const idx=y*W+x;if(!occ[idx]&&!outside[idx]){outside[idx]=1;queue[tail++]=idx;}};
   for(let x=0;x<W;x++){push(x,0);push(x,H-1);}
   for(let y=0;y<H;y++){push(0,y);push(W-1,y);}
   while(head<tail){
    const idx=queue[head++],x=idx%W,y=(idx/W)|0;
    if(x>0)push(x-1,y);if(x<W-1)push(x+1,y);
    if(y>0)push(x,y-1);if(y<H-1)push(x,y+1);
   }
   const isOut=(x,y)=>{
    const ix=Math.round(x*S),iy=Math.round(y*S);
    if(ix<0||ix>=W||iy<0||iy>=H)return true;
    return outside[iy*W+ix]===1;
   };
   const cfg=typeof options.ikeaWeights==='object'?options.ikeaWeights:{};
   const wOuter=cfg.outer??3.3,wInner=cfg.inner??1.35;
   // Classify each visible segment cleanly: strictly 2 weights (bold outer silhouette vs clean uniform inner lines).
   // Sample slightly off the segment normal (0.95px — narrower than the thinnest beam) so beams never get false-outer breaks.
   ikeaLookup=(sp,nx,ny)=>{
    const r=.95;
    return (isOut(sp[0]+nx*r,sp[1]+ny*r)||isOut(sp[0]-nx*r,sp[1]-ny*r))?wOuter:wInner;
   };
  }
  const outerMinTone=typeof options.ikeaWeights==='object'?(options.ikeaWeights.outerMinTone??0):0;
  const wOuterCfg=typeof options.ikeaWeights==='object'?(options.ikeaWeights.outer??3.3):3.3;
  const emitMeta=typeof options.relief==='object'&&Boolean(options.relief.emitMeta);
  const relief=(a,b,weight,overrideWidth)=>{
   if(lighting){
    const isOuter=overrideWidth!==undefined&&overrideWidth>=wOuterCfg-.05;
    const base=lighting.style(a,b,isOuter?outerMinTone:0);
    const sized=overrideWidth!==undefined?base.replace(/stroke-width="[^"]+"/,`stroke-width="${overrideWidth}"`):base;
    return isOuter&&emitMeta?`${sized} data-o="1"`:sized;
   }
   return `stroke-width="${overrideWidth??weight}"`;
  };
  for(const {a,b,weight} of edges){
   const id=[a.join(','),b.join(',')].sort().join('|');if(seen.has(id))continue;seen.add(id);
   const sa=at(a),sb=at(b),segLen=Math.hypot(sb[0]-sa[0],sb[1]-sa[1]),steps=Math.max(2,Math.ceil(segLen/.65));
   const nx=segLen>1e-6?-(sb[1]-sa[1])/segLen:0,ny=segLen>1e-6?(sb[0]-sa[0])/segLen:0;
   let run=[];
   const emitRun=(pts,w)=>{
    if(pts.length<2)return;
    const p0=pts[0],p1=pts[pts.length-1];
    if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])<1.0)return;
    const attrs=relief(a,b,weight,w);
    const d=`M${[p0,p1].map(p=>p.map(v=>v.toFixed(2)).join(',')).join('L')}`;
    paths.push({d,attrs,w:w??weight});
   };
   const flush=()=>{
    if(run.length>1){
     if(!ikeaLookup){
      emitRun(run,undefined);
     }else{
      // Smooth per-sample classification (majority in 5-sample window) to prevent 1-2px corner glitches.
      const raw=run.map(pt=>ikeaLookup(pt,nx,ny));
      const smoothed=raw.map((_,i)=>{
       let outVotes=0,cnt=0;
       for(let k=Math.max(0,i-2);k<=Math.min(raw.length-1,i+2);k++){if(raw[k]===raw[0]||true){cnt++;if(raw[k]>(options.ikeaWeights.inner??1.35)+.1)outVotes++;}}
       return outVotes*2>=cnt?(options.ikeaWeights.outer??3.3):(options.ikeaWeights.inner??1.35);
      });
      let start=0;
      for(let i=1;i<=smoothed.length;i++){
       if(i===smoothed.length||smoothed[i]!==smoothed[start]){
        emitRun(run.slice(start,Math.min(run.length,i+1)),smoothed[start]);
        start=i;
       }
      }
     }
    }
    run=[];
   };
   let previousVisible=null,previousT=0;
   for(let i=0;i<=steps;i++){
    const t=i/steps,p=add(a,mul(sub(b,a),t)),visible=!blocked(p);
    if(options.relief && previousVisible!==null && visible!==previousVisible){
     let lo=previousT,hi=t;
     for(let j=0;j<9;j++){
      const mid=(lo+hi)/2;
      if((!blocked(add(a,mul(sub(b,a),mid))))===previousVisible)lo=mid;else hi=mid;
     }
     const boundary=at(add(a,mul(sub(b,a),(lo+hi)/2)));
     if(previousVisible){run.push(boundary);flush();}else run=[boundary];
    }
    if(visible)run.push(at(p));else if(!options.relief)flush();
    previousVisible=visible;previousT=t;
   }
   flush();
  }
  // Draw thinner inner lines first and bold outer silhouette on top so joints stay crisp.
  if(ikeaLookup)paths.sort((p1,p2)=>p1.w-p2.w);
  const pathStrings=paths.map(p=>`<path d="${p.d}" ${p.attrs}/>`);
  for(const {p,r} of dots)if(!blocked(p)){const [cx,cy]=at(p);pathStrings.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#383e43" stroke="none"/>`);}
  const body=`${lighting?lighting.definitions():''}<g fill="none" stroke="#383e43" stroke-linejoin="round" stroke-linecap="round">${pathStrings.join('')}</g>`;
   let svg=k.figureSvg({width:760,height:500,label,body,standalone:'light'});svg=svg.replace('</style>',LINE_STYLE+'</style>');
   if(fixedCanvas)svg=svg.replace('<svg','<svg data-frame="canvas"');
  const destination=outputPath || `src/assets/technologies/${slug}-schematic.svg`;
  if(options.ink)svg=svg.replaceAll('#383e43',options.ink);
  if(options.fit){
   const projected=edges.flatMap(({a,b})=>[at(a),at(b)]);
   const xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
   const x=Math.min(...xs)-16,y=Math.min(...ys)-16;
   const w=Math.max(...xs)-x+16,h=Math.max(...ys)-y+16;
   svg=svg.replace('viewBox="0 0 760 500"',`viewBox="${x} ${y} ${w} ${h}"`);
  }
  writeFileSync(destination,svg);
  if(options.color===false){console.log(`${slug}: ${count} parts, contour only`);return;}
  // The alternate uses the same projection and contours: only light and materials change.
  const light=[-.35,-.25,.9];
  const palette={steel:[231,233,235],frame:[192,197,201],graphite:[104,111,117]};
  const ordered=orderSurfaces(surfaces,toward);
  const audited=auditSurfaceOrder(surfaces,ordered,toward);
  const fills=ordered.map(({pts,material,plane})=>{
   let normal=plane.normal;
   const length=Math.hypot(...normal)||1;normal=normal.map(v=>v/length);
   if(dot(normal,toward)<0)normal=mul(normal,-1);
   const brightness=.65+.35*Math.max(0,dot(normal,light));
   const rgb=palette[material].map(v=>Math.round(v*brightness));
   const fill=`rgb(${rgb.join(' ')})`;
   return `<polygon points="${pts.map(p=>at(p).map(v=>v.toFixed(2)).join(',')).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".4"/>`;
  }).join('');
  const colored=`<g>${fills}${body.replace('stroke="#383e43"','stroke="#4d5358" stroke-opacity=".7"')}</g>`;
   let colorSvg=k.figureSvg({width:760,height:500,label,body:colored,standalone:'light'});
   if(fixedCanvas)colorSvg=colorSvg.replace('<svg','<svg data-frame="canvas"');
  writeFileSync(destination.replace('-schematic.svg','-color.svg'),colorSvg);
  console.log(`${slug}: ${count} parts, ${audited} surface-order checks passed`);
 }
  return {P,at,box,face,panel,occluder,edge,revolve,tube,path:()=>{},dot:point,ring,cable,feet,table,cabinet,finish};
}
