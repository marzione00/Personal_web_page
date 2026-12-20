// Small, static meshes for the three links above the name. The same depth
// buffer as the basalt hides the back of the orbit and overlapping petals.
const {sin, cos, exp, PI} = Math;
const tau = 2*PI;
export const portraitSize = 144;

function scene(yaw, pitch) {
  return {verts:[], faces:[], edges:[], yaw, pitch, stroke:2.2};
}

// Sample the surface more finely than its visible grid. Zero skips a line.
function surface(mesh, nx, ny, point, horizontal, vertical) {
  const first = mesh.verts.length, stride = nx+1;
  for (let j=0; j<=ny; j++) {
    for (let i=0; i<=nx; i++) {
      const a = first+j*stride+i;
      mesh.verts.push(point(i/nx,j/ny));
      if (i<nx && j<ny) mesh.faces.push([a,a+1,a+stride+1,a+stride]);
      if (i<nx && horizontal(j)) mesh.edges.push([a,a+1,horizontal(j)]);
      if (j<ny && vertical(i)) mesh.edges.push([a,a+stride,vertical(i)]);
    }
  }
}

function orbita() {
  const m = scene(.2,.32);
  surface(m,64,32,(u,v)=>{
    const lat = (v-.5)*PI, a = u*tau;
    return [cos(a)*cos(lat),sin(a)*cos(lat),sin(lat)];
  }, j=>j%4===0 ? 2 : 0, i=>i%4===0 ? 2 : 0);
  const ring = a => [1.50*cos(a)*cos(.48),1.50*sin(a),1.50*cos(a)*sin(.48)];
  const start = m.verts.length;
  for (let i=0; i<128; i++) {
    m.verts.push(ring(tau*i/128));
    m.edges.push([start+i,start+(i+1)%128,3]);
  }
  const [x,y,z] = ring(-.58);
  surface(m,16,8,(u,v)=>{
    const r = .119*sin(PI*v);
    return [x+r*cos(tau*u),y+r*sin(tau*u),z+.119*cos(PI*v)];
  }, ()=>3, ()=>3);
  return m;
}

function gauss() {
  const m = scene(.68,.46);
  const grid = i=>i===0 || i===40 ? 3 : i%4===0 ? 2 : 0;
  surface(m,40,40,(u,v)=>{
    const x = 2*u-1, y = 2*v-1;
    return [x,y,1.64*exp(-3.9*(x*x+y*y))];
  },grid,grid);
  return m;
}

function loto() {
  const m = scene(0,.12);
  // Three rings of petals. At each end of a petal its two rims meet in a point.
  function petals(count, radius, height, breadth, offset) {
    for (let i=0; i<count; i++) {
      const a = tau*(i+offset)/count-PI/2;
      surface(m,12,24,(u,t)=>{
        const w = 2*u-1, bow = sin(PI*t);
        const x = radius*t+.21*bow*(1-w*w), y = breadth*w*bow;
        const z = height*t+.17*bow*w*w;
        return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
      }, j=>j%6===0 ? 1 : 0, k=>k===0 || k===12 ? 3 : k===6 ? 2 : 0);
    }
  }
  petals(7,1.35,.56,.5,0);
  petals(6,1.21,1.33,.45,.5);
  petals(4,.5,1.96,.5,0);
  return m;
}

export const identities = [
  {id:'orbita', chapter:'fisica-geometria', create:orbita},
  {id:'gauss', chapter:'statistica', create:gauss},
  {id:'loto', chapter:'geometria-vissuta', create:loto}
];
