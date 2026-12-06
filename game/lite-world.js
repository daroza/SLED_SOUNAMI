import { LENGTH, center, coins, height, ramps, rings, rooftops } from './course.mjs?v=302';
import * as course from './course.mjs?v=302';
import { createAlpineSky } from './alpine-sky.js?v=302';

const TAU = Math.PI * 2;
const iceColors = ['#578fac', '#67a6c2', '#75b6ce', '#60aac5', '#5485aa'];
const signs = [[-10, 15, 'SUMMIT'], [10, 460, 'FROZEN STREAM'], [-10, 960, 'JUMP VALLEY'], [10, 1445, 'CHRISTMAS VILLAGE']];
const cabins = [[-28,1448],[29,1474],[24,1523],[-23,1560],[26,1620],[-23,1679],[-26,1743],[30,1750],[24,1785],[28,1833],[-35,1882],[-23,1100],[-23,1235],[-23,1370]];

function noise(n) {
  const value = Math.sin(n * 127.1 + 91.7) * 43758.5453;
  return value - Math.floor(value);
}

function surface(x, z) {
  const shoulder = Math.max(0, Math.abs(x) - 13);
  return height(z) + Math.pow(shoulder, .8) * .33 + Math.sin(z * .025 + x * .1) * Math.min(5, shoulder * .12);
}

