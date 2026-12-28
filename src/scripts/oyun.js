// Test Uçuşu. Oynanış kodu ilk sürümden aynen taşındı; çizim, ekran metinleri ve HUD yenilendi.
const art = document.querySelector('.stage').dataset;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- mantıksal alan (oynanış bu ölçüde); çizim ekran çözünürlüğünde ----
const W = 280, H = 340;
function fitCanvas(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2), k = (canvas.clientWidth || 560) * dpr / W;
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
}
fitCanvas();
new ResizeObserver(fitCanvas).observe(canvas);

// ---- renkler: site paletinin oyun tonları ----
const C = { cyan:'#d6dfec', red:'#f5a17e', shot:'#f0f1f2', ebolt:'#ffa67f' };

// ---- çarpışma ölçüleri (ilk sürümdeki sprite boyutlarıyla aynı) ----
const IW = 22, IH = 16, SW = 22, SH = 14, BOSS_W = 45, BOSS_H = 24;

// ---- entities ----
// player carries only position/size/cooldown; its stats come from BASE + active power-ups (see POWER-UP SYSTEM)
const player = { x:W/2, y:H-22, w:SW, h:SH, cool:0 };
let invaders = [], shots = [], ebolts = [], particles = [], boss = null;
let powerups = [], activeFx = [];   // POWER-UP SYSTEM: falling pickups + active timed effects
let dir = 1, invSpeed = 0.28, dropAmt = 10, fireTimer = 0, animTick = 0;
let waveFireBase = 80, waveBoltV = 1.5;   // per-encounter enemy fire cadence + bolt speed
let score = 0, lives = 3;
let state = 'menu'; // menu | play | pause | over | win | reward | cine
const ROWS = 4, COLS = 6, GAPX = 12, GAPY = 10, MAX_LIVES = 5;

/* =====================================================================
   CAMPAIGN ROUTE
   4 levels; each level = WAVES_PER_LEVEL swarms then a boss.
   Beating a boss -> pick 1 of 2 permanent upgrades -> fly-off cinematic
   -> "Bölüm N" title card -> next level. Final boss -> victory.
   ===================================================================== */
const WAVES_PER_LEVEL = 2;
const LEVELS = [
  { part:1, name:'Mekanik Vadisi' },
  { part:2, name:'PCB Yokuşu' },
  { part:3, name:'Kod Tepesi' },
  { part:4, name:'Yarışma Yolu' }
];
let level = 0;   // 0..3  (a "level" = one chapter, separated by the fly-off cinematic)
let enc   = 0;   // stage within level: 0..WAVES_PER_LEVEL-1 = swarms ; == WAVES_PER_LEVEL = boss
let fade  = 0;   // black-screen alpha for transitions
let cine  = null;// between-level cinematic timeline {phase,t,isFinal}
let uav   = null;// fly-off ship {x,y,vx,vy,trail[]}
let banner= null;// between-stage announcement {t,dur}

// per-level boss stats — scales up gently, stays "generally easy"
function bossDef(lv){
  const names = ['DRONE-ANA','KART-EZİCİ','DERLEYİCİ','FİNAL-DRONE'];
  return {
    name: names[lv] || 'DRONE',
    maxHp:   14 + lv*6,          // 14, 20, 26, 32
    sway:    0.018 + lv*0.004,
    descend: 0.010 + lv*0.003,
    baseFire:60 - lv*7           // 60, 53, 46, 39
  };
}

function buildEncounter(){
  invaders = [];
  if(enc >= WAVES_PER_LEVEL){        // boss encounter
    const bd = bossDef(level);
    boss = { x:W/2, y:22, w:BOSS_W, h:BOSS_H, name:bd.name,
             hp:bd.maxHp, maxHp:bd.maxHp, t:0, hit:0,
             sway:bd.sway, descend:bd.descend, baseFire:bd.baseFire, fire:bd.baseFire };
    syncHud();
    return;
  }
  boss = null;                       // swarm encounter
  const startX = (W - (COLS*IW + (COLS-1)*GAPX)) / 2, startY = 40;
  for(let r=0;r<ROWS;r++)
    for(let c=0;c<COLS;c++)
      invaders.push({ x:startX + c*(IW+GAPX), y:startY + r*(IH+GAPY), w:IW, h:IH, alive:true, row:r });
  dir = 1;
  const diff = level*WAVES_PER_LEVEL + enc;   // global difficulty step
  invSpeed     = 0.22 + diff*0.045;
  waveFireBase = Math.max(30, 82 - diff*7);
  waveBoltV    = 1.4 + level*0.2 + enc*0.1;
  fireTimer    = 0;
  syncHud();
}

// a stage (swarm) was cleared -> announce the next stage, then build it
function advanceEncounter(){
  enc++;
  score += 25;
  shots = []; ebolts = []; invaders = []; boss = null;
  refreshStageAbilities();                 // once-per-stage skills reset for the upcoming stage
  startStageBanner(enc >= WAVES_PER_LEVEL);
  syncHud();
}

// brief "next stage" / "boss ahead" announcement between stages of the same level
function startStageBanner(isBoss){
  banner = { t:0, dur:100 };
  state = 'banner';
  showScreen({
    kicker: 'Bölüm '+(level+1),
    cls:    isBoss ? 'lose' : 'win',
    title:  isBoss ? 'Boss yaklaşıyor' : 'Sonraki aşama',
    text:   '', buttons: []
  });
}
function finishBanner(){
  hideOverlay(); banner = null; state = 'play';
  buildEncounter();                        // now spawn the stage's enemies / boss
}
function updateBanner(){
  banner.t++;
  stepParticles();
  if(banner.t >= banner.dur) finishBanner();
}

function resetGame(){
  score = 0; lives = 3; level = 0; enc = 0; fade = 0; cine = null; uav = null;
  player.x = W/2; player.y = H-22; player.cool = 0;
  shots = []; ebolts = []; particles = [];
  powerups = []; activeFx = [];
  permMods = { speed:0, fireDelay:0, bulletSpeed:0, damage:0 };
  resetAbilities();
  buildEncounter();
  refreshStageAbilities();
  syncHud();
}

