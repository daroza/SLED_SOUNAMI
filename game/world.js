import * as T from './vendor/three.module.js';
import * as course from './course.mjs?v=302';
const TAU=Math.PI*2;
export function createWorld(canvas, { highDetail = false } = {}){
// Read the active level's live course data now (the level is chosen before the world is built).
const {height,center}=course;
const LENGTH=course.LENGTH??2250;
const ramps=course.ramps??[],coins=course.coins??[];
const rooftops=course.rooftops??[];
const rings=course.rings??[];
const LEVEL=course.LEVEL??{id:1,theme:'village',summit:1240,features:{stream:true,village:true}};
const glacier=LEVEL.theme==='glacier';
const hasStream=(LEVEL.features?.stream??true)&&(course.STREAM_END??-1)>(course.STREAM_START??-1)&&(course.STREAM_START??-1)>=0;
const hasVillage=LEVEL.features?.village??!glacier;
const tunnels=(course.tunnels??[]).filter(t=>t&&Number.isFinite(t.start)&&Number.isFinite(t.end)&&t.end>t.start);
const hazards=course.hazards??course.fishingHoles??[];
const presents=course.presents??[];
const sections=course.sections??[];
const giftBumps=course.giftBumps??Array.from({length:Math.max(0,Math.ceil((LENGTH-560)/210))},(_,i)=>({id:'g'+(560+i*210),z:560+i*210,x:Math.sin(560+i*210)*8}));
const fallProgress=course.fallProgress??((hazard,z)=>Math.max(0,Math.min(1,1-(hazard.z-z-5)/57)));
const tunnelAt=z=>{for(const t of tunnels)if(z>=t.start&&z<t.end)return t;return null};
// A second random stream keeps the original level 1 scenery layout unchanged.
let rng2=9137;function random2(){rng2=(rng2*1664525+1013904223)>>>0;return rng2/4294967296}
const viewDistance = highDetail ? 780 : 520;
const shadowSize = highDetail ? 2048 : 1024;
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,highDetail?2:1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.setClearColor(0xa9d6ed);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
const scene=new T.Scene();scene.fog=new T.FogExp2(0xb1d4e4,highDetail?.0019:.00265);const camera=new T.PerspectiveCamera(62,1,.1,2200);const hemi=new T.HemisphereLight(0xe3f5ff,0x6891b4,1.65);scene.add(hemi);const sun=new T.DirectionalLight(0xffe3b7,2.65);sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(sun.shadow.camera,{left:-42,right:42,top:60,bottom:-60,near:1,far:180});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.001;scene.add(sun,sun.target);
const scenery=[];const mats={};function mat(color,extra={}){let key=color+JSON.stringify(extra);return mats[key]??=new T.MeshStandardMaterial({color,roughness:.8,...extra})}
const geo={sphere:new T.SphereGeometry(1,highDetail?24:16,highDetail?16:12),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(1,1,8),cylinder:new T.CylinderGeometry(1,1,1,12),coin:new T.CylinderGeometry(.48,.48,.12,16),torus:new T.TorusGeometry(1,.22,10,32)};
function mesh(type,color,parent,x=0,y=0,z=0,sx=1,sy=1,sz=1,extra={}){let m=new T.Mesh(geo[type],mat(color,extra));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function group(x,z){let o=new T.Group();o.position.set(center(z)+x,height(z),z);scene.add(o);scenery.push({o,z});return o}
// A camera-centered sky stays visible behind the fogged ridges.
const sky=new T.Mesh(new T.SphereGeometry(1800,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{
    zenith:{value:new T.Color('#5b9bc9')},
    horizon:{value:new T.Color('#c1e2e9')},
    dawn:{value:new T.Color('#ffe2c9')}
  },
  vertexShader:`
    varying vec3 direction;
    void main() {
      direction=normalize(position);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }`,
  fragmentShader:`
    varying vec3 direction;
    uniform vec3 zenith;
    uniform vec3 horizon;
    uniform vec3 dawn;
    void main() {
      vec3 d=normalize(direction);
      float elevation=smoothstep(-.06,.63,d.y);
      float glow=pow(max(0.0,dot(d,normalize(vec3(-.5,.11,.77)))),10.0);
      vec3 color=mix(horizon,zenith,elevation);
      color=mix(color,dawn,glow*(1.0-elevation)*.65);
      gl_FragColor=vec4(color,1.0);
      #include <colorspace_fragment>
    }`
}));
sky.frustumCulled=false;
scene.add(sky);
function slopeSurface(x,z){
  const edge=Math.max(0,Math.abs(x)-13);
  const shoulder=Math.pow(edge,.8)*.33+Math.sin(z*.025+x*.1)*Math.min(5,edge*.12);
  return height(Math.max(0,z))+shoulder;
}
// One continuous sculpted mountain: safe piste, snow banks, craggy shoulders and a valley below.
const verts=[],colors=[],idx=[],rows=highDetail?720:490,cols=highDetail?60:36;let snow=new T.Color(),c1=new T.Color(glacier?'#dbecf7':'#e1eef5'),c2=new T.Color(glacier?'#4f88b4':'#7198b1');
for(let j=0;j<=rows;j++){let z=-35+j*(LENGTH+300)/rows;for(let i=0;i<=cols;i++){let x=-170+i*340/cols,edge=Math.max(0,Math.abs(x)-13);let y=slopeSurface(x,z);verts.push(center(z)+x,y,z);snow.copy(c1).lerp(c2,Math.min(.5,edge/300+Math.max(0,Math.sin(z*.13+x))*.08));colors.push(snow.r,snow.g,snow.b);if(j<rows&&i<cols){let a=j*(cols+1)+i;idx.push(a,a+cols+1,a+1,a+1,a+cols+1,a+cols+2)}}}
const terrainGeo=new T.BufferGeometry();terrainGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));terrainGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrainGeo.setIndex(idx);terrainGeo.computeVertexNormals();const mountain=new T.Mesh(terrainGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));mountain.receiveShadow=true;scene.add(mountain);
// Smooth center piste matches physics exactly; neighbouring mesh supplies distant mountain shoulders.
const pv=[],pi=[];for(let j=0;j<=LENGTH/5+10;j++){let z=-20+j*5;for(const x of[-12,12])pv.push(center(z)+x,height(Math.max(0,z))+.07,z);if(j<LENGTH/5+10){let a=j*2;pi.push(a,a+2,a+1,a+1,a+2,a+3)}}const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pv,3));pg.setIndex(pi);pg.computeVertexNormals();let piste=new T.Mesh(pg,mat('#f4fbff',{side:T.DoubleSide}));piste.receiveShadow=true;scene.add(piste);
if (highDetail) {
  // A repeating height field catches the low side light on the groomed snow.
  const size = 128, pixels = new Uint8Array(size * size * 4);
  let grainSeed = 7321;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      grainSeed = (Math.imul(grainSeed,1664525) + 1013904223) >>> 0;
      const ripple = Math.cos(TAU*(x/16 + .08*Math.sin(y*TAU/size)));
      const grain = grainSeed/4294967296;
      const value = Math.round(158+34*ripple+24*grain);
      const i = (y*size+x)*4;
      pixels.set([value,value,value,255],i);
    }
  }
  const groom = new T.DataTexture(pixels,size,size);
  groom.wrapS = groom.wrapT = T.RepeatWrapping;
  groom.magFilter = T.LinearFilter;
  groom.minFilter = T.LinearMipmapLinearFilter;
  groom.generateMipmaps = true;
  groom.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
  groom.needsUpdate = true;
  const uv=[];
  for(let i=0;i<pv.length;i+=3) uv.push((pv[i]-center(pv[i+2]))/5,pv[i+2]/5);
  pg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  piste.material = piste.material.clone();
  piste.material.bumpMap = groom;
  piste.material.bumpScale = .10;
  piste.material.roughness = .75;
}
let rng=734;function random(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
function tree(x,z,scale=1,festive=false){let root=group(x,z);root.position.y=slopeSurface(x,z)-.35;root.scale.setScalar(scale);mesh('cylinder','#765f53',root,0,1.2,0,.22,2.4,.22);for(let k=0;k<3;k++){mesh('cone',k%2?'#24655e':'#1c514c',root,0,2+k*1.35,0,2.2-k*.42,3.7-k*.3,2.2-k*.42);mesh('cone','#edf8ff',root,0,2.8+k*1.35,0,1.75-k*.35,2.5,1.75-k*.35)}if(festive){for(let k=0;k<9;k++){let a=k*2.4;mesh('sphere',k%2?'#e85a52':'#ffc762',root,Math.sin(a)*1.4,1.8+k*.38,Math.cos(a)*1.4,.16,.16,.16,{emissive:k%2?'#7f2211':'#705012',emissiveIntensity:.5})}mesh('sphere','#ffdc68',root,0,6.5,0,.35,.35,.35,{emissive:'#ffb700',emissiveIntensity:.6})}return root}
function cabin(x,z){let root=group(x,z);root.position.y=slopeSurface(x,z)-.7;mesh('box','#a45f4b',root,0,2,0,7,4,6);mesh('box','#6b493d',root,0,1.6,-3.05,1.5,3.2,.1);for(const side of[-1,1]){let roof=mesh('box','#edf8ff',root,side*1.9,4.6,0,4.7,.4,7.5);roof.rotation.z=-side*.43;mesh('box','#ffd69b',root,side*2.25,2.2,-3.09,1.25,1.4,.12,{emissive:'#ffba52',emissiveIntensity:.8})}mesh('box','#826b63',root,2.3,5.2,1,1,2,1);mesh('box','#fff',root,2.3,6.3,1,1.3,.25,1.3);for(let k=0;k<9;k++)mesh('sphere',k%2?'#ffca73':'#ed6d59',root,-3.3+k*.82,4,-3.4,.10,.10,.1,{emissive:'#eebc57',emissiveIntensity:1});}
if(!glacier){for(let z=20;z<LENGTH+120;z+=18){for(const side of[-1,1]){if(z<80&&random()<.45)continue;tree(side*(17+random()*45),z,(.75+random()*.7),z>1400&&random()<.2);if(z>1450&&z<1960&&random()<.4)cabin(side*(24+random()*22),z+7)}}}
else{for(let z=20;z<LENGTH+120;z+=22){const open=z<330||z>LENGTH-300;for(const side of[-1,1]){if(!open&&random2()<.8)continue;tree(side*(30+random2()*45),z,(.6+random2()*.6),z>LENGTH-200&&random2()<.3)}}}
// Profile each ridge with a matching snow line, avoiding detached snow caps.
function peak(x,z,width,depth,tall,color){
  const positions=[],shades=[],base=[],line=[];
  const cliff=new T.Color(color),snowcap=new T.Color('#d4e7ef');
  for(let i=0;i<8;i++){
    const angle=TAU*i/8;
    const reach=.79+random()*.26;
    base.push([Math.cos(angle)*width*reach,0,Math.sin(angle)*depth*reach]);
    const snowLine=.57+random()*.15;
    line.push([base[i][0]*(1-snowLine)-width*.12*snowLine,tall*snowLine,base[i][2]*(1-snowLine)]);
  }
  const tip=[-width*.12,tall,0],shade=new T.Color();
  for(let i=0;i<8;i++){
    const next=(i+1)%8,brightness=.89+Math.sin((i+1)*TAU/8)*.12;
    positions.push(...base[i],...line[i],...line[next],...base[i],...line[next],...base[next],...line[i],...tip,...line[next]);
    shade.copy(cliff).multiplyScalar(brightness);
    for(let j=0;j<6;j++)shades.push(shade.r,shade.g,shade.b);
    shade.copy(snowcap).multiplyScalar(brightness*.93+.09);
    for(let j=0;j<3;j++)shades.push(shade.r,shade.g,shade.b);
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  const rock=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  rock.position.set(x,height(z)-145,z);
  scene.add(rock);
}
for(let i=0;i<13;i++){
  const side=i%2?-1:1;
  peak(side*(204+random()*220),255+i*186,130+random()*85,135+random()*90,
    221+random()*123,glacier?(i%3?'#7fa9c9':'#6a9cc4'):(i%3?'#8aaabd':'#7598b0'));
}
for(let i=0;i<6;i++){
  const side=i%2?-1:1;
  peak(side*(385+random()*200),480+i*360,210+random()*100,290+random()*120,
    295+random()*120,glacier?'#9cc3dc':'#a2becd');
}
for(let z=20;z<LENGTH;z+=34){if(tunnels.some(t=>z>t.start-3&&z<t.end+3))continue;for(const side of[-1,1]){let root=group(side*12.8,z);mesh('cylinder','#f5fafc',root,0,.9,0,.06,1.8,.06);mesh('box',side<0?'#ef765f':'#4a9eac',root,0,1.65,0,.3,.28,.08)}}
// Paint every ice feature in course coordinates so it matches the contact tests.
const {STREAM_START,STREAM_END,STREAM_HALF_WIDTH,streamCenter,iceStrips,fishingHoles}=course;
const iceSurface=mat('#ffffff',{vertexColors:true,roughness:.25,metalness:.15,side:T.DoubleSide});
const frostSurface=mat('#ffffff',{vertexColors:true,roughness:.77,side:T.DoubleSide});
const darkWater=mat('#ffffff',{vertexColors:true,roughness:.13,metalness:.3,side:T.DoubleSide});
function icePatch(faces,material){
  const vertices=[],colors=[];
  for(const face of faces){
    for(const [x,z,lift,color] of face){
      vertices.push(center(z)+x,height(z)+lift,z);
      colors.push(color.r,color.g,color.b);
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shape.computeVertexNormals();
  const patch=new T.Mesh(shape,material);
  patch.receiveShadow=true;
  scene.add(patch);
  return patch;
}
function iceQuad(faces,a,b,c,d){
  faces.push([a,d,b],[b,d,c]);
}
function iceStreak(faces,x1,z1,x2,z2,width,lift,color){
  const length=Math.hypot(x2-x1,z2-z1);
  const nx=(z2-z1)/length*width*.5,nz=(x1-x2)/length*width*.5;
  iceQuad(faces,[x1-nx,z1-nz,lift,color],[x1+nx,z1+nz,lift,color],
    [x2+nx,z2+nz,lift,color],[x2-nx,z2-nz,lift,color]);
}
if(hasStream){
  const facets=[],cracks=[];
  const lagoon=new T.Color('#1978a3'),teal=new T.Color('#52c8d5'),frost=new T.Color('#d9edf7');
  const fault=new T.Color('#76bcd5'),fissure=new T.Color('#afdce9');
  const across=[-1,-.92,-.69,-.38,-.05,.26,.61,.9,1];
  const rowCount=Math.ceil((STREAM_END-STREAM_START)/5);
  const rows=[];
  for(let i=0;i<=rowCount;i++){
    const z=STREAM_START+i/rowCount*(STREAM_END-STREAM_START);
    rows.push(across.map((offset,column)=>{
      const bank=column===0||column===across.length-1;
      const drift=bank?0:Math.sin(z*.24+column*4.7)*.19;
      const pigment=lagoon.clone().lerp(teal,.21+.29*Math.sin(z*.09+column*1.8)+random()*.27);
      pigment.lerp(frost,bank?.94:Math.abs(offset)>.85?.56:.045);
      if(i===0||i===rowCount)pigment.lerp(frost,.5);
      return [streamCenter(z)+offset*STREAM_HALF_WIDTH+drift,z,bank?.106:.127,pigment];
    }));
  }
  for(let i=0;i<rowCount;i++){
    for(let column=0;column<across.length-1;column++){
      const a=rows[i][column],b=rows[i][column+1],c=rows[i+1][column+1],d=rows[i+1][column];
      iceQuad(facets,a,b,c,d);
    }
  }
  for(let z=STREAM_START+7;z<STREAM_END-11;z+=4.8){
    const base=streamCenter(z)+(random()-.5)*STREAM_HALF_WIDTH*1.58;
    const bend=base+(random()-.5)*1.48;
    const reach=1+random()*3.6;
    iceStreak(cracks,base,z,bend,z+reach,.06,.145,fissure);
    iceStreak(cracks,bend,z+reach,bend+(random()-.5)*1.7,z+reach+2.1,.044,.145,fault);
    if(random()>.42)iceStreak(cracks,bend,z+reach,base+.82,z+reach+.68,.043,.145,fault);
  }
  for(const side of [-1,1]){
    for(let z=STREAM_START+2;z<STREAM_END-5;z+=4){
      const x=streamCenter(z)+side*(STREAM_HALF_WIDTH-.18);
      iceStreak(cracks,x,z,x-side*.63,z+1.5+random()*1.9,.17,.146,frost);
    }
  }
  icePatch(facets,iceSurface);
  icePatch(cracks,frostSurface);
}
const pads=(iceStrips??[]).map(strip=>{
  const cooling=new T.Color('#209da6'),powered=new T.Color('#b6ffec'),metal=new T.Color('#275778');
  const shine=new T.MeshStandardMaterial({vertexColors:true,color:'#fff',side:T.DoubleSide,
    roughness:.35,emissive:'#42ffd3',emissiveIntensity:.7});
  const halfX=strip.width/2,halfZ=strip.length/2;
  const [left,right]=[strip.x-halfX,strip.x+halfX];
  const [entry,exit]=[strip.z-halfZ,strip.z+halfZ];
  const base=[],bolts=[];
  const outside=[[left,entry],[right,entry],[right,exit],[left,exit]];
  const inside=[[left+.15,entry+.19],[right-.15,entry+.19],[right-.15,exit-.19],[left+.15,exit-.19]];
  for(let i=0;i<4;i++){
    const next=(i+1)%4;
    iceQuad(base,[...outside[i],.171,metal],[...outside[next],.171,metal],
      [...inside[next],.171,metal],[...inside[i],.171,metal]);
  }
  iceQuad(base,...inside.map(point=>[...point,.171,cooling]));
  for(let j=0;j<3;j++){
    const z=entry+strip.length*(.15+j*.28),tip=z+strip.length*.24;
    const edge=halfX*.69,bar=strip.length*.079;
    // The central tip is the furthest point downhill (+Z).
    iceQuad(bolts,[strip.x-edge,z,.224,powered],[strip.x,z+(tip-z)-bar,.224,powered],
      [strip.x,tip,.224,powered],[strip.x-edge,z+bar,.224,powered]);
    iceQuad(bolts,[strip.x,z+(tip-z)-bar,.224,powered],[strip.x+edge,z,.224,powered],
      [strip.x+edge,z+bar,.224,powered],[strip.x,tip,.224,powered]);
  }
  const baseMesh=icePatch(base,frostSurface),boltsMesh=icePatch(bolts,shine);
  return {strip,baseMesh,boltsMesh,shine};
});
const waterNight=new T.Color('#092739'),waterBlue=new T.Color('#164a5e');
const cutBlue=new T.Color('#59a9bd'),cutWhite=new T.Color('#e2f5f9'),cutSnow=new T.Color('#c1e5ee');
const openHoles=(fishingHoles??[]).filter(hole=>hole&&(hole.kind??'hole')==='hole'&&Number.isFinite(hole.z)&&course.streamCenter).map(hole=>{
  const water=[],rim=[],ripples=[];
  const slices=22;
  function iceEdge(i,ratio,lift,color){
    const angle=i*TAU/slices;
    const noise=ratio>1?.035*Math.cos(i*4.4):0;
    const radius=hole.radius*(ratio+noise);
    return [hole.x+Math.cos(angle)*radius,hole.z+Math.sin(angle)*radius,lift,color];
  }
  for(let i=0;i<slices;i++){
    water.push([[hole.x,hole.z,.171,waterNight],iceEdge(i+1,1.015,.171,waterBlue),iceEdge(i,1.015,.171,waterBlue)]);
    iceQuad(rim,iceEdge(i,.99,.172,cutBlue),iceEdge(i+1,.99,.172,cutBlue),
      iceEdge(i+1,1.11,.25,cutWhite),iceEdge(i,1.11,.25,cutWhite));
    iceQuad(rim,iceEdge(i,1.11,.25,cutWhite),iceEdge(i+1,1.11,.25,cutWhite),
      iceEdge(i+1,1.35,.144,cutSnow),iceEdge(i,1.35,.144,cutSnow));
  }
  const reflection=new T.Color('#5c96a6');
  for(let i=0;i<4;i++){
    const x=hole.x-hole.radius*.65+i*hole.radius*.14;
    iceStreak(ripples,x,hole.z+.24+i*.24,x+hole.radius*(.72-i*.1),hole.z+.27+i*.24,.035,.18,reflection);
  }
  const patches=[icePatch(water,darkWater),icePatch(rim,frostSurface),icePatch(ripples,frostSurface)];
  const root=group(hole.x,hole.z);
  const side=hole.x>=streamCenter(hole.z)?1:-1;
  const anchor=side*(hole.radius+.47);
  mesh('cylinder','#8392ae',root,anchor,.99,.22,.047,1.86,.047);
  mesh('box','#f98163',root,anchor+side*.35,1.8,.22,.73,.39,.08,{emissive:'#a62b14',emissiveIntensity:.41});
  mesh('box','#ffe6b0',root,anchor+side*.32,1.8,.169,.1,.36,.028);
  const rod=mesh('cylinder','#65445a',root,side*hole.radius*.79,.65,.35,.030,1.3,.030);
  rod.rotation.z=side*.92;
  mesh('cylinder','#c9e5e6',root,side*hole.radius*.49,.57,.35,.013,.79,.013);
  mesh('sphere','#f85d52',root,side*hole.radius*.49,.24,.35,.10,.11,.10,{emissive:'#ad4025',emissiveIntensity:.42});
  return {hole,patches};
});
// A frozen lake and small crevasses sit beyond the marked run.
if(hasStream)for(let z=573;z<858;z+=81){
  const root=group(51,z);
  const lake=mesh('cylinder','#76bbc9',root,0,slopeSurface(51,z)-height(z)+1,0,20,.3,28,{roughness:.25});
  lake.rotation.x=-Math.atan2(height(z+50)-height(z),50);
  for(let i=0;i<5;i++)mesh('sphere','#deeff6',root,-17+i*8,lake.position.y+.3,8+Math.cos(i*2)*12,3,.5,3.5);
}
// Start arch and broad summit platform visibly sit above the valley.
let platform=group(0,-3);let deck=mesh('box','#b8dbe8',platform,0,-.35,0,24,.65,10);deck.rotation.x=14*Math.PI/180;for(const x of[-11,11]){mesh('cylinder','#344d62',platform,x,3.5,0,.13,7,.13);mesh('box','#df5b6c',platform,x,6.3,1.2,.1,1.2,2.6);}
// Visible coins share instanced meshes. Homing positions come directly from simulation.
const coinDisk=new T.InstancedMesh(geo.coin,mat('#ffc044',{metalness:.45,roughness:.33,emissive:'#a45b08',emissiveIntensity:.25}),coins.length);
const coinRim=new T.InstancedMesh(new T.TorusGeometry(.388,.036,6,18),mat('#ffe89d',{metalness:.25,emissive:'#c27914',emissiveIntensity:.35}),coins.length);
const coinCenter=new T.InstancedMesh(geo.box,mat('#fff4bf',{emissive:'#c58725',emissiveIntensity:.55}),coins.length);
const coinMeshParts=[coinDisk,coinRim,coinCenter];
for(const part of coinMeshParts){
  part.count=0;
  part.frustumCulled=false;
  part.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(part);
}
const coinTransform=new T.Object3D(),coinDiskTransform=new T.Object3D(),coinCenterTransform=new T.Object3D();
coinDiskTransform.rotation.x=Math.PI/2;
coinCenterTransform.rotation.z=Math.PI/4;
coinCenterTransform.scale.set(.29,.29,.165);
for(const object of [coinDiskTransform,coinCenterTransform])object.updateMatrix();
const coinMatrix=new T.Matrix4();
for(const ramp of ramps){
  const root=group(ramp.x,ramp.z-8),w=ramp.width;
  const lip=height(ramp.z)-height(ramp.z-8)+2;
  const shift=center(ramp.z)-center(ramp.z-8);
  const positions=[-w/2,0,0,w/2,0,0,shift-w/2,lip,8,shift+w/2,lip,8,
    shift-w/2,lip-2,8,shift+w/2,lip-2,8];
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setIndex([0,2,1,1,2,3,0,4,2,1,3,5,2,4,5,2,5,3]);
  shape.computeVertexNormals();
  const rampMesh=new T.Mesh(shape,glacier?mat(ramp.route?'#5fd2f0':'#7cc7e6',{side:T.DoubleSide,roughness:.25,metalness:.1,emissive:ramp.route?'#1585b0':'#1b5f86',emissiveIntensity:.35}):mat(ramp.route?'#527cbd':'#43a9c3',{side:T.DoubleSide}));
  root.add(rampMesh);
  rampMesh.castShadow=true;
  rampMesh.receiveShadow=true;
  for(let i=0;i<3;i++){
    const z=2.2+i*2.1;
    const strip=mesh('box',ramp.route?'#ffdc77':'#f9f5ce',root,z/8*shift,z/8*lip+.07,z,w*.78,.07,.24);
    strip.rotation.x=-Math.atan2(lip,8);
  }
  for(const side of [-1,1]){
    mesh('cylinder','#cfecf4',root,shift+side*(w/2+.25),lip+.62,8,.07,1.38,.07);
    mesh('sphere',ramp.route?'#ffdb74':'#84ebe5',root,shift+side*(w/2+.25),lip+1.39,8,.23,.23,.23,
      {emissive:ramp.route?'#b36605':'#35998e',emissiveIntensity:.6});
  }
}
// The ribbon runs across real terraces. The snow surface sits at collision elevation.
function flatRoof(roof){
  const mid=(roof.start+roof.end)/2;
  const root=group(roof.x,mid);
  const worldY=roof.worldY??(height(roof.start)+roof.height);
  const localY=worldY-root.position.y;
  const length=roof.end-roof.start;
  const vertices=[],indices=[];
  const steps=Math.ceil(length/5);
  for(let i=0;i<=steps;i++){
    const z=roof.start+i/steps*length;
    const offset=center(z)-center(mid);
    vertices.push(offset-roof.width/2,localY,z-mid,offset+roof.width/2,localY,z-mid);
    if(i<steps){
      const j=i*2;
      indices.push(j,j+2,j+1,j+1,j+2,j+3);
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  const snowDeck=new T.Mesh(shape,mat('#dbeefa'));
  root.add(snowDeck);
  snowDeck.receiveShadow=true;
  for(let i=0;i<steps;i++){
    const z=roof.start+(i+.5)/steps*length;
    const lx=center(z)-center(mid);
    const base=height(z)-root.position.y-1.5;
    const rise=localY-base;
    mesh('box',roof.x<0?'#92606a':'#456f80',root,lx,base+rise*.5,z-mid,roof.width-.14,rise-.04,length/steps+.025);
    for(const side of [-1,1]){
      const eave=lx+side*(roof.width/2-.09);
      mesh('box','#9ccce8',root,eave,localY-.16,z-mid,.16,.32,length/steps+.03);
      mesh('box','#4b4358',root,eave-side*.04,localY-1.28,z-mid,.08,.85,1.62);
      mesh('box','#ffc977',root,eave,localY-1.31,z-mid,.10,.60,1.28,{emissive:'#b56316',emissiveIntensity:.8});
      mesh('sphere','#ffdc8c',root,eave,localY+.13,z-mid,.15,.13,.14,{emissive:'#ff9c10',emissiveIntensity:.7});
    }
  }
  for(const z of [roof.start,roof.end]){
    const lx=center(z)-center(mid);
    mesh('box','#c38e63',root,lx,localY-.28,z-mid,roof.width,.18,.11);
    mesh('box','#f8d27d',root,lx,localY+.025,z-mid,roof.width*.83,.05,.24);
  }
}
if(glacier)rooftops.forEach(crystalShelf);else rooftops.forEach(flatRoof);
const trickRings=rings.map(route=>{
  const root=new T.Group();
  root.position.set(center(route.z)+route.x,height(route.z)+route.y,route.z);
  scene.add(root);
  const rim=new T.Mesh(new T.TorusGeometry(route.radius+.14,.14,10,38),
    mat('#ffe28c',{metalness:.4,roughness:.31,emissive:'#fab13d',emissiveIntensity:.85}));
  root.add(rim);
  const lights=new T.Group();
  root.add(lights);
  for(let i=0;i<6;i++){
    const angle=i*TAU/6;
    mesh('sphere','#fff0ab',lights,Math.cos(angle)*(route.radius+.15),Math.sin(angle)*(route.radius+.15),-.08,.16,.16,.16,
      {emissive:'#ffad3c',emissiveIntensity:1.25}).castShadow=false;
  }
  return{root,lights,route};
});
// Soft gifts match the simulation obstacles exactly, so every bump is visible.
for(const gift of giftBumps){if(!gift||!Number.isFinite(gift.z))continue;const z=gift.z;let root=group(gift.x??0,z);mesh('box','#d45566',root,0,.65,0,1.4,1.3,1.4);mesh('box','#ffdc8e',root,0,.66,0,.2,1.34,1.44);mesh('box','#ffdc8e',root,0,.66,0,1.44,1.34,.2);let bow=mesh('torus','#ffdc8e',root,0,1.45,0,.3,.3,.3);bow.rotation.y=.5;}
// Small optional ski huts flank the jump line; all landing lanes remain clear.
if(hasVillage)for(let z=1100;z<1450;z+=135)cabin(-23,z);
function sign(x,z,text){let root=group(x,z);mesh('cylinder','#695b51',root,0,2,0,.12,4,.12);let cv=document.createElement('canvas');cv.width=512;cv.height=160;let ct=cv.getContext('2d');ct.fillStyle='#174d58';ct.fillRect(0,0,512,160);ct.strokeStyle='#e5b769';ct.lineWidth=10;ct.strokeRect(5,5,502,150);ct.fillStyle='#fff5df';ct.textAlign='center';ct.font='bold 43px Arial';ct.fillText(text,256,94);let tex=new T.CanvasTexture(cv);let panel=new T.Mesh(new T.PlaneGeometry(6,1.9),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));panel.position.y=4;panel.rotation.y=Math.PI;root.userData.keep=true;root.add(panel);return root}
if(!glacier){
sign(-9,12,'SUMMIT · 1,240 m');
sign(9,445,'FROZEN STREAM');
sign(-9,960,'JUMP VALLEY');
sign(9,1445,'CHRISTMAS VILLAGE');
}else{
  // Section boards come straight from the course; boards that would sit in a bore move to its portal.
  sign(-9,12,(sections[0]?.name??'START')+' · '+Math.round(LEVEL.summit??height(0)).toLocaleString('en-US')+' m');
  let prev=0;
  sections.forEach((part,i)=>{
    const z=prev+6;prev=part.end;
    if(i===0||z>=LENGTH-20)return;
    if(tunnels.some(t=>z>t.start-14&&z<t.end+4))return;
    sign(i%2?9:-9,z,part.name);
  });
}
if(hasVillage)for(const [x,z]of[[-28,1448],[29,1474],[24,1523],[-23,1560],[26,1620],[-23,1679],[-26,1743],[30,1750],[24,1785],[28,1833],[-35,1882]])cabin(x,z);
// A clock tower marks the village entrance and a lantern arch marks the last bend.
if(hasVillage){
const tower=group(23,1423);
tower.position.y=slopeSurface(23,1423)-1;
mesh('box','#7e6a83',tower,0,7.5,0,5.6,15,5.5);
mesh('box','#e9edf4',tower,0,14.8,0,6.3,.5,6.3);
mesh('cone','#629caf',tower,0,17.7,0,4.1,6,4.1).rotation.y=Math.PI/8;
const clockFace=mesh('cylinder','#ffdc9c',tower,0,12,-2.85,1.55,.15,1.55,{emissive:'#d68d3b',emissiveIntensity:.55});
clockFace.rotation.x=Math.PI/2;
mesh('box','#603b4b',tower,.29,12.2,-2.95,.74,.10,.06).rotation.z=.63;
mesh('box','#603b4b',tower,0,12.39,-2.96,.10,.89,.06);
const arch=group(0,1986);
for(const side of [-1,1]){
  mesh('box','#9c7180',arch,side*12.6,4.2,0,1.3,8.4,1.5);
  mesh('box','#e0eff5',arch,side*12.6,8.2,0,1.7,.6,1.8);
}
for(let i=0;i<19;i++){
  const x=(i-9)*1.4,y=8.1+Math.cos(x/15)*3.1;
  mesh('box','#8493a8',arch,x,y,0,1.46,.43,.65).rotation.z=-.21*Math.sin(x/15);
  mesh('sphere','#ffd487',arch,x,y-.46,0,.19,.23,.19,{emissive:'#ffaa32',emissiveIntensity:.9});
}
}
let finish=group(0,LENGTH);if(glacier){iceFinish(finish)}else{for(const x of[-11,11]){mesh('cylinder','#f9f6ee',finish,x,5,0,.23,10,.23);for(let k=0;k<9;k++)mesh('cylinder','#dd655c',finish,x,.7+k,0,.24,.35,.24)}mesh('box','#b94545',finish,0,9.2,0,22,2,.5);}sign(0,LENGTH-1,'FINISH');if(!glacier){tree(-20,LENGTH,2,true);tree(20,LENGTH,2,true);}
// Batch static props by distance and material. Major landmarks and signs stay independent.
const batches=new Map();
const sharedGeometry=new Set(Object.values(geo));
for(const {o,z} of scenery){
  if(o.userData.keep)continue;
  o.updateMatrixWorld(true);
  const bucket=Math.floor(z/125);
  for(const child of [...o.children]){
    if(!child.isMesh||!sharedGeometry.has(child.geometry))continue;
    const casts=child.castShadow;
    const key=[bucket,child.geometry.id,child.material.id,casts].join(':');
    if(!batches.has(key))batches.set(key,{bucket,geometry:child.geometry,material:child.material,casts,matrices:[]});
    batches.get(key).matrices.push(child.matrixWorld.clone());
    o.remove(child);
  }
}
const staticBatches=[];
for(const batch of batches.values()){
  const objects=new T.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
  batch.matrices.forEach((matrix,i)=>objects.setMatrixAt(i,matrix));
  objects.computeBoundingSphere();
  objects.receiveShadow=true;
  objects.castShadow=batch.casts;
  staticBatches.push({objects,z:batch.bucket*125,casts:batch.casts});
  scene.add(objects);
}
// The chase camera stays behind Pip. Local -Z is the nose of the sled.
const rider = new T.Group(), tilt = new T.Group();
rider.name = 'Pip';
tilt.name = 'Pip sled';
scene.add(rider);
rider.add(tilt);
const pipBody=new T.Group();
pipBody.name='Pip body';
tilt.add(pipBody);
const frontGrip=new T.Object3D();
frontGrip.name='Pip front grip';
frontGrip.position.set(.14,.61,-1.21);
tilt.add(frontGrip);
const supermanContact=new T.Object3D();
supermanContact.name='Pip extended flipper tip';
const bodyInverse=new T.Matrix4();
const frontGripBody=new T.Vector3(),reachDirection=new T.Vector3(),reachCenter=new T.Vector3();
const reachRotation=new T.Quaternion(),armUp=new T.Vector3(0,1,0);
const frontShoulder=new T.Vector3(.49,1.51,-.02);
const flippers = [];
const tube = mesh('torus','#db625e',tilt,0,.45,0,1.1,1.1,1.1,{roughness:.4});
tube.rotation.x = Math.PI/2;
tube.name='Pip tube';
mesh('cylinder','#f3d6a3',tilt,0,.36,0,.95,.18,.95);
// The amber nose and grab loop make both ends readable during a spin.
const nose=mesh('box','#ffc476',tilt,0,.53,-1.21,.54,.16,.19,{roughness:.42});
nose.rotation.x=-.16;
for(const side of [-1,1]){
  mesh('box','#a34252',tilt,side*.78,.39,-.12,.10,.13,1.06);
  mesh('box',side<0?'#f7b878':'#e8877a',tilt,side*1.16,.50,-.14,.13,.16,.42);
}
const tailHandle=mesh('torus','#ffd199',tilt,.32,.65,.96,.24,.26,.24,{roughness:.48,metalness:.1});
tailHandle.name='Pip tail grab handle';
const grabShoulder=new T.Vector3(.51,1.53,.09);
const grabGrip=new T.Vector3(.34,.79,.94);
const grabArm=new T.Vector3().subVectors(grabShoulder,grabGrip);
const grabCenter=new T.Vector3().addVectors(grabShoulder,grabGrip).multiplyScalar(.5);
const grabQuaternion=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),grabArm.normalize());

mesh('sphere','#203746',pipBody,0,1.15,0,.62,.85,.52);
mesh('sphere','#203746',pipBody,0,1.95,-.03,.61,.59,.55);
mesh('sphere','#fff4d9',pipBody,0,1.16,-.405,.43,.65,.15);
for(const side of [-1,1]){
  mesh('sphere','#fff4da',pipBody,side*.185,1.98,-.457,.235,.237,.119);
  mesh('sphere','#162b3b',pipBody,side*.205,2.045,-.550,.084,.102,.059);
  mesh('sphere','#fffff6',pipBody,side*.205-.019,2.08,-.595,.022,.025,.015);
}
const beak=mesh('sphere','#f2a249',pipBody,0,1.875,-.571,.151,.088,.170);
beak.name='Pip beak';
for (const side of [-1,1]) {
  const foot=mesh('sphere','#f2a84d',pipBody,side*.36,.7,-.54,.28,.1,.35);
  foot.name=side===1?'Pip right foot':'Pip left foot';
  const flipper = mesh('sphere','#243c49',pipBody,side*.65,1.25,0,.17,.55,.27);
  flipper.name=side===1?'Pip grabbing flipper':'Pip left flipper';
  flipper.rotation.z = side*.5;
  if(side===1){
    supermanContact.position.y=-1;
    flipper.add(supermanContact);
  }
  flippers.push(flipper);
}
// ---- Pip's Santa hat: a soft bent cone rebuilt each frame, fur brim and pom-pom.
const disposables=[];
function keep(item){disposables.push(item);return item}
// Deterministic lumpy offset for fluffy fur surfaces.
function fluff(x,y,z){return Math.sin(x*17.3+y*5.1)*Math.cos(z*15.7-y*9.3)*.5+Math.sin((x+z)*31.1+y*23.7)*.25}
function fluffy(geometry,amount){
  const p=geometry.attributes.position,n=geometry.attributes.normal;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=amount*(.55+fluff(x,y,z));
    p.setXYZ(i,x+n.getX(i)*k,y+n.getY(i)*k,z+n.getZ(i)*k);
  }
  p.needsUpdate=true;
  return geometry;
}
const HAT_RINGS=highDetail?16:11,HAT_SIDES=highDetail?20:14;
const HAT_LENGTH=1.42,HAT_RADIUS=.6,HAT_BASE_Y=2.25,HAT_BASE_Z=.05;
const hatGeo=keep(new T.BufferGeometry());
const hatPos=new Float32Array(((HAT_RINGS+1)*HAT_SIDES+1)*3);
hatGeo.setAttribute('position',new T.BufferAttribute(hatPos,3).setUsage(T.DynamicDrawUsage));
hatGeo.setAttribute('normal',new T.BufferAttribute(new Float32Array(hatPos.length),3).setUsage(T.DynamicDrawUsage));
{
  const index=[],tip=(HAT_RINGS+1)*HAT_SIDES;
  for(let i=0;i<HAT_RINGS;i++)for(let j=0;j<HAT_SIDES;j++){
    const a=i*HAT_SIDES+j,b=i*HAT_SIDES+(j+1)%HAT_SIDES;
    index.push(a,b,a+HAT_SIDES,b,b+HAT_SIDES,a+HAT_SIDES);
  }
  for(let j=0;j<HAT_SIDES;j++)index.push(HAT_RINGS*HAT_SIDES+j,HAT_RINGS*HAT_SIDES+(j+1)%HAT_SIDES,tip);
  hatGeo.setIndex(index);
}
const hatCloth=keep(highDetail
  ?new T.MeshPhysicalMaterial({color:'#d01c2c',roughness:.78,sheen:1,sheenColor:new T.Color('#ff9a9a'),sheenRoughness:.45,side:T.DoubleSide})
  :new T.MeshStandardMaterial({color:'#d01c2c',roughness:.78,side:T.DoubleSide}));
const furMat=keep(new T.MeshStandardMaterial({color:'#fffaf1',roughness:1,emissive:'#efe6da',emissiveIntensity:.12}));
const hat=new T.Group();
hat.name='Pip Santa hat';
pipBody.add(hat);
const hatCone=new T.Mesh(hatGeo,hatCloth);
hatCone.castShadow=true;
hatCone.frustumCulled=false;
hat.add(hatCone);
const brim=new T.Mesh(keep(fluffy(new T.TorusGeometry(.575,.155,highDetail?14:10,highDetail?48:32),.045)),furMat);
brim.rotation.x=Math.PI/2-.08;
brim.position.set(0,HAT_BASE_Y-.01,HAT_BASE_Z-.01);
brim.scale.set(1,1.02,1);
brim.castShadow=true;
hat.add(brim);
const pom=new T.Mesh(keep(fluffy(new T.SphereGeometry(.2,highDetail?18:12,highDetail?14:10),.05)),furMat);
pom.castShadow=true;
hat.add(pom);
const hatSpine=Array.from({length:HAT_RINGS+1},()=>new T.Vector3());
const hatTangent=Array.from({length:HAT_RINGS+1},()=>new T.Vector3());
// Bend vector (x side, z back) in Pip's local frame; its length is the total bend angle.
const hatSpring={bx:1.3,bz:1.1,vx:0,vz:0,dirX:.3,dirZ:.95,pom:0,pomV:0};
function buildHat(time){
  const angle=Math.hypot(hatSpring.bx,hatSpring.bz);
  if(angle>.03){hatSpring.dirX=hatSpring.bx/angle;hatSpring.dirZ=hatSpring.bz/angle}
  const dx=hatSpring.dirX,dz=hatSpring.dirZ,step=HAT_LENGTH/HAT_RINGS;
  let x=0,y=HAT_BASE_Y,z=HAT_BASE_Z;
  for(let i=0;i<=HAT_RINGS;i++){
    const t=i/HAT_RINGS;
    const bend=angle*Math.pow(t,1.55),s=Math.sin(bend),c=Math.cos(bend);
    hatSpine[i].set(x,y,z);
    hatTangent[i].set(s*dx,c,s*dz);
    const radius=HAT_RADIUS*Math.pow(1-t*.94,1.25)*(1+.16*Math.sin(Math.PI*Math.min(1,t*1.4)));
    for(let j=0;j<HAT_SIDES;j++){
      const a=j/HAT_SIDES*TAU;
      // Soft fabric folds travel gently along the cone.
      const fold=1+.045*Math.sin(a*3+t*6+time*1.7)*Math.min(1,t*4)+(i===0?.015:0);
      const ca=Math.cos(a)*radius*fold,sa=Math.sin(a)*radius*fold*(i<3?.93:1);
      const k=(i*HAT_SIDES+j)*3;
      // Frame: n1=(-dz,0,dx) across the bend, n2=(c*dx,-s,c*dz) inside the bend plane.
      hatPos[k]=x-dz*ca+c*dx*sa;
      hatPos[k+1]=y-s*sa;
      hatPos[k+2]=z+dx*ca+c*dz*sa;
    }
    const mid=angle*Math.pow(Math.min(1,t+.5/HAT_RINGS),1.55);
    x+=Math.sin(mid)*dx*step;y+=Math.cos(mid)*step;z+=Math.sin(mid)*dz*step;
  }
  const end=hatSpine[HAT_RINGS],dir=hatTangent[HAT_RINGS],k=(HAT_RINGS+1)*HAT_SIDES*3;
  hatPos[k]=end.x+dir.x*.04;hatPos[k+1]=end.y+dir.y*.04;hatPos[k+2]=end.z+dir.z*.04;
  pom.position.set(end.x+dir.x*.13,end.y+dir.y*.13-.02,end.z+dir.z*.13);
  const wobble=1+hatSpring.pom;
  pom.scale.set(1/Math.sqrt(wobble),wobble,1/Math.sqrt(wobble));
  hatGeo.attributes.position.needsUpdate=true;
  hatGeo.computeVertexNormals();
}
buildHat(0);
// ---- A stubby, upturned penguin tail under the backpack.
const tailPivot=new T.Group();
tailPivot.name='Pip tail';
tailPivot.position.set(0,.74,.42);
pipBody.add(tailPivot);
const tailMesh=mesh('sphere','#2f5163',tailPivot,0,.07,.2,.22,.1,.3,{roughness:.5});
tailMesh.rotation.x=-.55;
mesh('sphere','#47708a',tailPivot,0,.17,.38,.12,.06,.14,{roughness:.45}).rotation.x=-.85;
// ---- Christmas scarf: knitted neck ring; the streaming tail is simulated below.
const knitColors=[new T.Color('#c8202f'),new T.Color('#c8202f'),new T.Color('#fff6e6'),new T.Color('#1f8a4c'),new T.Color('#1f8a4c'),new T.Color('#fff6e6')];
const collarGeo=keep(fluffy(new T.TorusGeometry(.5,.13,10,36),.012));
{
  const colors=[],p=collarGeo.attributes.position;
  for(let i=0;i<p.count;i++){
    const around=Math.atan2(p.getY(i),p.getX(i));
    const c=knitColors[Math.floor(((around/TAU+1)%1)*24)%knitColors.length];
    colors.push(c.r,c.g,c.b);
  }
  collarGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
}
const collar=new T.Mesh(collarGeo,keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));
collar.rotation.x=Math.PI/2;
collar.position.set(0,1.6,0);
collar.scale.set(1,1.05,1);
collar.castShadow=true;
pipBody.add(collar);
const scarfAnchor=new T.Object3D();
scarfAnchor.position.set(.36,1.6,.3);
pipBody.add(scarfAnchor);
for(let i=0;i<9;i++){
  const angle=TAU*i/9;
  const stripe=mesh('box','#f18980',tilt,Math.cos(angle)*1.13,.46,Math.sin(angle)*1.13,.16,.19,.18);
  stripe.rotation.y=-angle;
}
const pack=mesh('box','#dfab73',pipBody,0,1.25,.47,.68,.64,.26);
pack.rotation.z=-.09;
mesh('box','#a86e59',pipBody,0,1.54,.53,.73,.14,.22).rotation.z=-.09;
mesh('box','#fce29e',pipBody,0,1.33,.615,.14,.18,.035).rotation.z=-.09;
// Snow flecks, moving runner tracks and a landing ring give motion/height cues.
// ---- Pooled billboard particles: one instanced draw per blend mode, stretched along velocity.
const particleVertex=`
  attribute vec3 iPos;attribute vec3 iVel;attribute vec4 iCol;attribute vec3 iSize;
  varying vec4 vCol;varying vec2 vUv;varying float vShape;
  void main(){
    vec4 view=modelViewMatrix*vec4(iPos,1.0);
    vec2 motion=(viewMatrix*vec4(iVel,0.0)).xy;
    float speed=length(motion);
    vec2 axis=speed>1e-4?motion/speed:vec2(0.0,1.0);
    vec2 across=vec2(axis.y,-axis.x);
    view.xy+=axis*position.y*(iSize.x+speed*iSize.y)+across*position.x*iSize.x;
    gl_Position=projectionMatrix*view;
    vCol=iCol;vUv=position.xy*2.0;vShape=iSize.z;
  }`;
const particleFragment=`
  varying vec4 vCol;varying vec2 vUv;varying float vShape;
  void main(){
    float r=length(vUv);
    float a=1.0-smoothstep(0.15,1.0,r);
    if(vShape>0.5){
      float spike=max(1.0-smoothstep(0.0,0.16,abs(vUv.x))*1.0,0.0)*(1.0-abs(vUv.y))
        +max(1.0-smoothstep(0.0,0.16,abs(vUv.y)),0.0)*(1.0-abs(vUv.x));
      a=max(spike*1.3,(1.0-smoothstep(0.0,0.45,r)));
    }
    if(a*vCol.a<0.004)discard;
    gl_FragColor=vec4(vCol.rgb,vCol.a*a);
    #include <colorspace_fragment>
  }`;
function particleLayer(capacity,additive,order){
  const quad=keep(new T.PlaneGeometry(1,1));
  const shape=keep(new T.InstancedBufferGeometry());
  shape.index=quad.index;
  shape.setAttribute('position',quad.getAttribute('position'));
  const attr=(size)=>new T.InstancedBufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage);
  const layer={pos:attr(3),vel:attr(3),col:attr(4),size:attr(3),shape};
  shape.setAttribute('iPos',layer.pos);shape.setAttribute('iVel',layer.vel);
  shape.setAttribute('iCol',layer.col);shape.setAttribute('iSize',layer.size);
  shape.instanceCount=0;
  const material=keep(new T.ShaderMaterial({vertexShader:particleVertex,fragmentShader:particleFragment,
    transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending}));
  layer.mesh=new T.Mesh(shape,material);
  layer.mesh.frustumCulled=false;
  layer.mesh.renderOrder=order;
  scene.add(layer.mesh);
  return layer;
}
const LAYER_KEYS=['pos','vel','col','size'];
function flush(layer,count){
  layer.shape.instanceCount=count;
  for(const key of LAYER_KEYS){
    layer[key].clearUpdateRanges();
    layer[key].addUpdateRange(0,count*layer[key].itemSize);
    layer[key].needsUpdate=true;
  }
}
const STRIDE=19;
// Each slot: x y z vx vy vz life max size0 size1 r g b alpha drag gravity stretch shape spin
function particlePool(capacity,additive,order){
  const layer=particleLayer(capacity,additive,order),data=new Float32Array(capacity*STRIDE);
  const pool={layer,data,capacity,alive:0};
  pool.spawn=(x,y,z,vx,vy,vz,life,size0,size1,color,alpha,drag,gravity,stretch,shape=0)=>{
    if(pool.alive>=capacity)return;
    const k=pool.alive++*STRIDE;
    data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=vx;data[k+4]=vy;data[k+5]=vz;
    data[k+6]=life;data[k+7]=life;data[k+8]=size0;data[k+9]=size1;
    data[k+10]=color.r;data[k+11]=color.g;data[k+12]=color.b;data[k+13]=alpha;
    data[k+14]=drag;data[k+15]=gravity;data[k+16]=stretch;data[k+17]=shape;data[k+18]=Math.random()*TAU;
  };
  pool.update=(dt,camVel,time)=>{
    const p=layer.pos.array,v=layer.vel.array,c=layer.col.array,s=layer.size.array;
    for(let i=0;i<pool.alive;i++){
      let k=i*STRIDE;
      data[k+6]-=dt;
      if(data[k+6]<=0){
        const last=--pool.alive*STRIDE;
        if(last!==k)data.copyWithin(k,last,last+STRIDE);
        i--;continue;
      }
      const damp=Math.exp(-data[k+14]*dt);
      data[k+3]*=damp;data[k+4]=data[k+4]*damp-data[k+15]*dt;data[k+5]*=damp;
      data[k]+=data[k+3]*dt;data[k+1]+=data[k+4]*dt;data[k+2]+=data[k+5]*dt;
      const life=data[k+6]/data[k+7],age=data[k+7]-data[k+6];
      const fade=Math.min(1,life*3.2)*Math.min(1,age*18);
      const twinkle=data[k+17]>.5?.65+.35*Math.sin(time*23+data[k+18]):1;
      p[i*3]=data[k];p[i*3+1]=data[k+1];p[i*3+2]=data[k+2];
      v[i*3]=data[k+3]-camVel.x;v[i*3+1]=data[k+4]-camVel.y;v[i*3+2]=data[k+5]-camVel.z;
      c[i*4]=data[k+10];c[i*4+1]=data[k+11];c[i*4+2]=data[k+12];c[i*4+3]=data[k+13]*fade*twinkle;
      s[i*3]=data[k+9]+(data[k+8]-data[k+9])*life;s[i*3+1]=data[k+16];s[i*3+2]=data[k+17];
    }
    flush(layer,pool.alive);
  };
  pool.clear=()=>{pool.alive=0;flush(layer,0)};
  return pool;
}
const snowPool=particlePool(highDetail?1500:700,false,5);
// Sparkles use normal blending so gold and aurora colours stay saturated against bright snow.
const glowPool=particlePool(highDetail?900:420,false,6);
// Ambient snowfall wraps around Pip; flakes stretch into streaks with speed.
const FLAKES=highDetail?620:320;
const flakes=particleLayer(FLAKES,false,4);
const flakeData=new Float32Array(FLAKES*4);
for(let i=0;i<FLAKES;i++){
  flakeData[i*4]=(Math.random()-.5)*64;flakeData[i*4+1]=Math.random()*26-3;
  flakeData[i*4+2]=Math.random()*80-14;flakeData[i*4+3]=Math.random();
  flakes.col.array.set([1,1,1,.45+Math.random()*.4],i*4);
}
flush(flakes,FLAKES);
const palette={
  snow:new T.Color('#f4f9ff'),shade:new T.Color('#d3e3ef'),ice:new T.Color('#6fdcff'),
  gold:new T.Color('#ffbf1f'),white:new T.Color('#fff8dc'),green:new T.Color('#27e39a'),
  violet:new T.Color('#a46bff'),mist:new T.Color('#e9f1f7'),fogBase:new T.Color(scene.fog.color),
};
// ---- Streaming scarf tail: a verlet rope in world space drawn as a striped ribbon.
const SCARF_POINTS=9,SCARF_LINK=.3;
const rope=new Float32Array(SCARF_POINTS*3),ropePrev=new Float32Array(SCARF_POINTS*3);
const ribbonGeo=keep(new T.BufferGeometry());
const ribbonPos=new Float32Array(SCARF_POINTS*2*3),ribbonCol=new Float32Array(SCARF_POINTS*2*3);
ribbonGeo.setAttribute('position',new T.BufferAttribute(ribbonPos,3).setUsage(T.DynamicDrawUsage));
ribbonGeo.setAttribute('normal',new T.BufferAttribute(new Float32Array(ribbonPos.length),3).setUsage(T.DynamicDrawUsage));
ribbonGeo.setAttribute('color',new T.BufferAttribute(ribbonCol,3).setUsage(T.DynamicDrawUsage));
{
  const index=[];
  for(let i=0;i<SCARF_POINTS-1;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
  ribbonGeo.setIndex(index);
}
const scarfMat=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide,emissive:'#ffb21d',emissiveIntensity:0}));
const ribbon=new T.Mesh(ribbonGeo,scarfMat);
ribbon.frustumCulled=false;
ribbon.castShadow=true;
scene.add(ribbon);
const stripeColors=[new T.Color('#c8202f'),new T.Color('#fff6e6'),new T.Color('#1f8a4c'),new T.Color('#fff6e6')];
// ---- Ghost of the best run: translucent, pale blue, depth pre-pass so it reads as one shape.
const ghost=new T.Group(),ghostTilt=new T.Group();
ghost.name='Best run ghost';
scene.add(ghost);
ghost.add(ghostTilt);
const ghostDepth=keep(new T.MeshBasicMaterial({colorWrite:false}));
const ghostMat=keep(new T.ShaderMaterial({
  uniforms:{opacity:{value:.5},tint:{value:new T.Color('#4aa8ff')},rim:{value:new T.Color('#e8f7ff')}},
  transparent:true,depthWrite:false,
  vertexShader:`varying vec3 vNormal;varying vec3 vView;
    void main(){vec4 view=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vView=-view.xyz;gl_Position=projectionMatrix*view;}`,
  fragmentShader:`uniform float opacity;uniform vec3 tint;uniform vec3 rim;varying vec3 vNormal;varying vec3 vView;
    void main(){float f=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),2.0);
      gl_FragColor=vec4(mix(tint,rim,f),opacity*(.45+.75*f));
      #include <colorspace_fragment>
    }`
}));
function ghostPart(type,x,y,z,sx,sy,sz,rx=0,rz=0){
  for(const [material,order] of [[ghostDepth,990],[ghostMat,991]]){
    const part=new T.Mesh(geo[type],material);
    part.position.set(x,y,z);part.scale.set(sx,sy,sz);part.rotation.set(rx,0,rz);
    part.renderOrder=order;
    ghostTilt.add(part);
  }
}
ghostPart('torus',0,.45,0,1.1,1.1,1.1,Math.PI/2);
ghostPart('sphere',0,1.15,0,.62,.85,.52);
ghostPart('sphere',0,1.95,-.03,.61,.59,.55);
ghostPart('torus',0,2.25,.05,.58,.58,.58,Math.PI/2);
ghostPart('cone',0,2.75,.28,.52,1.05,.52,.62);
ghostPart('sphere',0,2.95,.85,.2,.2,.2);
for(const side of [-1,1])ghostPart('sphere',side*.65,1.25,0,.17,.55,.27,0,side*.5);
ghost.visible=false;
// ---- Avalanche: a rolling wall of billowing snow with tumbling chunks and a mist whiteout.
const cloudCanvas=document.createElement('canvas');
cloudCanvas.width=cloudCanvas.height=highDetail?256:128;
{
  const g=cloudCanvas.getContext('2d'),S=cloudCanvas.width/128;
  let seed=91;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  g.scale(S,S);
  for(let i=0;i<34;i++){
    const a=rnd()*TAU,d=Math.sqrt(rnd())*34,r=10+rnd()*16*(1-d/60),x=64+Math.cos(a)*d,y=68+Math.sin(a)*d*.85;
    const fill=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);
    fill.addColorStop(0,'rgba(255,255,255,1)');fill.addColorStop(.55,'rgba(226,234,244,1)');
    fill.addColorStop(.86,'rgba(170,186,208,.92)');fill.addColorStop(1,'rgba(160,178,202,0)');
    g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  }
}
const cloudTexture=keep(new T.CanvasTexture(cloudCanvas));
const PUFFS=highDetail?230:120;
const puffQuad=keep(new T.PlaneGeometry(1,1));
const puffGeo=keep(new T.InstancedBufferGeometry());
puffGeo.index=puffQuad.index;
puffGeo.setAttribute('position',puffQuad.getAttribute('position'));
puffGeo.setAttribute('uv',puffQuad.getAttribute('uv'));
const puffPos=new T.InstancedBufferAttribute(new Float32Array(PUFFS*3),3).setUsage(T.DynamicDrawUsage);
const puffInfo=new T.InstancedBufferAttribute(new Float32Array(PUFFS*4),4).setUsage(T.DynamicDrawUsage);
puffGeo.setAttribute('iPos',puffPos);
puffGeo.setAttribute('iInfo',puffInfo);
puffGeo.instanceCount=0;
const puffMat=keep(new T.ShaderMaterial({
  uniforms:{map:{value:cloudTexture},lit:{value:new T.Color('#ffffff')},shade:{value:new T.Color('#7389a6')}},
  transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 iPos;attribute vec4 iInfo;varying vec2 vUv;varying vec2 vShade;
    void main(){vec4 view=modelViewMatrix*vec4(iPos,1.0);float c=cos(iInfo.y),s=sin(iInfo.y);
      view.xy+=mat2(c,s,-s,c)*position.xy*iInfo.x;vUv=uv;vShade=iInfo.zw;
      vec2 local=position.xy;vShade.x=clamp(iInfo.z+local.y*.55,0.0,1.0);
      gl_Position=projectionMatrix*view;}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 lit;uniform vec3 shade;varying vec2 vUv;varying vec2 vShade;
    void main(){vec4 t=texture2D(map,vUv);float a=t.a*vShade.y;if(a<.01)discard;
      vec3 c=mix(shade,lit,vShade.x)*(.55+.5*t.r);
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`
}));
const puffs=new T.Mesh(puffGeo,puffMat);
puffs.frustumCulled=false;
puffs.renderOrder=3;
scene.add(puffs);
// Puff layout: x across, roll radius, phase, roll speed, size, kind (0 roll, 1 plume, 2 skirt).
const puffSeeds=Array.from({length:PUFFS},(_,i)=>{
  const kind=i<PUFFS*.52?0:i<PUFFS*.68?1:i<PUFFS*.83?2:3;
  const across=(Math.random()*2-1);
  return {kind,x:Math.sign(across)*Math.pow(Math.abs(across),1.25)*78,radius:4+Math.random()*7,
    phase:Math.random()*TAU,rate:.7+Math.random()*.9,size:kind===1?13+Math.random()*12:kind===2?4+Math.random()*4:kind===3?10+Math.random()*9:8+Math.random()*9,
    spin:(Math.random()-.5)*.5,lift:Math.random()};
});
const puffOrder=new Uint16Array(PUFFS),puffDepth=new Float32Array(PUFFS);
const farFirst=(a,b)=>puffDepth[b]-puffDepth[a];
const coreGeo=keep(new T.CylinderGeometry(7,7,190,highDetail?26:16,highDetail?30:18,false));
fluffy(coreGeo,1.6);
const avalancheCore=new T.Mesh(coreGeo,keep(new T.MeshStandardMaterial({color:'#dfe9f3',roughness:1})));
avalancheCore.rotation.z=Math.PI/2;
avalancheCore.visible=false;
scene.add(avalancheCore);
const CHUNKS=highDetail?44:22;
const chunkGeo=keep(new T.IcosahedronGeometry(1,0));
const chunks=new T.InstancedMesh(chunkGeo,keep(new T.MeshStandardMaterial({color:'#e9f3fa',roughness:.9,flatShading:true})),CHUNKS);
chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
chunks.frustumCulled=false;
chunks.castShadow=true;
chunks.visible=false;
scene.add(chunks);
const chunkSeeds=Array.from({length:CHUNKS},()=>({x:(Math.random()*2-1)*42,ahead:Math.random(),size:.35+Math.random()*1.1,
  bounce:3+Math.random()*4,phase:Math.random()*TAU,spin:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()}));
const chunkObject=new T.Object3D();
// Pip's snow mound when the avalanche buries him.
const mound=new T.Mesh(keep(fluffy(new T.SphereGeometry(1,20,12,0,TAU,0,Math.PI/2),.08)),keep(new T.MeshStandardMaterial({color:'#eef5fb',roughness:1})));
mound.visible=false;
mound.castShadow=true;
mound.receiveShadow=true;
scene.add(mound);
// Full-screen snow-mist / whiteout veil.
const veilMat=keep(new T.ShaderMaterial({
  uniforms:{amount:{value:0},top:{value:0},time:{value:0},color:{value:new T.Color('#eef4f9')},shadow:{value:new T.Color('#6f8199')}},
  transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=position.xy;gl_Position=vec4(position.xy,0.0,1.0);}`,
  fragmentShader:`uniform float amount;uniform float top;uniform float time;uniform vec3 color;uniform vec3 shadow;varying vec2 vUv;
    void main(){float edge=.72+.28*smoothstep(.2,1.3,length(vUv));
      float wisps=.86+.14*sin(vUv.x*5.0+time*2.3+sin(vUv.y*3.0-time*1.3)*2.0);
      float a1=clamp(amount*edge*wisps,0.0,1.0),a2=clamp(top*smoothstep(-.2,1.0,vUv.y)*wisps,0.0,1.0);
      float a=1.0-(1.0-a1)*(1.0-a2);
      gl_FragColor=vec4((color*a1*(1.0-a2)+shadow*a2)/max(a,1e-3),a);
      #include <colorspace_fragment>
    }`
}));
const veil=new T.Mesh(keep(new T.PlaneGeometry(2,2)),veilMat);
veil.frustumCulled=false;
veil.renderOrder=1000;
veil.visible=false;
scene.add(veil);
const tracks=new T.InstancedMesh(geo.box,mat('#bdd9e8'),48);
tracks.instanceMatrix.setUsage(T.DynamicDrawUsage);
tracks.frustumCulled=false;
tracks.receiveShadow=true;
scene.add(tracks);
const stamp=new T.Object3D();
stamp.scale.set(.12,.037,1.55);
function clearTracks(){
  stamp.position.set(0,-1000,0);
  stamp.updateMatrix();
  for(let i=0;i<48;i++)tracks.setMatrixAt(i,stamp.matrix);
  tracks.instanceMatrix.needsUpdate=true;
}
clearTracks();
const landingRing=mesh('torus','#d7f4ff',scene,0,-1000,0);
landingRing.rotation.x=Math.PI/2;
landingRing.castShadow=false;
const splashMaterial=new T.MeshBasicMaterial({color:'#a0ebff',transparent:true,opacity:0,depthWrite:false});
const splash=new T.Mesh(new T.TorusGeometry(1,.085,6,28),splashMaterial);
scene.add(splash);
const streakCount=38,streakGeo=new T.BufferGeometry();
const streakPos=new Float32Array(streakCount*6),streakColors=new Float32Array(streakCount*6);
const streakMaterial=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,
  blending:T.AdditiveBlending});
