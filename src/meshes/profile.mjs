// These models are shared by the build and the profile-only browser bundle.
export function profileShapes(){
  const {PI,sin,cos,exp,acos,sqrt,hypot,cosh,abs}=Math,tau=PI*2
  const mesh=(yaw,pitch,stroke=1.5)=>({verts:[],edges:[],faces:[],yaw,pitch,stroke})
  function grid(m,nu,nv,fn,along,across){
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const a=m.verts.length
    m.verts.push(fn(i/nu,j/nv,i,j))
    if(i<nu&&j<nv)m.faces.push([a,a+1,a+nu+2,a+nu+1])
    let style
    if(i<nu&&(style=along(j,i)))m.edges.push([a,a+1,style])
    if(j<nv&&(style=across(i,j)))m.edges.push([a,a+nu+1,style])
   }
  }
  function line(m,pts,style=3){
   const start=m.verts.length
   for(let i=0;i<pts.length;i++){
     m.verts.push(pts[i]); if(i)m.edges.push([start+i-1,start+i,style])
   }
  }
  function ball(m,[x,y,z],r,type=2){
   grid(m,20,12,(u,v)=>[x+r*cos(tau*u)*sin(v*PI),y+r*sin(tau*u)*sin(v*PI),z+r*cos(v*PI)],
   j=>j%3===0?type:0,i=>i%2===0?type:0)
  }
  function schwarzP(){
   const m=mesh(.6,.41,1.58),N=24
   // Intersect a cube with x+y+z=0 before mapping back to an octant of the level set.
   for(let sx of [-1,1])for(let sy of [-1,1])for(let sz of [-1,1]){
     const ix=new Map()
     const point=(i,j)=>{
      if(Math.max(abs(i),abs(j),abs(i+j))>N)return -1;
      const k=(i+N)*(2*N+1)+(j+N)
      if(!ix.has(k))ix.set(k,m.verts.push([sx*acos(i/N),sy*acos(j/N),sz*acos((-i-j)/N)])-1)
      return ix.get(k)
     }
     for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++){
      const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1)
      if(a>=0&&b>=0&&c>=0)m.faces.push([a,b,c])
      if(d>=0&&b>=0&&c>=0)m.faces.push([c,b,d])
      const level=u=>abs(u)===N?3:u%6===0?2:0
      if(a>=0&&b>=0&&level(j))m.edges.push([a,b,level(j)])
      if(a>=0&&c>=0&&level(i))m.edges.push([a,c,level(i)])
      if(b>=0&&c>=0&&level(i+j+1))m.edges.push([b,c,level(i+j+1)])
     }
   }
   return m
  }
  function catenoid(){
   const m=mesh(-.12,.315,1.64)
   const tilt=.295
   grid(m,120,56,(u,v)=>{
     const z=1.55*(2*v-1), r=cosh(z), x=r*cos(tau*u),y=r*sin(tau*u)
     return [x*cos(tilt)+z*sin(tilt),y,-x*sin(tilt)+z*cos(tilt)]
   }, j=>j===0||j===56||j===28?3:j%4===0?2:0,i=>i%4===0?2:0)
   return m
  }
  function tree(){
   const m=mesh(.25,.255,1.92)
   const layer=[[[0,0,2.18]], [[-1.10,-.1,1.08],[1.10,.1,1.08]],[],[]]
   for(const s of [-1,1]){
     for(const t of [-1,1]){
      layer[2].push([1.13*s+.54*t,-s*t*.55,0])
      for(const k of [-1,1])layer[3].push([1.13*s+.54*t+.27*k,-s*t*.55+.33*k,-1.06])
     }
   }
   const path=[0,1,2,5]
   for(let j=0;j<4;j++)for(let i=0;i<layer[j].length;i++){
     const p=layer[j][i],hot=i===path[j]
     if(j>0){
      const from=layer[j-1][Math.floor(i/2)]
      line(m,[from,p],hot?3:2)
      if(hot)for(let k of [-.012,.012])line(m,[[from[0]+k,...from.slice(1)],[p[0]+k,...p.slice(1)]],3)
     }
     ball(m,p,(j===0?.285:j===3?.135:.19)*(hot?1.18:1),hot?3:1)
   }
   return m
  }
  // A schematic motherboard. The processor is lifted above its socket to
  // expose the contacts. The signal routes are illustrative, not a PCB layout.
  function computer(){
   const m=mesh(.68,.655,1.35)
   function prism(points,z,h,style=2){
    const first=m.verts.length,n=points.length,top=first+n
    for(const level of [z,z+h])for(const [x,y] of points)m.verts.push([x,y,level])
    for(let i=0;i<n;i++){
     const j=(i+1)%n
     m.faces.push([first+i,first+j,top+j,top+i])
     m.edges.push([first+i,first+j,1],[top+i,top+j,style],[first+i,top+i,1])
    }
    for(let i=1;i<n-1;i++)m.faces.push([first,first+i+1,first+i],[top,top+i,top+i+1])
   }
   function block(x,y,z,w,d,h,style=2,cut=0){
    const a=x-w/2,b=x+w/2,c=y-d/2,f=y+d/2
    prism(cut?[[a+cut,c],[b-cut,c],[b,c+cut],[b,f-cut],[b-cut,f],[a+cut,f],[a,f-cut],[a,c+cut]]
      :[[a,c],[b,c],[b,f],[a,f]],z,h,style)
   }
   function cylinder(x,y,r,z,h){
    prism(Array.from({length:12},(_,i)=>[x+r*cos(tau*i/12),y+r*sin(tau*i/12)]),z,h)
   }
   const track=points=>line(m,points.map(([x,y])=>[x,y,.009]))
   block(0,0,-.17,6,4.96,.17,3,.14)
   for(const x of [-2.78,2.78])for(const y of [-2.25,2.25])cylinder(x,y,.084,0,.022)

   // Socket, contact rows, CPU package and the four tiled regions of its die.
   const cx=-.58
   block(cx,0,0,2.42,2.42,.14,2,.095)
   block(cx,0,.14,2.22,2.22,.085,3,.06)
   for(let i=0;i<12;i++){
    const u=(i-5.5)*.16
    for(const s of [-1,1]){
     block(cx+u,s*.96,.225,.043,.043,.29,1)
     block(cx+s*.96,u,.225,.043,.043,.29,1)
    }
   }
   block(cx,0,.515,2.24,2.24,.115,3,.08)
   block(cx,0,.63,1.88,1.88,.12,3,.12)
   for(const dx of [-.42,.42])for(const dy of [-.42,.42]){
    const x=cx+dx
    block(x,dy,.75,.75,.75,.055,2)
    grid(m,5,5,(u,v)=>[x+.74*(u-.5),dy+.74*(v-.5),.808],
     k=>k>0&&k<5?1:0,k=>k>0&&k<5?1:0)
   }

   // Memory banks with contact strips, retaining clips and packages.
   for(const y of [1.73,2.19]){
    block(0,y,0,4.92,.26,.17)
    block(0,y,.17,4.68,.085,1.02,3)
    for(const x of [-2.39,2.39])block(x,y,.17,.13,.24,.34)
    for(let i=0;i<8;i++){
     const x=(i-3.5)*.56
     block(x,y-.092,.445,.425,.1,.572)
     for(let j=-1;j<=1;j++)line(m,[[x+j*.125,y-.048,.19],[x+j*.125,y-.048,.337]],3)
    }
   }

   // External ports along the front edge, with inset connectors.
   for(let i=0;i<3;i++){
    const x=-2.09+i*.86
    block(x,-2.075,0,.74,.49,.54)
    for(const s of [-1,1])block(x+s*.346,-2.407,0,.048,.174,.54,1)
    for(const h of [0,.25,.5])block(x,-2.407,h,.644,.174,.04)
    for(const h of [.15,.4])block(x,-2.398,h,.5,.156,.036,2)
   }
   // Expansion slot and a smaller peripheral controller.
   for(const x of [2.26,2.6]){
    block(x,-.25,0,.204,3.38,.26)
    block(x,-.25,.26,.077,3.19,.014,1)
   }
   block(1.34,-1.58,0,.95,.94,.13)
   block(1.34,-1.58,.13,.72,.72,.084,3,.055)
   for(let i=0;i<6;i++)for(const s of [-1,1]){
    const u=(i-2.5)*.12
    block(1.34+s*.53,-1.58+u,0,.11,.041,.077,1)
    block(1.34+u,-1.58+s*.53,0,.041,.11,.077,1)
   }
   for(let i=0;i<5;i++){
    const y=-1.24+i*.55
    cylinder(-2.61,y,.175,0,.373)
    block(-2.13,y,0,.33,.36,.175,1)
   }
   // Parallel bundles of board traces fan out towards the sockets.
   for(let i=0;i<6;i++){
    const x=1.04+.12*i,y=-.835+.132*i
    track([[.63,y],[x-.1,y],[x,y-.1],[x,-.995]])
    const t=.045+.145*i
    track([[.63,t],[1.08,t],[1.53,t+.45],[2.16,t+.45]])
   }
   for(let i=0;i<10;i++){
    const x=.195*i-1.6
    track([[x,1.21],[x,1.33],[x+.19,1.52],[x+.19,1.6]])
   }
   for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){
    const x=-1.52+i*.575+j*.165,port=x-.25*(2-i)
    track(i===2?[[x,-1.21],[x,-1.83]]:[[x,-1.21],[x,-1.27],[port,-1.27-(x-port)],[port,-1.83]])
   }
   for(let i=0;i<4;i++){
    const x=.06+i*.158,y=-1.88+i*.12
    track([[x,-1.21],[x,y+.16],[x+.16,y],[.755,y]])
   }
   return m
  }
  function mountain(){
   const m=mesh(.48,.54,1.65)
   const h=(x,y)=>1.54*exp(-3.3*(x+.23)**2-1.65*(y-.06)**2)+.87*exp(-5.4*(x-.57)**2-3.98*(y-.44)**2)+.62*exp(-3.5*(x+.99)**2-7*(y-.55)**2)+.45*exp(-14*(x-.36)**2-3.7*(y+.71)**2)+.044*cos(7*x+1.3*y)*sin(9*y+1.6*x)+.016*sin(14*x+12*y)
   const n=96
   const vertex=(i,j)=>{const x=(i/n-.5)*3.45,y=(j/n-.5)*3.26;return [x,y,h(x,y)]}
   grid(m,n,n,(u,v,i,j)=>vertex(i,j),j=>j===0||j===n?3:j%12===0?1:0,i=>i===0||i===n?3:i%12===0?1:0)
   const base=-.35
   for(const fn of [i=>vertex(i,0),i=>vertex(i,n),i=>vertex(0,i),i=>vertex(n,i)]){
     grid(m,n,4,(u,v,i)=>{const p=fn(i);p[2]=base+v*(p[2]-base);return p},j=>j===4?2:1,i=>i%6===0?1:0)
   }
   for(let face of m.faces.slice(0,n*n)){
     let coords=face.map(i=>m.verts[i]),zz=coords.map(p=>p[2])
     for(let z=Math.ceil(Math.min(...zz)*11)/11;z<Math.max(...zz);z+=1/11){
       let points=[]
       coords.forEach(([x,y,a],i)=>{
         const [p,q,b]=coords[(i+1)%4]
         if((a<z)===(b<z))return
         const t=(z-a)/(b-a)
         points.push([x+(p-x)*t,y+(q-y)*t,z+.003])
       })
       for(let i=0;i<points.length-1;i+=2)line(m,[points[i],points[i+1]],Math.round(z*11)%4===0?3:2)
     }
   }
   return m
  }
  function lungs(){
   const m=mesh(-.12,.06,1.58)
   grid(m,32,14,(u,v)=>[.095*cos(tau*u),.095*sin(tau*u),.75+.88*v],j=>j%2===0?2:0,i=>i%8===0?2:0)
   for(const s of [-1,1]){
    grid(m,80,56,(u,v)=>{
      const a=tau*u, h=.5-.5*cos(v*PI), heart=s>0?.075*exp(-19*(h-.33)**2):0
      const r=(sin(v*PI)**.58)*(.89-.455*h)
      const x=s*(.846-.412*h+r*cos(a)+(.046+heart)*(1-.9*cos(a))-.016*sin(PI*h)),
            y=r*.77*sin(a), z=-1.24+2.42*h-.15*(1-h)*(1+cos(a))+.065*sin(PI*h)*sin(2*a)
      return [x,y,z]
    },j=>j%4===0?1:0,i=>i%5===0?2:0)
    const branch=(pts,w)=>{
      for(let k of [-1,1])line(m,pts.map(([x,z],i)=>[s*(x+w*k*(1-i/pts.length)),Math.max(-.59,-1.23*x),z]),3)
    }
    branch([[0,.77],[.18,.54],[.46,.30],[.58,.11],[.73,-.24],[.79,-.56],[.9,-.85]],.07)
    branch([[.445,.315],[.6,.65],[.60,.91]],.026)
    branch([[.592,.637],[.74,.724]],.019)
    branch([[.58,.11],[.88,.113],[.96,.29]],.03)
    branch([[.73,-.245],[1.03,-.33],[1.225,-.65]],.02)
    branch([[1.02,-.33],[1.212,-.29]],.02)
    branch([[.8,-.52],[.56,-.88]],.02)
   }
   return m
  }

  // Nanonastro di grafene. Al reticolo piano di esagoni si applicano una
  // flessione sinusoidale e una piccola torsione. Forma schematica, non
  // il calcolo di un modo normale o di una configurazione di equilibrio.
  function graphene(){
   const rows=19, columns=8, roll=.56, bend=.02, period=1.26, phase=-.15;
   const twist=.31, tilt=.75, depth=1.04, tiltphase=.25, sway=.05;
   const yaw=0, pitch=.08, stroke=2.1;
   const {sin,cos,PI,sqrt}=Math;
   const verts=[], faces=[], edges=[], atoms=new Map(), bonds=new Map();
   const length=(rows-.5)*sqrt(3);
   // Integrazione della tangente lungo la linea mediana.
   function point(i,j){
     const w=.5*(i-(columns-1)*1.5), s=sqrt(3)*.5*(j-(rows-.5)), t=s/length;
     const n=80;
     let h=0,z=0;
     for(let k=0;k<n;k++){
       const a=2*PI*t*(k+.5)/n*period+phase;
       const p=sway+depth*sin(a);
       h+=sin(p)*s/n;
       z+=cos(p)*s/n;
     }
     const f=2*PI*t*period+phase;
     const p=sway+depth*sin(f), b=twist*sin(f+tiltphase)+bend*t;
     let x=w*cos(b);
     h+=w*cos(p)*sin(b);
     z-=w*sin(p)*sin(b);
     const v=x*cos(tilt)-h*sin(tilt),y=x*sin(tilt)+h*cos(tilt);
     return [sin(roll)*z+cos(roll)*v,y,cos(roll)*z-sin(roll)*v];
   }
   function atom(i,j){
     const key=i+','+j;
     if(!atoms.has(key))atoms.set(key,verts.push(point(i,j))-1);
     return atoms.get(key);
   }
   const corners=[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]];
   for(let c=0;c<columns;c++)for(let r=0;r<rows;r++){
     const i=3*c, j=2*r+(c%2);
     const ring=corners.map(([di,dj])=>atom(i+di,j+dj));
     // I centri servono al buffer di profondità e non compaiono fra i legami.
     const center=verts.push(point(i,j))-1;
     for(let k=0;k<6;k++){
       const a=ring[k],b=ring[(k+1)%6],key=Math.min(a,b)+','+Math.max(a,b);
       faces.push([a,b,center]);
       if(!bonds.has(key))bonds.set(key,[a,b,3]);
       else bonds.get(key)[2]=2;
     }
   }
   edges.push(...bonds.values());
   return {verts,faces,edges,stroke,yaw,pitch};
  }
  return {schwarz:schwarzP, catenoide:catenoid, grafene:graphene, albero:tree,
    calcolatore:computer, rilievo:mountain, respiro:lungs};
}