function syncHud(){
  document.getElementById('score').textContent = score;
  document.getElementById('wave').textContent = boss ? ((level+1)+', boss') : ((level+1)+'.'+(enc+1));
  const lv = document.getElementById('lives');
  lv.innerHTML = '<i></i>'.repeat(Math.max(0, lives)); lv.setAttribute('aria-label', lives + ' can');
}

// ---- input ----
const keys = { left:false, right:false, fire:false };
let ctrlDown = false, shiftDown = false;   // edge-detect so a tap = one activation
window.addEventListener('keydown', e=>{
  if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A') keys.left=true;
  else if(e.key==='ArrowRight'||e.key==='d'||e.key==='D') keys.right=true;
  else if(e.key===' '){ keys.fire=true; if(state==='play' || !(e.target instanceof HTMLButtonElement)) e.preventDefault(); }
  else if(e.key==='Control'){ if(!ctrlDown){ ctrlDown=true; activatePrimary(); } e.preventDefault(); }
  else if(e.key==='Shift'){ if(!shiftDown){ shiftDown=true; activateKamikaze(); } }
  else if(e.key==='p'||e.key==='P'){ togglePause(); }
  else if(e.key==='Enter'){
    if(state==='menu'||state==='over'||state==='win') startGame();
    else if(state==='cine' && cine && cine.phase==='card') proceedCard();
    else if(state==='banner') finishBanner();
  }
});
window.addEventListener('keyup', e=>{
  if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A') keys.left=false;
  else if(e.key==='ArrowRight'||e.key==='d'||e.key==='D') keys.right=false;
  else if(e.key===' ') keys.fire=false;
  else if(e.key==='Control') ctrlDown=false;
  else if(e.key==='Shift') shiftDown=false;
});
function bindTouch(id, on){
  const el = document.getElementById(id);
  const set = v => e => { e.preventDefault(); on(v); };
  el.addEventListener('touchstart', set(true), {passive:false});
  el.addEventListener('touchend', set(false));
  el.addEventListener('touchcancel', set(false));
  el.addEventListener('mousedown', set(true));
  el.addEventListener('mouseup', set(false));
  el.addEventListener('mouseleave', set(false));
}
bindTouch('tLeft', v=>keys.left=v);
bindTouch('tRight', v=>keys.right=v);
bindTouch('tFire', v=>keys.fire=v);
// touch special button: trigger the owned activated ability (Ctrl one, else kamikaze)
(function(){
  const el = document.getElementById('tAbility');
  const go = e => { e.preventDefault(); if(ab.dash||ab.hull) activatePrimary(); else if(ab.kamikaze) activateKamikaze(); };
  el.addEventListener('touchstart', go, {passive:false});
  el.addEventListener('mousedown', go);
})();

// ---- overlay / screens ----
const overlay = document.getElementById('overlay');
const ovKicker= document.getElementById('ovKicker');
const ovTitle = document.getElementById('ovTitle');
const ovText  = document.getElementById('ovText');
const ovBtns  = document.getElementById('ovBtns');

// generic screen renderer. buttons: [{label, desc?, cls?, onClick}]
function showScreen(opt){
  overlay.dataset.ekran = opt.id || '';
  ovKicker.textContent = opt.kicker || '';
  ovTitle.className = opt.cls || '';
  ovTitle.textContent = opt.title || '';
  ovText.innerHTML = opt.text || '';
  ovBtns.innerHTML = '';
  (opt.buttons || []).forEach(b => {
    const el = document.createElement(b.href ? 'a' : 'button');
    el.className = 'btn' + (b.cls ? ' '+b.cls : '');
    if(b.href) el.href = b.href; else el.type = 'button';
    if(b.desc){ el.classList.add('reward');
      el.innerHTML = '<span class="rb-t"></span><span class="rb-d"></span>';
      el.children[0].textContent = b.label; el.children[1].textContent = b.desc;
    } else { el.textContent = b.label; }
    if(b.onClick) el.addEventListener('click', b.onClick);
    ovBtns.appendChild(el);
  });
  overlay.classList.remove('hidden');
}
function hideOverlay(){ overlay.classList.add('hidden'); }

function showMenu(){
  showScreen({ id:'menu', title:'Kalkışa hazır',
    text:'Dört bölüm, dört boss. Her bölümde iki dalga drone, sonra bir boss. Bossu yen, yetenek seç, ilerle.',
    buttons:[{ label:'Uçuşa Başla', onClick:startGame }] });
}

function startGame(){
  resetGame();
  // intro chapter card for level 1, then fade in
  fade = 1; uav = null;
  cine = { phase:'card', t:0, isFinal:false };
  state = 'cine';
}

function togglePause(){
  if(state==='play'){ state='pause';
    showScreen({ id:'dur', title:'Duraklatıldı', text:'P tuşuyla da devam edebilirsin.',
      buttons:[{ label:'Devam Et', onClick:togglePause }, { label:'Yeniden Başlat', cls:'btn--secondary', onClick:startGame }, { label:'Ana Sayfa', cls:'btn--secondary', href:'/' }] });
  } else if(state==='pause'){ state='play'; hideOverlay(); }
}

/* =====================================================================
   ABILITIES  — each boss drops a choice of 2. The two options of a boss
   are mutually exclusive, so at most one uses a given key:
     Ctrl  -> boss-1 ability (dash OR reflect-shield)
     Shift -> Kamikaze (boss-3 option)
     Space (hold) -> Charge shot (boss-2 option) changes fire behaviour
   Passives (armor, momentum, combo) need no key.
   ===================================================================== */
let permMods = { speed:0, fireDelay:0, bulletSpeed:0, damage:0 };
function permMod(m){ for(const k in m) permMods[k] = (permMods[k]||0) + m[k]; }

