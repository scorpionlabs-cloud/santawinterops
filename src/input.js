export class Input{
  constructor(canvas){
    this.canvas = canvas;
    this.keys = new Map();
    this.pressed = new Set();
    this.released = new Set();

    this.pointer = {
      active:false,
      x:0,y:0,
      downX:0,downY:0,
      dx:0,dy:0,
      justDown:false,
      justUp:false,
      tap:false,
      doubleTap:false,
      lastTapAt:0,
      dragging:false,
    };

    window.addEventListener('keydown', (e)=>{
      if(!this.keys.get(e.code)){
        this.pressed.add(e.code);
      }
      this.keys.set(e.code, true);
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    }, { passive:false });

    window.addEventListener('keyup', (e)=>{
      this.keys.set(e.code, false);
      this.released.add(e.code);
    }, { passive:true });

    // Pointer (mouse/touch unified)
    const onDown = (x,y) => {
      this.pointer.active = true;
      this.pointer.justDown = true;
      this.pointer.justUp = false;
      this.pointer.dragging = false;
      this.pointer.downX = x;
      this.pointer.downY = y;
      this.pointer.x = x; this.pointer.y = y;
      this.pointer.dx = 0; this.pointer.dy = 0;
    };
    const onMove = (x,y) => {
      if(!this.pointer.active) return;
      const dx = x - this.pointer.downX;
      const dy = y - this.pointer.downY;
      this.pointer.dx = dx;
      this.pointer.dy = dy;
      this.pointer.x = x; this.pointer.y = y;
      if(Math.hypot(dx,dy) > 8) this.pointer.dragging = true;
    };
    const onUp = (x,y) => {
      const now = performance.now();
      this.pointer.justUp = true;
      this.pointer.active = false;
      this.pointer.x = x; this.pointer.y = y;
      const dist = Math.hypot(x-this.pointer.downX, y-this.pointer.downY);
      const isTap = dist < 10;
      this.pointer.tap = isTap;
      if(isTap){
        this.pointer.doubleTap = (now - this.pointer.lastTapAt) < 320;
        this.pointer.lastTapAt = now;
      } else {
        this.pointer.doubleTap = false;
      }
      this.pointer.justDown = false;
      this.pointer.dx = 0; this.pointer.dy = 0;
    };

    // Mouse
    canvas.addEventListener('mousedown', (e)=> onDown(e.offsetX, e.offsetY));
    canvas.addEventListener('mousemove', (e)=> onMove(e.offsetX, e.offsetY));
    window.addEventListener('mouseup', (e)=>{
      const rect = canvas.getBoundingClientRect();
      onUp(e.clientX-rect.left, e.clientY-rect.top);
    });

    // Touch
    canvas.addEventListener('touchstart', (e)=>{
      const t = e.changedTouches[0];
      const rect = canvas.getBoundingClientRect();
      onDown(t.clientX-rect.left, t.clientY-rect.top);
      e.preventDefault();
    }, { passive:false });

    canvas.addEventListener('touchmove', (e)=>{
      const t = e.changedTouches[0];
      const rect = canvas.getBoundingClientRect();
      onMove(t.clientX-rect.left, t.clientY-rect.top);
      e.preventDefault();
    }, { passive:false });

    canvas.addEventListener('touchend', (e)=>{
      const t = e.changedTouches[0];
      const rect = canvas.getBoundingClientRect();
      onUp(t.clientX-rect.left, t.clientY-rect.top);
      e.preventDefault();
    }, { passive:false });
  }

  update(){
    // transient flags are consumed per-frame; keep them until resetTransient called in mode if needed
  }

  resetTransient(){
    this.pressed.clear();
    this.released.clear();
    this.pointer.justDown = false;
    this.pointer.justUp = false;
    this.pointer.tap = false;
    this.pointer.doubleTap = false;
  }

  isDown(code){ return !!this.keys.get(code); }
  wasPressed(code){ return this.pressed.has(code); }
  wasReleased(code){ return this.released.has(code); }

  axisX(){
    let x = 0;
    if(this.isDown('ArrowLeft') || this.isDown('KeyA')) x -= 1;
    if(this.isDown('ArrowRight') || this.isDown('KeyD')) x += 1;
    // swipe influence if dragging
    if(this.pointer.active && this.pointer.dragging){
      x += Math.max(-1, Math.min(1, this.pointer.dx / 90));
    }
    return Math.max(-1, Math.min(1, x));
  }

  axisY(){
    let y = 0;
    if(this.isDown('ArrowUp') || this.isDown('KeyW')) y -= 1;
    if(this.isDown('ArrowDown') || this.isDown('KeyS')) y += 1;
    if(this.pointer.active && this.pointer.dragging){
      y += Math.max(-1, Math.min(1, this.pointer.dy / 120));
    }
    return Math.max(-1, Math.min(1, y));
  }

  actionBoost(){
    return this.wasPressed('Space') || this.pointer.tap;
  }

  actionSpecial(){
    return this.wasPressed('Space') || this.pointer.doubleTap;
  }

  aim(){
    return { x: this.pointer.x, y: this.pointer.y, active: this.pointer.active || this.pointer.justUp || this.pointer.justDown };
  }
}
