export const rand = (a=0,b=1)=> a + Math.random()*(b-a);
export const clamp = (v, a, b)=> Math.max(a, Math.min(b, v));
export const lerp = (a,b,t)=> a + (b-a)*t;
export const hypot = (x,y)=> Math.hypot(x,y);
