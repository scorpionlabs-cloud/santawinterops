export class SnowDefense{
  constructor({ rand, clamp, particles, audio, storage }){
    this.rand = rand;
    this.clamp = clamp;
    this.particles = particles;
    this.audio = audio;
    this.storage = storage;
    this.title = "Snowball Defense";
    this.reset();
  }

  reset(){
    this.score = 0;
    this.wave = 1;
    this.spawnLeft = 0;
    this.spawnT = 1.0;
    this.enemies = [];
    this.balls = [];
    this.cooldown = 0;
    this.special = { t: 0, cd: 0 };
    this.houses = [];
    this.gameOverFlag = false;
    this.results = null;
    this.aim = { x:0, y:0 };
    this.message = { text:null, t:0 };
  }

  init(w,h){
    this.reset();
    // three houses at bottom
    const y = h*0.86;
    this.houses = [
      { x: w*0.26, y, hp: 8, max:8 },
      { x: w*0.50, y, hp: 8, max:8 },
      { x: w*0.74, y, hp: 8, max:8 },
    ];
    this.spawnLeft = 6;
    this.spawnT = 0.6;
    this.message = { text:`Wave ${this.wave}`, t: 1.2 };
  }

  onResize(w,h){
    const y = h*0.86;
    this.houses[0].x = w*0.26; this.houses[0].y = y;
    this.houses[1].x = w*0.50; this.houses[1].y = y;
    this.houses[2].x = w*0.74; this.houses[2].y = y;
  }

  startWave(){
    this.spawnLeft = 6 + Math.floor(this.wave*1.25);
    this.spawnT = Math.max(0.22, 0.65 - this.wave*0.03);
    this.audio.playWave();
    this.message = { text:`Wave ${this.wave}`, t: 1.2 };
  }

  spawnEnemy(w,h){
    const r = Math.random();
    const fromSide = Math.random() < 0.5;
    const x = fromSide ? (Math.random()<0.5 ? -40 : w+40) : this.rand(0,w);
    const y = this.rand(h*0.08, h*0.38);
    let kind = 'drone';
    if(r < 0.15 + this.wave*0.01) kind = 'bird';
    if(r > 0.82) kind = 'golem';
    if(this.wave % 5 === 0 && this.spawnLeft === 1) kind = 'boss';

    const base = {
      x, y,
      vx: 0, vy: 0,
      t: 0,
      target: (Math.random()*3)|0,
      dead: false
    };

    if(kind === 'bird'){
      this.enemies.push({ ...base, kind, hp:2, r:14, speed: 150 + this.wave*8, zig: this.rand(0,Math.PI*2) });
    } else if(kind === 'golem'){
      this.enemies.push({ ...base, kind, hp:10 + this.wave*1, r:22, speed: 65 + this.wave*3 });
    } else if(kind === 'boss'){
      this.enemies.push({ ...base, kind, hp: 30 + this.wave*2, r:34, speed: 70 + this.wave*2, spawnMiniT: 0.9 });
    } else {
      this.enemies.push({ ...base, kind, hp:4 + Math.floor(this.wave*0.5), r:18, speed: 95 + this.wave*4 });
    }
  }

  throwBall(x,y, tx,ty){
    const dx = tx - x;
    const dy = ty - y;
    const d = Math.max(1, Math.hypot(dx,dy));
    const sp = 720;
    this.balls.push({
      x, y,
      vx: (dx/d)*sp,
      vy: (dy/d)*sp,
      r: 10,
      life: 1.2,
      pierce: 0,
      dmg: 2
    });
    this.audio.playThrow();
  }

  applySpecial(){
    if(this.special.cd > 0) return false;
    this.special.t = 2.8; // blizzard slow
    this.special.cd = 10.0;
    this.message = { text:'BLIZZARD!', t: 0.9 };
    this.audio.playPower();
    return true;
  }

  update(dt, input, w, h){
    if(this.gameOverFlag){
      return { score:this.score, gameOver:true, results:this.results, comboText:null, powerText:null };
    }

    const settings = this.storage.getSettings();
    this.audio.setEnabled(!!settings.sound);

    // aim
    const a = input.aim();
    if(a.active){
      this.aim.x = a.x;
      this.aim.y = a.y;
    } else {
      this.aim.x = w*0.5; this.aim.y = h*0.5;
    }

    // special
    if(this.special.cd > 0) this.special.cd -= dt;
    if(this.special.t > 0) this.special.t -= dt;
    if(input.actionSpecial()){
      this.applySpecial();
    }

    // throw
    if(this.cooldown > 0) this.cooldown -= dt;

    const canThrow = this.cooldown <= 0;

    // Desktop click throw: use pointer justUp as tap; mobile drag release also triggers tap
    if(canThrow && (input.pointer.justUp || input.wasPressed('Enter'))){
      const fromX = w*0.5;
      const fromY = h*0.90;
      this.throwBall(fromX, fromY, this.aim.x, this.aim.y);
      this.cooldown = 0.18;
    }

    // Spawn waves
    if(this.spawnLeft > 0){
      this.spawnT -= dt;
      if(this.spawnT <= 0){
        this.spawnEnemy(w,h);
        this.spawnLeft--;
        this.spawnT = Math.max(0.16, (0.62 - this.wave*0.02));
      }
    } else if(this.enemies.length === 0){
      this.wave++;
      this.startWave();
    }

    const slow = (this.special.t > 0) ? 0.45 : 1.0;

    // Update balls
    for(const b of this.balls){
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.balls = this.balls.filter(b => b.life > 0 && b.x>-80 && b.x<w+80 && b.y>-120 && b.y<h+120);

    // Update enemies
    for(const e of this.enemies){
      e.t += dt;

      // boss spawns minis
      if(e.kind === 'boss'){
        e.spawnMiniT -= dt;
        if(e.spawnMiniT <= 0){
          e.spawnMiniT = 0.9;
          // spawn 2 minis
          for(let k=0;k<2;k++){
            this.enemies.push({
              x: e.x + this.rand(-25,25),
              y: e.y + this.rand(-10,10),
              vx:0, vy:0, t:0,
              target: (Math.random()*3)|0,
              kind: 'drone',
              hp: 2 + Math.floor(this.wave*0.2),
              r: 14,
              speed: 120 + this.wave*3,
              dead:false
            });
          }
        }
      }

      const tgt = this.houses[e.target];
      const dx = tgt.x - e.x;
      const dy = (tgt.y - 24) - e.y;
      const d = Math.max(1, Math.hypot(dx,dy));
      let sp = e.speed;
      if(e.kind === 'bird'){
        e.zig += dt*5.4;
        sp *= 1.12;
        e.x += Math.sin(e.zig)*120*dt*slow;
      }
      e.vx = (dx/d)*sp;
      e.vy = (dy/d)*sp;
      e.x += e.vx * dt * slow;
      e.y += e.vy * dt * slow;

      // reach house -> damage
      if(d < (e.r + 18)){
        tgt.hp -= (e.kind==='boss'? 3 : e.kind==='golem' ? 2 : 1);
        e.dead = true;
        this.audio.playHit();
        this.particles.burst(tgt.x, tgt.y-18, 24, 'hit');
        if(settings.vibrate && navigator.vibrate) navigator.vibrate(25);
      }
    }
    this.enemies = this.enemies.filter(e => !e.dead);

    // Collisions ball-enemy
    for(const b of this.balls){
      for(const e of this.enemies){
        const d = Math.hypot(b.x - e.x, b.y - e.y);
        if(d < (b.r + e.r)){
          e.hp -= b.dmg;
          b.life = 0;
          this.particles.burst(e.x,e.y,12,'sparkle');
          if(e.hp <= 0){
            e.dead = true;
            this.score += (e.kind==='boss'? 900 : e.kind==='golem'? 220 : e.kind==='bird'? 140 : 160) + this.wave*10;
            this.audio.playEnemyDown();
          }
          break;
        }
      }
    }
    this.balls = this.balls.filter(b => b.life > 0);
    this.enemies = this.enemies.filter(e => !e.dead);

    // score tick
    this.score += dt * 6;

    // particles
    this.particles.updateFx(dt);

    // message
    if(this.message.t > 0) this.message.t -= dt;

    // game over check
    const alive = this.houses.some(hh => hh.hp > 0);
    if(!alive){
      this.gameOverFlag = true;

      const candiesEarned = Math.max(4, Math.floor(this.score / 850));
      this.storage.addCandies(candiesEarned);

      const best = this.storage.getBest('defense');
      if(this.score > best) this.storage.setBest('defense', this.score);

      this.results = {
        score: this.score|0,
        detail: `Wave ${this.wave} • Houses down`,
        candiesEarned,
        best: this.storage.getBest('defense')
      };
    }

    // consume transient input
    input.resetTransient();

    const powerText = this.special.t>0 ? `Blizzard ${(this.special.t).toFixed(1)}s` : (this.special.cd>0 ? `Special ${(this.special.cd).toFixed(0)}s` : 'Special ready');

    return { score:this.score, comboText:null, powerText, gameOver:false };
  }

  render(ctx, w, h){
    // ground snow
    ctx.save();
    const g = ctx.createLinearGradient(0,h*0.72,0,h);
    g.addColorStop(0,'rgba(234,240,255,0.00)');
    g.addColorStop(1,'rgba(234,240,255,0.10)');
    ctx.fillStyle = g;
    ctx.fillRect(0,h*0.72,w,h*0.28);
    ctx.restore();

    // blizzard overlay
    if(this.special.t > 0){
      ctx.save();
      ctx.fillStyle = 'rgba(85,214,255,0.06)';
      ctx.fillRect(0,0,w,h);
      ctx.restore();
    }

    // houses
    for(const house of this.houses){
      this.drawHouse(ctx, house);
    }

    // aim line
    this.drawAim(ctx, w, h);

    // balls
    for(const b of this.balls){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(234,240,255,.65)';
      ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }

    // enemies
    for(const e of this.enemies){
      if(e.kind === 'bird') this.drawBird(ctx,e);
      else if(e.kind === 'golem') this.drawGolem(ctx,e);
      else if(e.kind === 'boss') this.drawBoss(ctx,e);
      else this.drawDrone(ctx,e);
      this.drawHpBar(ctx,e);
    }

    // player snow pile (throw origin)
    ctx.save();
    ctx.fillStyle = 'rgba(234,240,255,.22)';
    ctx.beginPath(); ctx.ellipse(w*0.5, h*0.90, 44, 18, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    // particles
    this.particles.renderFx(ctx);

    // message
    if(this.message.t > 0){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,61,154,.25)';
      ctx.font = '900 34px ui-sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(this.message.text, w*0.5, h*0.22);
      ctx.restore();
    }
  }

  renderIdle(ctx, w, h, t){
    // draw a snowball arc hint
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(234,240,255,.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w*0.5, h*0.90);
    ctx.quadraticCurveTo(w*0.6, h*0.65, w*0.72, h*0.40);
    ctx.stroke();
    ctx.restore();
  }

  drawAim(ctx, w, h){
    const fromX = w*0.5, fromY = h*0.90;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,209,102,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(this.aim.x, this.aim.y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,61,154,.35)';
    ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 10,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

  drawHouse(ctx, h){
    const alive = h.hp > 0;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = alive ? '#ff6aa8' : 'rgba(255,92,122,.25)';
    ctx.beginPath();
    ctx.roundRect(-28,-24,56,48,10);
    ctx.fill();
    ctx.fillStyle = alive ? '#0b1533' : 'rgba(11,21,51,.55)';
    ctx.beginPath();
    ctx.moveTo(-34,-24);
    ctx.lineTo(0,-54);
    ctx.lineTo(34,-24);
    ctx.closePath();
    ctx.fill();

    // windows
    ctx.fillStyle = alive ? 'rgba(255,209,102,.85)' : 'rgba(255,255,255,.12)';
    ctx.fillRect(-16,-6,10,10);
    ctx.fillRect(6,-6,10,10);

    // hp bar
    ctx.globalCompositeOperation = 'lighter';
    const t = Math.max(0, h.hp)/h.max;
    ctx.fillStyle = 'rgba(234,240,255,.18)';
    ctx.fillRect(-30, 30, 60, 6);
    ctx.fillStyle = 'rgba(102,255,153,.65)';
    ctx.fillRect(-30, 30, 60*t, 6);

    ctx.restore();
  }

  drawHpBar(ctx,e){
    ctx.save();
    const t = Math.max(0,e.hp) / (e.kind==='boss'? (30+this.wave*2) : (e.kind==='golem'? (10+this.wave*1) : (e.kind==='bird'? 2 : (4+Math.floor(this.wave*0.5)))));
    ctx.fillStyle = 'rgba(234,240,255,.14)';
    ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r*2, 4);
    ctx.fillStyle = 'rgba(85,214,255,.60)';
    ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r*2 * t, 4);
    ctx.restore();
  }

  drawDrone(ctx,e){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(85,214,255,.18)';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r+10,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0b1533';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(85,214,255,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r-1,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,61,154,.65)';
    ctx.fillRect(e.x-10,e.y-2,20,4);
    ctx.restore();
  }

  drawBird(ctx,e){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,61,154,.16)';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r+8,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#eaf0ff';
    ctx.beginPath(); ctx.ellipse(e.x,e.y,e.r, e.r*0.7, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ff3d9a';
    ctx.beginPath();
    ctx.moveTo(e.x-e.r, e.y);
    ctx.quadraticCurveTo(e.x, e.y-16, e.x+e.r, e.y);
    ctx.quadraticCurveTo(e.x, e.y-6, e.x-e.r, e.y);
    ctx.fill();
    ctx.restore();
  }

  drawGolem(ctx,e){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(234,240,255,.12)';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r+14,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(234,240,255,.80)';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0b1533';
    ctx.beginPath(); ctx.arc(e.x-6,e.y-4,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(e.x+6,e.y-4,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,61,154,.8)';
    ctx.fillRect(e.x-8,e.y+8,16,4);
    ctx.restore();
  }

  drawBoss(ctx,e){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,209,102,.16)';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r+18,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0b1533';
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.65)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.x,e.y,e.r-2,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,61,154,.75)';
    ctx.fillRect(e.x-18,e.y-3,36,6);
    ctx.restore();
  }
}
