import{clamp,cost,reward,cleanSave,purchase,medalsFor,levelKeys,SLOTS,ITEMS,gearFor,equip,openPresent,MEDAL_ICON,medalFor,medalRank,nextMedal,currentGoals,goalsFinished,applyGoals,GOAL_TIERS,GHOST_HZ,sampleGhost,cleanGhost}from'./model.mjs?v=302';
import{createSledAudio,intensityForSpeed}from'./sled-audio.mjs?v=302';
import{LENGTH,LEVEL,LEVELS,height,section,sections,prompts,presents,STREAM_START,STREAM_END}from'./course.mjs?v=302';
import{newRun,launch as launchRun,step,jump,flip,turbo,startTrick,stomp,chainMultiplier}from'./simulation.mjs?v=302';
import{createWorld}from'./world.js?v=302';
import{createLiteWorld}from'./lite-world.js?v=302';
const $=id=>document.getElementById(id);let saved;try{saved=cleanSave(JSON.parse(localStorage.getItem('snowbound-v1')))}catch{saved=cleanSave({})}
let lastHud=-1, flipOnRelease=false, spinHold=null;
const KEYS=levelKeys(LEVEL.id),MEDALS=medalsFor(LEVEL.id);
if(LEVEL.id===2&&!saved.unlocked2){try{localStorage.setItem('sledsurfer-level','1')}catch{}location.reload()}
const freshRun=()=>newRun({avalanche:saved.avalanche,gear:gearFor(saved)});
const MUSIC_POOL=LEVEL.id===2?['sugarplum','carol','troika','schlitten']:['jingle','deck','wish','housetop','river','petersburg'];
const playMusic=()=>{const have=sfx.music?.tracks||sfx.TRACK_ORDER||null;const pool=have?MUSIC_POOL.filter(id=>have.includes?.(id)):MUSIC_POOL;tune('play','auto',{pool:pool.length?pool:undefined})};
let mode='ready',prior='',run=null,keys={},pointer=null,target=0,charge=.35,space=false,brakeHeld=false,tuckHeld=false,last=0,acc=0,clock=0,toastTime=0,world;
let coinStreak=0,lastCoinAt=-9,ghostTick=0,recording=[],lastResult=null,audioReady=false,lastIntensity=-1;
const sfx=createSledAudio();
const fx=(name,...args)=>{try{sfx[name]?.(...args)}catch{}};
const tune=(name,...args)=>{try{sfx.music?.[name]?.(...args)}catch{}};
const tryStomp=()=>{if(stomp(run))fx('stomp')};
const ghostKey=()=>'sledsurfer-ghost-'+(saved.avalanche?'avalanche':'classic')+(LEVEL.id===1?'':'-'+LEVEL.id);
let ghost=null;
function loadGhost(){try{ghost=cleanGhost(JSON.parse(localStorage.getItem(ghostKey())))}catch{ghost=null}}
function applyAudioSettings(){try{sfx.setMuted(!saved.sound);sfx.setSfxVolume(saved.sfx);sfx.setMusicVolume(saved.musicOn?saved.music:0)}catch{}}
function unlockAudio(){
  if(audioReady)return;
  try{sfx.unlock();audioReady=true;applyAudioSettings();tune('setMode',mode==='ride'?'run':'menu');if(saved.musicOn)playMusic()}catch{}
}
for(const type of['pointerdown','keydown','touchend'])window.addEventListener(type,unlockAudio,{capture:true,passive:true});
const highDetail = new URLSearchParams(location.search).get('graphics') === 'high';
const webglLabel = highDetail ? 'WebGL 2 · High' : 'WebGL 3D';

function startGraphics() {
  try {
    world = createWorld($('game'),{highDetail});
    $('graphicsMode').textContent = webglLabel;
  } catch (error) {
    const canvas = $('game').cloneNode(false);
    $('game').replaceWith(canvas);
    if (highDetail) {
      $('error').hidden = false;
      $('graphicsAlert').textContent = 'High graphics needs WebGL 2';
      $('graphicsHelp').textContent = 'This browser could not start the 3D renderer. Open this link in your device browser, or choose automatic graphics below.';
      $('graphicsActions').hidden = false;
      return;
    }
    try {
      world = createLiteWorld(canvas);
      $('graphicsMode').textContent = 'Lightweight graphics';
      $('webglRetry').hidden = false;
    } catch (fallbackError) {
      $('error').hidden = false;
      $('graphicsAlert').textContent = 'The mountain could not open';
      $('graphicsHelp').textContent = 'Reload the page or open it in your device browser.';
      console.error(error,fallbackError);
    }
  }
}
$('highLink').hidden = highDetail;
startGraphics();
$('graphicsReload').onclick = () => location.reload();
function save(){try{localStorage.setItem('snowbound-v1',JSON.stringify(saved))}catch{toast('Progress saving unavailable')}}
function updateTrickCard() {
  const feats = [run.roofLandings > 0, run.rings > 0, run.flips > 0];
  const names = ['Roof ride', 'Sky ring', 'Clean flip'];
  $('trickCard').innerHTML = names.map((name, i) =>
    '<span class="' + (feats[i] ? 'earned' : '') + '">' + (feats[i] ? '✓ ' : '○ ') + name + '</span>'
  ).join('');
}
function toast(message, kind = '') {
  $('toast').textContent = message;
  $('toast').dataset.kind = kind;
  toastTime = 1.8;
}
function popGrade(text, kind = 'perfect', sub = '') {
  const el = $('grade');
  el.dataset.kind = kind;
  el.innerHTML = text + (sub ? '<small>' + sub + '</small>' : '');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}
