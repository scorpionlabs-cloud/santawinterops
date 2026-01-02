const KEY = 'santas_winter_ops_v1';

const DEFAULTS = {
  candies: 0,
  best: { run: 0, defense: 0 },
  cosmetics: {
    selected: 'trail_basic',
    unlocked: { trail_basic: true }
  },
  settings: { sound: true, vibrate: true }
};

const COSMETICS = [
  { id:'trail_basic', name:'Classic Trail', cost:0, type:'trail' },
  { id:'trail_neon', name:'Neon Trail', cost:120, type:'trail' },
  { id:'trail_sparkle', name:'Sparkle Trail', cost:200, type:'trail' },
  { id:'sleigh_rose', name:'Rose Sleigh', cost:180, type:'sleigh' },
  { id:'sleigh_ice', name:'Ice Sleigh', cost:180, type:'sleigh' },
];

export class Storage{
  constructor(){
    this.data = this.load();
  }

  load(){
    try{
      const raw = localStorage.getItem(KEY);
      if(!raw) return structuredClone(DEFAULTS);
      const parsed = JSON.parse(raw);
      return this.merge(structuredClone(DEFAULTS), parsed);
    }catch(_){
      return structuredClone(DEFAULTS);
    }
  }

  merge(base, incoming){
    // shallow-ish merge with nested objects
    if(typeof incoming !== 'object' || !incoming) return base;
    for(const k of Object.keys(incoming)){
      if(incoming[k] && typeof incoming[k] === 'object' && !Array.isArray(incoming[k])){
        base[k] = this.merge(base[k] ?? {}, incoming[k]);
      } else {
        base[k] = incoming[k];
      }
    }
    return base;
  }

  save(){
    localStorage.setItem(KEY, JSON.stringify(this.data));
  }

  getCandies(){ return this.data.candies|0; }
  addCandies(n){ this.data.candies = (this.data.candies|0) + (n|0); this.save(); }

  getBest(mode){ return (this.data.best?.[mode] ?? 0) | 0; }
  setBest(mode, v){ this.data.best[mode] = v|0; this.save(); }

  getSettings(){ return this.data.settings; }
  setSettings(s){ this.data.settings = { ...this.data.settings, ...s }; this.save(); }

  listCosmetics(){ return COSMETICS; }
  isUnlocked(id){ return !!this.data.cosmetics.unlocked?.[id]; }
  selectedCosmetic(){ return this.data.cosmetics.selected; }

  cosmeticMeta(id){ return COSMETICS.find(c=>c.id===id); }

  toggleCosmetic(id){
    const meta = this.cosmeticMeta(id);
    if(!meta) return { ok:false, message:'Unknown item.' };

    if(!this.isUnlocked(id)){
      const c = this.getCandies();
      if(c < meta.cost){
        return { ok:false, message:`Need ${meta.cost} Candies.` };
      }
      this.data.candies = c - meta.cost;
      this.data.cosmetics.unlocked[id] = true;
      this.data.cosmetics.selected = id;
      this.save();
      return { ok:true, message:`Unlocked: ${meta.name}` };
    }

    // already unlocked => select it
    this.data.cosmetics.selected = id;
    this.save();
    return { ok:true, message:`Selected: ${meta.name}` };
  }
}
