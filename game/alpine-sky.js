const FAR_RIDGE = [
  [-.03,.351],[.018,.307],[.039,.317],[.069,.282],[.095,.253],[.128,.288],[.158,.291],[.185,.319],
  [.212,.299],[.236,.254],[.251,.269],[.272,.258],[.31,.292],[.337,.306],[.373,.288],[.422,.266],
  [.442,.28],[.466,.274],[.503,.312],[.534,.314],[.561,.298],[.58,.267],[.605,.253],[.633,.265],
  [.673,.288],[.705,.302],[.738,.293],[.751,.279],[.781,.263],[.816,.282],[.84,.302],[.866,.291],
  [.891,.252],[.919,.231],[.946,.26],[.968,.272],[1.02,.277]
];

const NEAR_RIDGE = [
  [-.03,.361],[.022,.348],[.057,.358],[.096,.362],[.136,.383],[.182,.385],[.219,.399],
  [.273,.392],[.312,.406],[.362,.404],[.408,.421],[.467,.424],[.509,.434],[.557,.421],
  [.607,.411],[.65,.417],[.694,.407],[.729,.393],[.774,.38],[.816,.387],[.851,.369],
  [.889,.378],[.918,.366],[.964,.347],[1.025,.35]
];

const SUMMITS = [
  {
    outline: [[-.05,.348],[-.008,.305],[.022,.273],[.043,.265],[.066,.229],[.082,.235],[.099,.208],[.122,.205],[.139,.181],[.152,.193],[.165,.197],[.182,.233],[.203,.241],[.22,.263],[.246,.278],[.264,.297],[.29,.303],[.325,.345],[.367,.379],[.414,.445],[-.05,.47]],
    north: [[.139,.181],[.152,.193],[.165,.197],[.182,.233],[.203,.241],[.22,.263],[.246,.278],[.264,.297],[.29,.303],[.325,.345],[.367,.379],[.414,.445],[.27,.43],[.229,.388],[.204,.346],[.173,.314],[.177,.282],[.153,.257],[.162,.234]],
    snow: [[-.009,.321],[.025,.278],[.047,.27],[.066,.229],[.082,.235],[.099,.208],[.122,.205],[.139,.181],[.162,.234],[.153,.257],[.177,.282],[.173,.314],[.138,.297],[.127,.272],[.114,.305],[.087,.274],[.058,.308],[.067,.27],[.04,.295]],
    ice: [[.17,.24],[.186,.235],[.203,.241],[.22,.263],[.246,.278],[.264,.297],[.259,.308],[.244,.301],[.254,.335],[.228,.312],[.224,.29],[.213,.286],[.209,.304],[.183,.276]],
    facets: [
      [[.139,.181],[.122,.205],[.107,.243],[.14,.224],[.149,.238]],
      [[.066,.229],[.058,.258],[.071,.248],[.078,.256],[.081,.238]],
      [[.124,.238],[.091,.277],[.073,.333],[.103,.298],[.111,.299]],
      [[.05,.281],[.032,.313],[.008,.336],[.029,.339],[.061,.3]],
      [[.151,.269],[.141,.306],[.153,.333],[.149,.359],[.171,.383],[.166,.337]],
      [[.178,.318],[.195,.333],[.211,.376],[.242,.404],[.21,.351]],
      [[.269,.3],[.284,.328],[.274,.346],[.301,.375],[.341,.394],[.31,.348]],
      [[.088,.309],[.053,.351],[.019,.369],[.049,.369],[.076,.35]]
    ]
  },
  {
    outline: [[.168,.405],[.222,.361],[.263,.354],[.297,.321],[.321,.314],[.343,.291],[.366,.282],[.385,.252],[.402,.249],[.416,.224],[.437,.217],[.453,.188],[.469,.204],[.483,.205],[.497,.232],[.514,.244],[.534,.274],[.565,.285],[.586,.313],[.622,.333],[.65,.372],[.691,.423],[.73,.47],[.152,.48]],
    north: [[.453,.188],[.469,.204],[.483,.205],[.497,.232],[.514,.244],[.534,.274],[.565,.285],[.586,.313],[.622,.333],[.65,.372],[.691,.423],[.73,.47],[.605,.468],[.581,.423],[.524,.391],[.522,.356],[.484,.317],[.484,.282],[.465,.266],[.472,.235],[.459,.224]],
    snow: [[.306,.335],[.321,.314],[.343,.291],[.366,.282],[.385,.252],[.402,.249],[.416,.224],[.437,.217],[.453,.188],[.459,.224],[.472,.235],[.465,.266],[.484,.282],[.484,.317],[.453,.296],[.441,.309],[.451,.274],[.423,.286],[.415,.269],[.389,.304],[.37,.313],[.38,.283],[.351,.311],[.342,.337],[.33,.325]],
    ice: [[.47,.206],[.483,.205],[.497,.232],[.514,.244],[.534,.274],[.565,.285],[.587,.319],[.562,.302],[.542,.303],[.534,.293],[.504,.279],[.505,.298],[.482,.269],[.479,.238]],
    facets: [
      [[.453,.188],[.437,.217],[.424,.252],[.452,.226],[.458,.234]],
      [[.418,.23],[.401,.256],[.393,.281],[.411,.268],[.42,.242]],
      [[.385,.254],[.366,.284],[.348,.304],[.362,.305],[.387,.28]],
      [[.454,.283],[.43,.323],[.429,.351],[.398,.382],[.434,.373],[.458,.327]],
      [[.398,.298],[.372,.332],[.331,.356],[.306,.384],[.344,.371],[.373,.354]],
      [[.5,.302],[.522,.325],[.546,.368],[.566,.384],[.534,.368],[.51,.342]],
      [[.556,.311],[.573,.342],[.562,.351],[.588,.366],[.611,.404],[.596,.367]],
      [[.478,.322],[.482,.358],[.508,.381],[.517,.414],[.493,.394],[.467,.359]]
    ]
  },
  {
    outline: [[.527,.445],[.56,.401],[.596,.38],[.618,.347],[.656,.331],[.675,.302],[.691,.303],[.708,.279],[.733,.268],[.749,.239],[.769,.238],[.783,.215],[.799,.216],[.815,.191],[.828,.207],[.837,.212],[.851,.236],[.87,.238],[.888,.271],[.908,.28],[.929,.313],[.95,.326],[.976,.355],[1.025,.377],[1.04,.47]],
    north: [[.815,.191],[.828,.207],[.837,.212],[.851,.236],[.87,.238],[.888,.271],[.908,.28],[.929,.313],[.95,.326],[.976,.355],[1.025,.377],[1.04,.47],[.937,.466],[.911,.414],[.878,.395],[.871,.357],[.849,.321],[.851,.3],[.826,.287],[.832,.258],[.81,.239],[.82,.219]],
    snow: [[.663,.336],[.675,.302],[.691,.303],[.708,.279],[.733,.268],[.749,.239],[.769,.238],[.783,.215],[.799,.216],[.815,.191],[.82,.219],[.81,.239],[.832,.258],[.826,.287],[.851,.3],[.849,.321],[.824,.305],[.805,.269],[.794,.305],[.789,.268],[.765,.282],[.743,.308],[.751,.278],[.728,.288],[.708,.317],[.697,.308]],
    ice: [[.822,.206],[.837,.212],[.851,.236],[.87,.238],[.888,.271],[.908,.28],[.921,.304],[.901,.295],[.886,.302],[.873,.275],[.858,.274],[.852,.287],[.836,.254]],
    facets: [
      [[.812,.196],[.797,.219],[.779,.245],[.812,.231],[.817,.216]],
      [[.783,.215],[.765,.241],[.752,.265],[.778,.245],[.796,.22]],
      [[.748,.248],[.731,.276],[.713,.293],[.734,.288],[.752,.265]],
      [[.799,.273],[.777,.303],[.748,.318],[.759,.324],[.737,.367],[.768,.344],[.781,.314]],
      [[.724,.299],[.7,.335],[.668,.352],[.641,.384],[.686,.363],[.706,.346]],
      [[.838,.296],[.849,.318],[.856,.344],[.89,.386],[.873,.349],[.871,.328]],
      [[.894,.279],[.898,.306],[.924,.345],[.948,.365],[.929,.334],[.911,.315]],
      [[.815,.332],[.822,.369],[.801,.396],[.825,.392],[.849,.384],[.833,.365]]
    ]
  }
];