export function createLiteWorld(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const panorama = createAlpineSky();
  let width, tall, pixelRatio, focal, camX, camY, camZ, pitch, lastZ;
  let forwardY, forwardZ;
  const scenery = [];
  // Secondary-motion state for Pip, the scarf, the avalanche and the camera.
  const fx = {
    squash: 0, squashV: 0, wobble: 9, hatX: .72, hatXV: 0, hatY: 0, hatYV: 0, pom: 0, pomV: 0,
    wag: 0, wagRate: 12, wagPhase: 0, happy: 0, tuck: 0, frenzy: 0, buried: 0, scarf: 3,
    lastLand: 0, lastVx: 0, accel: 0, mist: 0, close: 0, front: -1e9, shake: 0, sparkle: 0,
  };
  const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const spring = (key, vel, goal, omega, zeta, dt) => {
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    for (let i = 0; i < steps; i++) { fx[vel] += (omega * omega * (goal - fx[key]) - 2 * zeta * omega * fx[vel]) * h; fx[key] += fx[vel] * h; }
  };
  const SCARF_COLORS = ['#d0283a', '#fff4e2', '#22955a', '#fff4e2'];

  function add(z, draw) { scenery.push({ z, draw }); }

  function resize() {
    width = canvas.clientWidth || innerWidth;
    tall = canvas.clientHeight || innerHeight;
    pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(tall * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function project(x, y, z) {
    const dy = y - camY;
    const dz = z - camZ;
    const depth = dy * forwardY + dz * forwardZ;
    if (depth < .85) return null;
    const scale = focal / depth;
    return [width * .5 + (camX - x) * scale, tall * .46 - (dy * forwardZ - dz * forwardY) * scale, scale];
  }

  function point(x, z, rise = 0) {
    return project(center(z) + x, height(z) + rise, z);
  }

  function polygon(points, color) {
    if (points.some(p => !p)) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  function ellipse(x, y, rx, ry, color, tilt = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, TAU);
    ctx.fill();
  }

  function line(points, color, size) {
    if (points.some(p => !p)) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
  }

  function terrain(z) {
    const bands = [-315, -61, -23, -12, 12, 23, 61, 315];
    const near = camZ + .15;
    const rows = [near, Math.floor(near / 5) * 5 + 5];
    while (rows.at(-1) < z + 630) {
      const depth = rows.at(-1);
      const gap = depth < z + 75 ? 5 : depth < z + 195 ? 10 : depth < z + 375 ? 20 : 35;
      rows.push(depth + gap);
    }
    const row = depth => bands.map(x => project(center(depth) + x, surface(x, depth), depth));
    let next = row(rows.at(-1));
    for (let index = rows.length - 2; index >= 0; index--) {
      const depth = rows[index];
      const current = row(depth);
      const fog = Math.min(1, Math.max(0, (depth - z) / 630));
      const shade = Math.round(14 * fog + 2 * Math.sin(depth * .058));
      const piste = `rgb(${241 - shade} ${249 - shade} ${250 - Math.round(shade * .45)})`;
      const left = `rgb(${208 - shade} ${228 - shade} ${239 - Math.round(shade * .5)})`;
      const right = `rgb(${219 - shade} ${235 - shade} ${244 - Math.round(shade * .4)})`;
      const colors = ['#b2cedf', left, right, piste, right, left, '#b8d2e0'];
      for (let i = 0; i < bands.length - 1; i++) {
        polygon([current[i], current[i + 1], next[i + 1], next[i]], colors[i]);
      }
      next = current;
    }

    for (let d = Math.floor((z + 110) / 6) * 6; d > Math.max(near, z - 10); d -= 6) {
      const x = (noise(d * 3) - .5) * 39;
      if (d >= course.STREAM_START && d <= course.STREAM_END && Math.abs(x - course.streamCenter(d)) < course.STREAM_HALF_WIDTH) continue;
      const p = point(x, d, .14);
      if (p && p[2] > 5) ellipse(p[0], p[1], p[2] * (.06+noise(d)*.25), p[2] * .045, '#d5e6ed');
    }
  }

  function stream(z, time, used) {
    const { STREAM_START: start, STREAM_END: end, STREAM_HALF_WIDTH: edge, streamCenter, iceStrips, fishingHoles } = course;
    if (!streamCenter || z + 485 < start || camZ + 2 > end) return;
    const near = Math.max(start, camZ + .15);
    const far = Math.min(end, Math.ceil((z + 485 - start) / 5) * 5 + start);
    const icePoint = (x, d, rise = .055) => point(streamCenter(d) + x, d, rise);
    const quad = (left, right, a, b, color, rise) =>
      polygon([icePoint(left,a,rise),icePoint(right,a,rise),icePoint(right,b,rise),icePoint(left,b,rise)],color);

    for (let d=far; d>near; ) {
      const a=Math.max(near,Math.floor((d-start-.001)/5)*5+start);
      const shift=(noise(a)-.5)*edge*.42;
      const endShift=(noise(d)-.5)*edge*.42;
      const bright=iceColors[1+Math.floor(noise(a+43)*3)];
      quad(-edge-.73,edge+.73,a,d,'#f5fbfd',.035);
      quad(-edge-.2,edge+.2,a,d,'#c4e6ef',.048);
      quad(-edge,edge,a,d,bright);
      const crown=icePoint((shift+endShift)*.5,(a+d)*.5,.068);
      polygon([icePoint(-edge,a),icePoint(shift,a),crown,icePoint(-edge,d)],iceColors[0]);
      polygon([icePoint(edge,a),icePoint(edge,d),icePoint(endShift,d),crown],iceColors[2]);
      polygon([icePoint(-edge,d),icePoint(endShift,d),crown],iceColors[4]);
      for (const side of [-1,1]){
        const x=side*edge;
        line([icePoint(x,a,.09),icePoint(x,d,.09)],side<0?'#d3eef1':'#a6d6e6',1.2);
      }
      const p=icePoint(shift,a,.08);
      if(p&&p[2]>.95&&noise(a+9)>.32) {
        const side=noise(a+2)>.5?1:-1;
        const crack=[icePoint(side*edge*.93,d,.08),icePoint(side*edge*.49,a+(d-a)*.53,.08),p];
        line(crack,'rgba(232,249,248,.46)',Math.max(.6,p[2]*.023));
        if(noise(a)>.52) line([crack[1],icePoint(side*edge*.12,d-.15,.08)],'rgba(232,249,248,.35)',Math.max(.5,p[2]*.017));
      }
      d=a;
    }
    if (near===start) quad(-edge,edge,start,Math.min(start+.48,end),'#cbe9ef',.075);
    if (far===end) quad(-edge,edge,Math.max(end-.48,start),end,'#cbe9ef',.075);

    for (const pad of iceStrips) {
      const a=pad.z-pad.length*.5, b=pad.z+pad.length*.5;
      if (a<camZ+3 || a>far) continue;
      const w=pad.width*.5;
      const at=(x,d,rise=.115)=>point(pad.x+x,d,rise);
      const p=at(0,pad.z);
      if (!p) continue;
      const spent=used.has(pad.id);
      polygon([at(-w-.16,a-.24),at(w+.16,a-.24),at(w+.16,b+.24),at(-w-.16,b+.24)],spent?'#bde6eb':'#a6ffeb');
      polygon([at(-w,a),at(w,a),at(w,b),at(-w,b)],spent?'#427994':'#216c87');
      for(const side of [-1,1]) {
        line([at(side*w*.85,a+.3),at(side*w*.85,b-.3)],spent?'#79bacb':'#5eead8',Math.max(1,p[2]*.075));
      }
      for(let i=0;i<3;i++){
        const d=a+pad.length*(.12+i*.28);
        const nose=d+pad.length*.15;
        const stroke=Math.max(.8,p[2]*(.12+.018*Math.sin(time*7-i)));
        const arrow=[at(-w*.7,d,.13),at(0,nose,.13),at(w*.7,d,.13)];
        if(!spent) line(arrow,'rgba(101,250,221,.45)',stroke*3);
        line(arrow,spent?'#91c8d6':'#dcfff3',stroke);
      }
    }

    for (const hole of fishingHoles) {
      if (hole.z-hole.radius-1<camZ+2 || hole.z>far) continue;
      const circle = (radius,rise) => Array.from({length:27},(_,i)=>{
        const angle=i*TAU/26;
        return point(hole.x+Math.cos(angle)*radius,hole.z+Math.sin(angle)*radius,rise);
      });
      polygon(circle(hole.radius+.25,.091),'#d9f1f0');
      polygon(circle(hole.radius+.10,.099),'#86c5dc');
      const inside=circle(hole.radius,.105);
      polygon(inside,'#1e4b73');
      polygon([...inside.slice(0,14),inside[0]],'#163a5d');
      line(inside.slice(1,10),'#75b4d4',1.1);
      const ripple=circle(hole.radius*(.51+.07*Math.sin(time*2+hole.z)),.113);
      line(ripple.slice(2,11),'rgba(141,212,227,.55)',1.25);
    }
  }

  function fishingMarker(hole,time) {
    const sign = hole.x >= course.streamCenter(hole.z) ? 1 : -1;
    const x=hole.x+sign*(hole.radius+.29), z=hole.z+.22;
    const foot=point(x,z,.11), flag=point(x,z,2.15);
    if(!flag || flag[2]<.64) return;
    const unit=flag[2];
    const tip=point(x-sign*.66,z+.38,2.06+Math.sin(time*3+z)*.09);
    line([foot,flag],'#644c54',Math.max(1,unit*.083));
    polygon([flag,tip,point(x,z,1.59)],'#ff9958');
    line([flag,tip],'#ffe1ae',Math.max(.75,unit*.05));
    const rodBase=point(x+sign*.18,z,.21);
    const rodTip=point(hole.x-sign*hole.radius*.15,hole.z+.19,1.08);
    line([rodBase,point(x-sign*.53,z,.73),rodTip],'#634d51',Math.max(.7,unit*.057));
    line([rodTip,point(hole.x-sign*hole.radius*.15,hole.z+.19,.16)],'rgba(235,249,245,.87)',Math.max(.65,unit*.027));
    const bobber=point(hole.x-sign*hole.radius*.15,hole.z+.19,.145);
    if(bobber) ellipse(bobber[0],bobber[1],Math.max(.65,unit*.065),Math.max(.5,unit*.045),'#ffa777');
  }

  function tree(x, z, size, festive) {
    const p = project(center(z) + x, surface(x, z), z);
    if (!p) return;
    const [px, py, s] = p;
    const u = s * size;
    if (u < .55 || px < -u * 5 || px > width + u * 5) return;
    ellipse(px+u*.73,py+u*.13,u*2.1,u*.42,'rgba(66,103,129,.19)',-.13);
    ctx.fillStyle = '#725a53';
    ctx.fillRect(px - u * .19, py - u * 1.66, u * .39, u * 1.67);
    for (let i = 0; i < 3; i++) {
      const y = py - u * (1.1 + i * 1.23);
      const w = u * (2.1 - i * .42);
      const h = u * (3.1 - i * .38);
      polygon([[px,y-h],[px+w,y-u*.25],[px+w*.86,y+u*.13],[px,y+u*.34],[px-w*.93,y+u*.07],[px-w,y-u*.22]], i % 2 ? '#39736b' : '#285958');
      polygon([[px,y-h],[px+w*.77,y-u*.72],[px+w*.34,y-u*.81],[px,y-u*.66],[px-w*.28,y-u*.89],[px-w*.78,y-u*.74]], '#e9f5f8');
      polygon([[px,y-h],[px+w*.77,y-u*.72],[px+w*.34,y-u*.81],[px,y-u*.66]], '#c7dfeb');
    }
    if (festive) for (let i = 0; i < 9; i++) {
      ellipse(px + (noise(i+z)-.5)*u*2.2, py-u*(1.64+i*.38),u*.115,u*.115,i%2 ? '#ffe1a3' : '#ef796d');
    }
  }

  function cabin(x,z) {
    const p = project(center(z) + x, surface(x,z), z);
    if (!p) return;
    const [px,py,s] = p;
    if (px < -s*6 || px > width+s*6) return;
    ctx.save();
    ctx.translate(px,py);
    ctx.scale(s,s);
    polygon([[-4,0],[3.8,0],[6,-.88],[-1,-1.02]],'rgba(77,112,137,.20)');
    polygon([[-3.6,0],[3.5,0],[3.5,-4.15],[-3.6,-4.15]],'#ad6a5a');
    polygon([[3.5,0],[5.4,-1.13],[5.4,-4.8],[3.5,-4.15]],'#86524f');
    polygon([[1.85,-5.8],[2.65,-6.3],[2.65,-7.45],[1.85,-7.1]],'#93685c');
    line([[1.75,-7.1],[2.75,-7.5]],'#eef7f9',.28);
    polygon([[-4.25,-4.02],[0,-6.8],[4.3,-4.02]],'#895757');
    polygon([[0,-6.8],[2.35,-7.77],[6.05,-4.8],[4.3,-3.99]],'#b6d8e9');
    line([[-4.25,-4.02],[0,-6.8],[4.3,-4.02]],'#eef7fb',.6);
    ctx.fillStyle='#6f5350'; ctx.fillRect(-.56,-2.58,1.12,2.58);
    for (const wx of [-2.3,1.28]) {
      ctx.fillStyle='#784f4e'; ctx.fillRect(wx-.13,-2.75,1.55,1.52);
      ctx.fillStyle='#ffce88'; ctx.fillRect(wx,-2.59,1.28,1.18);
      line([[wx+.64,-2.57],[wx+.64,-1.45]],'#ad7257',.09);
      line([[wx,-2],[wx+1.27,-2]],'#ad7257',.09);
    }
    for (let i=0;i<9;i++) ellipse(-3.45+i*.85,-3.88,.08,.08,i%2 ? '#ffd488':'#f18169');
    ctx.restore();
  }

  function roof(deck,z,end) {
    const start = Math.max(z, camZ + 4);
    if (start >= end) return;
    const left = deck.x - deck.width / 2, right = deck.x + deck.width / 2;
    const top = (x, d) => project(center(d) + x, deck.worldY, d);
    const a = top(left,start), b = top(right,start), c = top(right,end), d = top(left,end);
    polygon([a,b,point(right,start,-.5),point(left,start,-.5)], deck.x<0 ? '#a86c73' : '#5e8894');
    for (const x of [left,right]) {
      polygon([top(x,start),top(x,end),point(x,end,-.3),point(x,start,-.3)], deck.x<0 ? '#8b5a65' : '#4b7483');
      line([top(x,start),top(x,end)],'#b4d9e9',Math.max(1,(a?.[2]||1)*.11));
      const window = project(center(start + (end-start)/2)+x,deck.worldY-1.5,(start+end)/2);
      if (window && window[2] > 1) ellipse(window[0],window[1],window[2]*.35,window[2]*.28,'#ffcb79');
    }
    polygon([a,b,c,d],'#dfeff6');
    if (start === deck.start || end === deck.end) {
      const edge = start === deck.start ? [a,b] : [c,d];
      line(edge,'#ebbf75',Math.max(1,(a?.[2]||1)*.15));
    }
  }

  function ramp(item) {
    const {x,z,width:w,route} = item;
    const start = Math.max(camZ+4,z-8);
    if (start >= z) return;
    const left = x - w / 2, right = x + w / 2;
    const at = (x,d) => point(x,d,(d-z+8)/4);
    const a = at(left,start), b = at(right,start), c = at(right,z), d = at(left,z);
    polygon([a,d,point(left,z)],route?'#4e689a':'#357f98');
    polygon([b,c,point(right,z)],route?'#4e689a':'#357f98');
    polygon([a,b,c,d],route?'#6885bc':'#53b0c2');
    line([a,d],'#a6dfec',Math.max(1,(a?.[2]||1)*.08));
    line([b,c],'#a6dfec',Math.max(1,(b?.[2]||1)*.08));
    for (let i=1;i<=3;i++) {
      const dep=z-8+i*1.83;
      if (dep < start) continue;
      line([at(x-w*.27,dep-.4),at(x,dep+.34),at(x+w*.27,dep-.4)],route?'#ffdc8d':'#e7fbf9',Math.max(1,(at(x,dep)?.[2]||0)*.11));
    }
    line([c,d],route?'#ffe3a3':'#d7f5f8',Math.max(1,(c?.[2]||1)*.12));
  }

  function gate(z,finish=false) {
    const p = point(0,z,8.5);
    if (!p) return;
    const post = finish ? '#bb6669' : '#507986';
    for (const x of [-11,11]) {
      const foot = point(x,z,0), top=point(x,z,9.1);
      line([foot,top],post,p[2]*.36);
      if (finish) for(let j=1;j<9;j+=2) line([point(x,z,j),point(x,z,j+.46)],'#faeee5',p[2]*.4);
    }
    const upper = [point(-11,z,9.45),point(11,z,9.45)];
    const lower = [point(11,z,7.3),point(-11,z,7.3)];
    polygon([...upper,...lower],finish?'#aa535f':'#517984');
    if (p[2] < 3) return;
    ctx.fillStyle='#fff1dd';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font=`800 ${Math.max(8,p[2]*1.29)}px system-ui`;
    ctx.fillText(finish?'FINISH':'SNOWBOUND',p[0],p[1],p[2]*20);
  }

  function makeScenery() {
    for (let z = 20; z < LENGTH + 120; z += 18) {
      for (const side of [-1,1]) {
        const x=side*(15.4+noise(z+side)*32);
        const size=.72+noise(z-side)*.88;
        add(z,()=>tree(x,z,size,z>1400&&noise(z)>.7));
        if (z>130 && noise(z*side) > .38) {
          const d=z+6;
          const farX=side*(31+noise(z)*36);
          add(d,()=>tree(farX,d,size*.86,false));
        }
      }
    }
    for (let z=22;z<LENGTH;z+=34) for (const x of [-12.7,12.7]) {
      add(z,()=>{
        const top=point(x,z,1.72);
        if (!top || top[2]<1) return;
        line([point(x,z),top],'#86aabc',Math.max(.8,top[2]*.075));
        polygon([top,point(x+Math.sign(x)*.63,z,1.57),point(x,z,1.35)], x<0?'#df8180':'#66a5ae');
      });
    }
    for (const [x,z] of cabins) add(z,()=>cabin(x,z));
    for (const item of ramps) add(item.z,()=>ramp(item));
    for (const deck of rooftops) for(let z=deck.start; z<deck.end; z+=5) {
      add(z,()=>roof(deck,z,Math.min(z+5,deck.end)));
    }
    for (const [x,z,label] of signs) add(z,()=>{
      const p=point(x,z,3.5);
      if (!p || p[2]<2) return;
      line([p,point(x,z)],'#8b7066',p[2]*.16);
      ctx.fillStyle='#345f68';
      const w=label.length>12?8:5.7;
      ctx.fillRect(p[0]-p[2]*w/2,p[1]-p[2]*.63,p[2]*w,p[2]*1.26);
      ctx.strokeStyle='#e4b977'; ctx.lineWidth=Math.max(1,p[2]*.07);
      ctx.strokeRect(p[0]-p[2]*w/2,p[1]-p[2]*.63,p[2]*w,p[2]*1.26);
      ctx.fillStyle='#fff0cf';
      ctx.textBaseline='middle'; ctx.textAlign='center'; ctx.font=`800 ${p[2]*.55}px system-ui`;
      ctx.fillText(label,p[0],p[1]);
    });
    for (let z=560; z<LENGTH; z+=210) add(z,()=>{
      const p=point(Math.sin(z)*8,z,.65);
      if(!p || p[2]<1) return;
      const [x,y,s]=p;
      polygon([[x-s*.72,y-s*.64],[x+s*.54,y-s*.64],[x+s*.73,y-s*.89],[x-s*.52,y-s*.89]],'#ed9691');
      polygon([[x+s*.54,y-s*.64],[x+s*.73,y-s*.89],[x+s*.73,y+s*.42],[x+s*.54,y+s*.64]],'#9e4b64');
      ctx.fillStyle='#cd6471'; ctx.fillRect(x-s*.72,y-s*.64,s*1.26,s*1.28);
      ctx.fillStyle='#f7ce89'; ctx.fillRect(x-s*.16,y-s*.64,s*.19,s*1.28);
      ctx.fillRect(x-s*.72,y-s*.08,s*1.26,s*.17);
    });
    add(20,()=>gate(20));
    add(LENGTH,()=>gate(LENGTH,true));
    add(LENGTH,()=>{tree(-18,LENGTH,1.9,true);tree(18,LENGTH,1.9,true);});
  }

  function drawCoin(coin,time,magnet) {
    const p=point(coin.x,coin.z,coin.y);
    if(!p || p[2]<.78) return;
    const [x,y,s]=p;
    if (x < -s || x > width+s) return;
    const turn=.2+.8*Math.abs(Math.cos(time*4+coin.z*.12));
    const radius=Math.max(1.35,s*.46);
    if (magnet && radius>3) ellipse(x,y,radius*1.85,radius*1.85,'rgba(255,210,103,.20)');
    ellipse(x+radius*.09,y+radius*.14,radius*turn,radius,'#ba772e',.11);
    ellipse(x,y,radius*turn,radius,'#ffca58',.11);
    ellipse(x-radius*.025,y-radius*.10,radius*turn*.76,radius*.75,'#ffe49e',.11);
    ellipse(x,y,radius*turn*.57,radius*.59,'#fbb949',.11);
    polygon([[x,y-radius*.34],[x+radius*turn*.26,y],[x,y+radius*.34],[x-radius*turn*.26,y]],'#fff0b3');
  }

  function drawRing(item,time) {
    const p=point(item.x,item.z,item.y);
    if(!p) return;
    const [x,y,s]=p;
    const rad=item.radius*s;
    const points=Array.from({length:37},(_,i)=>{
      const angle=i*TAU/36;
      return point(item.x+Math.cos(angle)*item.radius,item.z,item.y+Math.sin(angle)*item.radius);
    });
    line(points,'rgba(252,181,76,.26)',Math.max(3,rad*.22));
    line(points,'#c78a3e',Math.max(1,rad*.105));
    line(points,'#ffe29a',Math.max(1,rad*.076));
    if (rad < 3) return;
    for(let i=0;i<6;i++){
      const angle=i*TAU/6 + time*.68;
      const q=point(item.x+Math.cos(angle)*item.radius,item.z,item.y+Math.sin(angle)*item.radius);
      if(q) ellipse(q[0],q[1],Math.max(1,s*.13),Math.max(1,s*.13),'#fff5c8');
    }
  }

  function penguin(r,mode,time) {
    if(r.respawn>0&&Math.floor(time*9)%2===0)return; // Blink while respawning after a crash.
    const p=point(r.x,r.z,r.y+.10);
    if(!p) return;
    const [x,y,s]=p;
    const ready=mode==='ready';
    const unit=Math.min(tall*.051,width*.075,s*(ready?.98:1.04));
    const floor=point(r.x,r.z,r.ground+.04);
    if(floor) ellipse(floor[0]+unit*.25,floor[1]+unit*.12,unit*1.29,unit*.31,`rgba(53,88,116,${Math.max(.055,.23-(r.y-r.ground)*.014)})`,-.05);
    if(r.land>0&&floor) {
      const rad=unit*(1.21+(1-r.land)*2.6);
      ctx.strokeStyle=`rgba(227,251,255,${r.land*.9})`;
      ctx.lineWidth=Math.max(1,unit*.07);
      ctx.beginPath();ctx.ellipse(floor[0],floor[1],rad,rad*.26,0,0,TAU);ctx.stroke();
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(unit,unit);
    const wobble = fx.wobble < 1.4 ? Math.sin(fx.wobble*17)*Math.exp(-fx.wobble*3.6)*.28 : 0;
    ctx.translate(0,fx.buried*1.05);
    ctx.rotate(wobble);
    ctx.scale(1-fx.squash*.5,1+fx.squash);
    ctx.rotate(r.vx*.026);
    ctx.translate(0,-1.11);
    ctx.scale(1,1- Math.sin(r.angle||0)*.32);
    ctx.rotate(r.angle || 0);
    ctx.translate(0,1.11);
    if (r.boost>0) {
      const pulse=.8+.2*Math.sin(time*35);
      polygon([[-.77,-.22],[.61,-.19],[.43,.71*pulse],[0,1.55*pulse],[-.29,.8*pulse]],'#ff924f');
      polygon([[-.36,-.09],[.33,-.05],[.19,.65*pulse],[-.02,.92*pulse],[-.17,.6*pulse]],'#ffe1a0');
    }
    if(r.iceHit>0) {
      const scatter=1-Math.min(1,r.iceHit);
      for(let i=0;i<12;i++){
        const angle=i*TAU/12;
        const x=Math.cos(angle)*(.65+scatter*1.1);
        const y=-.25+Math.sin(angle)*(.18+scatter*.46);
        polygon([[x,y-.11],[x+.07,y],[x-.04,y+.09]],i%3?'#c6f3fc':'#91c8e2');
      }
    }
    const yaw = (r.spinAngle || 0) + (r.ridingBackward ? Math.PI : 0);
    const grab = r.grabPose || 0;
    const facing = Math.cos(yaw);
    const yawSide = Math.sin(yaw);
    const steer = Math.max(-.38,Math.min(.38,r.vx*.034));
    const turn = (u,v,d=0) => [u*facing+d*yawSide,v+(u*yawSide-d*facing)*.30];
    const ring = (w,d,y) => Array.from({length:33},(_,index) => {
      const angle=index*TAU/32;
      return turn(Math.cos(angle)*w,y,Math.sin(angle)*d);
    });
    polygon(ring(1.17,1.12,-.30),'#933f54');
    polygon(ring(1.19,1.14,-.44),'#d76b73');
    polygon(ring(1.02,1.00,-.47),'#f59891');
    polygon(ring(.81,.77,-.49),'#a04960');
    const accent=turn(-.58,-.48,-.86);
    const clasp=turn(.74,-.44,-.67);
    ellipse(accent[0],accent[1],.16,.058,'#fff0d0',yawSide*.28);
    ellipse(clasp[0],clasp[1],.115,.069,'#7d3f56',yawSide*.37);
    line([turn(.66,-.43,-.77),turn(.73,-.45,-.88),turn(.83,-.45,-.84)],'#f6c69c',.047);

    const crouch = grab*.33 + fx.tuck*.22;
    const bodyX = steer*.19-yawSide*.11-grab*.28;
    const headX = bodyX-yawSide*.095-grab*.15;
    const bodyY = -1.20+crouch;
    const widthFactor = .83+.17*Math.abs(facing);
    const near = yawSide < 0 ? 1 : -1;
    const superman = r.supermanPose || 0;
    const noHander = r.noHanderPose || 0;
    const frontGrip = turn(.43,-.44,1.06);
    const gripSide = frontGrip[0] < 0 ? -1 : 1;
    const avatarAngle = gripSide * (Math.PI - .28) * superman;
    const avatarX = (frontGrip[0] - bodyX - gripSide*.28) * superman;
    const avatarY = (frontGrip[1] - bodyY - 1.95) * superman - 1.18 * noHander;
    const avatarSin = Math.sin(avatarAngle), avatarCos = Math.cos(avatarAngle);

    // The front grip stays fixed in sled space while the rider animates overhead.
    const gripDX = frontGrip[0] - bodyX - avatarX;
    const gripDY = frontGrip[1] - bodyY - avatarY;
    const gripLocal = [
      bodyX + gripDX*avatarCos + gripDY*avatarSin,
      bodyY - gripDX*avatarSin + gripDY*avatarCos,
    ];
    ctx.save();
    ctx.translate(bodyX+avatarX,bodyY+avatarY);
    ctx.rotate(avatarAngle);
    ctx.translate(-bodyX,-bodyY);
    function flipper(which, foreground) {
      const shoulder=turn(which*.45,-1.50+crouch,.04);
      const reaching=which===near?grab:0;
      const rest=turn(which*(.82+grab*.06),-1.03+crouch-(which!==near?grab*.48:0),-.03);
      const handle=turn(.74,-.44,-.67);
      const tip=[rest[0]+(handle[0]-rest[0])*reaching,rest[1]+(handle[1]-rest[1])*reaching];
      const hand=which===near;
      const spread=turn(which*1.49,-1.53+crouch,-.07);
      const extended=hand ? gripLocal : [bodyX+gripSide*1.45,bodyY-.34];
      tip[0]+=(spread[0]-tip[0])*noHander+(extended[0]-tip[0])*superman;
      tip[1]+=(spread[1]-tip[1])*noHander+(extended[1]-tip[1])*superman;
      const begin=[shoulder[0]+bodyX,shoulder[1]];
      const elbow=[(begin[0]+tip[0])*.5+(foreground?.052:-.052),(begin[1]+tip[1])*.51];
      line([begin,elbow,tip],foreground?'#355365':'#213847',foreground?.25:.21);
      if(reaching>.56 || (hand && superman>.62)) ellipse(tip[0],tip[1],.085,.077,'#355365',.2);
    }

    flipper(-near,false);
    for (const foot of [-1,1]) {
      const p=turn(foot*(.37+.08*superman),-.56+.59*superman,.34);
      if(superman>.02) {
        const hip=turn(foot*.27,-.67,.14);
        line([[hip[0]+bodyX,hip[1]],p],'#2d4857',.09+.11*superman);
      }
      ellipse(p[0],p[1],.224,.095,'#e6a44f',foot*-.16+yawSide*.27);
    }
    const body=ctx.createLinearGradient(bodyX-.68,-1.5,bodyX+.67,-.95);
    body.addColorStop(0,'#446473');
    body.addColorStop(.55,'#2d4958');
    body.addColorStop(1,'#213645');
    ellipse(bodyX,bodyY,.64*widthFactor,.80,body,grab*-.20);
    const backLight=bodyX-.17*facing-yawSide*.12;
    ellipse(backLight,bodyY+.02,.25*widthFactor,.51,'#395665',.16-grab*.3);
    const front = Math.max(0,-facing);
    if(front>.02) ellipse(bodyX+yawSide*.27,bodyY+.03,.43*front,.56,'#fff1d4');
    ellipse(headX,-1.94+crouch,.64*widthFactor,.57,'#263e50',grab*-.18);
    // Project each eye separately so the far eye disappears on a profile turn.
    for(const side of [-1,1]){
      const visibility=-facing*.90+side*yawSide*.44;
      if(visibility<=.02)continue;
      const eyeX=headX+side*.22*facing+yawSide*.44;
      ellipse(eyeX,-1.96+crouch,.23*visibility,.236,'#fff3dc');
      ellipse(eyeX,-2.005+crouch,.078*visibility,.088,'#172c3a');
      ellipse(eyeX-.016*visibility,-2.032+crouch,.020*visibility,.020,'#fffdf5');
    }
    if(facing<.19){
      const bx=headX+yawSide*.52, by=-1.84+crouch;
      ellipse(bx,by,.075+.061*front,.063,'#ee9d40',yawSide*.12);
    }
    // Pip's tail peeks out below the back and wags.
    if(facing>.15){
      const wagX=Math.sin(fx.wagPhase)*fx.wag*.16;
      ctx.globalAlpha=Math.min(1,(facing-.15)*4);
      const tilt=Math.sin(fx.wagPhase)*fx.wag*.9;
      ellipse(bodyX+wagX,bodyY+.74,.17*widthFactor,.15,'#1d3342',tilt);
      ellipse(bodyX+wagX*1.3,bodyY+.8,.12*widthFactor,.1,'#2f5468',tilt);
      ellipse(bodyX+wagX*1.4-.03,bodyY+.77,.05*widthFactor,.035,'#6f9fb9',tilt);
      ctx.globalAlpha=1;
    }
    // Knitted Christmas collar.
    ellipse(bodyX,-1.65+crouch,.57*widthFactor,.15,'#c8253a');
    for(let i=-3;i<=3;i++){
      const sx=bodyX+i*.15*widthFactor;
      ellipse(sx,-1.65+crouch+Math.abs(i)*.012,.035,.12,i%2?'#22955a':'#fff4e2');
    }
    // The streaming scarf lengthens with the jump chain and glows gold in a frenzy.
    {
      const speed=Math.min(1.3,(mode==='ride'?r.v:0)/40);
      const links=fx.scarf;
      let px=turn(.34,-1.6+crouch,-.46)[0],py=-1.6+crouch;
      const sway=-(r.vx||0)*.03+(facing<0?-.2:.2);
      for(let i=0;i<Math.ceil(links);i++){
        const len=.24*Math.min(1,links-i);
        const wave=Math.sin(time*(9+speed*8)-i*1.1)*(.06+.1*speed)*(1+i*.15);
        const ang=Math.PI/2*(1-.55*speed)-sway+wave;
        const nx=px+Math.cos(ang)*len*(facing<0?-1:1)*.9+sway*.06,ny=py+Math.sin(ang)*len*.85+speed*.03;
        const half=.075*(1-i*.05);
        const gold=fx.frenzy*(.55+.45*Math.sin(time*12-i*1.4));
        const base=SCARF_COLORS[i%4];
        polygon([[px-half,py],[px+half,py],[nx+half,ny],[nx-half,ny]],gold>.4?'#ffc531':base);
        if(gold>.05&&gold<=.4)polygon([[px-half,py],[px+half,py],[nx+half,ny],[nx-half,ny]],`rgba(255,197,49,${gold*1.6})`);
        px=nx;py=ny;
      }
      if(fx.frenzy>.05){ctx.globalAlpha=fx.frenzy*.5;ellipse(px,py,.16,.16,'#ffe27a');ctx.globalAlpha=1}
    }
    santaHat(headX,-2.24+crouch,widthFactor,facing<-.2?-1:1,time);
    flipper(near,true);
    ctx.restore();
    ctx.restore();

    if(fx.buried>.01&&floor) {
      // Pip is engulfed: a snow mound with only the hat poking out.
      const m=unit*fx.buried;
      ellipse(floor[0],floor[1]-m*.35,m*2.3,m*1.15,'#e9f1f8');
      ellipse(floor[0]-m*.5,floor[1]-m*.75,m*1.2,m*.62,'#f7fbff');
      ellipse(floor[0]+m*.9,floor[1]-m*.3,m*.9,m*.5,'#dbe6f0');
    }
    if((r.land??0)>0&&floor) {
      const spread=(1-r.land)*(1+(r.landImpact??.5));
      for(let i=0;i<9;i++) {
        const a=i/9*TAU,rad=unit*(.9+spread*1.8);
        ellipse(floor[0]+Math.cos(a)*rad,floor[1]-unit*.1+Math.sin(a)*rad*.25-spread*unit*.3,unit*(.22+spread*.25),unit*(.16+spread*.18),`rgba(250,253,255,${r.land*.85})`);
      }
      if(r.landGrade==='perfect') {
        for(let i=0;i<12;i++) {
          const a=i/12*TAU+.3,rad=unit*(.8+(1-r.land)*2.4),sx=x+Math.cos(a)*rad,sy=y-unit*1.4+Math.sin(a)*rad*.8,k=unit*(.12+.1*r.land);
          ctx.globalAlpha=Math.min(1,r.land*1.5);
          polygon([[sx,sy-k*2],[sx+k*.4,sy-k*.4],[sx+k*2,sy],[sx+k*.4,sy+k*.4],[sx,sy+k*2],[sx-k*.4,sy+k*.4],[sx-k*2,sy],[sx-k*.4,sy-k*.4]],i%3?'#ffc531':'#fff6cf');
          ctx.globalAlpha=1;
        }
      }
    }
    if(mode==='ride' && r.y<=r.ground+.13 && !r.buried) {
      for(let i=0;i<20;i++) {
        const phase=(time*2.9+noise(i))%1;
        const direction=i%2?1:-1;
        const px=x+unit*(direction*(.72+phase*(r.braking?2.6:1.2))+r.vx*phase*.025);
        const py=y+unit*(phase*.85-Math.sin(phase*Math.PI)*noise(i+4)*.88);
        const size=unit*(.018+noise(i+11)*.058)*(1.3-phase);
        ellipse(px,py,size,size*.73,`rgba(255,255,255,${(1-phase)*.85})`);
      }
    }
  }

  // A soft Santa hat: bent cone, fluffy fur brim and a bouncing pom-pom.
  function santaHat(hx,brimY,wf,side,time) {
    const w=.62*wf;
    const tipX=hx+fx.hatX*side*wf;
    const tipY=brimY-.42-fx.hatY;
    const crownX=hx+(tipX-hx)*.22,crownY=brimY-.86-Math.max(0,fx.hatY)*.25;
    const cloth=ctx.createLinearGradient(hx-w,brimY-.9,hx+w,brimY);
    cloth.addColorStop(0,'#e8364a');cloth.addColorStop(.6,'#cc2236');cloth.addColorStop(1,'#9c1628');
    ctx.fillStyle=cloth;
    ctx.beginPath();
    ctx.moveTo(hx-w,brimY);
    ctx.quadraticCurveTo(hx-w*.85,crownY+.12,crownX,crownY);
    ctx.quadraticCurveTo(crownX+(tipX-crownX)*.75,crownY-.04,tipX,tipY);
    ctx.quadraticCurveTo(hx+(tipX-hx)*.45+side*w*.2,tipY+.4,hx+w*.95,brimY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle='rgba(255,140,150,.55)';ctx.lineWidth=.045;
    ctx.beginPath();ctx.moveTo(hx-w*.55,brimY-.15);ctx.quadraticCurveTo(hx-w*.45,crownY+.2,crownX-.05,crownY+.08);ctx.stroke();
    // Fluffy fur brim.
    ellipse(hx,brimY,.66*wf,.15,'#f3ecdf');
    for(let i=0;i<9;i++){
      const t=i/8-.5,bx=hx+t*1.22*wf,by=brimY-.02+Math.cos(t*Math.PI)*-.02+((i*37)%3-1)*.012;
      ellipse(bx,by,.105,.1,i%2?'#fffaf2':'#f7f1e6');
    }
    // Pom-pom with squash.
    const pr=.2,ps=1+fx.pom;
    ellipse(tipX,tipY+.04,pr/Math.sqrt(ps),pr*ps,'#efe7da');
    ellipse(tipX-.05,tipY-.02,pr*.7/Math.sqrt(ps),pr*.7*ps,'#fffaf2');
    ellipse(tipX+.07,tipY+.08,pr*.35,pr*.3,'#e3d9ca');
  }

  function ghostRider(g,r) {
    const gx=g.x??0,gy=g.y??0;
    const near=Math.hypot(gx-r.x,gy-r.y,g.z-r.z);
    const alpha=smooth(2.2,4.5,near)*.55;
    if(alpha<.01) return;
    const p=point(gx,g.z,gy+.1);
    if(!p||p[2]<.5) return;
    const unit=Math.min(tall*.051,width*.075,p[2]*1.04);
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(p[0],p[1]);
    ctx.scale(unit,unit);
    ctx.rotate(g.angle||0);
    ellipse(0,-.42,1.18,.36,'#7cc3ff');
    ellipse(0,-.47,.8,.22,'#4d9fe6');
    ellipse(0,-1.2,.64,.8,'#8fd0ff');
    ellipse(0,-1.94,.6,.56,'#a6dbff');
    polygon([[-.55,-2.22],[.15,-3.05],[.7,-2.6],[.55,-2.22]],'#7cc3ff');
    ellipse(.72,-2.62,.18,.18,'#e6f6ff');
    ellipse(0,-2.24,.64,.13,'#e6f6ff');
    ctx.restore();
  }

  // Billowing avalanche puffs at a world distance, or spilling in from the screen bottom when it is behind the camera.
  function cloudPuff(x,y,radius,shade,alpha) {
    if(radius<.5||alpha<.01) return;
    ctx.globalAlpha=alpha;
    const fill=ctx.createRadialGradient(x-radius*.35,y-radius*.4,radius*.1,x,y,radius);
    fill.addColorStop(0,'#ffffff');fill.addColorStop(.6,shade);fill.addColorStop(1,'rgba(150,170,196,0)');
    ctx.fillStyle=fill;
    ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();
    ctx.globalAlpha=1;
  }

  function wallZ(r) {
    // Once Pip is buried the slide settles just past him, so the chase view sees him in front of the wall.
    return fx.buried>.01?r.z+2.5:fx.front;
  }

  function avalancheWall(r,time) {
    const front=wallZ(r);
    if(front<camZ+4) return;
    const roll=1-.8*fx.buried;
    const order=[];
    for(let i=0;i<46;i++){
      const across=(noise(i*3.1)-.5)*2,sx=across*Math.abs(across)*55;
      const theta=noise(i)*TAU+time*(.8+noise(i+5))*roll,R=3+noise(i+9)*5;
      const z=front+(fx.buried>.01?R*.8:-R*1.1)+R*Math.sin(theta);
      if(z<camZ+4) continue;
      order.push([z,sx,theta,R,i]);
    }
    order.sort((a,b)=>b[0]-a[0]);
    for(const [z,sx,theta,R,i] of order){
      const p=point(sx,z,R*.95+Math.cos(theta)*R*.8);
      if(!p) continue;
      cloudPuff(p[0],p[1],Math.min(tall*.3,p[2]*(2.6+noise(i+2)*2.6)),Math.cos(theta)>0?'#e4ecf5':'#b9c8da',.92);
    }
  }

  function avalancheScreen(r,time) {
    const close=fx.close;
    if(close>.01){
      // Behind the camera: billows rise from the bottom edge and a powder cloud darkens the sky.
      const top=ctx.createLinearGradient(0,0,0,tall*.5);
      top.addColorStop(0,`rgba(104,122,148,${close*.45})`);top.addColorStop(1,'rgba(104,122,148,0)');
      ctx.fillStyle=top;ctx.fillRect(0,0,width,tall*.5);
      for(let i=0;i<14;i++){
        const u=noise(i+40),rise=Math.sin(time*(1.2+noise(i)*.8)+i)*.5+.5;
        const radius=Math.min(width,tall)*(.07+noise(i+7)*.08)*(.6+close*.6);
        const edge=Math.abs(u-.5)*2;
        cloudPuff(width*(u*1.2-.1),tall*(1.04-close*.07*(.4+edge)-rise*.03*close),radius*(.7+edge*.5),'#d7e2ee',close*.85);
        cloudPuff(width*(noise(i+70)*1.2-.1),-radius*.35+tall*rise*.05*close,radius*1.1,'#8fa2bb',close*.45);
      }
    }
    if(fx.mist>.004){
      ctx.fillStyle=`rgba(238,244,249,${Math.min(.9,Math.pow(fx.mist,1.6)*.42*(1-fx.buried*.5))})`;
      ctx.fillRect(0,0,width,tall);
    }
  }

  function snowfall(r,mode,time) {
    const icy=r.iceBoost>0;
    const boost=r.boost>0||icy;
    if(boost) {
      const glaze=ctx.createRadialGradient(width*.5,tall*.46,tall*.14,width*.5,tall*.47,tall*.67);
      glaze.addColorStop(0,'rgba(255,215,145,0)');
      glaze.addColorStop(1,icy?'rgba(130,244,231,.25)':'rgba(255,179,114,.28)');
      ctx.fillStyle=glaze;
      ctx.fillRect(0,0,width,tall);
    }
    for(let i=0;i<(boost?56:36);i++) {
      const speed=mode==='ride'?r.v*.015+.16:.14;
      const phase=(time*speed*(.45+noise(i+52))+noise(i+73))%1;
      const dx=(noise(i+6)-.5)*1.45;
      const fy=(noise(i+91)-.42)*1.45;
      const extent=.3+phase*phase*.82;
      const x=width*(.5+dx*extent);
      const y=tall*(.43+fy*extent);
      if(x<0||x>width||y<0||y>tall) continue;
      const alpha=(.18+noise(i+38)*.45)*phase;
      const size=(.8+noise(i+911)*1.65)*phase;
      const streak=mode==='ride'?Math.max(boost?.091:0,(r.v-24)*.0042):0;
      if(streak>.004) {
        const length=Math.min(.12,streak);
        const tint=icy?'199,255,245':fx.frenzy>.3?'255,226,140':'255,248,222';
        line([[x,y],[x-width*dx*length,tall*(y/tall-fy*length)]],`rgba(${tint},${alpha})`,Math.max(.6,size));
      }else{
        ellipse(x,y,Math.max(.35,size),Math.max(.35,size*.87),`rgba(255,255,255,${alpha})`);
      }
    }
  }

  let trauma=0,lastImpact=0;
  function animate(r,mode,dt,time,reduce,reset) {
    const idle=mode==='ready'||mode==='charge';
    const landed=r.y<=r.ground+.1;
    const land=r.land??0,impact=clamp01(r.landImpact??.55);
    if(reset){
      Object.assign(fx,{squash:0,squashV:0,wobble:9,hatX:.72,hatXV:0,hatY:0,hatYV:0,pom:0,pomV:0,wag:0,happy:0,lastLand:land,lastVx:r.vx||0,accel:0,scarf:3+Math.min(5,r.combo??0)});
      trauma=0;lastImpact=r.impact??0;
    }
    const landing=!reset&&land>fx.lastLand+.25;
    fx.lastLand=land;
    if(dt>0){fx.accel+=(((r.vx||0)-fx.lastVx)/dt-fx.accel)*(1-Math.exp(-dt*10))}
    fx.lastVx=r.vx||0;
    const ease=rate=>1-Math.exp(-rate*dt);
    fx.frenzy+=(Number((r.frenzy??0)>0)-fx.frenzy)*ease((r.frenzy??0)>0?6:2);
    fx.tuck+=(Number(!!r.tuck&&landed&&!idle)-fx.tuck)*ease(8);
    fx.buried+=(Number(!!r.buried)-fx.buried)*ease(r.buried?2.2:6);
    if(reset&&!r.buried)fx.buried=0;
    fx.scarf+=(3+Math.min(5,r.combo??0)-fx.scarf)*ease(4);
    if(landing){
      fx.squash=-(.1+.1*impact);fx.squashV=0;
      fx.hatYV-=2.5+4*impact;fx.pomV-=3+5*impact;
      fx.wag=Math.max(fx.wag,.4+.25*impact);fx.wagRate=12;
      trauma=Math.min(1,trauma+.18+.4*impact);
      if(r.landGrade==='perfect'){fx.happy=1;fx.wag=.65;fx.wagRate=26}
      if(r.landGrade==='sloppy')fx.wobble=0;
    }
    if((r.impact??0)>lastImpact+.3){trauma=Math.min(1,trauma+.5);fx.wobble=Math.min(fx.wobble,.25)}
    lastImpact=r.impact??0;
    trauma=Math.max(0,trauma-dt*1.15);
    fx.wobble+=dt;
    spring('squash','squashV',landed?0:Math.max(-.04,Math.min(.06,(r.vy??0)*.006)),17,.3,dt);
    const speed=idle?0:Math.min(1.2,(r.v||0)/40);
    let hatX=.72-speed*.18+fx.accel*.012+Math.sin(time*9.3)*.08*speed+(idle?Math.sin(time*1.4)*.05:0);
    let hatY=-speed*.1+Math.sin(time*13.1)*.05*speed;
    if(!landed&&!idle)hatY+=Math.max(-.15,Math.min(.45,.12-(r.vy??0)*.03));
    spring('hatX','hatXV',hatX,9.5,.32,dt);
    spring('hatY','hatYV',hatY,9.5,.32,dt);
    spring('pom','pomV',0,22,.25,dt);
    fx.pom=Math.max(-.35,Math.min(.35,fx.pom));
    const frenzy=(r.frenzy??0)>0;
    const tricking=!landed&&((r.grabPose||0)>.2||(r.supermanPose||0)>.2||(r.noHanderPose||0)>.2||(r.spinDegrees||0)>0||(r.rotation||0)>0);
    if(tricking){fx.wag=Math.max(fx.wag,.3);fx.wagRate=Math.max(fx.wagRate,15)}
    if(frenzy||fx.happy>0){fx.wag=Math.max(fx.wag,.55);fx.wagRate=26}
    fx.happy=Math.max(0,fx.happy-dt);
    fx.wag*=Math.exp(-dt*(frenzy||fx.happy>0?0:2.4));
    if(idle)fx.wag=Math.max(fx.wag,Math.max(0,Math.sin(time*.9))*.2);
    fx.wagPhase+=dt*fx.wagRate;
    // Avalanche distance, mist and rumble.
    const av=r.avalanche;
    let rumble=0;
    if(av&&Number.isFinite(av.z)){
      const behind=r.z-av.z;
      fx.front=av.z+(r.z+.4-av.z)*fx.buried;
      fx.mist+=(Math.max(smooth(62,3,behind),fx.buried)-fx.mist)*ease(4);
      fx.close=smooth(46,8,behind)*(1-fx.buried);
      rumble=r.buried?0:.62*clamp01(1-behind/60);
    }else{
      fx.front=-1e9;fx.close=0;fx.mist+=(0-fx.mist)*ease(3);
    }
    return reduce?0:Math.pow(Math.max(trauma,rumble),2);
  }

  makeScenery();
  resize();
  return {
    resize,
    render(r,mode,dt,time) {
      const ready=mode==='ready';
      dt=Math.max(0,Math.min(dt||0,.1));
      const reduce=!!motionQuery?.matches;
      const shake=animate(r,mode,dt,time,reduce,lastZ===undefined||r.z<lastZ);
      const desiredX=center(r.z)+r.x-r.vx*.19;
      const desiredY=height(r.z)+(ready?6.9:6.95)+r.y*.49-r.land*.18;
      const desiredZ=r.z-(ready?10.8:11.2+r.v*.055);
      const desiredPitch=(ready?-.46:-.32)-r.y*.008;
      const reset=lastZ===undefined||r.z<lastZ;
      const blend=reset ? 1 : 1-Math.exp(-Math.max(0,dt)*7);
      camX=reset?desiredX:camX+(desiredX-camX)*blend;
      camY=reset?desiredY:camY+(desiredY-camY)*blend;
      camZ=reset?desiredZ:camZ+(desiredZ-camZ)*blend;
      pitch=reset?desiredPitch:pitch+(desiredPitch-pitch)*blend;
      if(!ready&&mode!=='charge'&&fx.buried<.5&&camZ<fx.front+3.5)camZ=fx.front+3.5;
      lastZ=r.z;
      const widen=.09*r.flow+.045*(r.boost>0)+.04*fx.frenzy;
      focal=tall*(ready?.86:.80-widen*(reduce?.5:1));
      // Shake is applied to the projection only, never to the smoothed camera state.
      const shakeX=shake*.3*Math.sin(time*23.1+Math.sin(time*7.3)),shakeY=shake*.22*Math.sin(time*19.7+1.3);
      camX+=shakeX;camY+=shakeY;
      forwardY=Math.sin(pitch);
      forwardZ=Math.cos(pitch);
      panorama(ctx,width,tall,r.z,time);
      terrain(r.z);
      stream(r.z,time,r.used);

      const visible=scenery.filter(item=>item.z>camZ+2 && item.z<r.z+465);
      for(const raw of coins) {
        if(r.used.has(raw.id)) continue;
        const magnet=r.magnetized?.get(raw.id);
        const coin=magnet||raw;
        if(coin.z>camZ+2&&coin.z<r.z+270) visible.push({z:coin.z,draw:()=>drawCoin(coin,time,magnet)});
      }
      for(const item of rings) {
        if(!r.used.has(item.id)&&item.z>camZ+2&&item.z<r.z+390) visible.push({z:item.z,draw:()=>drawRing(item,time)});
      }
      for (const hole of course.fishingHoles ?? []) {
        if (hole.z>camZ+2&&hole.z<r.z+390) visible.push({z:hole.z,draw:()=>fishingMarker(hole,time)});
      }
      if(r.ghost&&Number.isFinite(r.ghost.z)&&r.ghost.z>camZ+2) visible.push({z:r.ghost.z+.01,draw:()=>ghostRider(r.ghost,r)});
      if(fx.front>-1e8&&wallZ(r)>camZ+4) visible.push({z:wallZ(r)+(fx.buried>.01?2:-6),draw:()=>avalancheWall(r,time)});
      visible.push({z:r.z,draw:()=>penguin(r,mode,time)});
      visible.sort((a,b)=>b.z-a.z);
      for(const item of visible) item.draw();
      snowfall(r,mode,time);
      avalancheScreen(r,time);
      camX-=shakeX;camY-=shakeY;
    },
    dispose() {},
  };
}