const ab = {};          // owned abilities: dash, hull, charge, servo, orin, kamikaze
let lastDir = 1, invuln = 0;
let dashCd = 0, dashTime = 0, dashDir = 1;               // KIVRAK KANAT
let armorHp = 0, reflectReady = false, reflectTime = 0;  // GÜÇLENDİRİLMİŞ GÖVDE
let charging = false, charge = 0, chargeCd = 0;          // GÜÇ DAĞITIM ÜNİTESİ
let momentum = 0;                                        // SERVO MOTOR
let comboHits = 0;                                       // ORIN NANO
let kamiReady = false, kami = null;                      // KAMİKAZE
const DASH_FRAMES=9, DASH_SPEED=6, DASH_CD=42;
const REFLECT_FRAMES=120, ARMOR_PER_STAGE=1;
const CHARGE_MAX=48, CHARGE_CD=10;
const SERVO_ACCEL=0.010, SERVO_DECAY=0.03, SERVO_SPD=1.7, SERVO_RATE=8;
const KAMI_SPEED=7, KAMI_BOSS_DMG=9;

function resetAbilities(){
  for(const k in ab) delete ab[k];
  lastDir=1; invuln=0; dashCd=0; dashTime=0;
  armorHp=0; reflectReady=false; reflectTime=0;
  charging=false; charge=0; chargeCd=0; momentum=0; comboHits=0;
  kamiReady=false; kami=null;
}
// once-per-STAGE refresh: called at the start of every stage (each wave and the boss)
function refreshStageAbilities(){
  momentum = 0; kami = null;
  if(ab.hull){ armorHp = ARMOR_PER_STAGE; reflectReady = true; }
  if(ab.kamikaze) kamiReady = true;
}

const REWARDS = [
  // ---- first boss ----
  [ { label:'Kıvrak Kanat', desc:'Ctrl: kısa atılma, sırasında dokunulmazsın. Kalıcı hız artışı.',
      apply:()=>{ ab.dash=true; permMod({ speed:+0.4 }); } },
    { label:'Güçlendirilmiş Gövde', desc:'Ctrl: yansıtıcı kalkan, aşamada bir kez. Her aşamada +1 zırh.',
      apply:()=>{ ab.hull=true; } } ],
  // ---- second boss ----
  [ { label:'Güç Dağıtım Ünitesi', desc:'Ateşi basılı tut: üç düşmanı delen şarjlı atış.',
      apply:()=>{ ab.charge=true; } },
    { label:'Servo Motor', desc:'Durmadan hareket ettikçe hızlanırsın; hasar sıfırlar.',
      apply:()=>{ ab.servo=true; } } ],
  // ---- third boss ----
  [ { label:'Orin Nano', desc:'Peş peşe üç isabette üçüncü atış patlar.',
      apply:()=>{ ab.orin=true; } },
    { label:'Kamikaze', desc:'Shift: aşamada bir kez ileri dal, geçtiğini yok et.',
      apply:()=>{ ab.kamikaze=true; } } ]
];

function openReward(){
  state = 'reward';
  const pair = REWARDS[level] || REWARDS[0];
  showScreen({ kicker:'Boss etkisiz', cls:'win', title:'Yetenek seç',
    text:'İki yetenekten birini <b>kalıcı</b> olarak al.',
    buttons: pair.map(r => ({ label:r.label, desc:r.desc, onClick:()=>chooseReward(r) })) });
}
function chooseReward(r){ r.apply(); syncHud(); startCinematic(false); }

// ---- ability activations ----
function activatePrimary(){                 // Ctrl
  if(state!=='play') return;
  if(ab.dash){
    if(dashCd<=0 && dashTime<=0){
      dashDir = keys.left ? -1 : keys.right ? 1 : lastDir;
      dashTime = DASH_FRAMES; invuln = Math.max(invuln, DASH_FRAMES+2); dashCd = DASH_CD;
    }
  } else if(ab.hull){
    if(reflectReady){ reflectTime = REFLECT_FRAMES; reflectReady = false; }
  }
}
function activateKamikaze(){                 // Shift
  if(state!=='play') return;
  if(ab.kamikaze && kamiReady && !kami){
    kami = { phase:'up', baseY:player.y, bossDmgLeft:KAMI_BOSS_DMG };
    kamiReady = false; invuln = 99999;       // immune for the whole dive
  }
}

function updateKamikaze(){
  if(kami.phase==='up'){
    player.y -= KAMI_SPEED; kamiSweep();
    if(state!=='play') return;
    if(player.y < -SH) kami.phase='down';
  } else {
    player.y += KAMI_SPEED; kamiSweep();
    if(state!=='play') return;
    if(player.y >= kami.baseY){ player.y = kami.baseY; kami=null; invuln=0; }
  }
}
function kamiSweep(){
  const l=player.x-player.w/2, r=player.x+player.w/2, t=player.y, b=player.y+player.h;
  for(const v of invaders){ if(v.alive && v.x<r && v.x+v.w>l && v.y<b && v.y+v.h>t){
    v.alive=false; score+=(ROWS-v.row)*10; spawnBurst(v.x+v.w/2, v.y+v.h/2, C.cyan); } }
  if(boss && kami.bossDmgLeft>0){
    const bl=boss.x-boss.w/2;
    if(r>bl && l<bl+boss.w && t<boss.y+boss.h && b>boss.y){
      const d=Math.min(0.9, kami.bossDmgLeft); boss.hp-=d; kami.bossDmgLeft-=d; boss.hit=4;
      if(boss.hp<=0){ kami=null; invuln=0; killBoss(); }
    }
  }
}

