export function cresta(){
  const verts=[],faces=[],edges=[];
  const {sin,cos,exp,abs,pow,max}=Math;
  const N=84,M=24;
  // La riga centrale della maglia segue il filo della cresta.
  const teeth=[
    [0,.03],[4,.56],[7,.7],[10,1.63],[12,1.38],[15,1.75],[17,1.63],
    [22,3.3],[23,3.16],[25,3.52],[29,2.44],[31,2.68],[35,2.19],
    [39,3.07],[40,2.95],[44,4.24],[45,3.78],[48,4.27],
    [50,5.25],[51,5.06],[52,4.73],[54,4.08],[55,3.77],[58,3.44],
    [61,2.69],[63,2.94],[65,2.66],[69,1.93],[72,2.1],[76,1.51],[79,.51],[84,.07]
  ];
  const bell=(u)=>exp(-u*u);
  const surface=(i,j)=>{
    let k=1;while(teeth[k][0]<i)k++;
    const [a,A]=teeth[k-1], [b,B]=teeth[k];
    const x=(i-N*.5)*.136;
    const r=j/M,d=abs(r);
    const t=i/N;
    const top=A+(B-A)*(i-a)/(b-a)+.063*sin(12.34*i)*sin(.63*i);
    const ray=.84*sin(x*2.35)+.36*cos(x*5+.68)+.17*sin(x*11+1.23);
    const shoulder= .63*bell((x-1.10)/1.56)+.37*bell((x+2.55)/1.52);
    const slope=pow(1-d,1.68);
    const fold=sin((x-.3*d)*4+sin(x*2.6))*.47+sin(7*x+1.4*d)*.21+sin(14.7*x-.9*d)*.13;
    const noise=sin(9.8*x+7.13*r)*.09+cos(18.47*x-23.76*r)*.054+cos(16*x+44*r)*.043+sin(25.24*x-38.47*r)*.035;
    const base=pow(sin(Math.PI*t),.59);
    const X=x+d*(.54*sin(x*.93+1.1)+.52*(t-.5))+.041*sin(2.4*x+6*r);
    const Y=(.27*sin(1.34*x)+.17*sin(2.7*x+1.1)+.07*sin(5.3*x))*(1-d)
      +r*(2.45+base*1.27+.29*ray);
    const ridge=r<0 ? .43*bell((x+3.4)/.86)+.83*bell((x+.48)/.54)+.48*bell((x-2.37)/.54)
       : .62*bell((x+1.32)/.74)+.64*bell((x-1.61)/.86);
    const skirt=base*sin(Math.PI*d)*(.87+ridge+.6*shoulder+fold+.19*ray);
    const Z=max(0,top*slope+.85*skirt+noise*base*(1-d*.8)*1.48);
    return [X,Y,Z];
  };
  for(let j=-M;j<=M;j++)for(let i=0;i<=N;i++){
    const a=verts.push(surface(i,j))-1;
    if(i)edges.push([a-1,a,j===0?3:1]);
    if(j>-M)edges.push([a-N-1,a,[10,22,25,39,44,50,58,63,72].includes(i)?2:1]);
    if(i&&j>-M)faces.push([a-N-2,a-N-1,a,a-1]);
  }
  return {verts,faces,edges,yaw:-.31,pitch:.375,fade:.16};
}