streakGeo.setAttribute('position',new T.BufferAttribute(streakPos,3).setUsage(T.DynamicDrawUsage));
streakGeo.setAttribute('color',new T.BufferAttribute(streakColors,3));
const streaks=new T.LineSegments(streakGeo,streakMaterial);
streaks.frustumCulled=false;
scene.add(streaks);
const seeds=Array.from({length:streakCount},()=>({
  side:random()<.5?-1:1,spread:1.4+random()*7.8,lift:.25+random()*6,
  phase:random(),length:.75+random()*3.1
}));
for(let i=0;i<streakCount;i++){
  const color=new T.Color(i%3?'#8ee7ff':'#ffd279');
  streakColors.set([color.r*.3,color.g*.3,color.b*.3,color.r,color.g,color.b],i*6);
}
const cam=new T.Vector3(),look=new T.Vector3(),desired=new T.Vector3(),target=new T.Vector3();
const tmp=new T.Vector3(),tmp2=new T.Vector3(),camVel=new T.Vector3(),lastCam=new T.Vector3(),viewDir=new T.Vector3();
const anchor=new T.Vector3(),lastAnchor=new T.Vector3(),bodyCenter=new T.Vector3(),wind=new T.Vector3(),bodyQ=new T.Quaternion();
const ZERO=new T.Vector3();
let initialized=false,lastZ=-1,lastStamp=-1,boostFX=0,iceFX=0,frenzyFX=0,tuckFX=0,buriedFX=0,mistFX=0,yaw=Math.PI;
let fov=58,fovVel=0,kick=0,kickVel=0,dip=0,dipVel=0,roll=0,trauma=0,squash=0,squashVel=0,wobbleTime=9;
let wagAmp=0,wagRate=10,wagPhase=0,happyTime=0,scarfLength=3,lastSpin=0,spinRate=0,latAccel=0,lastVx=0;
let avalancheClose=0,avalancheFront=-1e9;
let lastBoost=0,lastLand=0,lastImpact=0,lastIceHit=0,lastNearMiss=0,lastAvalancheZ=null,avalancheSpeed=0;
const carry={spray:0,trail:0,frenzy:0,blow:0,front:0};
const motionQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const clamp01=v=>v<0?0:v>1?1:v;
const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
// Smooth, deterministic noise for camera shake (no random jitter).
function wave(t,seed){return Math.sin(t*1.13+seed)*.5+Math.sin(t*2.71+seed*1.9)*.3+Math.sin(t*5.37+seed*3.3)*.2}
const springOut=[0,0];
function spring(x,v,goal,omega,zeta,dt){
  const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
  for(let i=0;i<steps;i++){v+=(omega*omega*(goal-x)-2*zeta*omega*v)*h;x+=v*h}
  springOut[0]=x;springOut[1]=v;return springOut;
}
function seedRope(){
  for(let i=0;i<SCARF_POINTS;i++){
    rope[i*3]=anchor.x;rope[i*3+1]=anchor.y-i*.05;rope[i*3+2]=anchor.z-i*SCARF_LINK;
    ropePrev[i*3]=rope[i*3];ropePrev[i*3+1]=rope[i*3+1];ropePrev[i*3+2]=rope[i*3+2];
  }
}
function reseedFlakes(x,y,z){
  for(let i=0;i<FLAKES;i++){
    flakeData[i*4]=x+(Math.random()-.5)*64;flakeData[i*4+1]=y+Math.random()*26-3;flakeData[i*4+2]=z+Math.random()*80-14;
  }
}
function updateFlakes(dt,time,x,y,z,stretch){
  const p=flakes.pos.array,v=flakes.vel.array,s=flakes.size.array;
  for(let i=0;i<FLAKES;i++){
    const k=i*4,seed=flakeData[k+3];
    flakeData[k]+=Math.sin(time*.8+seed*20)*.5*dt;
    flakeData[k+1]-=(1+seed*.9)*dt;
    flakeData[k+2]+=Math.cos(time*.6+seed*13)*.25*dt;
    const dx=flakeData[k]-x,dy=flakeData[k+1]-y,dz=flakeData[k+2]-z;
    if(dz<-14)flakeData[k+2]+=80;else if(dz>66)flakeData[k+2]-=80;
    if(dx<-32)flakeData[k]+=64;else if(dx>32)flakeData[k]-=64;
    if(dy<-4)flakeData[k+1]+=28;else if(dy>24)flakeData[k+1]-=28;
    p[i*3]=flakeData[k];p[i*3+1]=flakeData[k+1];p[i*3+2]=flakeData[k+2];
    v[i*3]=-camVel.x;v[i*3+1]=-(1+seed*.9)-camVel.y;v[i*3+2]=-camVel.z;
    s[i*3]=.055+seed*.05;s[i*3+1]=stretch;s[i*3+2]=0;
  }
  flush(flakes,FLAKES);
}
const fromRider=(x,y,z)=>tmp.set(x,y,z).applyMatrix4(rider.matrixWorld);
const jitter=amount=>(Math.random()-.5)*2*amount;
function burst(pool,count,x,y,z,spread,up,forward,life,size0,size1,colorA,colorB,alpha,drag,gravity,shape){
  for(let i=0;i<count;i++){
    const a=Math.random()*TAU,s=spread*(.35+Math.random()*.65);
    pool.spawn(x+Math.cos(a)*.6,y,z+Math.sin(a)*.6,Math.cos(a)*s,up*(.3+Math.random()*.7),forward+Math.sin(a)*s,
      life*(.7+Math.random()*.5),size0*(.7+Math.random()*.6),size1,Math.random()<.5?colorA:colorB,alpha,drag,gravity,.012,shape);
  }
}
function updateScarf(dt,time,speed,landed,groundY,reset){
  scarfAnchor.getWorldPosition(anchor);
  if(reset||anchor.distanceTo(lastAnchor)>8){lastAnchor.copy(anchor);seedRope()}
  const steps=Math.min(14,Math.max(1,Math.ceil(dt*120))),h=dt/steps;
  const flutter=.4+Math.min(1.4,speed/30);
  if(dt>0)for(let s=1;s<=steps;s++){
    const f=s/steps;
    rope[0]=lastAnchor.x+(anchor.x-lastAnchor.x)*f;rope[1]=lastAnchor.y+(anchor.y-lastAnchor.y)*f;rope[2]=lastAnchor.z+(anchor.z-lastAnchor.z)*f;
    const damp=Math.exp(-2.6*h),t=time-dt+dt*f;
    for(let i=1;i<SCARF_POINTS;i++){
      const k=i*3;
      const vx=(rope[k]-ropePrev[k])*damp,vy=(rope[k+1]-ropePrev[k+1])*damp,vz=(rope[k+2]-ropePrev[k+2])*damp;
      ropePrev[k]=rope[k];ropePrev[k+1]=rope[k+1];ropePrev[k+2]=rope[k+2];
      const ripple=Math.sin(t*15-i*1.25)*flutter*i*2.2,lift=Math.cos(t*11.3-i*1.7)*flutter*i*1.4;
      rope[k]+=vx+ripple*h*h;rope[k+1]+=vy+(lift-9.8)*h*h;rope[k+2]+=vz;
    }
    for(let pass=0;pass<3;pass++)for(let i=1;i<SCARF_POINTS;i++){
      const a=(i-1)*3,b=i*3;
      const dx=rope[b]-rope[a],dy=rope[b+1]-rope[a+1],dz=rope[b+2]-rope[a+2];
      const len=Math.hypot(dx,dy,dz)||1e-5,diff=(len-SCARF_LINK)/len,share=i===1?1:.5;
      rope[b]-=dx*diff*share;rope[b+1]-=dy*diff*share;rope[b+2]-=dz*diff*share;
      if(i>1){rope[a]+=dx*diff*.5;rope[a+1]+=dy*diff*.5;rope[a+2]+=dz*diff*.5}
    }
    for(let i=1;i<SCARF_POINTS;i++){
      const k=i*3,dx=rope[k]-bodyCenter.x,dy=rope[k+1]-bodyCenter.y,dz=rope[k+2]-bodyCenter.z,d=Math.hypot(dx,dy,dz);
      if(d<.78&&d>1e-4){const push=.78/d;rope[k]=bodyCenter.x+dx*push;rope[k+1]=bodyCenter.y+dy*push;rope[k+2]=bodyCenter.z+dz*push}
      if(rope[k+1]<groundY+.06)rope[k+1]=groundY+.06;
    }
  }
  lastAnchor.copy(anchor);
  // Ribbon vertices with a twisting flutter and Christmas stripes.
  const visible=scarfLength,normals=ribbonGeo.attributes.normal.array;
  for(let i=0;i<SCARF_POINTS;i++){
    const j=Math.min(i,visible),base=Math.floor(Math.min(j,SCARF_POINTS-2)),frac=j-base;
    const a=base*3,b=a+3;
    const px=rope[a]+(rope[b]-rope[a])*frac,py=rope[a+1]+(rope[b+1]-rope[a+1])*frac,pz=rope[a+2]+(rope[b+2]-rope[a+2])*frac;
    tmp.set(rope[b]-rope[a],rope[b+1]-rope[a+1],rope[b+2]-rope[a+2]).normalize();
    tmp2.crossVectors(tmp,camera.up);
    if(tmp2.lengthSq()<1e-6)tmp2.set(1,0,0);
    tmp2.normalize();
    const twist=Math.sin(time*9-i*.9)*.55*Math.min(1,flutter*.6);
    wind.crossVectors(tmp2,tmp).normalize();
    tmp2.multiplyScalar(Math.cos(twist)).addScaledVector(wind,Math.sin(twist));
    const half=.13*(1-i/SCARF_POINTS*.2);
    const k=i*6;
    ribbonPos[k]=px-tmp2.x*half;ribbonPos[k+1]=py-tmp2.y*half;ribbonPos[k+2]=pz-tmp2.z*half;
    ribbonPos[k+3]=px+tmp2.x*half;ribbonPos[k+4]=py+tmp2.y*half;ribbonPos[k+5]=pz+tmp2.z*half;
    wind.crossVectors(tmp,tmp2).normalize();
    normals[k]=normals[k+3]=wind.x;normals[k+1]=normals[k+4]=wind.y;normals[k+2]=normals[k+5]=wind.z;
    const stripe=stripeColors[Math.floor(Math.max(0,i-.5))%4],shine=frenzyFX*(.55+.45*Math.sin(time*12-i*1.4));
    for(let e=0;e<2;e++){
      ribbonCol[k+e*3]=stripe.r+(palette.gold.r-stripe.r)*shine;
      ribbonCol[k+e*3+1]=stripe.g+(palette.gold.g-stripe.g)*shine;
      ribbonCol[k+e*3+2]=stripe.b+(palette.gold.b-stripe.b)*shine;
    }
  }
  ribbonGeo.attributes.position.needsUpdate=true;
  ribbonGeo.attributes.normal.needsUpdate=true;
  ribbonGeo.attributes.color.needsUpdate=true;
  scarfMat.emissiveIntensity=frenzyFX*(.5+.3*Math.sin(time*9));
}
function updateAvalanche(r,dt,time,reset){
  const av=r.avalanche,active=!!av&&Number.isFinite(av.z);
  buriedFX+=((r.buried?1:0)-buriedFX)*ease(r.buried?2.2:6,dt);
  if(reset&&!r.buried)buriedFX=0;
  if(!active){
    puffs.visible=avalancheCore.visible=chunks.visible=mound.visible=false;
    lastAvalancheZ=null;avalancheClose=0;avalancheFront=-1e9;
    mistFX+=(0-mistFX)*ease(3,dt);
    return 999;
  }
  if(lastAvalancheZ!==null&&dt>0)avalancheSpeed+=((av.z-lastAvalancheZ)/dt-avalancheSpeed)*ease(4,dt);
  if(reset||lastAvalancheZ===null||Math.abs(av.z-lastAvalancheZ)>30)avalancheSpeed=r.v;
  lastAvalancheZ=av.z;
  const behind=r.z-av.z;
  const front=av.z+(r.z+.4-av.z)*buriedFX;
  const roll=1-.82*buriedFX;
  mistFX+=(Math.max(smooth(62,3,behind),buriedFX)-mistFX)*ease(4,dt);
  avalancheFront=front;
  avalancheClose=smooth(46,8,behind)*(1-buriedFX);
  const visible=front>r.z-420&&front<r.z+viewDistance;
  puffs.visible=avalancheCore.visible=chunks.visible=visible;
  mound.visible=buriedFX>.01;
  if(!visible)return behind;
  const fx=center(front);
  viewDir.set(0,0,-1).applyQuaternion(camera.quaternion);
  const p=puffPos.array,info=puffInfo.array;
  const close=smooth(46,8,behind)*(1-buriedFX);
  for(let i=0;i<PUFFS;i++){
    const seed=puffSeeds[i];
    // The flanks run a little ahead of the centre, giving the front a menacing crescent.
    const flank=9*Math.min(1,Math.abs(seed.x)/45)**2*(1-buriedFX);
    let x=fx+seed.x,y,z,size=seed.size,shade,alpha=.95;
    const edge=1-smooth(58,80,Math.abs(seed.x));
    if(seed.kind===0){
      const theta=seed.phase+time*seed.rate*roll,R=seed.radius;
      const zc=front+flank-R*1.1-1.5;
      z=zc+R*Math.sin(theta);
      y=slopeSurface(seed.x,zc)+R*.95+Math.cos(theta)*R*.85;
      size*=1+.12*Math.sin(time*1.3+seed.phase);
      shade=.38+.48*Math.cos(theta)+seed.lift*.12;
      alpha*=edge*(.55+.45*smooth(-1,-.2,Math.cos(theta)));
    }else if(seed.kind===1){
      const u=(time*.07*seed.rate*(.5+roll*.5)+seed.phase/TAU)%1;
      z=front-5-u*24-seed.lift*6;
      y=slopeSurface(seed.x,z)+7+u*36;
      size*=.7+u*1.3;
      shade=.62+.38*u;
      alpha=.8*Math.sin(Math.PI*u)*edge;
    }else if(seed.kind===2){
      const theta=seed.phase+time*seed.rate*3.2*roll;
      z=front+flank+.5+Math.sin(theta)*1.4+seed.lift*2.5*roll;
      y=slopeSurface(seed.x,z)+size*.32+Math.max(0,Math.cos(theta))*1.3;
      shade=.5+.25*Math.cos(theta);
      alpha=.92*edge*(1-buriedFX);
    }else{
      // Powder cloud overtaking overhead when the wall is close behind.
      const u=(time*.06*seed.rate+seed.phase/TAU)%1;
      x=fx+seed.x*.55;
      z=front+3+u*(8+close*34);
      y=slopeSurface(seed.x*.55,z)+13+seed.lift*10-u*2;
      size*=.8+u*.6;
      shade=.22+.25*seed.lift;
      alpha=.7*close*Math.sqrt(Math.sin(Math.PI*u));
    }
    p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;
    info[i*4]=size;info[i*4+1]=Math.sin(seed.phase+time*seed.spin)*.35;info[i*4+2]=shade;info[i*4+3]=alpha;
    puffDepth[i]=(x-camera.position.x)*viewDir.x+(y-camera.position.y)*viewDir.y+(z-camera.position.z)*viewDir.z;
    puffOrder[i]=i;
  }
  // Draw far puffs first so the billows layer correctly.
  puffOrder.sort(farFirst);
  const sortedPos=puffSortPos,sortedInfo=puffSortInfo;
  for(let n=0;n<PUFFS;n++){
    const i=puffOrder[n];
    sortedPos[n*3]=p[i*3];sortedPos[n*3+1]=p[i*3+1];sortedPos[n*3+2]=p[i*3+2];
    sortedInfo[n*4]=info[i*4];sortedInfo[n*4+1]=info[i*4+1];sortedInfo[n*4+2]=info[i*4+2];sortedInfo[n*4+3]=info[i*4+3];
  }
  p.set(sortedPos);info.set(sortedInfo);
  puffGeo.instanceCount=PUFFS;
  puffPos.needsUpdate=true;puffInfo.needsUpdate=true;
  const coreZ=front-10.5;
  avalancheCore.position.set(center(coreZ),height(coreZ)+4.5,coreZ);
  avalancheCore.rotation.x+=dt*.55*roll;
  for(let i=0;i<CHUNKS;i++){
    const seed=chunkSeeds[i],u=(seed.ahead+time*.32*(.6+seed.size*.3)*roll)%1;
    const z=front-1+u*9*(1-buriedFX)-buriedFX*(2.5+seed.ahead*6),x=center(z)+seed.x,grow=Math.min(1,u*8+buriedFX)*Math.min(1,(1-u)*5+buriedFX);
    const hop=Math.abs(Math.sin(time*seed.bounce*roll+seed.phase))*(1.1+seed.size)*(1-u*.55)*(1-buriedFX);
    chunkObject.position.set(x,slopeSurface(seed.x,z)+seed.size*.6+hop,z);
    chunkObject.setRotationFromAxisAngle(seed.spin,time*(3+seed.bounce)*roll+seed.phase);
    chunkObject.scale.setScalar(seed.size*grow+.001);
    chunkObject.updateMatrix();
    chunks.setMatrixAt(i,chunkObject.matrix);
  }
  chunks.instanceMatrix.needsUpdate=true;
  // Churning powder thrown off the front.
  if(dt>0){
    carry.front+=(highDetail?70:34)*roll*dt;
    while(carry.front>=1){
      carry.front--;
      const sx=(Math.random()*2-1)*36,z=front+Math.random()*2;
      snowPool.spawn(center(z)+sx,slopeSurface(sx,z)+Math.random()*5,z,jitter(2),2+Math.random()*4,avalancheSpeed+3+Math.random()*6,
        1+Math.random()*.6,.6+Math.random()*.8,2.2,palette.snow,.75,1.2,2,.01);
    }
  }
  return behind;
}
const puffSortPos=new Float32Array(PUFFS*3),puffSortInfo=new Float32Array(PUFFS*4);
function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
resize();
return {
  resize,
  render(r,mode,dt,time){
    dt=Math.max(0,Math.min(dt||0,.1));
    const idle=mode==='ready'||mode==='charge';
    const ride=mode==='ride';
    const wx=center(r.z)+r.x,wy=height(r.z);
    const landed=r.y<=r.ground+.1;
    const reset=!initialized||r.z<lastZ;
    const reduce=!!motionQuery?.matches;
    const land=r.land??0,impact=clamp01(r.landImpact??.55),combo=r.combo??0;
    const frenzy=(r.frenzy??0)>0,buried=!!r.buried;
    if(reset){
      clearTracks();
      snowPool.clear();glowPool.clear();
      lastStamp=-1;boostFX=0;iceFX=0;frenzyFX=0;tuckFX=0;squash=0;squashVel=0;wobbleTime=9;
      wagAmp=0;happyTime=0;trauma=0;kick=kickVel=dip=dipVel=0;roll=0;
      lastBoost=r.boost??0;lastLand=land;lastImpact=r.impact??0;lastIceHit=r.iceHit??0;lastNearMiss=r.nearMiss??0;
      lastSpin=r.spinAngle??0;lastVx=r.vx??0;latAccel=0;scarfLength=3+Math.min(5,combo);
      hatSpring.bx=1.3;hatSpring.bz=1.1;hatSpring.vx=hatSpring.vz=0;
      reseedFlakes(wx,wy,r.z);
    }
    // Edge-triggered events from the simulation state.
    const landing=!reset&&land>lastLand+.25;
    const turboStart=!reset&&(r.boost??0)>lastBoost+.5;
    const bumped=!reset&&(r.impact??0)>lastImpact+.3;
    const iceSplash=!reset&&(r.iceHit??0)>lastIceHit+.3;
    const nearMiss=!reset&&(r.nearMiss??0)>lastNearMiss+.3;
    lastLand=land;lastBoost=r.boost??0;lastImpact=r.impact??0;lastIceHit=r.iceHit??0;lastNearMiss=r.nearMiss??0;
    boostFX+=(Number(r.boost>0)-boostFX)*ease(9,dt);
    iceFX+=(Number(r.iceBoost>0)-iceFX)*ease(11,dt);
    frenzyFX+=(Number(frenzy)-frenzyFX)*ease(frenzy?6:2,dt);
    tuckFX+=(Number(!!r.tuck&&landed&&!idle)-tuckFX)*ease(8,dt);
    const splashing=Math.min(1,(r.iceHit??0)*2.7);
    const flowFX=Math.max(boostFX,iceFX*.68,frenzyFX*.8);
    const speed=r.v??0,speedN=Math.min(1,speed/44);
    const steering=Math.atan2(r.vx,speed+8);
    const goalYaw=Math.PI+(idle?0:steering);
    yaw=reset?goalYaw:yaw+(goalYaw-yaw)*ease(11,dt);
    if(dt>0){
      const spinStep=(r.spinAngle??0)-lastSpin;
      spinRate=Math.abs(spinStep)>2?0:Math.max(-14,Math.min(14,spinStep/dt));
      latAccel+=(((r.vx??0)-lastVx)/dt-latAccel)*ease(10,dt);
    }
    lastSpin=r.spinAngle??0;lastVx=r.vx??0;
    if(landing){
      const grade=r.landGrade;
      squash=-(.1+.1*impact);squashVel=0;
      trauma=Math.min(1,trauma+.18+.42*impact);
      dipVel-=2.2+5*impact;
      hatSpring.vx+=hatSpring.dirX*(3+6*impact);hatSpring.vz+=hatSpring.dirZ*(3+6*impact);
      hatSpring.pomV-=3+5*impact;
      wagAmp=Math.max(wagAmp,.35+.25*impact);wagRate=12;
      if(grade==='perfect'){happyTime=1;wagAmp=.62;wagRate=26}
      if(grade==='sloppy')wobbleTime=0;
    }
    if(bumped){trauma=Math.min(1,trauma+.5);wobbleTime=Math.min(wobbleTime,.25)}
    if(iceSplash)trauma=Math.min(1,trauma+.42);
    if(turboStart){kickVel+=110;trauma=Math.min(1,trauma+.15)}
    trauma=Math.max(0,trauma-dt*1.15);
    // Landing squash and stretch, with a slight stretch while rising.
    const stretchGoal=landed?0:Math.max(-.04,Math.min(.06,(r.vy??0)*.006));
    spring(squash,squashVel,stretchGoal,17,.3,dt);squash=springOut[0];squashVel=springOut[1];
    wobbleTime+=dt;
    const wobble=wobbleTime<1.4?Math.sin(wobbleTime*17)*Math.exp(-wobbleTime*3.6)*.3:0;
    const grab=idle||landed?0:(r.grabPose??0);
    const superman=idle||landed?0:(r.supermanPose??0);
    const noHander=idle||landed?0:(r.noHanderPose??0);
    pipBody.position.set(0,superman*3.34+noHander*1.72-tuckFX*.16,-superman*.37+noHander*.42-tuckFX*.12);
    pipBody.rotation.set(-superman*2.85-noHander*.13-tuckFX*.38,0,wobble*.7);
    pipBody.scale.set(1-squash*.25,(1+squash*.5)*(1-tuckFX*.06),1-squash*.25);
    pipBody.updateMatrix();
    tilt.scale.set(1-squash*.5,1+squash,1-squash*.5);
    const spinYaw=-((r.spinAngle??0)+(r.ridingBackward?Math.PI:0));
    rider.rotation.y=yaw+spinYaw+wobble*.25;
    rider.position.set(wx,wy+r.y+.12+(idle?Math.sin(time*4)*.025:0)-buriedFX*1.05,r.z);
    // Blink while respawning after a building crash.
    rider.visible=!(r.respawn>0&&Math.floor(time*9)%2===0);
    const lean=idle?Math.sin(time*2.5)*.035:-r.vx*.031;
    tilt.rotation.z=r.angle+lean+wobble+Math.sin(time*53)*(r.impact*.035+splashing*.035);
    const slopeAngle=Math.atan2(height(r.z+8)-wy,8);
    tilt.rotation.x=landed?(idle?-.07:slopeAngle*Math.cos(spinYaw)):Math.max(-.22,Math.min(.22,-r.vy*.022))+grab*.32;
    for(let i=0;i<flippers.length;i++){
      const side=i===0?-1:1;
      const flipper=flippers[i];
      flipper.position.set(side*(.65+noHander*.31+(side<0?superman*.30:0)),
        1.25+(noHander+(side<0?superman:0))*.22,0);
      flipper.scale.y=.55;
      flipper.rotation.set((idle?.08:r.braking?.27:-.10)+Math.sin(time*6+i)*.08+tuckFX*.55,0,
        side*(.5+(idle?.16:landed?.13:.43)+Math.sin(time*(idle?5:12)+i*.8)*.09+grab*.28+noHander*.66+(side<0?superman*.72:0)-tuckFX*.3));
      if(side===1&&grab>0){
        flipper.position.lerp(grabCenter,grab);
        flipper.quaternion.slerp(grabQuaternion,grab);
      }
      if(side===1&&superman>0){
        // Transform the sled's front grip into the independently rotating body.
        frontGripBody.copy(frontGrip.position).applyMatrix4(bodyInverse.copy(pipBody.matrix).invert());
        reachDirection.subVectors(frontShoulder,frontGripBody);
        const halfLength=reachDirection.length()*.5;
        reachCenter.copy(frontGripBody).addScaledVector(reachDirection,.5);
        reachRotation.setFromUnitVectors(armUp,reachDirection.normalize());
        flipper.position.lerp(reachCenter,superman);
        flipper.quaternion.slerp(reachRotation,superman);
        flipper.scale.y+=(halfLength-flipper.scale.y)*superman;
      }
    }
    rider.updateMatrixWorld(true);
    // Hat: wind from travel (in Pip's frame), float in the air, lag in turns and spins.
    pipBody.getWorldQuaternion(bodyQ).invert();
    wind.set(0,0,-1).applyQuaternion(bodyQ);
    const windXZ=Math.hypot(wind.x,wind.z)||1;
    const windPush=idle?0:Math.min(1.2,speed/40);
    const restSide=.8-windPush*.12,restBack=.62*(1-windPush*.5);
    let sideGoal=restSide+wind.x/windXZ*windPush*.95+latAccel*.012-spinRate*.05;
    let backGoal=restBack+wind.z/windXZ*windPush*.95;
    const dirLen=Math.hypot(sideGoal,backGoal)||1;
    let bendGoal=(idle?1.95:1.95-.5*windPush)+(idle?Math.sin(time*1.4)*.08:0);
    if(!landed&&!idle)bendGoal-=Math.max(0,Math.min(.95,.3-(r.vy??0)*.055));
    bendGoal+=speedN*(Math.sin(time*13.1)*.07+Math.sin(time*21.7)*.04)+tuckFX*.15;
    sideGoal+=speedN*Math.sin(time*9.3)*.12;
    spring(hatSpring.bx,hatSpring.vx,sideGoal/dirLen*bendGoal,9.5,.32,dt);hatSpring.bx=springOut[0];hatSpring.vx=springOut[1];
    spring(hatSpring.bz,hatSpring.vz,backGoal/dirLen*bendGoal,9.5,.32,dt);hatSpring.bz=springOut[0];hatSpring.vz=springOut[1];
    spring(hatSpring.pom,hatSpring.pomV,0,22,.25,dt);hatSpring.pom=springOut[0];hatSpring.pomV=springOut[1];
    hatSpring.pom=Math.max(-.35,Math.min(.35,hatSpring.pom));
    buildHat(time);
    // Tail: happy wiggles on landings, tricks and frenzy.
    const tricking=!landed&&(grab>.2||superman>.2||noHander>.2||Math.abs(spinRate)>2||r.rotation>0);
    if(tricking){wagAmp=Math.max(wagAmp,.3);wagRate=Math.max(wagRate,15)}
    if(frenzy||happyTime>0){wagAmp=Math.max(wagAmp,.55);wagRate=26}
    happyTime=Math.max(0,happyTime-dt);
    wagAmp*=Math.exp(-dt*(frenzy||happyTime>0?0:2.4));
    if(!frenzy&&happyTime<=0&&wagRate>12)wagRate+=(12-wagRate)*ease(3,dt);
    wagPhase+=dt*wagRate;
    const idleWag=idle?Math.max(0,Math.sin(time*.9))*.22:0;
    tailPivot.rotation.set(-.12-wagAmp*.25*Math.abs(Math.sin(wagPhase))-tuckFX*.2,
      Math.sin(wagPhase)*wagAmp+Math.sin(time*6)*idleWag,0);
    // Camera: speed FOV, look-ahead, carve roll, turbo kick, landing dip and trauma shake.
    const hype=Math.max(boostFX,frenzyFX);
    let fovGoal=idle?55:58+15*speedN+10*hype+iceFX*3;
    if(reduce&&!idle)fovGoal=58+(fovGoal-58)*.5;
    if(reset){fov=fovGoal;fovVel=0}
    spring(fov,fovVel,fovGoal,12,1,dt);fov=springOut[0];fovVel=springOut[1];
    spring(kick,kickVel,0,10,.45,dt);kick=springOut[0];kickVel=springOut[1];
    spring(dip,dipVel,0,11,.55,dt);dip=springOut[0];dipVel=springOut[1];
    const distance=idle?8.8:9.3+Math.min(2.4,speed*.055)+boostFX*1.7+kick*.14;
    desired.set(wx-r.vx*.18,wy+(idle?6.6:6.75)+r.y*.45-land*.28+superman*.55+noHander*.4,r.z-distance);
    target.set(center(r.z+29)+r.x*(idle?.74:.52)+(idle?0:r.vx*.45),height(r.z+29)+2.6+r.y*.26+superman*.62+noHander*.43,r.z+29);
    if(idle)target.set(wx,wy+1.6,r.z+2);
    const behind=updateAvalanche(r,dt,time,reset);
    if(idle&&behind<170){
      // Ready view: swing round so the rumbling wall is visible up the mountain behind Pip.
      const q=smooth(170,120,behind);
      tmp.set(wx+6.5,wy+3.6,r.z+9.5);tmp2.set(wx-1.5,height(r.z-16)+4.5,r.z-16);
      desired.lerp(tmp,q);target.lerp(tmp2,q);
    }else if(!idle){
      target.y+=avalancheClose*2;
    }
    if(buriedFX>.001){
      tmp.set(wx+5,wy+3.4,r.z+13.5);tmp2.set(wx,wy+3.2,r.z-4);
      desired.lerp(tmp,buriedFX);target.lerp(tmp2,buriedFX);
    }
    if(reset){
      cam.copy(desired);
      look.copy(target);
    }else{
      cam.lerp(desired,ease(7,dt));
      look.lerp(target,ease(6,dt));
    }
    // Never let the chase camera sink inside the avalanche front.
    if(!idle&&buriedFX<.5&&cam.z<avalancheFront+3.5)cam.z=avalancheFront+3.5;
    const rollGoal=idle||reduce?0:Math.max(-.14,Math.min(.14,lean*.35));
    roll+=(rollGoal-roll)*ease(6,dt);
    const rumble=behind<999&&!buried?.62*clamp01(1-behind/60):0;
    const shake=reduce?0:Math.pow(Math.max(trauma,rumble),2);
    const st=time*21;
    camera.position.copy(cam);
    camera.position.y+=dip*(reduce?.5:1)+shake*.22*wave(st,3);
    camera.position.x+=shake*.22*wave(st,5);
    camera.lookAt(look);
    camera.rotateZ(roll+shake*.05*wave(st*.9,13));
    camera.rotateY(shake*.035*wave(st,1));
    camera.rotateX(shake*.03*wave(st,7));
    let vertical=fov+kick*(reduce?.5:1);
    if(camera.aspect<1)vertical=2*Math.atan(Math.tan(vertical*Math.PI/360)*Math.pow(1/camera.aspect,.3))*360/Math.PI;
    vertical=Math.min(95,vertical);
    if(Math.abs(camera.fov-vertical)>.02){
      camera.fov=vertical;
      camera.updateProjectionMatrix();
    }
    if(reset||dt<=0)camVel.set(0,0,0);
    else camVel.lerp(tmp.subVectors(camera.position,lastCam).divideScalar(dt),ease(12,dt));
    lastCam.copy(camera.position);
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    // Snow mist thickens as the avalanche closes in.
    veil.visible=mistFX>.004||avalancheClose>.004;
    veilMat.uniforms.top.value=avalancheClose*.38;
    veilMat.uniforms.amount.value=Math.min(.9,Math.pow(mistFX,1.6)*.42*(1-buriedFX*.5));
    veilMat.uniforms.time.value=time;
    scene.fog.color.copy(palette.fogBase).lerp(palette.mist,mistFX*.85);
    scene.fog.density=(highDetail?.0019:.00265)+mistFX*mistFX*.024;
    if(mound.visible){
      mound.position.set(wx,wy+r.ground-.1,r.z);
      mound.scale.set(2.3*buriedFX,1.45*buriedFX,2.5*buriedFX);
    }
    initialized=true;
    lastZ=r.z;
    for(const {o,z} of scenery)o.visible=o.children.length>0&&z>r.z-72&&z<r.z+viewDistance;
    for(const {objects,z,casts} of staticBatches){
      objects.visible=z+125>r.z-62&&z<r.z+viewDistance;
      objects.castShadow=casts&&objects.visible&&z+125>r.z-35&&z<r.z+100;
    }
    sun.position.set(wx-34,wy+59,r.z-24);
    sun.target.position.set(wx,wy,r.z+28);
    let visibleCoins=0;
    for(const coin of coins){
      if(r.used.has(coin.id))continue;
      const homing=r.magnetized?.get(coin.id);
      const point=homing??coin;
      if(point.z<r.z-15||point.z>r.z+230)continue;
      coinTransform.position.set(center(point.z)+point.x,height(point.z)+point.y,point.z);
      coinTransform.rotation.set(0,time*(homing?10:3.6)+coin.z*.16,.12);
      coinTransform.scale.setScalar(homing?.86:1.06);
      coinTransform.updateMatrix();
      coinDisk.setMatrixAt(visibleCoins,coinMatrix.multiplyMatrices(coinTransform.matrix,coinDiskTransform.matrix));
      coinRim.setMatrixAt(visibleCoins,coinTransform.matrix);
      coinCenter.setMatrixAt(visibleCoins,coinMatrix.multiplyMatrices(coinTransform.matrix,coinCenterTransform.matrix));
      visibleCoins++;
    }
    for(const part of coinMeshParts){
      part.count=visibleCoins;
      part.instanceMatrix.needsUpdate=true;
    }
    for(const {root,lights,route} of trickRings){
      root.visible=route.z>r.z-22&&route.z<r.z+350&&!r.used.has(route.id);
      lights.rotation.z=time*.58;
    }
    for(const {strip,baseMesh,boltsMesh,shine} of pads){
      const visible=strip.z>r.z-30&&strip.z<r.z+290;
      baseMesh.visible=visible;
      boltsMesh.visible=visible;
      const discharged=r.used.has(strip.id);
      shine.emissiveIntensity=discharged?.12:1.05+Math.sin(time*5-strip.z)*.24;
    }
    for(const {hole,patches} of openHoles){
      const visible=hole.z>r.z-30&&hole.z<r.z+290;
      for(const patch of patches)patch.visible=visible;
    }
    splash.visible=splashing>0;
    splash.position.set(wx,wy+.24,r.z-.9);
    splash.rotation.x=-Math.PI/2-slopeAngle;
    splash.scale.setScalar(1.1+(1-splashing)*1.6);
    splashMaterial.opacity=splashing*.8;
    // Scarf follows the rider; its length grows with the jump chain.
    scarfLength+=(3+Math.min(5,combo)-scarfLength)*ease(4,dt);
    bodyCenter.set(0,1.2,0).applyMatrix4(pipBody.matrixWorld);
    updateScarf(dt,time,idle?0:speed,landed,wy+r.ground,reset);
    // Particles.
    const detail=highDetail?1:.55;
    if(dt>0){
      const groundY=wy+r.ground;
      if(ride&&landed&&!buried){
        const carve=Math.min(1,Math.abs(r.vx)/9),turn=Math.sign(r.vx)||1;
        carry.spray+=detail*((r.braking?320:0)+carve*320*Math.min(1,speedN*1.3)+40*speedN)*dt;
        while(carry.spray>=1){
          carry.spray--;
          const braking=r.braking&&Math.random()<.6;
          const side=braking||Math.random()>carve*1.6?(Math.random()<.5?-1:1):-turn;
          const out=braking?3+Math.random()*4:2.5+carve*5*Math.random();
          snowPool.spawn(wx+side*(1+Math.random()*.25),groundY+.15+Math.random()*.2,r.z+jitter(.7),
            side*out+r.vx*.5,(braking?2:1.4)+Math.random()*(braking?3.5:2.5+carve*2.5),speed*(braking?.9:.55+Math.random()*.3),
            .3+Math.random()*.3,.08+Math.random()*.1,.26+carve*.16,Math.random()<.4?palette.shade:palette.snow,.95,1.8,9,.02);
        }
      }
      if(landing){
        burst(snowPool,Math.round(detail*(16+60*impact)),wx,groundY+.2,r.z,3+6*impact,1.5+2.5*impact,speed*.8,
          .75,.3+.3*impact,1.25,palette.snow,palette.shade,.85,3.2,2.2,0);
        if(r.landGrade==='perfect'){
          for(let i=0;i<Math.round(detail*60);i++){
            const a=Math.random()*TAU,u=Math.random()*2-1,s=3+Math.random()*5,h=Math.sqrt(1-u*u);
            glowPool.spawn(wx+jitter(.6),wy+r.y+1.4+jitter(.5),r.z+jitter(.6),Math.cos(a)*h*s,Math.abs(u)*s+2,speed*.95+Math.sin(a)*h*s,
              .7+Math.random()*.5,.32+Math.random()*.25,.08,Math.random()<.65?palette.gold:palette.white,1,2.3,3,.004,1);
          }
        }
      }
      if(ride&&(r.boost>0||r.iceBoost>0)&&!buried){
        carry.trail+=detail*150*dt;
        while(carry.trail>=1){
          carry.trail--;
          fromRider(jitter(.9),.3+Math.random()*.9,1.1+Math.random()*.4);
          glowPool.spawn(tmp.x,tmp.y,tmp.z,jitter(1.2),Math.random()*1.2,speed*(.8+Math.random()*.1),
            .35+Math.random()*.25,.22+Math.random()*.16,.04,Math.random()<.6?palette.ice:palette.white,.95,1.5,.5,.006,Math.random()<.55?1:0);
        }
      }
      if(ride&&frenzyFX>.05&&!buried){
        carry.frenzy+=detail*170*frenzyFX*dt;
        while(carry.frenzy>=1){
          carry.frenzy--;
          const pick=Math.random(),color=pick<.5?palette.gold:pick<.8?palette.green:palette.violet;
          const edge=Math.random()<.5?-1:1;
          fromRider(edge*(1.05+jitter(.15)),.3+Math.random()*.5,.2+Math.random()*.6);
          glowPool.spawn(tmp.x,tmp.y,tmp.z,jitter(.5),.2+Math.random()*.7,speed*(.9+Math.random()*.06),
            .5+Math.random()*.35,.2+Math.random()*.14,.05,color,.95,1.4,-.4,.004,Math.random()<.4?1:0);
        }
      }
      if(nearMiss)for(let i=0;i<Math.round(detail*14);i++){
        const side=Math.random()<.5?-1:1;
        snowPool.spawn(wx+side*(1.2+Math.random()),wy+r.y+.5+Math.random()*1.5,r.z+1,side*2,.5,speed*.35,.35,.12,.05,palette.white,.9,1,0,.05);
      }
      if(behind<45&&!buried&&ride){
        carry.blow+=detail*170*(1-behind/45)*dt;
        while(carry.blow>=1){
          carry.blow--;
          snowPool.spawn(wx+jitter(10),wy+r.y+Math.random()*6,r.z-8+Math.random()*12,jitter(1.5),jitter(1),speed+9+Math.random()*12,
            .7,.12+Math.random()*.12,.25,palette.snow,.75,.2,1,.035);
        }
      }
      snowPool.update(dt,camVel,time);
      glowPool.update(dt,camVel,time);
    }else if(reset){snowPool.update(0,ZERO,time);glowPool.update(0,ZERO,time)}
    updateFlakes(dt,time,wx,wy,r.z,reduce?.006:.012+boostFX*.008);
    const tick=Math.floor(time*30);
    if(ride&&landed&&tick!==lastStamp&&!buried){
      for(let i=0;i<2;i++){
        const z=r.z-.75;
        stamp.position.set(wx+(i?-.63:.63),height(z)+r.ground+.09,z);
        stamp.rotation.set(-slopeAngle,-steering,0);
        stamp.updateMatrix();
        tracks.setMatrixAt(tick%24*2+i,stamp.matrix);
      }
      lastStamp=tick;
      tracks.instanceMatrix.needsUpdate=true;
    }
    landingRing.visible=land>0;
    landingRing.position.set(wx,wy+r.ground+.1,r.z);
    landingRing.scale.setScalar(.85+(1-land)*2.25);
    // Ghost of the best run.
    const g=r.ghost;
    let ghostAlpha=0;
    if(g&&Number.isFinite(g.z)){
      const gx=center(g.z)+(g.x??0),gy=height(g.z)+(g.y??0)+.12;
      ghostAlpha=smooth(2.2,4.5,Math.hypot(gx-wx,gy-(wy+r.y),g.z-r.z));
      if(ghostAlpha>0){
        ghost.position.set(gx,gy,g.z);
        ghost.rotation.y=Math.PI-(g.spinAngle??0);
        ghostTilt.rotation.set(Math.atan2(height(g.z+8)-height(g.z),8),0,g.angle??0);
      }
    }
    ghost.visible=ghostAlpha>.01;
    ghostMat.uniforms.opacity.value=.72*ghostAlpha;
    streaks.visible=flowFX>.035&&!idle;
    streakMaterial.color.set(frenzyFX>boostFX&&frenzyFX>iceFX?0xffe7a0:iceFX>boostFX?0x9bfff5:0xffffff);
    streakMaterial.opacity=flowFX*.73;
    for(let i=0;i<streakCount&&streaks.visible;i++){
      const seed=seeds[i],travel=(time*2.1+seed.phase)%1,offset=47-travel*60;
      const z=r.z+offset;
      const x=wx+seed.side*seed.spread*(.76+travel*.67);
      const y=height(z)+seed.lift+r.y*.2;
      const idx=i*6;
      streakPos[idx]=x+seed.side*.20;
      streakPos[idx+1]=y;
      streakPos[idx+2]=z;
      streakPos[idx+3]=x;
      streakPos[idx+4]=y+seed.length*.16;
      streakPos[idx+5]=z+seed.length*(.9+flowFX);
    }
    if(streaks.visible)streakGeo.attributes.position.needsUpdate=true;
    renderer.render(scene,camera);
  },
  dispose(){
    for(const item of disposables)item.dispose();
    const seen=new Set();
    scene.traverse(object=>{
      if(object.geometry&&!seen.has(object.geometry)){seen.add(object.geometry);object.geometry.dispose()}
      for(const material of [].concat(object.material??[])){
        if(seen.has(material))continue;
        seen.add(material);
        for(const value of Object.values(material))if(value?.isTexture)value.dispose();
        for(const uniform of Object.values(material.uniforms??{}))if(uniform.value?.isTexture)uniform.value.dispose();
        material.dispose();
      }
    });
    renderer.dispose();
  }
};
}