function updateCharge(){                     // replaces auto-fire when ab.charge
  if(keys.fire){ charging=true; if(charge<CHARGE_MAX) charge++; }
  else if(charging){
    if(charge>=CHARGE_MAX && chargeCd<=0){
      shots.push({ x:player.x, y:player.y-8, w:4, h:12, vy:-4.2, dmg:5, pierce:3, charged:true });
      chargeCd = CHARGE_CD; player.cool = effStat('fireDelay');
    } else if(player.cool<=0){
      playerFire();                          // early release -> normal shot
    }
    charging=false; charge=0;
  }
}

// ORIN NANO: count consecutively-landed fired shots; every 3rd -> explosion
function shotLanded(sh, x, y){
  if(!ab.orin || sh.counted) return;
  sh.counted = true; comboHits++;
  if(comboHits>=3){ comboHits=0; orinExplode(x, y); }
}
function shotMissed(sh){ if(ab.orin && !sh.counted) comboHits = 0; }
function orinExplode(x, y){
  const R=28;
  for(let k=0;k<16;k++) spawnBurst(x, y, k%2 ? '#ffc09b' : C.cyan);
  for(const v of invaders){ if(v.alive){ const dx=(v.x+v.w/2)-x, dy=(v.y+v.h/2)-y;
    if(dx*dx+dy*dy < R*R){ v.alive=false; score+=(ROWS-v.row)*10; spawnBurst(v.x+v.w/2, v.y+v.h/2, C.red); } } }
  if(boss && Math.abs(x-boss.x)<boss.w/2+R && Math.abs(y-(boss.y+boss.h/2))<boss.h/2+R){
    boss.hp-=4; boss.hit=4; if(boss.hp<=0) killBoss();
  }
}

// ---- between-level cinematic ----
function startCinematic(isFinal){
  state = 'cine';
  hideOverlay();
  uav = { x:player.x, y:player.y, vx:0, vy:-1.1, trail:[] };
  cine = { phase:'flyoff', t:0, isFinal:!!isFinal };
}
function proceedCard(){
  if(state==='cine' && cine && cine.phase==='card'){ hideOverlay(); cine.phase='in'; cine.t=0; }
}
function showChapterCard(){
  const L = LEVELS[level];
  showScreen({ kicker:'Bölüm '+L.part, title:L.name,
    text: level===0 ? 'Uçuş başlıyor.' : 'Yeni bölüm. Hazır ol.',
    buttons:[{ label:'Başla', onClick:proceedCard }] });
}
function finishWin(){
  state='win'; uav=null; cine=null; fade=0;
  showScreen({ cls:'win', title:'Uçuş tamamlandı',
    text:'Dört bölüm de temizlendi.<b class="ov-skor">'+score+'</b>Son skor',
    buttons:[{ label:'Tekrar Oyna', onClick:startGame }, { label:'Ana Sayfa', cls:'btn--secondary', href:'/' }] });
}

function updateCine(){
  cine.t++;
  stepParticles();
  if(cine.phase==='flyoff'){
    uav.vy -= 0.22; uav.vx += 0.02;
    uav.x += uav.vx; uav.y += uav.vy;
    uav.trail.push({ x:uav.x, y:uav.y }); if(uav.trail.length>18) uav.trail.shift();
    if(uav.y < -40){ cine.phase='fade'; cine.t=0; }
  } else if(cine.phase==='fade'){
    fade = Math.min(1, fade + 0.045);
    if(fade>=1){
      if(cine.isFinal){ finishWin(); return; }
      // build next level behind the black screen
      level++; enc=0; score += 100;
      player.x=W/2; player.y=H-22; player.cool=0; shots=[]; ebolts=[]; particles=[];
      buildEncounter();
      refreshStageAbilities();      // once-per-stage abilities for the new level's first stage
      cine.phase='card'; cine.t=0;
    }
  } else if(cine.phase==='card'){
    if(cine.t===1) showChapterCard();
    if(cine.t>170) proceedCard();      // auto-advance if the player doesn't click
  } else if(cine.phase==='in'){
    fade = Math.max(0, fade - 0.045);
    if(fade<=0){ uav=null; cine=null; state='play'; }
  }
}

// ---- shooting ----
function playerFire(){
  if(player.cool>0) return;
  const vy = -effStat('bulletSpeed'), dmg = effStat('damage'), n = spreadCount();
  if(n <= 1){
    shots.push({ x:player.x, y:player.y-8, w:2, h:8, vy, dmg });
  } else {
    for(let k=0;k<n;k++){
      const off = k - (n-1)/2;
      shots.push({ x:player.x + off*6, y:player.y-8, w:2, h:8, vy, dmg, vx:off*0.5 });
    }
  }
  player.cool = effStat('fireDelay');
}

function spawnBurst(x,y,color){
  for(let i=0;i<7;i++){
    const a = Math.random()*Math.PI*2, s = 0.4+Math.random()*1.4;
    particles.push({ x,y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:18+Math.random()*10, color });
  }
}