function renderGoals() {
  const box = $('goals');
  if (goalsFinished(saved)) { box.innerHTML = '<div class="tier"><span>ALL GOALS COMPLETE</span><span>LEGEND OF THE MOUNTAIN</span></div>'; return; }
  box.innerHTML = '<div class="tier"><span>GOALS · TIER ' + (saved.goalTier + 1) + ' / ' + GOAL_TIERS.length + '</span><span>+40 COINS EACH</span></div>' +
    currentGoals(saved).map((goal, i) => '<div class="' + (saved.goalsDone[i] ? 'done' : '') + '"><i>' + (saved.goalsDone[i] ? '✓' : '') + '</i>' + goal.text + '</div>').join('');
}
function chooseLevel(id) {
  if (id === LEVEL.id) return;
  if (id === 2 && !saved.unlocked2) { toast('Finish Penguin Peak to unlock Crystal Caverns'); return; }
  try { localStorage.setItem('sledsurfer-level', String(id)); } catch {}
  location.reload();
}
function renderLevels() {
  $('levels').replaceChildren(...LEVELS.map(level => {
    const locked = level.id === 2 && !saved.unlocked2;
    const medal = saved[levelKeys(level.id).medal];
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', String(level.id === LEVEL.id));
    b.innerHTML = '<small>LEVEL ' + level.id + '</small>' + (locked ? '🔒 ' : medal ? MEDAL_ICON[medal] + ' ' : '') + level.name.toUpperCase() + (locked ? '<small>Finish Level 1 to unlock</small>' : '');
    b.classList.toggle('locked', locked);
    b.onclick = () => { if (mode === 'ready') chooseLevel(level.id); };
    return b;
  }));
}
function renderWardrobe() {
  const perks = gearFor(saved);
  const bits = [];
  if (perks.cap > 0) bits.push('+' + (perks.cap * 3.6).toFixed(1) + ' km/h');
  if (perks.carve < 1) bits.push('carve +' + Math.round((1 - perks.carve) * 100) + '%');
  if (perks.flow > 1) bits.push('flow +' + Math.round((perks.flow - 1) * 100) + '%');
  $('wardrobeSummary').textContent = 'Wardrobe · ' + saved.owned.length + ' / ' + ITEMS.length + (bits.length ? ' · ' + bits.join(' · ') : '');
  const grid = $('wardrobeGrid');
  grid.replaceChildren();
  for (const slot of SLOTS) {
    const row = document.createElement('div');
    row.className = 'slot';
    row.innerHTML = '<span>' + slot.label + '</span>';
    const options = [{ variant: slot.base, name: slot.baseName, icon: slot.icon, owned: true }, ...ITEMS.filter(item => item.slot === slot.id).map(item => ({ ...item, owned: saved.owned.includes(item.id) }))];
    for (const option of options) {
      const b = document.createElement('button');
      b.textContent = option.owned ? option.icon : '🎁';
      b.title = option.owned ? option.name + (option.perkText ? ' · ' + option.perkText : '') : 'Locked · find golden presents';
      b.setAttribute('aria-label', b.title);
      b.disabled = !option.owned;
      if (option.rarity) b.dataset.rarity = option.rarity;
      b.setAttribute('aria-pressed', String(option.owned && saved.equipped[slot.id] === option.variant));
      b.onclick = () => {
        if (!equip(saved, slot.id, option.variant)) return;
        save(); if (mode === 'ready') run.gear = gearFor(saved); fx('equip'); renderWardrobe();
        $('wardrobeNote').textContent = option.name + (option.perkText ? ' · ' + option.perkText : '');
      };
      row.append(b);
    }
    grid.append(row);
  }
}
function showLoot(loot) {
  const box = $('loot');
  box.replaceChildren();
  loot.forEach((prize, i) => {
    const card = document.createElement('button');
    card.className = 'present';
    card.dataset.rarity = prize.rarity;
    card.style.animationDelay = (.9 + i * .75) + 's';
    const item = prize.item;
    card.innerHTML = '<i>' + (item ? item.icon : '🪙') + '</i><b>' + (item ? item.name : '+' + prize.coins + ' coins') + '</b><small>' +
      (item ? item.rarity.toUpperCase() + (item.perkText ? ' · ' + item.perkText : '') + ' · TAP TO WEAR' : 'WARDROBE COMPLETE') + '</small>';
    if (item) card.onclick = () => { if (equip(saved, item.slot, item.variant)) { save(); fx('equip'); card.classList.add('worn'); card.querySelector('small').textContent = 'EQUIPPED'; } };
    else card.disabled = true;
    box.append(card);
    setTimeout(() => { if (mode === 'results') fx('unwrap', prize.rarity); }, 900 + i * 750);
  });
}
function setAvalanche(on) {
  if (mode !== 'ready') return;
  saved.avalanche = on; save(); loadGhost(); run = freshRun(); ui(); fx('uiClick');
}
function ui(){for(const[id,on]of[['ready',mode==='ready'],['charge',mode==='charge'],['riding',mode==='ride']])$(id).hidden=!on;$('launchHint').hidden=mode!=='ready';$('modal').hidden=!['results','paused'].includes(mode);$('wallet').textContent=saved.wallet;$('best').textContent=saved.best+' m';$('upgrades').replaceChildren();['LAUNCH','GLIDE','INCOME'].forEach((name,i)=>{let b=document.createElement('button');b.innerHTML=name+' <span>LV '+saved.levels[i]+' · '+(saved.levels[i]>=15?'MAX':cost(saved.levels[i])+' COINS')+'</span>';b.disabled=saved.levels[i]>=15||saved.wallet<cost(saved.levels[i]);b.onclick=()=>{if(purchase(saved,i)){save();ui();fx('uiClick')}};$('upgrades').append(b)});updateTrickCard();const bestShown=saved.avalanche?saved[KEYS.bestAvalanche]:saved[KEYS.bestTime];$('personalBest').textContent=bestShown?(bestShown.toFixed(1)+' s'):(saved.avalanche?'Not escaped yet':'First descent');$('medalBest').textContent=saved[KEYS.medal]?MEDAL_ICON[saved[KEYS.medal]]:'';$('sound').textContent=saved.sound?'SOUND ON':'SOUND OFF';$('music').textContent=saved.musicOn?'MUSIC ON':'MUSIC OFF';$('modeClassic').setAttribute('aria-pressed',String(!saved.avalanche));$('modeAvalanche').setAttribute('aria-pressed',String(saved.avalanche));$('modeLabel').textContent=saved.avalanche?'AVALANCHE RUN':LEVEL.id===2?'ICE TUNNEL RUN':'CHRISTMAS RUN';$('play').textContent=saved.avalanche?'OUTRUN THE AVALANCHE':'LAUNCH PIP';renderGoals();renderLevels();renderWardrobe();}
function clearInput(){keys={};spinHold=null;flipOnRelease=false;pointer=null;target=run.x;space=false;brakeHeld=false;tuckHeld=false;$('brake').classList.remove('held');$('tuck').classList.remove('held')}
function reset(){run=freshRun();mode='ready';charge=.35;recording=[];ghostTick=0;coinStreak=0;lastIntensity=-1;$('gear').open=false;$('wardrobe').open=false;clearInput();$('toast').textContent='';document.body.classList.remove('buried','frenzy','avalancheClose','flowFull');document.body.style.setProperty('--whiteout',0);loadGhost();tune('setMode','menu');ui()}
function quickRestart(holdingSpace=false){document.activeElement?.blur?.();reset();mode='charge';charge=.35;space=holdingSpace;ui();fx('uiClick')}
function launch(){if(mode!=='charge')return;launchRun(run,charge,saved.levels[0]);mode='ride';saved.runs++;lastIntensity=-1;clearInput();ui();fx('launch',charge);tune('setMode','run');if(saved.musicOn)playMusic();toast(run.avalanche?'AVALANCHE! Stay fast · Hold tuck for speed':LEVEL.id===2&&saved.runs<40&&!saved.bestTime2?'Ice tunnels ahead · Dodge the falling icicles':saved.runs<3?'Hold TUCK for speed · Tap it just before landing':'Stomp landings to fill FLOW and earn turbo')}
function end() {
  if (mode !== 'ride') return;
  const won = !run.buried;
  const avalancheMode = !!run.avalanche;
  let earned = reward(run.z, run.coins, saved.levels[2], won);
  if (won && avalancheMode) earned = Math.floor(earned * 1.5);
  const bestKey = avalancheMode ? KEYS.bestAvalanche : KEYS.bestTime;
  const oldBest = saved[bestKey];
  const newBest = won && (!oldBest || run.t < oldBest);
  saved.wallet += earned;
  saved.best = Math.max(saved.best, Math.floor(run.z));
  if (newBest) saved[bestKey] = run.t;
  saved.bestTrickScore = Math.max(saved.bestTrickScore, run.trickScore);
  saved.perfects += run.perfects;
  if (won && avalancheMode) saved.escapes++;
  const medal = won ? medalFor(run.t, LEVEL.id) : null;
  const medalUp = medal && medalRank(medal) > medalRank(saved[KEYS.medal]);
  if (medalUp) saved[KEYS.medal] = medal;
  const unlockedNow = won && LEVEL.id === 1 && !saved.unlocked2;
  if (unlockedNow) saved.unlocked2 = true;
  const loot = [];
  for (let i = 0; i < run.presents; i++) loot.push(openPresent(saved));
  saved.presentsOpened += loot.length;
  const goalTierBefore = saved.goalTier;
  const goalsBefore = currentGoals(saved);
  const goals = applyGoals(saved, { ...run, won, avalancheMode, level: LEVEL.id, medalRank: medalRank(medal), presentTotal: presents.length });
  save();
  if (newBest && recording.length >= 10) {
    try { localStorage.setItem(ghostKey(), JSON.stringify({ time: run.t, samples: recording, avalanche: avalancheMode })); } catch {}
  }
  mode = 'results';
  clearInput();
  document.body.classList.toggle('buried', !won);
  $('resultLabel').textContent = !won ? 'BURIED AT ' + Math.floor(run.z).toLocaleString() + ' M' : newBest && oldBest ? 'NEW PERSONAL BEST' : avalancheMode ? 'ESCAPED THE AVALANCHE' : LEVEL.id === 2 ? 'OUT OF THE GLACIER' : 'CHRISTMAS VILLAGE';
  $('resultTitle').textContent = !won ? 'The avalanche got Pip!' : medal === 'author' ? 'Legendary run!' : avalancheMode ? 'Pip outran it!' : 'Pip made it!';
  const target = nextMedal(won ? Math.min(run.t, oldBest || run.t) : oldBest, LEVEL.id);
  const medalInfo = MEDALS.find(m => m.id === medal);
  $('medalRow').innerHTML = (medal
    ? '<span class="medal">' + MEDAL_ICON[medal] + '</span><div><b>' + medalInfo.label + ' medal' + (medalUp ? ' · NEW!' : '') + '</b>'
    : '<span class="medal">' + (won ? '🎿' : '❄️') + '</span><div><b>' + (won ? 'No medal yet' : 'So close') + '</b>') +
    '<span>' + (target ? 'Next: ' + target.label + ' at ' + target.time.toFixed(1) + ' s' + (won && run.t > target.time ? ' (' + (run.t - target.time).toFixed(1) + ' s to find)' : '') : 'Every medal earned. Chase your ghost!') + '</span></div>';
  $('goalResults').innerHTML = goals.completed.map(i => '<div>✓ Goal complete: ' + goalsBefore[i].text + ' · +40 coins</div>').join('') +
    (goals.tierCleared ? '<div class="tier">★ Goal tier ' + (goalTierBefore + 1) + ' cleared · +150 coins' + (goalsFinished(saved) ? '' : ' · New goals unlocked') + '</div>' : '') +
    (unlockedNow ? '<div class="tier unlock">🧊 NEW LEVEL UNLOCKED · CRYSTAL CAVERNS <button id="goLevel2">PLAY IT</button></div>' : '');
  if (unlockedNow) { $('goLevel2').onclick = () => chooseLevel(2); setTimeout(() => fx('levelUnlock'), 2300); }
  showLoot(loot);
  const rows = [['Time', run.t.toFixed(2)+' s'], ['Best', saved[bestKey] ? saved[bestKey].toFixed(2)+' s' : 'None yet'],
    ['Trick score', run.trickScore.toLocaleString()], ['Best trick', run.bestTrick.toLocaleString()],
    ['Perfect landings', run.perfects], ['Jump chain', '×'+run.bestCombo],
    ['Coins', run.coins], ['Golden presents', run.presents+' / '+presents.length], ['Turbo earned', run.turbosEarned],
    ['Top speed', Math.round(run.topSpeed*3.6)+' km/h'],
    [LEVEL.id===2?'Ledges · Rings':'Roofs · Rings', run.roofLandings+' · '+run.rings], ['Frenzies', run.frenzies],
    ...(run.crashes?[['Crashes', run.crashes+' · +'+run.penalty+' s']]:[])];
  $('resultStats').innerHTML = rows.map(([label,value]) => '<div>'+label+' <b>'+value+'</b></div>').join('') +
    '<div class="wide">Run reward <b>+'+(earned+goals.coins)+' coins</b></div>';
  lastResult = { won, medal: medalInfo?.label, time: run.t, score: run.trickScore, perfects: run.perfects, chain: run.bestCombo, avalancheMode, z: run.z };
  $('retry').textContent = won ? 'RIDE AGAIN  ·  SPACE' : 'TRY AGAIN  ·  SPACE';
  $('share').textContent = 'COPY RESULT TO SHARE';
  $('share').hidden = false;
  $('resume').hidden = true;
  ui();
  tune('setMode','results');
  if (!won) { fx('buried'); }
  else { fx('finish'); tune('sting','finish'); if (medal) setTimeout(() => fx('medal', medal), 650); if (newBest && oldBest) setTimeout(() => fx('newBest'), 1500); }
}
function shareResult() {
  if (!lastResult) return;
  const r = lastResult;
  const text = 'Sled Surfer · ' + LEVEL.name + (r.avalancheMode ? ' · Avalanche' : '') + '\n' +
    (r.won ? '⏱ ' + r.time.toFixed(2) + ' s' + (r.medal ? ' · ' + r.medal + ' medal' : '') : '❄️ Buried at ' + Math.floor(r.z) + ' m') +
    ' · ' + r.score.toLocaleString() + ' pts · ' + r.perfects + ' Perfects · ×' + r.chain + ' chain\nCan you beat Pip? ' + location.href.split('?')[0];
  const done = () => { $('share').textContent = 'COPIED! PASTE IT ANYWHERE'; };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ text }).catch(() => {});
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => {});
}
function pause(){if(mode==='paused'){mode=prior;clearInput();ui();return}if(!['ride','charge'].includes(mode))return;prior=mode;mode='paused';clearInput();$('resultLabel').textContent='TAKE A BREATHER';$('resultTitle').textContent='Snow can wait.';$('medalRow').innerHTML='';$('goalResults').innerHTML='';$('loot').innerHTML='';$('share').hidden=true;$('resultStats').textContent='Your ride is paused.';$('retry').textContent='RESTART RUN';$('resume').hidden=false;ui()}
function boost() {
  if (mode !== 'ride' || !turbo(run)) return;
  fx('turbo');
  toast('Turbo!  '+run.turboCharges+' left');
  hud();
}
function isInAir() {
  return run.vy !== 0 || run.y > run.ground + .04;
}
function jumpAction() {
  if (mode !== 'ride') return;
  if (isInAir()) { if (flip(run)) fx('trick','flip'); else tryStomp(); }
  else if (jump(run)) fx('jump');
}
function trickDirection() {
  if (keys.ArrowRight || keys.KeyD) return 1;
  if (keys.ArrowLeft || keys.KeyA) return -1;
  return 0;
}
function beginTrick(kind, direction) {
  if (mode !== 'ride') return false;
  if (!isInAir() && !jump(run)) return false;
  if (!startTrick(run,kind,direction)) return false;
  fx('trick', kind==='spin' ? 'spin180' : kind==='superman'||kind==='nohander' ? 'grab' : kind);
  return true;
}
function holdSpin(direction, source) {
  flipOnRelease=false;
  if (beginTrick('spin',direction)) {
    spinHold={direction,source,elapsed:0,extended:run.spinDegrees===360};
  }
}
$('spin').onpointerdown=e=>{
  e.preventDefault();
  $('spin').setPointerCapture(e.pointerId);
  holdSpin(trickDirection() || (run.vx>1 ? -1 : 1),'touch');
};
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  $('spin').addEventListener(event,()=>{if(spinHold?.source==='touch')spinHold=null});
}
$('spin').onclick=e=>{if(e.detail===0)beginTrick('spin',trickDirection()||1)};
$('grab').onclick=()=>beginTrick('grab',1);
$('superman').onclick=()=>beginTrick('superman',1);
$('nohander').onclick=()=>beginTrick('nohander',1);
$('play').onclick=()=>{if(mode==='ready'){mode='charge';charge=.35;launch()}};$('retry').onclick=()=>mode==='results'?quickRestart():reset();$('share').onclick=shareResult;$('modeClassic').onclick=()=>setAvalanche(false);$('modeAvalanche').onclick=()=>setAvalanche(true);$('music').onclick=()=>{saved.musicOn=!saved.musicOn;save();applyAudioSettings();if(saved.musicOn)playMusic();else tune('stop');ui()};$('pause').onclick=pause;$('resume').onclick=pause;$('rocket').onclick=boost;$('jump').onclick=jumpAction;$('sound').onclick=()=>{saved.sound=!saved.sound;save();applyAudioSettings();ui();fx('uiClick')};
$('brake').addEventListener('pointerdown',e=>{if(mode!=='ride')return;e.preventDefault();brakeHeld=true;$('brake').classList.add('held');$('brake').setPointerCapture(e.pointerId)});for(const type of['pointerup','pointercancel','lostpointercapture'])$('brake').addEventListener(type,()=>{brakeHeld=false;$('brake').classList.remove('held')});
$('tuck').addEventListener('pointerdown',e=>{if(mode!=='ride')return;e.preventDefault();tuckHeld=true;$('tuck').classList.add('held');$('tuck').setPointerCapture(e.pointerId);if(isInAir())tryStomp()});for(const type of['pointerup','pointercancel','lostpointercapture'])$('tuck').addEventListener(type,()=>{tuckHeld=false;$('tuck').classList.remove('held')});
function bindCanvas(canvas){canvas.addEventListener('pointerdown',e=>{if(!['ready','ride','charge'].includes(mode)||pointer)return;if(mode==='ready'){mode='charge';charge=.35;ui()}pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:run.x};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;pointer.lastX=e.clientX;if(mode==='charge')charge=clamp(.35+(e.clientY-pointer.y)/(.22*innerHeight),.05,1);else target=clamp(pointer.start-(e.clientX-pointer.x)/(Math.min(innerWidth,650)*.032),-11,11)});canvas.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;if(mode==='charge')launch();pointer=null;target=run.x});canvas.addEventListener('pointercancel',()=>{pointer=null;target=run.x;if(mode==='charge'){mode='ready';ui()}});
}
bindCanvas($('game'));
$('webglRetry').onclick = () => {
  const oldCanvas = $('game');
  const replacement = oldCanvas.cloneNode(false);
  try {
    const next = createWorld(replacement);
    oldCanvas.replaceWith(replacement);
    world.dispose();
    world = next;
    bindCanvas(replacement);
    $('graphicsMode').textContent = webglLabel;
    $('webglRetry').hidden = true;
    toast('WebGL 3D enabled');
  } catch {
    toast('WebGL unavailable in this browser');
  }
};
window.addEventListener('keydown',e=>{
  if(!world)return;
  const code=e.code;
  if (code==='Space' && mode==='ready' && document.activeElement?.matches('summary,#gear button,#wardrobe button,#sound,#music,#webglRetry,.modes button,.levels button')) return;
  if ((code==='Space'||code==='Enter') && mode==='results') { e.preventDefault(); if(!e.repeat) quickRestart(code==='Space'); return; }
  if (code==='KeyR' && !e.repeat && ['ride','results','paused','charge'].includes(mode)) { quickRestart(); return; }
  if (['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  keys[code]=true;
  if(code==='Space'){
    if(mode==='ready'){mode='charge';ui()}
    if(mode==='charge') space=true;
    if(mode==='ride'){
      const direction=trickDirection();
      if(direction) holdSpin(direction,'keys');
      else if(isInAir()) { if(run.vy<0 && run.y-run.ground<1.5) tryStomp(); else flipOnRelease=true; }
      else jumpAction();
    }
  } else if(mode==='ride' && keys.Space && ['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)) {
    holdSpin(trickDirection(),'keys');
  }
  if(code==='KeyV')beginTrick('superman',1);
  if(code==='KeyX')beginTrick('nohander',1);
  if(code==='KeyG')beginTrick('grab',1);
  if((code==='KeyS'||code==='KeyC'||code==='ArrowDown')&&mode==='ride'&&isInAir())tryStomp();
  if(code==='KeyP'||code==='Escape')pause();
  if(code==='KeyE')boost();
  if(code==='KeyW'||code==='ArrowUp')jumpAction();
});
window.addEventListener('keyup',e=>{
  keys[e.code]=false;
  if(e.code==='Space'){
    if(space){space=false;launch()}
    else if(flipOnRelease && mode==='ride' && isInAir()) {if(flip(run))fx('trick','flip')}
    flipOnRelease=false;
  }
  if(spinHold?.source==='keys' && (!keys.Space || trickDirection()!==spinHold.direction)) spinHold=null;
});
window.addEventListener('blur',()=>{if(['ride','charge'].includes(mode))pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&['ride','charge'].includes(mode))pause()});
const routePrompts = prompts;
function update(dt){if(mode==='charge'&&space)charge=clamp(charge+dt/.65,0,1);if(mode!=='ride')return;
if(spinHold && !spinHold.extended){
  spinHold.elapsed+=dt;
  if(spinHold.elapsed>=.22){
    startTrick(run,'spin',spinHold.direction);
    spinHold.extended=true;
  }
}
let keyboard=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);if(keyboard)target=clamp(run.x+keyboard*5,-11,11);else if(!pointer)target=run.x;
  const previousZ=run.z;
  run.ghost = ghost && saved.ghost ? sampleGhost(ghost.samples, run.t) : null;
  const events=step(run,dt,{target,glide:saved.levels[1],brake:brakeHeld||keys.ShiftLeft||keys.ShiftRight,tuck:tuckHeld||keys.KeyS||keys.KeyC||keys.ArrowDown});
  if(++ghostTick>=60/GHOST_HZ){ghostTick=0;recording.push(+run.x.toFixed(2),+run.y.toFixed(2),+run.z.toFixed(1),+run.spinAngle.toFixed(2),+run.angle.toFixed(2))}
  for(const event of events){
    if(event==='coin'){if(run.t-lastCoinAt>1)coinStreak=0;lastCoinAt=run.t;fx('coin',coinStreak++)}
    else if(event==='bump'){toast('GIFT BUMP · SPEED LOST','slush');fx('hitGift')}
    else if(event==='crash'){popGrade('CRASH! +10 s','buried');toast('Back to the last checkpoint · +10 s penalty','slush');fx('hitGift');fx('hitHole');try{navigator.vibrate?.([60,40,90])}catch{}const lost=Math.round(GHOST_HZ*10);for(let i=0;i<lost;i++)recording.push(0,0,run.z,0,0);if(pointer){pointer.start=0;pointer.x=pointer.lastX??pointer.x}target=0}
    else if(event==='checkpoint'&&LEVEL.id===1&&run.checkpoint===1450)toast('Checkpoint · Mind the buildings')
    else if(event==='jump'){fx('jump');if(saved.runs<3)toast('IN THE AIR: SPACE FLIPS · TAP TUCK BEFORE LANDING')}
    else if(event==='roof'){toast('Rooftop ride!','gold');fx('roofLand')}
    else if(event==='ring'){toast('Sky ring! +8 coins','gold');fx('ring')}
    else if(event==='ice-boost'){toast('Ice boost','ice');fx('boostStrip')}
    else if(event==='ice-hit'){toast('Slush! Speed lost','slush');fx('hitHole')}
    else if(event==='present'){toast('GOLDEN PRESENT! Open it at the finish','gold');fx('present')}
    else if(event==='icicle-crack'){toast('ICICLE FALLING · DODGE!','ice');fx('icicleCrack')}
    else if(event==='icicle-hit'){toast('Icicle! Speed lost','slush');fx('icicleHit')}
    else if(event==='bonk'){toast('Low ceiling!','slush');fx('bonk')}
    else if(event==='near-miss'){toast('NEAR MISS · +FLOW','gold');fx('nearMiss')}
    else if(event==='turbo-ready'){toast('TURBO CHARGE EARNED!','gold');fx('turboReady')}
    else if(event==='perfect'){popGrade('PERFECT',run.frenzy>0?'frenzy':'perfect',run.lastTrick?'':'+FLOW · +SPEED')}
    else if(event==='sloppy'){popGrade('SLOPPY','sloppy','FINISH TRICKS BEFORE LANDING');fx('comboBreak')}
    else if(event==='frenzy'){popGrade('FRENZY!','frenzy','FREE TURBO · ×2 SCORE');fx('frenzyStart')}
    else if(event==='frenzy-end'){fx('frenzyEnd')}
    else if(event==='trick-bank'){
      const t=run.lastTrick;
      toast(t.label+'  +'+t.points.toLocaleString()+(t.multiplier>1?'  (×'+(+t.multiplier.toFixed(2))+')':''),'trick');
      fx('trickBank',t.points,run.combo);
    }
    else if(event==='land'){fx('land',run.landGrade||'good',run.landImpact);spinHold=null;if(!events.includes('trick-bank')&&!events.includes('perfect')&&!events.includes('sloppy')&&run.combo>1)toast('JUMP CHAIN ×'+run.combo)}
    else if(event==='buried'){popGrade('BURIED!','buried');end();return}
    else if(event==='finish'){end();return}
  }
  if(events.some(e=>['roof','flip','ring'].includes(e)))updateTrickCard();
  for(const prompt of routePrompts){if(previousZ<prompt.at&&run.z>=prompt.at)toast(prompt.text)}
}
function hud() {
  $('speedValue').textContent = Math.round(run.v*3.6);
  $('distanceValue').textContent = Math.floor(run.z).toLocaleString();
  $('progress').style.width = (run.z/LENGTH*100)+'%';
  $('chargefill').style.width = charge*100+'%';
  $('chargeLabel').textContent = Math.round(charge*100)+'% · RELEASE TO LAUNCH';
  $('time').textContent = run.t.toFixed(1)+' s';
  $('liveCoins').textContent = run.coins;
  $('scoreHud').hidden=mode!=='ride';
  $('scoreValue').textContent=run.trickScore.toLocaleString();
  const moves=[];
  if(run.spinDegrees)moves.push(run.spinDegrees+'°');
  if(run.supermanPose>0)moves.push('Superman');
  if(run.noHanderPose>0)moves.push('No-Hander');
  if(run.grabPose>.05)moves.push('Tail grab');
  if(run.rotation>0)moves.push('Roll');
  $('trickPending').textContent = mode==='ride' && isInAir()
    ? [...moves,run.pendingTrickScore>0?'+'+run.pendingTrickScore+' pending':''].filter(Boolean).join(' · ') : '';
  $('section').textContent = run.z >= STREAM_START && run.z < STREAM_END ? (run.inTunnel > .5 ? 'ICE TUNNEL' : 'FROZEN STREAM') : section(run.z);
  $('streamGuide').hidden = mode!=='ride' || run.z < STREAM_START-112 || run.z > STREAM_START-8;
  document.body.classList.toggle('streamBoost', mode==='ride' && run.iceBoost>0);
  document.body.classList.toggle('slushHit', mode==='ride' && run.iceHit>0);
  $('altitude').textContent = Math.round(height(run.z)).toLocaleString()+' m';
  $('flowfill').style.width = clamp(run.flowMeter,0,1)*100+'%';
  document.body.classList.toggle('flowFull', mode==='ride' && run.turboCharges>=3);
  $('chain').hidden = !(mode==='ride' && run.combo>0);
  $('chainValue').textContent = '×'+(+chainMultiplier(run.combo).toFixed(2));
  $('chainTime').style.width = clamp(run.comboTime/6,0,1)*100+'%';
  $('chain').classList.toggle('urgent', run.comboTime<2);
  $('stylePips').innerHTML = Array.from({length:5},(_,i)=>'<i class="'+(run.frenzy>0||i<run.style?'on':'')+'"></i>').join('');
  document.body.classList.toggle('frenzy', mode==='ride' && run.frenzy>0);
  const chasing = mode==='ride' && run.avalanche;
  $('avalancheMeter').hidden = !chasing;
  if (chasing) {
    const gap = run.z - run.avalanche.z;
    $('avalancheFill').style.width = clamp(1-gap/150,0,1)*100+'%';
    $('avalancheGap').textContent = Math.max(0,Math.round(gap))+' m';
    document.body.classList.toggle('avalancheClose', gap<45);
    document.body.style.setProperty('--whiteout', clamp(1-gap/40,0,.3).toFixed(2));
  }
  $('jumpLabel').textContent = run.vy!==0 ? 'FLIP' : 'JUMP';
  $('rocket').disabled = !run.turboCharges || run.boost>0 || run.frenzy>0;
  $('rocket').setAttribute('aria-label','Turbo boost, '+run.turboCharges+' remaining');
  $('charges').textContent = '●'.repeat(run.turboCharges)+'○'.repeat(3-run.turboCharges);
  $('turboHud').textContent = 'TURBO '+(run.frenzy>0?'∞':'●'.repeat(run.turboCharges)+'○'.repeat(3-run.turboCharges));
  document.body.classList.toggle('boosting',run.boost>0 && mode==='ride');
  document.body.classList.toggle('inRun',mode==='ride');
}
function audioFrame(){
  if(!audioReady)return;
  const riding=mode==='ride';
  try{
    sfx.setPaused(mode==='paused'||document.hidden);
    sfx.update({speed:riding?run.v:0,maxSpeed:44,grounded:riding&&!isInAir(),carve:riding?clamp(Math.abs(run.vx)/12,0,1):0,braking:riding&&run.braking,turbo:riding&&run.boost>0,frenzy:riding&&run.frenzy>0,tuck:riding&&run.tuck,avalanche:riding&&run.avalanche?clamp(1-(run.z-run.avalanche.z)/120,0,1):0,tunnel:riding?clamp(+run.inTunnel||0,0,1):0});
    if(mode==='charge')fx('launchCharge',charge);
    const level=riding?(run.frenzy>0?3:intensityForSpeed(run.v)):0;
    if(riding&&level!==lastIntensity){lastIntensity=level;tune('setIntensity',level)}
  }catch{}
}
function paintLevel(){
  $('levelName').textContent=LEVEL.name.toUpperCase();
  $('lengthLabel').textContent='/ '+LENGTH.toLocaleString()+' m';
  $('hintLevel').textContent=LEVEL.name.toUpperCase()+' · LEVEL 0'+LEVEL.id;
  $('hintTitle').innerHTML=LEVEL.id===2?'Through the<br>Ice Tunnels':'Summit to<br>Christmas Village';
  document.title='Sled Surfer · '+LEVEL.name;
  document.body.classList.add('level'+LEVEL.id);
  const stops=sections.slice(0,-1).map(s=>{const p=s.end/LENGTH*100;return 'transparent '+(p-.1).toFixed(2)+'%,#447185 '+(p-.1).toFixed(2)+'% '+(p+.1).toFixed(2)+'%,transparent '+(p+.1).toFixed(2)+'%'});
  document.body.style.setProperty('--ticks','linear-gradient(to right,'+stops.join(',')+')');
}
paintLevel();
window.addEventListener('resize',()=>world?.resize());loadGhost();reset();function frame(t){let dt=Math.min((t-last)/1000,.1)||0;last=t;if(mode!=='paused')clock+=dt;if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').textContent=''}acc+=dt;while(acc>=1/60){update(1/60);acc-=1/60}world?.render(run,mode,mode==='paused'?0:dt,clock);audioFrame();if(t-lastHud>=75||lastHud<0){hud();lastHud=t}requestAnimationFrame(frame)}if(world)requestAnimationFrame(frame);