const ridgeFloor = [[1.08,.53],[-.08,.53]];

function trace(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function polygon(ctx, points, fill) {
  trace(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

function gradient(ctx, start, end, colors) {
  const fill = ctx.createLinearGradient(0, start, 0, end);
  for (const [position, color] of colors) fill.addColorStop(position, color);
  return fill;
}

function drawCloud(ctx, x, y, width, height, color, shape) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  ctx.beginPath();
  const [crest, shoulder, tail] = shape;
  ctx.moveTo(0,.7);
  ctx.bezierCurveTo(.12,.72,crest * .62,.62,crest,.28);
  ctx.bezierCurveTo(crest + .1,0,shoulder - .09,.44,shoulder,.41);
  ctx.bezierCurveTo(shoulder + .08,.38,tail - .03,.19,tail,.48);
  ctx.bezierCurveTo(tail + .06,.68,.95,.59,1,.62);
  ctx.bezierCurveTo(.74,1,.36,.81,0,.7);
  ctx.fillStyle = gradient(ctx, .17, .83, [[0, color], [.53,color], [1, 'rgba(255,237,227,0)']]);
  ctx.fill();
  ctx.restore();
}

function haze(ctx, top, middle, bottom, color) {
  ctx.fillStyle = gradient(ctx, top, bottom, [[0,'rgba(209,229,238,0)'],[middle,color],[1,'rgba(209,229,238,0)']]);
  ctx.fillRect(0, top, 1, bottom - top);
}

const SUMMIT_COLORS = [
  ['#867e8d','#afa9b5','#526781','#91a6bb','#fff0dd','#c1d4dd','#c1d5e7','#829bb8'],
  ['#7b7d94','#acacbb','#445a79','#8fa8bf','#fff3e1','#d0dce5','#c2d4ed','#8ca8c4'],
  ['#8d8495','#b6a9b5','#536786','#89a1bb','#fff2dc','#d2dde7','#c9dcee','#94aecb']
];

const SUMMIT_PROFILES = [
  [.109,1.13,1.08],
  [.453,1.02,1.21],
  [.815,.91,.92]
];

function paintSummit(ctx, summit, index) {
  const [pivot, spread, rise] = SUMMIT_PROFILES[index];
  ctx.save();
  ctx.translate(pivot * (1 - spread), .4 * (1 - rise));
  ctx.scale(spread, rise);
  trace(ctx, summit.outline);
  ctx.clip();
  const [rock, foothill, shade, coldBase, snow, snowBase, ice, iceBase] = SUMMIT_COLORS[index];
  polygon(ctx, summit.outline, gradient(ctx,.2,.47,[[0,rock],[.64,rock],[1,foothill]]));
  polygon(ctx, summit.north, gradient(ctx,.205,.45,[[0,shade],[.56,shade],[1,coldBase]]));
  polygon(ctx, summit.snow, gradient(ctx,.185,.335,[[0,snow],[.45,snow],[1,snowBase]]));
  polygon(ctx, summit.ice, gradient(ctx,.21,.326,[[0,ice],[.7,ice],[1,iceBase]]));
  const bands = ['#fff9ef','#b3c3d4','#e6e4e5','#9792a6','#68768f','#a1b8cb','#788daa','#aab3be'];
  for (let i = 0; i < summit.facets.length; i++) polygon(ctx, summit.facets[i], bands[i]);

  // Narrow folds cut into the rock face below the brightest snow.
  for (const [i, facet] of summit.facets.slice(3).entries()) {
    const [origin, firstBend, secondBend, end] = facet;
    const bend = secondBend[1] < firstBend[1] ? end : secondBend;
    const lean = (i % 2 ? -.002 : .004) * (1 + index * .19);
    const drift = bend[0] - origin[0];
    polygon(ctx, [
      [origin[0] + lean, origin[1] + .008],
      [firstBend[0] + lean, firstBend[1] + .008],
      [bend[0] + lean * 2, bend[1] + .021],
      [bend[0] + drift * .13, bend[1] + .01],
      [firstBend[0] + lean * 2, firstBend[1] + .008]
    ], i % 2 ? 'rgba(220,220,231,.36)' : 'rgba(54,72,104,.26)');
  }
  ctx.restore();
}

function drawTimberline(ctx, width, height) {
  const trees = NEAR_RIDGE;
  const density = Math.min(340, Math.max(125, Math.floor(width / 5)));
  polygon(ctx, [...trees,...ridgeFloor], gradient(ctx,.355,.49,[[0,'#8aacc4'],[.7,'#a9c8d8'],[1,'#c3dce7']]));
  let segment = 0;
  for (let i = 0; i <= density; i++) {
    const x = 1.02 * i / density - .01;
    while (trees[segment + 1][0] < x) segment++;
    const [ax, ay] = trees[segment];
    const [bx, by] = trees[segment + 1];
    const y = ay + (by - ay) * (x - ax) / (bx - ax);
    const seed = (Math.sin(i * 87.71 + 33.9) * 15483.63) % 1;
    const tall = .002 + Math.abs(seed) ** 2 * .013;
    const span = tall * .27 * height / width;
    const lean = span * seed * .23;
    const top = y - tall;
    polygon(ctx, [
      [x + lean,top],[x + span * .44,top + tall * .37],[x + span * .3,top + tall * .36],
      [x + span * .76,top + tall * .69],[x + span * .59,top + tall * .68],
      [x + span,y + tall * .1],[x - span,y + tall * .15],[x - span * .59,top + tall * .69],
      [x - span * .73,top + tall * .72],[x - span * .35,top + tall * .36],
      [x - span * .45,top + tall * .4]
    ], i % 3 === 0 ? '#78a0bb' : '#88abc3');
  }
}

function paint(ctx, width, height) {
  ctx.setTransform(width, 0, 0, height, 0, 0);
  ctx.fillStyle = gradient(ctx,0,.44,[[0,'#27578e'],[.23,'#5384b1'],[.43,'#96b9d2'],[.64,'#f4c6bd'],[.81,'#f7d7bd'],[1,'#e8dce1']]);
  ctx.fillRect(0, 0, 1, 1);

  const aspect = width / height;
  ctx.save();
  ctx.translate(.742,.091);
  ctx.scale(1 / aspect,1);
  const glow = ctx.createRadialGradient(0,0,0,0,0,.249);
  glow.addColorStop(0,'rgba(255,248,222,.96)');
  glow.addColorStop(.115,'rgba(255,238,203,.69)');
  glow.addColorStop(.46,'rgba(255,197,164,.21)');
  glow.addColorStop(1,'rgba(255,206,185,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-.249,-.249,.498,.498);
  ctx.beginPath();
  ctx.arc(0,0,.0195,0,Math.PI * 2);
  ctx.fillStyle = '#fff6df';
  ctx.fill();
  ctx.restore();

  drawCloud(ctx,-.142,.058,.464,.066,'rgba(224,228,240,.38)',[.4,.63,.79]);
  drawCloud(ctx,.13,.113,.365,.042,'rgba(247,224,225,.32)',[.21,.53,.73]);
  drawCloud(ctx,.617,.048,.504,.031,'rgba(239,226,229,.28)',[.39,.65,.8]);
  drawCloud(ctx,.545,.145,.623,.041,'rgba(255,234,219,.52)',[.32,.52,.81]);
  drawCloud(ctx,-.079,.175,.427,.048,'rgba(255,228,213,.51)',[.49,.69,.87]);
  drawCloud(ctx,.277,.195,.514,.056,'rgba(255,233,216,.49)',[.23,.62,.82]);

  const mountainSpread = Math.max(1, Math.min(1.39, 1.15 / aspect));
  ctx.save();
  ctx.translate(.5 * (1 - mountainSpread),0);
  ctx.scale(mountainSpread,1);

  polygon(ctx, [...FAR_RIDGE,...ridgeFloor], gradient(ctx,.23,.49,[[0,'#afb8cc'],[.54,'#adc5d8'],[1,'#d9e7ed']]));
  for (const [left, peak, right] of [[0,4,8],[8,10,14],[14,16,20],[20,22,26],[26,28,31],[31,33,35]]) {
    const section = FAR_RIDGE.slice(left, right + 1);
    const [x,y] = FAR_RIDGE[peak];
    polygon(ctx, [...section,[x + .017,y + .062],[x + .004,y + .05],[x - .014,y + .065],[x - .024,y + .044]], gradient(ctx,y,y+.065,[[0,'#e7e0e7'],[1,'#bdc9db']]));
  }

  haze(ctx,.267,.44,.453,'rgba(225,224,233,.51)');
  paintSummit(ctx, SUMMITS[1], 1);
  paintSummit(ctx, SUMMITS[2], 2);
  paintSummit(ctx, SUMMITS[0], 0);
  haze(ctx,.284,.76,.461,'rgba(215,228,238,.7)');
  drawCloud(ctx,.222,.348,.572,.065,'rgba(233,235,240,.42)',[.41,.68,.87]);
  drawCloud(ctx,-.16,.339,.62,.058,'rgba(238,232,233,.39)',[.22,.62,.77]);
  drawCloud(ctx,.633,.347,.51,.079,'rgba(228,235,242,.41)',[.34,.58,.81]);
  drawTimberline(ctx,width * mountainSpread,height);
  ctx.restore();

  ctx.fillStyle = gradient(ctx,.422,.6,[[0,'rgba(197,219,232,0)'],[.5,'#c9e1ec'],[1,'#d8e9f2']]);
  ctx.fillRect(0,.422,1,.578);
}

export function createAlpineSky() {
  const panorama = document.createElement('canvas');
  const context = panorama.getContext('2d', { alpha: false });
  let painted = false;
  return function draw(ctx, width, height) {
    const scale = Math.min(ctx.getTransform().a, 1.5);
    const pixelsWide = Math.max(1, Math.round(width * scale));
    const pixelsTall = Math.max(1, Math.round(height * scale));
    if (panorama.width !== pixelsWide || panorama.height !== pixelsTall || !painted) {
      panorama.width = pixelsWide;
      panorama.height = pixelsTall;
      paint(context, pixelsWide, pixelsTall);
      painted = true;
    }
    ctx.drawImage(panorama, 0, 0, width, height);
  };
}