// ---- update ----
function update(){
  if(state==='cine'){ updateCine(); return; }
  if(state==='banner'){ updateBanner(); return; }
  if(state!=='play') return;
  animTick++;

  // ability timers
  if(invuln>0 && !kami) invuln--;
  if(dashCd>0) dashCd--;
  if(reflectTime>0) reflectTime--;
  if(chargeCd>0) chargeCd--;
  if(player.cool>0) player.cool--;

  if(kami){                                   // KAMİKAZE dive overrides normal control
    updateKamikaze();
    if(state!=='play') return;
  } else {
    // movement (dash overrides normal move; speed is effective so abilities apply)
    let moving = false;
    if(dashTime>0){ player.x += dashDir*DASH_SPEED; dashTime--; moving = true; }
    else {
      const pspeed = effStat('speed');
      if(keys.left){  player.x -= pspeed; lastDir=-1; moving = true; }
      if(keys.right){ player.x += pspeed; lastDir= 1; moving = true; }
    }
    player.x = Math.max(player.w/2, Math.min(W-player.w/2, player.x));
    // SERVO MOTOR momentum: builds while moving, decays when idle
    if(ab.servo) momentum = moving ? Math.min(1, momentum+SERVO_ACCEL) : Math.max(0, momentum-SERVO_DECAY);
    // firing
    if(ab.charge) updateCharge();
    else if(keys.fire) playerFire();
  }

  if(boss){
    updateBoss();
    if(state!=='play') return;
  } else {
    // invader march
    let minX=1e9, maxX=-1e9, maxY=-1e9, aliveCount=0;
    for(const v of invaders){ if(!v.alive) continue; aliveCount++;
      minX=Math.min(minX,v.x); maxX=Math.max(maxX,v.x+v.w); maxY=Math.max(maxY,v.y+v.h); }
    if(aliveCount===0){ advanceEncounter(); return; }

    const speed = invSpeed * (1 + (ROWS*COLS - aliveCount)*0.03);
    let drop=false;
    if(dir>0 && maxX + speed >= W-6){ drop=true; dir=-1; }
    else if(dir<0 && minX - speed <= 6){ drop=true; dir=1; }
    for(const v of invaders){ if(!v.alive) continue;
      if(drop) v.y += dropAmt; else v.x += dir*speed; }
    if(maxY >= player.y-4){ loseLife(true); return; }

    // enemy fire
    fireTimer--;
    if(fireTimer<=0){
      const shooters = invaders.filter(v=>v.alive);
      if(shooters.length){
        const s = shooters[Math.floor(Math.random()*shooters.length)];
        ebolts.push({ x:s.x+s.w/2, y:s.y+s.h, w:2, h:7, vy:waveBoltV });
      }
      fireTimer = waveFireBase - Math.floor(Math.random()*20);
    }
  }

  // player shots
  for(let i=shots.length-1;i>=0;i--){
    const sh=shots[i]; sh.y+=sh.vy; if(sh.vx) sh.x+=sh.vx;
    if(sh.y< -10){ shotMissed(sh); shots.splice(i,1); continue; }   // ORIN NANO: a miss breaks the combo
    // boss hit? (uses shot damage so DAMAGE / charged shots matter)
    if(boss){
      const bl=boss.x-boss.w/2, bt=boss.y;
      if(sh.x>bl && sh.x<bl+boss.w && sh.y>bt && sh.y<bt+boss.h){
        boss.hp -= (sh.dmg||1); boss.hit=4; score+=5;
        spawnBurst(sh.x, sh.y, C.cyan);
        shotLanded(sh, sh.x, sh.y);
        if(state!=='play') return;                        // boss died (hit or combo explosion)
        if(boss && boss.hp<=0){ killBoss(); return; }
        if(sh.pierce && sh.pierce>1) sh.pierce--; else shots.splice(i,1);
        syncHud();
        continue;
      }
    }
    for(const v of invaders){
      if(!v.alive) continue;
      if(sh.x>v.x && sh.x<v.x+v.w && sh.y>v.y && sh.y<v.y+v.h){
        v.alive=false; score += (ROWS-v.row)*10;
        spawnBurst(v.x+v.w/2, v.y+v.h/2, C.red);
        shotLanded(sh, v.x+v.w/2, v.y+v.h/2);             // ORIN NANO combo
        if(state!=='play') return;                        // boss could die via combo explosion
        if(sh.pierce && sh.pierce>1) sh.pierce--; else shots.splice(i,1);
        syncHud();
        break;
      }
    }
  }

  // enemy bolts
  for(let i=ebolts.length-1;i>=0;i--){
    const b=ebolts[i]; b.y+=b.vy;
    if(b.y>H+10){ ebolts.splice(i,1); continue; }
    // GÜÇLENDİRİLMİŞ GÖVDE: reflective shield bounces nearby bolts back up as player shots
    if(reflectTime>0){
      const rx=b.x-player.x, ry=b.y-(player.y+player.h/2);
      if(rx*rx+ry*ry < 24*24){
        ebolts.splice(i,1);
        shots.push({ x:b.x, y:player.y-4, w:2, h:8, vy:-3.6, dmg:2 });
        spawnBurst(b.x, b.y, C.cyan);
        continue;
      }
    }
    if(b.x>player.x-player.w/2 && b.x<player.x+player.w/2 && b.y>player.y-2 && b.y<player.y+player.h){
      if(invuln>0){ ebolts.splice(i,1); continue; }             // dash / kamikaze i-frames
      ebolts.splice(i,1);
      if(fxActive('shield')){ spawnBurst(b.x, b.y, C.cyan); }               // (legacy timed powerup)
      else if(armorHp>0){ armorHp--; momentum=0; spawnBurst(player.x, player.y, '#d6dfec'); }  // armor soaks it
      else { momentum=0; loseLife(false); if(state!=='play') return; break; } // loseLife() clears ebolts -> stop iterating
    }
  }

  stepParticles();

  updatePowerups();   // POWER-UP SYSTEM: move pickups, handle collection, tick effect timers
}

function stepParticles(){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.x+=p.vx; p.y+=p.vy; p.vy+=0.03; p.life--;
    if(p.life<=0) particles.splice(i,1);
  }
}

function loseLife(overrun){
  lives--; syncHud();
  spawnBurst(player.x, player.y, C.cyan);
  ebolts = [];
  if(lives<=0 || overrun){
    state='over';
    showScreen({ cls:'lose', title: overrun?'Üs düştü':'Uçuş sona erdi',
      text:'Bölüm '+(level+1)+'<b class="ov-skor">'+score+'</b>Son skor',
      buttons:[{ label:'Yeniden Dene', onClick:startGame }, { label:'Ana Sayfa', cls:'btn--secondary', href:'/' }] });
  }
}

