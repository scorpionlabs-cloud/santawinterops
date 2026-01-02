export class SleighRun{
  constructor({ rand, clamp, particles, audio, storage }){
    this.rand = rand;
    this.clamp = clamp;
    this.particles = particles;
    this.audio = audio;
    this.storage = storage;
    this.title = "Sleigh Run";
    this.reset();
  }

  reset(){
    this.player = { x:0, y:0, r:18, vx:0, vy:0 };
    this.speed = 240;
    this.dist = 0;
    this.score = 0;
    this.gifts = [];
    this.obs = [];
    this.power = { kind:null, t:0, shield:false };
    this.combo = 0;
    this.mult = 1;
    this.spawnT = 0;
    this.obsT = 0;
    this.levelT = 0;
    this.deliveryT = 0;
    this.delivery = null; // { x, y, r, active, ttl }
    this.gameOverFlag = false;
    this.hitFlash = 0;
  }

  init(w,h){
    this.reset();
    this.player.x = w*0.25;
    this.player.y = h*0.52;
  }

  onResize(w,h){
    this.player.x = this.clamp(this.player.x, 40, w-40);
    this.player.y = this.clamp(this.player.y, 60, h-60);
  }

  cosmeticTrailKind(){
    const id = this.storage.selectedCosmetic();
    if(id === 'trail_neon') return 'neon';
    if(id === 'trail_sparkle') return 'sparkle';
    return 'basic';
  }

  gainCombo(){
    this.combo++;
    if(this.combo < 5) this.mult = 1;
    else if(this.combo < 10) this.mult = 2;
    else if(this.combo < 16) this.mult = 3;
    else this.mult = 5;
  }

  loseCombo(){
    this.combo = 0;
    this.mult = 1;
  }

  setPower(kind, secs){
    this.power.kind = kind;
    this.power.t = secs;
    if(kind === 'shield') this.power.shield = true;
    this.audio.playPower();
  }

  spawnGift(w,h){
    const x = w + 40;
    const y = this.rand(h*0.18, h*0.78);
    this.gifts.push({ x,y, r:12, vx: -this.speed * this.rand(0.9,1.2) });
  }

  spawnObstacle(w,h){
    const typeRoll = Math.random();
    const x = w + 60;
    const y = this.rand(h*0.2, h*0.8);
    if(typeRoll < 0.55){
      // chimney
      const hh = this.rand(60, 140);
      this.obs.push({ type:'chimney', x, y, w:34, h:hh, vx: -this.speed * this.rand(0.95,1.1) });
    } else {
      // drone
      this.obs.push({ type:'drone', x, y, r:18, vx: -this.speed * this.rand(1.0,1.25), phase:this.rand(0,Math.PI*2) });
    }
  }

  maybeSpawnPower(w,h){
    if(Math.random() < 0.10){
      const x = w + 40;
      const y = this.rand(h*0.18, h*0.78);
      const kinds = ['magnet','boost','shield','freeze'];
      const kind = kinds[(Math.random()*kinds.length)|0];
      this.gifts.push({ x,y, r:14, vx: -this.speed * 1.05, power: kind });
    }
  }

  spawnDelivery(w,h){
    // a glowing target ring to "pass through"
    this.delivery = { x: w + 70, y: this.rand(h*0.25, h*0.75), r: 26, vx: -this.speed*0.95, ttl: 6.0, active:true };
  }

  update(dt, input, w, h){
    if(this.gameOverFlag){
      return { score:this.score, gameOver:true, results:this.results, comboText:null, powerText:null };
    }

    const settings = this.storage.getSettings();
    this.audio.setEnabled(!!settings.sound);

    // Difficulty ramp
    this.levelT += dt;
    if(this.levelT > 18){
      this.levelT = 0;
      this.speed = Math.min(540, this.speed + 35);
    }

    // Player move
    const ax = input.axisX();
    const ay = input.axisY();
    const accel = 900;
    this.player.vx += ax * accel * dt;
    this.player.vy += ay * accel * dt;
    const drag = 7.0;
    this.player.vx *= Math.exp(-drag*dt);
    this.player.vy *= Math.exp(-drag*dt);

    // Boost
    if(input.actionBoost()){
      if(this.power.kind !== 'boost'){
        this.setPower('boost', 1.7);
      }
    }

    // Apply power effects
    if(this.power.t > 0){
      this.power.t -= dt;
      if(this.power.kind === 'boost'){
        this.player.vx += 220*dt;
      }
      if(this.power.kind === 'freeze'){
        // freeze makes world slower for a moment
      }
      if(this.power.t <= 0){
        this.power.kind = null;
      }
    }

    const worldSpeed = (this.power.kind === 'freeze' && this.power.t>0) ? (this.speed*0.55) : this.speed;

    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;
    this.player.x = this.clamp(this.player.x, 30, w-30);
    this.player.y = this.clamp(this.player.y, 60, h-60);

    // Spawns
    this.spawnT -= dt;
    if(this.spawnT <= 0){
      this.spawnGift(w,h);
      this.maybeSpawnPower(w,h);
      this.spawnT = this.rand(0.22, 0.40) * (260/worldSpeed);
    }
    this.obsT -= dt;
    if(this.obsT <= 0){
      this.spawnObstacle(w,h);
      this.obsT = this.rand(0.45, 0.78) * (260/worldSpeed);
    }

    // Delivery event
    this.deliveryT += dt;
    if(this.deliveryT > 22 && !this.delivery){
      this.deliveryT = 0;
      this.spawnDelivery(w,h);
    }

    // Update entities
    const magnetOn = this.power.kind === 'magnet' && this.power.t>0;
    for(const g of this.gifts){
      g.x += (g.vx * dt) * (worldSpeed/this.speed);
      if(magnetOn){
        const dx = this.player.x - g.x;
        const dy = this.player.y - g.y;
        const d = Math.hypot(dx,dy);
        if(d < 220){
          g.x += dx * dt * 3.2;
          g.y += dy * dt * 3.2;
        }
      }
    }
    for(const o of this.obs){
      o.x += (o.vx * dt) * (worldSpeed/this.speed);
      if(o.type === 'drone'){
        o.phase += dt*2.2;
        o.y += Math.sin(o.phase) * 55 * dt;
      }
    }
    if(this.delivery){
      this.delivery.x += this.delivery.vx * dt * (worldSpeed/this.speed);
      this.delivery.ttl -= dt;
      if(this.delivery.ttl <= 0 || this.delivery.x < -100){
        this.delivery = null;
      }
    }

    // Collisions: gifts
    const pr = this.player.r;
    for(const g of this.gifts){
      const rr = pr + g.r;
      if(Math.abs(g.x - this.player.x) < rr && Math.abs(g.y - this.player.y) < rr){
        const d = Math.hypot(g.x-this.player.x, g.y-this.player.y);
        if(d < rr){
          // pickup
          g.dead = true;
          if(g.power){
            if(g.power === 'magnet') this.setPower('magnet', 5.0);
            if(g.power === 'shield') this.setPower('shield', 999);
            if(g.power === 'boost') this.setPower('boost', 1.7);
            if(g.power === 'freeze') this.setPower('freeze', 1.4);
            this.particles.burst(g.x,g.y,18,'sparkle');
          } else {
            this.audio.playGift();
            this.particles.burst(g.x,g.y,12,'sparkle');
            this.gainCombo();
            this.score += (100 * this.mult);
          }
        }
      }
    }
    this.gifts = this.gifts.filter(g => !g.dead && g.x > -80);

    // Collisions: obstacles
    let hit = false;
    for(const o of this.obs){
      if(o.type === 'chimney'){
        const dx = Math.abs(this.player.x - o.x);
        const dy = Math.abs(this.player.y - o.y);
        if(dx < (o.w/2 + pr) && dy < (o.h/2 + pr)){
          hit = true;
        }
      } else {
        const d = Math.hypot(this.player.x - o.x, this.player.y - o.y);
        if(d < (pr + o.r)) hit = true;
      }
      if(hit) break;
    }

    // Delivery pass check
    let deliveryBonus = false;
    if(this.delivery){
      const d = Math.hypot(this.player.x - this.delivery.x, this.player.y - this.delivery.y);
      if(d < (this.player.r + this.delivery.r*0.78)){
        deliveryBonus = true;
        this.delivery = null;
        this.score += 500 * Math.max(1, this.mult);
        this.combo += 4;
        this.gainCombo();
        this.particles.burst(this.player.x, this.player.y, 28, 'sparkle');
        this.audio.playPower();
      }
    }

    if(hit){
      if(this.power.shield){
        this.power.shield = false;
        this.power.kind = null;
        this.power.t = 0;
        this.audio.playHit();
        this.particles.burst(this.player.x, this.player.y, 26, 'hit');
        this.hitFlash = 0.18;
        this.loseCombo();
        // remove nearest obstacle to prevent chain-hit
        let bestI = -1, bestD = 1e9;
        for(let i=0;i<this.obs.length;i++){
          const o = this.obs[i];
          const d = Math.hypot(this.player.x - o.x, this.player.y - (o.y ?? this.player.y));
          if(d < bestD){ bestD = d; bestI = i; }
        }
        if(bestI>=0) this.obs.splice(bestI,1);
      } else if(this.power.kind === 'boost' && this.power.t>0){
        // invuln while boosting
      } else {
        this.audio.playHit();
        this.particles.burst(this.player.x, this.player.y, 34, 'hit');
        this.gameOverFlag = true;

        const candiesEarned = Math.max(3, Math.floor(this.score / 900));
        this.storage.addCandies(candiesEarned);

        const best = this.storage.getBest('run');
        if(this.score > best) this.storage.setBest('run', this.score);

        this.results = {
          score: this.score|0,
          detail: `Distance ${(this.dist/10|0)} • Gifts ${this.combo|0}`,
          candiesEarned,
          best: this.storage.getBest('run')
        };
      }
    }

    // world progress
    this.dist += worldSpeed * dt;
    this.score += worldSpeed * dt * 0.20; // distance points
    this.obs = this.obs.filter(o => o.x > -120);

    // particles fx update
    this.particles.updateFx(dt);

    // consume transient input
    input.resetTransient();

    // Power text
    let powerText = null;
    if(this.power.shield) powerText = 'Shield';
    else if(this.power.kind && this.power.t>0) powerText = `${this.power.kind[0].toUpperCase()+this.power.kind.slice(1)} ${(this.power.t).toFixed(1)}s`;

    const comboText = this.combo>0 ? `x${this.mult}` : null;

    return {
      score: this.score,
      comboText,
      powerText,
      gameOver: false
    };
  }

  render(ctx, w, h){
    // subtle fog band
    ctx.save();
    const fog = ctx.createLinearGradient(0,h*0.55,0,h);
    fog.addColorStop(0,'rgba(85,214,255,0)');
    fog.addColorStop(1,'rgba(85,214,255,0.08)');
    ctx.fillStyle = fog;
    ctx.fillRect(0,h*0.55,w,h*0.45);
    ctx.restore();

    // Draw gifts
    for(const g of this.gifts){
      if(g.power){
        this.drawPower(ctx, g);
      } else {
        this.drawGift(ctx, g);
      }
    }

    // Obstacles
    for(const o of this.obs){
      if(o.type === 'chimney') this.drawChimney(ctx,o);
      else this.drawDrone(ctx,o);
    }

    // Delivery ring
    if(this.delivery){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,61,154,.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(this.delivery.x, this.delivery.y, this.delivery.r, 0, Math.PI*2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(85,214,255,.40)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.delivery.x, this.delivery.y, this.delivery.r+10, 0, Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }

    // Player trail (cosmetic)
    this.drawTrail(ctx);

    // Player
    this.drawSanta(ctx, this.player);

    // FX particles
    this.particles.renderFx(ctx);

    // Hit flash
    if(this.hitFlash > 0){
      this.hitFlash -= 1/60;
      ctx.save();
      ctx.fillStyle = 'rgba(255,92,122,0.10)';
      ctx.fillRect(0,0,w,h);
      ctx.restore();
    }
  }

  renderIdle(ctx, w, h, t){
    // draw a cute sleigh floating on menu screens
    const x = w*0.5 + Math.sin(t*0.001)*18;
    const y = h*0.68 + Math.cos(t*0.0012)*10;
    this.drawSanta(ctx, { x,y, r:18 });
  }

  drawTrail(ctx){
    const kind = this.cosmeticTrailKind();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<8;i++){
      const k = i/8;
      const x = this.player.x - 18 - k*38;
      const y = this.player.y + Math.sin((performance.now()*0.004)+i)*2;
      const a = 0.22*(1-k);
      if(kind === 'neon'){
        ctx.fillStyle = `rgba(85,214,255,${a})`;
        ctx.fillRect(x,y, 10*(1-k), 2);
        ctx.fillStyle = `rgba(255,61,154,${a*0.8})`;
        ctx.fillRect(x,y+3, 8*(1-k), 2);
      } else if(kind === 'sparkle'){
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(x,y, 2,2);
        ctx.fillRect(x+8,y+2, 2,2);
        ctx.fillStyle = `rgba(255,61,154,${a*0.7})`;
        ctx.fillRect(x+4,y+4, 2,2);
      } else {
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(x,y, 10*(1-k), 2);
      }
    }
    ctx.restore();
  }

  drawGift(ctx, g){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,61,154,.35)';
    ctx.beginPath(); ctx.arc(g.x,g.y,g.r+6,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ff6aa8';
    ctx.fillRect(g.x-g.r, g.y-g.r, g.r*2, g.r*2);
    ctx.fillStyle = '#eaf0ff';
    ctx.fillRect(g.x-2, g.y-g.r, 4, g.r*2);
    ctx.fillRect(g.x-g.r, g.y-2, g.r*2, 4);
    ctx.restore();
  }

  drawPower(ctx, g){
    const label = g.power;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = label==='shield' ? 'rgba(102,255,153,.35)' :
                 label==='magnet' ? 'rgba(85,214,255,.35)' :
                 label==='boost' ? 'rgba(255,209,102,.35)' :
                 'rgba(255,255,255,.25)';
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(g.x,g.y,g.r+10,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0b1533';
    ctx.beginPath(); ctx.arc(g.x,g.y,g.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#eaf0ff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.x,g.y,g.r-1,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#eaf0ff';
    ctx.font = 'bold 12px ui-sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(label[0].toUpperCase(), g.x, g.y+0.5);
    ctx.restore();
  }

  drawChimney(ctx, o){
    ctx.save();
    ctx.fillStyle = '#172345';
    ctx.fillRect(o.x-o.w/2, o.y-o.h/2, o.w, o.h);
    ctx.fillStyle = 'rgba(234,240,255,.12)';
    ctx.fillRect(o.x-o.w/2, o.y-o.h/2, 6, o.h);
    ctx.fillStyle = '#0b1533';
    ctx.fillRect(o.x-o.w/2-4, o.y-o.h/2-10, o.w+8, 12);
    ctx.restore();
  }

  drawDrone(ctx, o){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(85,214,255,.18)';
    ctx.beginPath(); ctx.arc(o.x,o.y,o.r+10,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0b1533';
    ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(85,214,255,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(o.x,o.y,o.r-1,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,61,154,.6)';
    ctx.fillRect(o.x-9,o.y-2,18,4);
    ctx.restore();
  }

  drawSanta(ctx, p){
    // Sleigh body
    ctx.save();
    const x = p.x, y = p.y;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,61,154,.10)';
    ctx.beginPath(); ctx.ellipse(x+10,y,38,22,0,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // sleigh color cosmetic
    const id = this.storage.selectedCosmetic();
    let body = '#ff3d9a';
    if(id === 'sleigh_ice') body = '#55d6ff';
    if(id === 'sleigh_rose') body = '#ff6aa8';

    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(x-18,y-10,44,22,10);
    ctx.fill();

    // runner
    ctx.strokeStyle = 'rgba(255,209,102,.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x-16,y+14);
    ctx.quadraticCurveTo(x+5,y+22,x+28,y+14);
    ctx.stroke();

    // santa head
    ctx.fillStyle = '#eaf0ff';
    ctx.beginPath(); ctx.arc(x-4,y-18,10,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ff5c7a';
    ctx.beginPath(); ctx.arc(x-7,y-20,6,0,Math.PI*2); ctx.fill();

    // hat
    ctx.fillStyle = '#ff3d9a';
    ctx.beginPath();
    ctx.moveTo(x-14,y-22);
    ctx.lineTo(x-2,y-34);
    ctx.lineTo(x+6,y-22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eaf0ff';
    ctx.beginPath(); ctx.arc(x-2,y-34,4,0,Math.PI*2); ctx.fill();

    // shield ring
    if(this.power.shield){
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(102,255,153,.55)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x,y, p.r+14, 0, Math.PI*2); ctx.stroke();
    }
    ctx.restore();
  }
}
