export class Audio{
  constructor(){
    this.ctx = null;
    this.enabled = true;
  }

  ensure(){
    if(this.ctx) return;
    try{
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }catch(_){
      this.ctx = null;
    }
  }

  setEnabled(v){ this.enabled = !!v; }

  tone(freq=440, dur=0.08, type='sine', gain=0.06){
    if(!this.enabled) return;
    if(!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  noise(dur=0.10, gain=0.03){
    if(!this.enabled) return;
    if(!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for(let i=0;i<len;i++) data[i] = (Math.random()*2-1) * (1 - i/len);
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.buffer = buf;
    src.connect(g); g.connect(this.ctx.destination);
    src.start();
  }

  playClick(){ this.tone(620,0.05,'triangle',0.04); }
  playStart(){ this.tone(440,0.07,'sine',0.05); this.tone(660,0.08,'sine',0.05); }
  playGift(){ this.tone(880,0.07,'sine',0.06); this.tone(1120,0.07,'triangle',0.03); }
  playHit(){ this.noise(0.10,0.05); this.tone(220,0.10,'sawtooth',0.05); }
  playPower(){ this.tone(520,0.06,'sine',0.05); this.tone(780,0.12,'triangle',0.04); }
  playThrow(){ this.noise(0.04,0.03); this.tone(520,0.03,'square',0.02); }
  playEnemyDown(){ this.tone(310,0.06,'triangle',0.04); this.tone(260,0.08,'sine',0.04); }
  playWave(){ this.tone(500,0.08,'sine',0.04); this.tone(750,0.10,'sine',0.04); }
  playGameOver(){ this.tone(220,0.12,'sine',0.06); this.tone(185,0.16,'triangle',0.05); }
}
