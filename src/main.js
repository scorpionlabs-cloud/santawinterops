import { Input } from './input.js';
import { Audio } from './audio.js';
import { Storage } from './storage.js';
import { UI } from './ui.js';
import { rand, clamp } from './math.js';
import { Particles } from './particles.js';
import { SleighRun } from './modes/sleighRun.js';
import { SnowDefense } from './modes/snowDefense.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const input = new Input(canvas);
const audio = new Audio();
const storage = new Storage();
const particles = new Particles();
const ui = new UI(storage);

const modes = {
  run: new SleighRun({ rand, clamp, particles, audio, storage }),
  defense: new SnowDefense({ rand, clamp, particles, audio, storage }),
};

let state = 'MENU'; // MENU, MODE, PLAY, PAUSE, OVER
let currentModeKey = 'run';
let currentMode = modes[currentModeKey];

let last = performance.now();
let dtAcc = 0;
let paused = false;

function resize(){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  currentMode.onResize?.(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize, { passive:true });

function setState(next){
  state = next;
  ui.show(state);
  ui.refreshStats();
  if(state === 'PLAY'){
    ui.showHud(true);
  } else {
    ui.showHud(false);
  }
}

function startMode(modeKey){
  currentModeKey = modeKey;
  currentMode = modes[currentModeKey];
  currentMode.init(window.innerWidth, window.innerHeight);
  ui.setHudMode(currentMode.title);
  ui.setHudBest(storage.getBest(currentModeKey));
  ui.setHudCandies(storage.getCandies());
  setState('PLAY');
  paused = false;
  input.resetTransient();
  audio.ensure();
  audio.playStart();
}

function gameOver(results){
  // results: { score, detail, candiesEarned, best }
  setState('OVER');
  ui.setOver(results);
  ui.setHudBest(storage.getBest(currentModeKey));
  ui.setHudCandies(storage.getCandies());
  audio.playGameOver();
  if(storage.getSettings().vibrate && navigator.vibrate) navigator.vibrate([30, 40, 60]);
}

function quitToMenu(){
  setState('MENU');
  paused = false;
  input.resetTransient();
}

ui.bind({
  onPlay: () => setState('MODE'),
  onBackFromMode: () => setState('MENU'),
  onModeRun: () => startMode('run'),
  onModeDef: () => startMode('defense'),
  onHow: () => setState('HOW'),
  onBackFromHow: () => setState('MENU'),
  onSettings: () => setState('SETTINGS'),
  onBackFromSettings: () => setState('MENU'),
  onCosmetics: () => setState('COSMETICS'),
  onBackFromCosmetics: () => setState('MENU'),
  onPause: () => {
    if(state !== 'PLAY') return;
    paused = true;
    setState('PAUSE');
    audio.playClick();
  },
  onResume: () => {
    if(state !== 'PAUSE') return;
    paused = false;
    setState('PLAY');
    input.resetTransient();
    audio.playClick();
  },
  onQuit: () => { audio.playClick(); quitToMenu(); },
  onAgain: () => startMode(currentModeKey),
  onSwitch: () => setState('MODE'),
  onMenu: () => quitToMenu(),
  onCosmeticAction: (id) => {
    const res = storage.toggleCosmetic(id);
    ui.toast(res.message);
    ui.renderCosmetics();
    ui.refreshStats();
    audio.playClick();
  },
  onSettingsChanged: (settings) => {
    storage.setSettings(settings);
    if(settings.sound) audio.ensure();
  }
});

resize();
setState('MENU');
ui.renderCosmetics();
ui.refreshStats();

function drawBackground(t){
  const w = window.innerWidth, h = window.innerHeight;
  ctx.fillStyle = '#040611';
  ctx.fillRect(0,0,w,h);

  // Stars
  const n = 120;
  ctx.save();
  ctx.globalAlpha = 0.85;
  for(let i=0;i<n;i++){
    const x = (i*9973 % 1000) / 1000 * w;
    const y = (i*7919 % 1000) / 1000 * h;
    const tw = 0.5 + ((Math.sin(t*0.001 + i)*0.5+0.5)*1.5);
    ctx.fillStyle = `rgba(234,240,255,${0.15 + (i%7)*0.02})`;
    ctx.fillRect(x,y,tw,tw);
  }
  ctx.restore();

  // Moon glow
  const mx = w*0.78, my = h*0.22;
  const g = ctx.createRadialGradient(mx,my,10,mx,my,200);
  g.addColorStop(0,'rgba(255,255,255,.12)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(mx,my,200,0,Math.PI*2); ctx.fill();

  // Distant hills
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#061024';
  ctx.beginPath();
  ctx.moveTo(0,h*0.78);
  for(let x=0;x<=w;x+=40){
    const y = h*0.78 + Math.sin((x*0.01)+(t*0.0002))*14;
    ctx.lineTo(x,y);
  }
  ctx.lineTo(w,h);
  ctx.lineTo(0,h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Snow particles (ambient)
  particles.updateAmbient(dtAcc, w, h);
  particles.renderAmbient(ctx);
}

function loop(now){
  const dt = Math.min(0.033, (now-last)/1000);
  last = now;
  dtAcc += dt;

  input.update();

  drawBackground(now);

  if(state === 'PLAY' && !paused){
    const out = currentMode.update(dt, input, window.innerWidth, window.innerHeight);
    currentMode.render(ctx, window.innerWidth, window.innerHeight);

    // HUD updates
    ui.setHudScore(out.score|0);
    ui.setHudCandies(storage.getCandies());
    if(out.comboText){
      ui.showCombo(true);
      ui.setHudCombo(out.comboText);
    } else {
      ui.showCombo(false);
    }
    if(out.powerText){
      ui.showPower(true);
      ui.setHudPower(out.powerText);
    } else {
      ui.showPower(false);
    }

    if(out.gameOver){
      gameOver(out.results);
    }
  } else {
    // idle shimmer
    currentMode.renderIdle?.(ctx, window.innerWidth, window.innerHeight, now);
  }

  // global pause hotkey
  if(state === 'PLAY' && input.wasPressed('Escape')){
    paused = true; setState('PAUSE'); audio.playClick();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
