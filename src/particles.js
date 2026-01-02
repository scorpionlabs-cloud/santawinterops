import { rand } from './math.js';

export class Particles{
  constructor(){
    this.ambient = [];
    this.fx = [];
  }

  updateAmbient(dt, w, h){
    // maintain ~140 snowflakes
    const target = 140;
    while(this.ambient.length < target){
      this.ambient.push({
        x: rand(0,w), y: rand(0,h),
        r: rand(0.6, 2.2),
        v: rand(20, 60),
        drift: rand(-12, 12),
        a: rand(0.15, 0.55),
      });
    }
    for(const p of this.ambient){
      p.y += p.v * dt;
      p.x += p.drift * dt;
      if(p.y > h+10){ p.y = -10; p.x = rand(0,w); }
      if(p.x < -20) p.x = w+20;
      if(p.x > w+20) p.x = -20;
    }
  }

  renderAmbient(ctx){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(const p of this.ambient){
      ctx.fillStyle = `rgba(234,240,255,${p.a})`;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
    ctx.restore();
  }

  burst(x,y,count=14, kind='sparkle'){
    for(let i=0;i<count;i++){
      const a = rand(0, Math.PI*2);
      const s = rand(60, 220);
      this.fx.push({
        x,y,
        vx: Math.cos(a)*s,
        vy: Math.sin(a)*s,
        life: rand(0.25, 0.6),
        t: 0,
        kind,
        r: rand(1, 3.5),
      });
    }
  }

  updateFx(dt){
    for(const p of this.fx){
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.15, dt); // strong damping
      p.vy += 220 * dt; // gravity
    }
    this.fx = this.fx.filter(p => p.t < p.life);
  }

  renderFx(ctx){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(const p of this.fx){
      const k = 1 - (p.t / p.life);
      const a = 0.85 * k;
      ctx.fillStyle = p.kind === 'hit' ? `rgba(255,92,122,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
    ctx.restore();
  }
}
