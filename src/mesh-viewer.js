/* One modal session. Only visible canvases retain meshes and schedule frames. */
function openMeshViewer(source){
 const dialog=document.getElementById('mesh-dialog');
 const index=meshCatalog.findIndex(m=>m.id===source.dataset.meshOpen);
 if(index<0||!source.isConnected||!dialog?.showModal||document.querySelector('dialog[open]'))return false;

 const lang=document.documentElement.lang==='en'?'en':'it';
 const t=(it,en)=>lang==='en'?en:it;
 const count=meshCatalog.length;
 const pad=n=>String(n).padStart(2,'0');
 const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
 const modes=[t('Maglia','Mesh'),t('Superficie','Surface'),t('Trasparente','Transparent')];
 const hint=t('Trascina o usa le frecce per ruotare','Drag or use the arrow keys to rotate');
 const keys=t('Usa + e − per lo zoom, Home per ripristinare.','Use + and − to zoom, Home to reset.');
 function node(tag,cls='',text=''){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
 }
 function button(action,symbol,label,fn){
  const el=node('button',symbol?'icon-button':'button',symbol||label);
  el.type='button';
  el.dataset.meshTool=action;
  el.setAttribute('aria-label',label);
  el.title=label;
  el.addEventListener('click',fn);
  return el;
 }
 function select(label,labels,values){
  const el=node('select');
  el.setAttribute('aria-label',label);
  labels.forEach((text,i)=>{
   const option=node('option','',text);
   option.value=values?values[i]:String(i);
   el.append(option);
  });
  return el;
 }

 const header=node('header');
 const heading=node('h2','',t('Modelli 3D','3D models'));
 heading.id='mesh-dialog-title';
 const close=button('close','×',t('Chiudi','Close'),()=>dialog.close());
 const compare=button('compare','',t('Confronta','Compare'),togglePair);
 const label=node('label','small');
 const linked=node('input');
 linked.type='checkbox';
 linked.checked=true;
 linked.dataset.meshLinked='';
 label.append(linked,t('Viste collegate','Linked views'));
 label.hidden=true;
 header.append(heading,label,compare,close);

 const grid=node('div','mesh-grid');
 const details=node('div','mesh-details');
 const info=node('div');
 info.setAttribute('aria-live','polite');
 info.setAttribute('aria-atomic','true');
 const group=node('div','eyebrow');
 const name=node('h3');
 const description=node('p');
 const stats=node('div','mono small muted');
 info.append(group,name,description,stats);
 const nav=node('div','mesh-bar mono small');
 const position=node('span');
 nav.append(button('previous','←',t('Modello precedente','Previous model'),()=>step(-1)),position,
  button('next','→',t('Modello successivo','Next model'),()=>step(1)));
 details.append(info,nav);

 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const still=()=>reduced.matches||window.MDCEffects?.paused||window.MDCEffects?.reduced;
 let paired=false,frame=0,last=0;
 const views=[makePanel(0),makePanel(1)];
 if(views.some(v=>!v.ctx))return false;
 const visible=()=>paired?views:[views[0]];
 function apply(view,fn){
  for(const v of paired&&linked.checked?views:[view]){
   fn(v);
   v.dirty=true;
  }
  schedule();
 }
 function schedule(){
  if(!frame&&dialog.open&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 function draw(time){
  frame=0;
  if(!dialog.open||document.hidden)return;
  const delta=last?Math.min(time-last,100):0;
  last=time;
  for(const v of visible()){
   if(!v.dirty&&!v.playing)continue;
   const {canvas:c,ctx}=v;
   const width=c.clientWidth,height=c.clientHeight;
   if(!width||!height)continue;
   v.width=width;v.height=height;
   if(v.playing){
    v.yaw+=delta*.00036;
    schedule();
   }
   const fast=v.playing||v.pointer;
   const scale=fast?Math.min(1.2,620/width,520/height):
    Math.min(2,Math.max(1.5,window.devicePixelRatio||1),1560/width,1100/height);
   const w=Math.round(width*scale),h=Math.round(height*scale);
   if(w!==c.width||h!==c.height){c.width=w;c.height=h;}
   const rgba=raster(v.scene,w,h,v.yaw,v.pitch,v.mode.selectedIndex,v.zoom,Boolean(fast));
   ctx.putImageData(new ImageData(rgba,w,h),0,0);
   v.dirty=false;
  }
 }
 function spin(v,on){
  v.playing=on&&!still();
  v.play.setAttribute('aria-pressed',String(v.playing));
  v.play.textContent='';
  v.play.append(node('span','',v.playing?t('Pausa','Pause'):t('Ruota','Spin')));
  v.dirty=true;
 }
 function reset(v){
  spin(v,false);
  v.yaw=v.scene.yaw;
  v.pitch=v.scene.pitch;
  v.zoom=1;
 }
 function makePanel(side){
  const panel=node('div','mesh-panel');
  const picker=select(side?t('Secondo modello','Second model'):t('Primo modello','First model'),
   meshCatalog.map((m,i)=>pad(i)+' · '+m[lang].name),meshCatalog.map(m=>m.id));
  picker.dataset.meshPair=String(side);
  picker.hidden=true;
  const canvas=node('canvas');
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  const mode=select(t('Resa','Display mode'),modes);
  mode.dataset.meshStyle='';
  const play=button('play',' ',t('Rotazione automatica','Auto-rotate'),togglePlay);
  const v={panel,picker,canvas,ctx:canvas.getContext('2d',{alpha:false}),mode,play};
  function zoom(factor){apply(v,a=>{a.zoom=clip(a.zoom*factor,.45,3.8);});}
  function togglePlay(){
   const on=!v.playing;
   apply(v,a=>spin(a,on));
  }
  function orbit(x,y){
   apply(v,a=>{
    a.yaw+=x;
    a.pitch=clip(a.pitch+y,-Math.PI/2,Math.PI/2);
   });
  }
  const bar=node('div','mesh-bar');
  bar.append(mode,play,button('out','−',t('Riduci','Zoom out'),()=>zoom(1/1.18)),
   button('in','+',t('Ingrandisci','Zoom in'),()=>zoom(1.18)),
   button('reset','↺',t('Vista iniziale','Reset view'),()=>apply(v,reset)));
  panel.append(picker,canvas,node('div','mesh-hint small muted',hint),bar);
  picker.addEventListener('change',()=>load(v,picker.selectedIndex));
  mode.addEventListener('change',()=>apply(v,a=>{a.mode.selectedIndex=mode.selectedIndex;}));
  canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||v.pointer||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);
   apply(v,a=>{spin(a,false);a.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};});
  });
  canvas.addEventListener('pointermove',e=>{
   const p=v.pointer;
   if(p?.id!==e.pointerId)return;
   orbit((p.x-e.clientX)*4.5/canvas.clientWidth,(e.clientY-p.y)*2.8/canvas.clientHeight);
   p.x=e.clientX;p.y=e.clientY;
  });
  function release(e){
   if(v.pointer?.id===e.pointerId)apply(v,a=>{a.pointer=null;});
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
  canvas.addEventListener('dblclick',()=>apply(v,reset));
  canvas.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   switch(e.key){
    case 'ArrowLeft':orbit(-.16,0);break;
    case 'ArrowRight':orbit(.16,0);break;
    case 'ArrowUp':orbit(0,.13);break;
    case 'ArrowDown':orbit(0,-.13);break;
    case 'Home':apply(v,reset);break;
    case '+':case '=':zoom(1.18);break;
    case '-':zoom(1/1.18);break;
    case ' ':togglePlay();break;
    default:return;
   }
   e.preventDefault();
   e.stopPropagation();
  });
  return v;
 }
 function load(v,i){
  const item=meshCatalog[i],copy=item[lang];
  v.index=i;
  v.scene=makeMesh(item.id);
  v.picker.selectedIndex=i;
  v.panel.setAttribute('role','group');
  v.panel.setAttribute('aria-label',copy.name);
  v.canvas.setAttribute('aria-label',copy.name+'. '+hint+'. '+keys);
  reset(v);
  if(paired){
   const other=views.find(a=>a!==v);
   for(const option of other.picker.options)option.disabled=option.value===item.id;
   if(linked.checked)sync(other,v);
  }
  if(v===views[0]){
   group.textContent=copy.group;
   name.textContent=copy.name;
   description.textContent=copy.description;
   stats.textContent=v.scene.verts.length.toLocaleString(lang)+t(' vertici · ',' vertices · ')+
    v.scene.faces.length.toLocaleString(lang)+t(' facce',' faces');
   position.textContent=i?pad(i)+' / '+pad(count-1):'00';
  }
  schedule();
 }
 function step(offset){load(views[0],(views[0].index+offset+count)%count);}
 function sync(a,b){
  // Apply the same orbit relative to each model's own starting orientation.
  spin(a,false);
  spin(b,false);
  b.mode.selectedIndex=a.mode.selectedIndex;
  b.zoom=a.zoom;
  b.yaw=b.scene.yaw+a.yaw-a.scene.yaw;
  b.pitch=clip(b.scene.pitch+a.pitch-a.scene.pitch,-Math.PI/2,Math.PI/2);
  schedule();
 }
 linked.addEventListener('change',()=>{if(linked.checked)sync(...views);});
 function togglePair(){
  paired=!paired;
  const [a,b]=views;
  compare.title=compare.textContent=paired?t('Vista singola','Single view'):t('Confronta','Compare');
  compare.setAttribute('aria-label',compare.title);
  label.hidden=!paired;
  heading.classList.toggle('visually-hidden',paired);
  grid.classList.toggle('mesh-pair',paired);
  for(const v of views){v.picker.hidden=!paired;v.pointer=null;spin(v,false);}
  if(paired){
   details.replaceWith(b.panel);
   for(const option of b.picker.options)option.disabled=option.value===a.picker.value;
   load(b,(a.index+1)%count);
  }else{
   b.panel.replaceWith(details);
   b.scene=null;
   b.canvas.width=1;
  }
  dialog.scrollTop=0;
  schedule();
 }
 function refresh(){
  for(const v of views){
   v.play.disabled=Boolean(still());
   if(v.play.disabled||document.hidden)spin(v,false);
   v.dirty=true;
  }
  schedule();
 }
 function leave(){if(dialog.open)dialog.close();}
 function backdrop(event){
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)leave();
 }
 grid.append(views[0].panel,details);
 dialog.textContent='';
 dialog.append(header,grid);
 load(views[0],index);
 dialog.showModal();
 dialog.addEventListener('click',backdrop);
 close.focus({preventScroll:true});
 dialog.scrollTop=0;
 refresh();
 const resize=window.ResizeObserver?new ResizeObserver(()=>{
  if(visible().some(v=>v.width!==v.canvas.clientWidth||v.height!==v.canvas.clientHeight))refresh();
 }):null;
 for(const v of views)resize?.observe(v.canvas);
 const unsubscribe=window.MDCEffects?.subscribe?.(refresh);
 if(!resize)window.addEventListener('resize',refresh);
 document.addEventListener('visibilitychange',refresh);
 reduced.addEventListener('change',refresh);
 window.addEventListener('mdc:before-content-change',leave);
 window.addEventListener('pagehide',leave);
 dialog.addEventListener('close',()=>{
  dialog.removeEventListener('click',backdrop);
  cancelAnimationFrame(frame);
  resize?.disconnect();
  unsubscribe?.();
  window.removeEventListener('resize',refresh);
  document.removeEventListener('visibilitychange',refresh);
  reduced.removeEventListener('change',refresh);
  window.removeEventListener('mdc:before-content-change',leave);
  window.removeEventListener('pagehide',leave);
  if(dialog.open)return;
  dialog.textContent='';
  if(source.isConnected)source.focus({preventScroll:true});
 },{once:true});
 return true;
}
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
 const source=event.target.closest?.('[data-mesh-open]');
 if(source&&openMeshViewer(source))event.preventDefault();
},true);
