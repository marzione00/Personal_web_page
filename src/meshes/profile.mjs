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
  function trace(){
   const m=mesh(.66,.62,1.77)
   const fn=(x,y)=>.12*sin(2.4*x+1.5*y)+.07*cos(5.3*x-2*y)+.055*sin(7*x+y)+
   1.99*exp(-7.3*(x+.4*y-.1)**2-1.66*(y+.17)**2)+.55*exp(-10*(x+1.4)**2-.86*(y-1)**2)
   grid(m,100,64,(u,v)=>{
     const x=(u-.5)*4.5,y=(v-.5)*3.5
     return [x,y,fn(x,y)]
   },j=>j===28||j===0||j===64?3:j%4===0?2:0,i=>i%10===0?1:0)
   for(let j=0;j<=64;j+=4){
     const y=(j-32)*3.5/64
     for(let x of [-2.25,2.25])line(m,[[x,y,fn(x,y)],[x,y,-.55]],1)
   }
   for(let x of [-2.25,2.25])line(m,[[x,-1.75,-.55],[x,1.75,-.55]],1)
   for(let y of [-1.75,1.75])line(m,[[-2.25,y,-.55],[2.25,y,-.55]],1)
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
    tracce:trace, rilievo:mountain, respiro:lungs};
}