function updateBoss(){
  const b = boss;
  b.t++;
  if(b.hit>0) b.hit--;
  // sinusoidal sweep across the top + slow descent
  b.x = W/2 + Math.sin(b.t*b.sway) * (W/2 - b.w/2 - 6);
  b.y += b.descend;
  if(b.y + b.h >= player.y-4){ loseLife(true); return; }
  // fire — enrage (3-way spread + faster) below half HP
  b.fire--;
  if(b.fire<=0){
    const cx=b.x, cy=b.y+b.h, enraged = b.hp <= b.maxHp*0.5;
    if(enraged){
      ebolts.push({ x:cx-7, y:cy, w:2, h:7, vy:1.9 });
      ebolts.push({ x:cx,   y:cy, w:2, h:7, vy:2.3 });
      ebolts.push({ x:cx+7, y:cy, w:2, h:7, vy:1.9 });
    } else {
      ebolts.push({ x:cx, y:cy, w:2, h:7, vy:2.0 });
    }
    b.fire = enraged ? Math.max(20, b.baseFire-22) : b.baseFire;
  }
}

function killBoss(){
  score += 300 + boss.maxHp*15;
  for(let k=0;k<44;k++) spawnBurst(boss.x, boss.y+boss.h/2, k%2 ? C.red : C.cyan);
  const wasFinal = (level >= LEVELS.length-1);
  boss = null; shots = []; ebolts = [];
  syncHud();
  if(wasFinal) startCinematic(true);   // final boss -> victory cinematic
  else openReward();                   // else -> choose upgrade, then fly-off to next level
}

/* =====================================================================
   POWER-UP SYSTEM  (self-contained module)
   ---------------------------------------------------------------------
   Everything below is data-driven and decoupled from the rest of the
   game via a handful of clearly-marked hooks:
     • maybeDrop(x,y) / dropPowerup(x,y)  -> spawn a falling pickup
     • updatePowerups()                   -> call once per frame in update()
     • drawPowerups() / drawFxHud() / drawShield() -> call in draw()
     • effStat(key) / spreadCount() / fxActive(flag) -> read player stats
   To disable drops entirely, set DROP_CHANCE = 0. To add a new power-up,
   just add an entry to POWERUPS — no other code changes required.
   ===================================================================== */

// baseline player stats; power-up "mod" values are added on top of these
const BASE = { speed:2.1, fireDelay:16, bulletSpeed:3.4, damage:1 };

// power-up registry. Each entry is one type of drop.
//   mod{}      -> additive deltas applied to BASE stats while active
//   spread     -> number of bullets fired at once (flag read by spreadCount)
//   shield     -> boolean flag read by fxActive('shield')
//   dur        -> effect duration in SECONDS (timed effects)
//   instant    -> fires onPick() immediately, no timer (e.g. heal)
const POWERUPS = {
  SPEED:  { letter:'S', color:'#acbed8', label:'MOTOR',       dur:8,  mod:{ speed:+1.1 } },
  RAPID:  { letter:'R', color:'#ffc09b', label:'SERİ ATIŞ',   dur:7,  mod:{ fireDelay:-8 } },
  DAMAGE: { letter:'D', color:'#d97861', label:'AĞIR HASAR',  dur:10, mod:{ damage:+2 } },
  BULLET: { letter:'B', color:'#8099bc', label:'HIZLI MERMİ', dur:10, mod:{ bulletSpeed:+1.8 } },
  MULTI:  { letter:'M', color:'#f0f1f2', label:'ÜÇLÜ ATIŞ',   dur:8,  spread:3 },
  SHIELD: { letter:'K', color:'#d6dfec', label:'KALKAN',      dur:6,  shield:true },
  HEALTH: { letter:'H', color:'#f0f1f2', label:'ONARIM',      instant:true, onPick(){ addLife(1); } }
};
const DROP_TYPES = Object.keys(POWERUPS);
const DROP_CHANCE = 0;      // grunts drop nothing — power-ups come only from boss rewards
const FALL_SPEED  = 0.8;

// --- effective stats: BASE + permanent boss upgrades + active timed effects ---
function effStat(key){
  let v = BASE[key] + (permMods[key] || 0);
  for(const f of activeFx){ const m = POWERUPS[f.type].mod; if(m && m[key]!=null) v += m[key]; }
  if(ab.servo){ if(key==='speed') v += momentum*SERVO_SPD; if(key==='fireDelay') v -= momentum*SERVO_RATE; }  // SERVO MOTOR
  if(key==='fireDelay')   v = Math.max(4, v);     // clamp so fire rate stays sane
  if(key==='speed')       v = Math.max(0.6, v);
  if(key==='bulletSpeed') v = Math.max(1.5, v);
  if(key==='damage')      v = Math.max(1, v);
  return v;
}
function spreadCount(){ let s=1; for(const f of activeFx){ const sp=POWERUPS[f.type].spread; if(sp) s=Math.max(s,sp); } return s; }
function fxActive(flag){ return activeFx.some(f=>POWERUPS[f.type][flag]); }

function addLife(n){ lives = Math.min(MAX_LIVES, lives + n); syncHud(); }

// --- spawning ---
function dropPowerup(x, y, type){
  const id = type || DROP_TYPES[Math.floor(Math.random()*DROP_TYPES.length)];
  powerups.push({ x, y, vy:FALL_SPEED, type:id });
}
function maybeDrop(x, y){ if(Math.random() < DROP_CHANCE) dropPowerup(x, y); }

// --- apply a collected power-up ---
function applyPowerup(id){
  const def = POWERUPS[id];
  if(def.instant){ if(def.onPick) def.onPick(); return; }
  const frames = Math.round(def.dur * 60);
  const ex = activeFx.find(f=>f.type===id);
  if(ex) ex.remaining = frames;          // refresh timer if already active
  else   activeFx.push({ type:id, remaining:frames });
}

