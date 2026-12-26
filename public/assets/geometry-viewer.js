/* Viewer of the didactic models: it reads a scene, checks it and hands it to the drawing shared by every solid of the
 * site (src/drawing). Each instance has its own canvas. No remote requests.
 */
(() => {
 'use strict';
 function decode(buffer){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<24||buffer.byteLength>1500000)throw Error('Modello non valido.');
  const d=new DataView(buffer);if(d.getUint32(0,true)!==0x3343444d)throw Error('Formato modello non riconosciuto.');
  const n=d.getUint32(4,true),ni=d.getUint32(8,true),flags=d.getUint32(12,true);
  if(flags>3||![d.getFloat32(16,true),d.getFloat32(20,true)].every(x=>Number.isFinite(x)&&Math.abs(x)<=100))throw Error('Parametri modello non validi.');
  if(n<3||n>60000||ni<3||ni%3||ni>180000)throw Error('Limiti del modello superati.');
  let posEnd=24+n*6,colEnd=posEnd+n*3,ixStart=colEnd+(colEnd%2);
  if(ixStart+ni*2!==buffer.byteLength)throw Error('Modello incompleto.');
  const p=new Float32Array(n*3),q=new Int16Array(buffer,24,n*3);for(let i=0;i<q.length;i++)p[i]=q[i]/4096;
  const ix=new Uint16Array(buffer,ixStart,ni),co=new Uint8Array(buffer,posEnd,n*3),norm=new Float32Array(n*3);let radius=0;
  for(let i=0;i<p.length;i+=3)radius=Math.max(radius,Math.hypot(p[i],p[i+1],p[i+2]));
  for(let i=0;i<ni;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;if(c>=p.length||a>=p.length||b>=p.length)throw Error('Indice non valido.');
   const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
   const nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(const j of [a,b,c])for(let k=0;k<3;k++)norm[j+k]+=nn[k];
  }
  for(let i=0;i<norm.length;i+=3){let l=Math.hypot(norm[i],norm[i+1],norm[i+2])||1;norm[i]/=l;norm[i+1]/=l;norm[i+2]/=l;}
  if(!Number.isFinite(radius)||radius<1e-6)throw Error('Modello degenere.');
  return{p,norm,ix,co,fractal:(flags&2)?1:0,unlit:flags&1,camera:[d.getFloat32(16,true),d.getFloat32(20,true)],radius};
 }
 function edgeIndices(ix){
  const seen=new Set(),edges=[];
  for(let i=0;i<ix.length;i+=3)for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){
   const low=Math.min(a,b),high=Math.max(a,b),key=low*65536+high;
   if(low!==high&&!seen.has(key)){seen.add(key);edges.push(low,high);}
  }
  return new Uint16Array(edges);
 }
 // Intersect the actual triangles with fixed planes in model coordinates.
 // Segments retain their parent face for occlusion in the Canvas renderer.
 function sectionGrid(model,id){
  const {p,ix,radius}=model, points=[], offsets=new Uint32Array(ix.length/3+1);
  if(model.fractal)return {points:new Float32Array(),offsets};
  const globe=id==='fullerene-cage'||id==='bloch-sphere';
  const planes=globe?[[0,1,0]]:[[1,0,0],[0,1,0],[0,0,1]];
  if(globe)for(let i=0;i<18;i++)planes.push([Math.cos(i*Math.PI/18),0,Math.sin(i*Math.PI/18)]);
  const step=radius*(id && id.includes('ribbon') ? .053 : .083);
  for(let i=0;i<ix.length;i+=3){
   offsets[i/3]=points.length;
   const face=[3*ix[i],3*ix[i+1],3*ix[i+2]];
   for(let axis=0;axis<planes.length;axis++){
    const [x,y,z]=planes[axis],v=face.map(k=>p[k]*x+p[k+1]*y+p[k+2]*z);
    const lo=Math.min(...v),hi=Math.max(...v),radial=globe&&axis>0;
    if(hi-lo<.00003)continue;
    const first=radial?0:Math.ceil(lo/step-.17),last=radial?0:Math.floor(hi/step-.17);
    for(let n=first;n<=last;n++){
     const level=radial?0:(n+.17)*step;
     if(level<lo||level>=hi)continue;
     const start=points.length;
     for(let j=0;j<3;j++){
      const k=(j+1)%3;if((v[j]<=level)===(v[k]<=level))continue;
      const t=(level-v[j])/(v[k]-v[j]);
      for(let d=0;d<3;d++)points.push(p[face[j]+d]+t*(p[face[k]+d]-p[face[j]+d]));
     }
     if(points.length-start!==6)points.length=start;
    }
   }
  }
  offsets[ix.length/3]=points.length;
  return {points:new Float32Array(points),offsets};
 }
 // The colours stored in the scenes and the inks of the drawing, [tinted, level]. The legends name them: white, bright, lit, tint, shade, grey.
 const TONES=[[[160,224,176],[false,1]],[[208,240,224],[false,2]],[[224,192,128],[true,2]],[[96,176,192],[true,1]],[[128,208,224],[true,1]],[[24,30,17],[true,0]],[[10,36,26],[false,0]]];
 // The theme that gives a model its tint: physics and geometry, unless it is named here.
 const HUES={'program-flow':'sistemi','markov-network':'informazione','decision-surface':'informazione','entropy-trace':'informazione','stochastic-paths':'informazione','gaussian-density':'informazione',covariance:'informazione'};
 const hueOf=id=>HUES[id]||'spazio';
 // Where the second tint of a scene would hide the part to look at, that part goes white.
 const QUIET=new Set(['bloch-sphere','lattice','stochastic-paths','entropy-trace','decision-surface','gaussian-density','quantum-circuit','vibrational-mode']);
 const inksOf=id=>TONES.map(([,ink],i)=>QUIET.has(id)&&(i===3||i===4)?[false,1]:id==='lattice'&&i===0?[true,1]:ink);
 const DARK=TONES.length-1;
 // Height is the second coordinate of the models and the third of the drawing.
 const corners=p=>Array.from({length:p.length/3},(_,i)=>[p[3*i],-p[3*i+2],p[3*i+1]]);
 function sceneOf(model,id){
  const {p,ix,co}=model,verts=corners(p),faces=[],faceInk=[],edges=[],{points,offsets}=sectionGrid(model,id);
  for(let i=0;i<ix.length;i+=3){
   const face=[ix[i],ix[i+1],ix[i+2]],tone=[0,1,2].map(k=>(co[3*face[0]+k]+co[3*face[1]+k]+co[3*face[2]+k])/3);
   const far=TONES.map(([c])=>Math.hypot(c[0]-tone[0],c[1]-tone[1],c[2]-tone[2])),ink=far.indexOf(Math.min(...far));
   // In the vibrating ribbon the colour is the sign of the displacement: white above the plane, tinted below.
   const below=id==='vibrational-mode'&&p[3*face[0]+1]+p[3*face[1]+1]+p[3*face[2]+1]<=0;
   faces.push(face);faceInk.push(below?2:ink);
   // The sections follow the surfaces; bonds, curves and points stay plain.
   if(ink===DARK)for(let j=offsets[i/3];j<offsets[i/3+1];j+=6){
    const n=verts.push([points[j],-points[j+2],points[j+1]],[points[j+3],-points[j+5],points[j+4]]);edges.push([n-2,n-1,1]);
   }
  }
  const look={inks:inksOf(id),marks:[[DARK,0,0]],hue:hueOf(id),floor:false,air:1};
  const lines=edgeIndices(ix),net=[];for(let i=0;i<lines.length;i+=2)net.push([lines[i],lines[i+1],1]);
  return {solid:{...look,verts,faces,edges,faceInk},wire:{...look,verts:corners(p),faces:[],edges:net,marks:[[0,0,0]]}};
 }
 class Viewer{
  constructor({preview=false}={}){
   this.preview=preview;this.ambient=false;this.previewCount=1;this.sway=false;this.swayYaw=.58;this.swayPitch=.09;this.motionTime=0;
   this.canvas=document.createElement('canvas');this.canvas.className='geometry-canvas';this.canvas.setAttribute('aria-hidden','true');
   this.ctx=this.canvas.getContext('2d',{alpha:false});if(!this.ctx||!window.MDCDrawing)throw Error('Il 3D non è disponibile: rimangono visibili immagine, formula e spiegazione.');
   this.raf=0;this.angle=[.4,-.5];this.target=this.angle.slice();this.zoom=1;this.auto=false;this.mode='glow';this.frames=0;this.alive=true;this.drawCost=0;
   this.resizeObserver=new ResizeObserver(()=>this.render());
  }
  get software(){return !window.MDCDrawing.accelerated;}
  attach(host){if(this.host){this.host.classList.remove('is-live');this.resizeObserver.unobserve(this.host);}this.host=host;host.append(this.canvas);host.classList.add('is-live');this.resizeObserver.observe(host);this.render();}
  load(buffer,id){
   this.stop();const m=this.model=decode(buffer);this.fractalTexture=null;this.scenes=m.fractal?null:sceneOf(m,id);
   this.angle=m.camera.slice();this.target=this.angle.slice();this.zoom=1;this.motionTime=0;
   if(m.fractal)this.prepareFractal();this.render();
  }
  render(){
   if(!this.alive||!this.model||!this.host||document.hidden)return;
   const rect=this.host.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
   const start=performance.now(),scale=this.preview?Math.max(1.5,Math.min(2,window.devicePixelRatio||1)):window.MDCDrawing.scale(rect.width,rect.height,this.raf>0),w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale));
   if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
   if(this.model.fractal)this.renderFractal(w,h);
   else window.MDCDrawing.paint(this.ctx,this.mode==='wire'?this.scenes.wire:this.scenes.solid,{w,h,yaw:-this.angle[1],pitch:this.angle[0],style:this.mode==='surface'?1:0,zoom:this.zoom});
   this.frames++;this.drawCost=performance.now()-start;
  }
  // The Julia set is a plane figure: a picture computed once and laid on its plane.
  prepareFractal(){
   const t=document.createElement('canvas');t.width=660;t.height=520;const c=t.getContext('2d'),im=c.createImageData(t.width,t.height),p=this.model.p,xs=[],zs=[];
   for(let i=0;i<p.length;i+=3){xs.push(p[i]);zs.push(p[i+2]);}
   const [x0,x1,z0,z1]=this.fractalBounds=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
   for(let y=0;y<t.height;y++)for(let x=0;x<t.width;x++){
    let a=(x0+(x+.5)/t.width*(x1-x0))*1.3469388,b=(z0+(y+.5)/t.height*(z1-z0))*1.3469388,count=180;
    for(let j=0;j<180;j++){const v=a*a-b*b-.74543;b=2*a*b+.11301;a=v;if(a*a+b*b>100){count=j+1-Math.log2(Math.log2(Math.hypot(a,b)));break;}}
    const ring=.5+.5*Math.cos(count*.53),level=count>178?.09:Math.min(1,count/25)*(.24+.76*ring),offset=(y*t.width+x)*4;
    // From the dark of the page to the blue of physics, then to white.
    for(let k=0;k<3;k++){const low=[20,18,14][k],mid=[70,108,190][k],high=[255,253,247][k];im.data[offset+k]=level<.6?low+(mid-low)*level/.6:mid+(high-mid)*(level-.6)/.4;}im.data[offset+3]=255;
   }
   c.putImageData(im,0,0);this.fractalTexture=t;
  }
  renderFractal(w,h){
   const [ca,sa,cb,sb]=[Math.cos(this.angle[0]),Math.sin(this.angle[0]),Math.cos(this.angle[1]),Math.sin(this.angle[1])],scale=this.zoom*Math.min(w,h)/2.1/this.model.radius,ctx=this.ctx,t=this.fractalTexture;
   const project=(x,z)=>[w/2+(cb*x+sb*z)*scale,h/2+sa*(-sb*x+cb*z)*scale],[x0,x1,z0,z1]=this.fractalBounds,a=project(x0,z0),b=project(x1,z0),c=project(x0,z1);
   ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgb(12,11,9)';ctx.fillRect(0,0,w,h);
   ctx.setTransform((b[0]-a[0])/t.width,(b[1]-a[1])/t.width,(c[0]-a[0])/t.height,(c[1]-a[1])/t.height,a[0],a[1]);ctx.drawImage(t,0,0);ctx.setTransform(1,0,0,1,0,0);
  }
  move(pitch,yaw,smooth=true){this.target=[Math.max(-1.5,Math.min(1.5,pitch)),yaw];if(smooth)this.start();else{this.angle=this.target.slice();this.render();}}
  start(){if(this.raf||!this.alive)return;let previous=performance.now();const tick=t=>{
    this.raf=0;if(document.hidden||!this.host||!this.alive)return;
    const interval=this.software?Math.max(this.preview?83:67,Math.min(500,(this.drawCost||0)*(this.preview?this.previewCount*3:1.5))):this.preview?50:32;
    if(t-previous<interval){this.raf=requestAnimationFrame(tick);return;}const dt=Math.min(.5,(t-previous)/1000);previous=t;
    if(this.auto){this.motionTime+=dt;
     if(this.sway){this.target=[this.model.camera[0]+this.swayPitch*Math.sin(this.motionTime*.16),this.model.camera[1]+this.swayYaw*Math.sin(this.motionTime*.12)];}
     else{const delta=dt*(this.ambient ? .12 : .24);this.target[1]+=delta;this.angle[1]+=delta;}
    }
    let distance=0;for(let i=0;i<2;i++){const diff=this.target[i]-this.angle[i];distance+=Math.abs(diff);this.angle[i]+=diff*(1-Math.exp(-6*dt));}
    this.render();if(this.auto||distance>.001)this.raf=requestAnimationFrame(tick);
   };this.raf=requestAnimationFrame(tick);}
  stop(){cancelAnimationFrame(this.raf);this.raf=0;this.auto=false;}
  detach(){this.stop();this.canvas.remove();if(this.host){this.host.classList.remove('is-live');this.resizeObserver.unobserve(this.host);}this.host=null;}
  reset(){this.stop();if(!this.model)return;this.angle=this.model.camera.slice();this.target=this.angle.slice();this.zoom=1;this.motionTime=0;this.render();}
  setMode(mode){if(!['surface','glow','wire'].includes(mode))return;this.mode=mode;this.render();}
  setZoom(z){this.zoom=Math.max(.65,Math.min(2.4,z));this.render();}
  dispose(){this.detach();this.resizeObserver.disconnect();this.alive=false;this.model=null;this.scenes=null;this.fractalTexture=null;}
 }
 window.MDCGeometry={Viewer,decode,edgeIndices,sectionGrid,sceneOf,hueOf};
})();