export function arco(){
  const verts=[],faces=[],edges=[];
  const {sin,cos,abs,PI,pow,min}=Math;
  const tau=2*PI;
  // Profilo esterno, intradosso, scarto orizzontale e semispessore della volta.
  const contour=[
    [-3.84,0,    -1.68,0,      .23,1.31],
    [-3.65,.65,  -1.91,.54,    .12,1.05],
    [-3.44,1.3,  -2.0,1.01,    .02,.95],
    [-3.21,1.47, -1.87,1.38,  -.06,.91],
    [-3.12,2.1,  -1.73,1.84,  -.04,.89],
    [-2.7,2.58,  -1.53,2.09,   .09,.78],
    [-2.31,3.34, -1.26,2.36,   .21,.82],
    [-1.77,3.35, -1.07,2.43,   .29,.77],
    [-1.15,3.73, -.76,2.64,    .34,.79],
    [-.46,3.85,  -.33,2.72,    .44,.86],
    [.21,3.93,    .25,2.79,    .41,.82],
    [.73,4.36,    .67,2.78,    .28,.95],
    [1.32,4.25,  1.04,2.79,    .17,1.04],
    [1.83,4.71,  1.27,2.66,    .06,1.19],
    [2.41,4.65,  1.66,2.47,   -.08,1.11],
    [3.07,4.24,  1.91,2.19,   -.14,1.26],
    [3.27,3.46,  2.06,1.94,   -.17,1.29],
    [3.94,2.88,  2.07,1.61,   -.26,1.18],
    [3.92,2.23,  2.21,1.35,   -.33,1.24],
    [4.24,1.46,  2.19,1.02,   -.39,1.27],
    [4.17,.77,   2.09,.61,    -.48,1.19],
    [4.63,0,     1.84,0,      -.51,1.45]
  ];
  // Un anello di vertici per ogni sezione trasversale. Gli indici del bordo si chiudono modulo n.
  function body(n,m,point,outside,highlight){
    const offset=verts.length;
    const id=(i,j)=>offset+i*n+(j+n)%n;
    for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
      const p=point(i,j,tau*j/n);
      const a=verts.push(p)-1,b=id(i,j+1);
      edges.push([a,b,i===0||i===m?2:1]);
      if(i){
        const d=id(i-1,j),c=id(i-1,j+1);
        faces.push(outside?[d,a,b,c]:[d,c,b,a]);
        edges.push([a,d,highlight(j)]);
      }
    }
    for(const i of [0,m]){
      const mean=[0,0,0];
      for(let j=0;j<n;j++)for(let k=0;k<3;k++)mean[k]+=verts[id(i,j)][k]/n;
      const center=verts.push(mean)-1;
      for(let j=0;j<n;j++){
        const a=id(i,j),b=id(i,j+1);
        faces.push(outside===(i===0)?[center,a,b]:[center,b,a]);
      }
    }
  }
  const rings=(contour.length-1)*3;
  body(36,rings,(i,j,a)=>{
    const l=min(Math.floor(i/3),contour.length-2),t=i/3-l;
    const [X,Z,x,z,Y,w]=contour[l].map((p,k)=>p+(contour[l+1][k]-p)*t);
    const c=cos(a),s=sin(a),p=3.63;
    const w0=pow(pow(abs(c),p)+pow(abs(s),p),-1/p);
    const r=1+.057*cos(4*a+i*.092)+.041*sin(7*a-i*.251)+.013*sin(13*a+i*.47);
    const v=.5+.5*w0*c*r;
    const a0=x+(X-x)*v,h=z+(Z-z)*v;
    const k=sin(i*PI/rings);
    const y=Y+w*w0*s*r+.045*cos(3*a+1.06*i)+.021*sin(10*a+2.64*i);
    return [a0+.035*sin(6.32*h+1.55*y)+.018*sin(7.7*y+.41*i),
      y+.078*sin(5.42*h+2.12*y+.42*a0),
      h+k*(.079*sin(3.1*y+2.25*a0)+.036*sin(6*a-1.42*i))];
  },true,j=>j===0||j===18?3:j%6===0?2:1);
  // Cinque scogli laterali definiscono la scala dell’apertura.
  function stack(x,y,r,h,dx,dy,p){
    const m=Math.ceil(h*6)+3,n=18;
    body(n,m,(i,j,a)=>{
      const u=i/m,t=u<.8?u:.8+.2*sin((u-.8)*2.5*PI);
      const w=(1-.51*pow(u,.5)-.38*pow(u,7))*(1+.11*sin(3*a+p)+.08*cos(5*a+1.3*t)+.06*cos(2*a+p+.3*t)+.058*sin(10*u+3*a));
      return [x+dx*t+r*w*cos(a)+.045*sin(t*7+p),
        y+dy*t+.83*r*w*sin(a)+.055*cos(t*8-p),
        h*t*(1+(1-.72*pow(t,5))*(.069*sin(a*2+p)+.028*cos(5*a-2*u)))];
    },false,j=>j%6===0?2:1)
  }
  stack(-4.84,1.08,.68,2.02,.16,-.05,1);
  stack(-5.91,.16,.48,.73,.11,.08,4);
  stack(-3.25,-2.16,.83,.97,.16,.08,.2);
  stack(4.31,-2.93,.84,1.26,-.21,.23,2.2);
  stack(5.56,-1.77,.43,.51,-.08,.06,3);
  return {verts,faces,edges,yaw:-.31,pitch:.225,fade:.135};
}