// --- per-frame update: fall, collect, expire ---
function updatePowerups(){
  for(let i=powerups.length-1;i>=0;i--){
    const p = powerups[i]; p.y += p.vy;
    if(p.y > H+8){ powerups.splice(i,1); continue; }
    // pickup is ~12x12 centered on (p.x,p.y); collect on overlap with the ship
    if(Math.abs(p.x-player.x) < player.w/2 + 6 &&
       p.y > player.y - 6 && p.y < player.y + player.h + 6){
      applyPowerup(p.type);
      spawnBurst(p.x, p.y, POWERUPS[p.type].color);
      powerups.splice(i,1);
    }
  }
  for(let i=activeFx.length-1;i>=0;i--){ if(--activeFx[i].remaining <= 0) activeFx.splice(i,1); }
}

// ---- çizim ----
const load = src => { const i = new Image(); i.src = src; return i; };
const skyImg = load(art.gok), cloudImg = load(art.bulut);
const ok = i => i.complete && i.naturalWidth > 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// sabit tohumlu yıldızlar: x, y, yarıçap, parlaklık, faz
const stars = Array.from({ length: 26 }, (_, i) => { const f = n => { const v = Math.sin((i+1)*n)*43758.5453; return v-Math.floor(v); }; return [f(12.9)*W, f(78.2)*H*0.62, 0.3+f(37.7)*0.45, 0.25+f(51.3)*0.45, f(9.1)*6.28]; });
const lamps = [[40,0.812,1],[53,0.818,0.6],[168,0.806,0.7],[229,0.815,1],[243,0.821,0.6]];
let sky = 0;

// 1 gece göğü ve sırtlar, 2 yıldızlar, 3 yavaş bulut siluetleri, 4 uzak ışıklar. Hepsi düşük kontrast, düşük hareket.
function drawBackdrop(){
  if(!calm && state!=='pause') sky += 1;
  ctx.fillStyle = '#070e1b'; ctx.fillRect(0,0,W,H);
  if(ok(skyImg)){ const k = Math.max(W*1.05/skyImg.naturalWidth, H/skyImg.naturalHeight), w = skyImg.naturalWidth*k, h = skyImg.naturalHeight*k; ctx.drawImage(skyImg, (W-w)/2 + (0.5-player.x/W)*6, H-h, w, h); }
  ctx.fillStyle = '#dce6f4';
  for(const [x,y,r,a,p] of stars){ ctx.globalAlpha = a*(calm?1:1+0.1*Math.sin(sky*0.012+p)); ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); }
  if(ok(cloudImg)){
    const w = W*1.7, h = w*cloudImg.naturalHeight/cloudImg.naturalWidth;
    for(const [v,a,y,off] of [[0.018,.20,0.30,0],[0.030,.26,0.52,0.5]]){
      const span = w+W, x = ((sky*v + off*span) % span) - w;
      ctx.globalAlpha = a; ctx.drawImage(cloudImg, x, H*y, w, h);
    }
  }
  for(const [x,y,r] of lamps){
    ctx.globalAlpha = 0.10; ctx.fillStyle = '#ed906f'; ctx.beginPath(); ctx.arc(x,H*y,3.4*r,0,7); ctx.fill();
    ctx.globalAlpha = 0.75; ctx.fillStyle = '#ffd9b8'; ctx.beginPath(); ctx.arc(x,H*y,0.55*r,0,7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(3,6,13,.22)'; ctx.fillRect(0,0,W,H);
}

const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x,y],i)=> i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath(); ctx.fill(); };
const mirror = pts => pts.map(([x,y])=>[-x,y]);
const at = (x,y,fn) => { ctx.save(); ctx.translate(x,y); fn(); ctx.restore(); };

// Oyuncu: temsili bir kâğıt uçak biçimi, Zifir'in tasarımı değil.
function drawCraft(x, y, lit){
  at(x, y, ()=>{
    const wing = [[0,0],[11,11.500],[4,10],[0,12]], light = lit ? '#ffffff' : '#f0f1f2', shade = lit ? '#d6dfec' : '#acbed8';
    poly(wing, light); poly(mirror(wing), shade);
    poly([[0,2],[1.700,11],[0,14],[-1.700,11]], '#314a78');
    poly([[0,3],[1,8],[0,9],[-1,8]], '#f5a17e');
  });
}
function drawInvader(v){
  const flap = Math.sin(animTick*0.14 + v.x*0.05)*1.200, lead = v.row===0;
  at(v.x+v.w/2, v.y+v.h/2, ()=>{
    const a = lead ? '#ffc09b' : '#ed906f', b = lead ? '#ed906f' : '#ad605b';
    const wing = [[0,-3],[11,-6+flap],[8,1],[3,3.500],[0,7]];
    poly(mirror(wing), a); poly(wing, b);
    poly([[0,-5],[3,0],[0,5],[-3,0]], '#393451'); poly([[0,-1.500],[1.500,0],[0,1.500],[-1.500,0]], '#ffe3c8');
  });
}
function drawBoss(){
  const b = boss, hit = b.hit>0;
  at(b.x, b.y+b.h/2, ()=>{
    const w = [[0,-9],[13,-12],[22.500,-3],[18,3],[9,3],[5,12],[0,8]];
    poly(mirror(w), hit ? '#ffffff' : '#ed906f'); poly(w, hit ? '#ffffff' : '#894f56');
    poly([[0,-7],[7,-2],[0,7],[-7,-2]], '#1d203a');
    for(const x of [-14,14]) poly([[x,-6],[x+3,-3],[x,0],[x-3,-3]], '#1d203a');
    poly([[0,-3.500],[2.500,-1],[0,1.500],[-2.500,-1]], '#ffe3c8');
  });
  const bw = W-40, pct = Math.max(0, b.hp/b.maxHp);
  ctx.fillStyle = 'rgba(3,6,13,.6)'; ctx.fillRect(19, 7, bw+2, 6);
  ctx.fillStyle = 'rgba(240,241,242,.18)'; ctx.fillRect(20, 8, bw, 4);
  ctx.fillStyle = pct>0.5 ? '#f0f1f2' : '#f5a17e'; ctx.fillRect(20, 8, bw*pct, 4);
}

function drawPowerups(){
  for(const p of powerups){
    const def = POWERUPS[p.type];
    at(p.x, p.y, ()=>{ poly([[0,-8],[8,0],[0,8],[-8,0]], def.color); ctx.fillStyle='#070e1b'; ctx.font="700 8px 'Sora Variable'"; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(def.letter,0,.5); });
  }
}
function drawFxHud(){
  let cx = 6;
  for(const f of activeFx){
    const def = POWERUPS[f.type]; ctx.fillStyle = def.color; ctx.fillRect(cx, H-4, 14*(f.remaining/Math.round(def.dur*60)), 2); cx += 18;
  }
}
function ring(r, a){ ctx.strokeStyle = '#d6dfec'; ctx.lineWidth = 1.2; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(player.x, player.y+player.h/2, r, 0, Math.PI*2); ctx.stroke(); ctx.globalAlpha = 1; }
function drawShield(){ if(fxActive('shield')) ring(16, 0.45 + 0.35*Math.sin(animTick*0.3)); }

function drawPlayer(){
  const px = player.x, py = player.y;
  if(kami || dashTime>0){
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffc09b';
    for(let s=1;s<=4;s++) ctx.fillRect(px-2.5+s*.4, py + player.h + s*4, 5-s*.8, 2);
    ctx.globalAlpha = 1;
  }
  for(let a=0;a<armorHp;a++) at(px-6+a*6, py-5, ()=>poly([[0,-2],[2,0],[0,2],[-2,0]], '#d6dfec'));
  drawCraft(px, py, invuln>0);
  if(reflectTime>0) ring(17, 0.5 + 0.4*Math.sin(animTick*0.4));
  if(ab.charge && charge>0){
    const full = charge>=CHARGE_MAX, r = 1 + (charge/CHARGE_MAX)*3.5;
    at(px, py-6, ()=>poly([[0,-r],[r,0],[0,r],[-r,0]], full ? '#ffffff' : '#f5a17e'));
  }
  if(ab.servo && momentum>0.25){
    ctx.globalAlpha = momentum*0.6; ctx.fillStyle = '#d6dfec';
    ctx.fillRect(px-8, py+player.h+1, 1.5, 5); ctx.fillRect(px+6.5, py+player.h+1, 1.5, 5);
    ctx.globalAlpha = 1;
  }
}
function drawFlyoff(){
  uav.trail.forEach((p,i)=>{ ctx.globalAlpha = (i/uav.trail.length)*0.5; ctx.fillStyle = '#ffc09b'; ctx.fillRect(p.x-0.8, p.y+12, 1.6, 4); });
  ctx.globalAlpha = 1;
  drawCraft(uav.x, uav.y, false);
}

function draw(){
  drawBackdrop();
  ctx.fillStyle = 'rgba(245,161,126,.28)'; ctx.fillRect(0, player.y+player.h+4, W, 0.8);
  for(const v of invaders) if(v.alive) drawInvader(v);
  if(boss) drawBoss();
  drawPowerups();
  for(const s of shots){ ctx.fillStyle = s.charged ? '#ffffff' : C.shot; ctx.fillRect(s.x - s.w/2, s.y, s.w, s.h); }
  for(const b of ebolts){ ctx.fillStyle = 'rgba(3,6,13,.5)'; ctx.fillRect(b.x-2, b.y-1, b.w+2, b.h+2); ctx.fillStyle = C.ebolt; ctx.fillRect(b.x-1, b.y, b.w, b.h); }
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.life/28); ctx.fillStyle = p.color;
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.vx+p.vy); ctx.fillRect(-1.2,-0.6,2.4,1.2); ctx.restore();
  }
  ctx.globalAlpha = 1;
  const flying = state==='cine' && cine && (cine.phase==='flyoff' || cine.phase==='fade');
  if(flying){ if(uav) drawFlyoff(); }
  else if(state!=='menu'){ drawShield(); drawPlayer(); }
  drawFxHud();
  if(fade>0){ ctx.fillStyle = 'rgba(3,6,13,'+fade+')'; ctx.fillRect(0,0,W,H); }
}

// ---- özel yetenek göstergesi (yalnız okur, oynanışı etkilemez) ----
const abEl = document.getElementById('ability'), abBtn = document.getElementById('tAbility'), pauseEl = document.getElementById('pause');
let abText = null;
function syncAbility(){
  const parts = [];
  if(ab.dash) parts.push(['Atılma', dashCd<=0 && dashTime<=0]);
  if(ab.hull) parts.push(['Kalkan', reflectReady || reflectTime>0]);
  if(ab.charge) parts.push(['Şarj', charge>=CHARGE_MAX]);
  if(ab.kamikaze) parts.push(['Dalış', kamiReady || !!kami]);
  if(ab.servo) parts.push(['Servo', momentum>0.25]);
  if(ab.orin) parts.push(['Orin '+comboHits+'/3', comboHits>0]);
  const html = parts.length ? parts.map(([n,on])=>'<span'+(on?' class="on"':'')+'>'+n+'</span>').join('') : '<span>Yetenek yok</span>';
  if(html!==abText){ abText = html; abEl.innerHTML = html; }
  abBtn.disabled = !(ab.dash || ab.hull || ab.kamikaze);
  pauseEl.disabled = !(state==='play' || state==='pause');
}

// ---- loop (fixed timestep) ----
let visible = true;
new IntersectionObserver(([e])=>{ visible = e.isIntersecting; }).observe(canvas);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && state==='play') togglePause(); });
document.getElementById('pause').addEventListener('click', e=>{ togglePause(); e.currentTarget.blur(); });
let last = performance.now(), acc = 0; const STEP = 1000/60;
function loop(now){
  acc += now-last; last=now;
  if(acc>200) acc=200;
  if(!visible){ acc=0; requestAnimationFrame(loop); return; }
  while(acc>=STEP){ update(); acc-=STEP; }
  if(visible){ draw(); syncAbility(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// initial menu screen
showMenu();
draw();
