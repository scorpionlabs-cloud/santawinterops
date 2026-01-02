export class UI{
  constructor(storage){
    this.storage = storage;
    this.el = {
      topbar: document.getElementById('topbar'),
      hudMode: document.getElementById('hudMode'),
      hudScore: document.getElementById('hudScore'),
      hudBest: document.getElementById('hudBest'),
      hudCandies: document.getElementById('hudCandies'),
      hudComboWrap: document.getElementById('hudComboWrap'),
      hudCombo: document.getElementById('hudCombo'),
      hudPowerWrap: document.getElementById('hudPowerWrap'),
      hudPower: document.getElementById('hudPower'),
      toast: document.getElementById('toast'),

      menu: document.getElementById('screenMenu'),
      mode: document.getElementById('screenMode'),
      how: document.getElementById('screenHow'),
      settings: document.getElementById('screenSettings'),
      cosmetics: document.getElementById('screenCosmetics'),
      pause: document.getElementById('screenPause'),
      over: document.getElementById('screenOver'),

      menuCandies: document.getElementById('menuCandies'),
      menuBestRun: document.getElementById('menuBestRun'),
      menuBestDef: document.getElementById('menuBestDef'),

      overScore: document.getElementById('overScore'),
      overDetail: document.getElementById('overDetail'),

      cosmeticsList: document.getElementById('cosmeticsList'),

      toggleSound: document.getElementById('toggleSound'),
      toggleVibrate: document.getElementById('toggleVibrate'),
    };

    // init settings toggles
    const s = this.storage.getSettings();
    this.el.toggleSound.checked = !!s.sound;
    this.el.toggleVibrate.checked = !!s.vibrate;

    this.handlers = {};
    this.toastT = 0;
  }

  bind(h){
    this.handlers = h;

    document.getElementById('btnPlay').onclick = () => h.onPlay();
    document.getElementById('btnCosmetics').onclick = () => { this.renderCosmetics(); h.onCosmetics(); };
    document.getElementById('btnHow').onclick = () => h.onHow();
    document.getElementById('btnSettings').onclick = () => h.onSettings();

    document.getElementById('btnModeRun').onclick = () => h.onModeRun();
    document.getElementById('btnModeDef').onclick = () => h.onModeDef();
    document.getElementById('btnBackFromMode').onclick = () => h.onBackFromMode();

    document.getElementById('btnBackFromHow').onclick = () => h.onBackFromHow();
    document.getElementById('btnBackFromSettings').onclick = () => h.onBackFromSettings();
    document.getElementById('btnBackFromCosmetics').onclick = () => h.onBackFromCosmetics();

    document.getElementById('btnPause').onclick = () => h.onPause();
    document.getElementById('btnResume').onclick = () => h.onResume();
    document.getElementById('btnQuit').onclick = () => h.onQuit();

    document.getElementById('btnAgain').onclick = () => h.onAgain();
    document.getElementById('btnSwitch').onclick = () => h.onSwitch();
    document.getElementById('btnMenu').onclick = () => h.onMenu();

    this.el.toggleSound.onchange = () => h.onSettingsChanged(this.getSettingsFromUI());
    this.el.toggleVibrate.onchange = () => h.onSettingsChanged(this.getSettingsFromUI());
  }

  getSettingsFromUI(){
    return {
      sound: this.el.toggleSound.checked,
      vibrate: this.el.toggleVibrate.checked,
    };
  }

  show(screen){
    // hide all
    for(const k of ['menu','mode','how','settings','cosmetics','pause','over']){
      this.el[k].classList.add('hidden');
    }
    if(screen === 'MENU') this.el.menu.classList.remove('hidden');
    if(screen === 'MODE') this.el.mode.classList.remove('hidden');
    if(screen === 'HOW') this.el.how.classList.remove('hidden');
    if(screen === 'SETTINGS') this.el.settings.classList.remove('hidden');
    if(screen === 'COSMETICS') this.el.cosmetics.classList.remove('hidden');
    if(screen === 'PAUSE') this.el.pause.classList.remove('hidden');
    if(screen === 'OVER') this.el.over.classList.remove('hidden');
  }

  showHud(v){ this.el.topbar.classList.toggle('hidden', !v); }
  showCombo(v){ this.el.hudComboWrap.classList.toggle('hidden', !v); }
  showPower(v){ this.el.hudPowerWrap.classList.toggle('hidden', !v); }

  setHudMode(t){ this.el.hudMode.textContent = t; }
  setHudScore(n){ this.el.hudScore.textContent = String(n); }
  setHudBest(n){ this.el.hudBest.textContent = String(n); }
  setHudCandies(n){ this.el.hudCandies.textContent = String(n); }
  setHudCombo(t){ this.el.hudCombo.textContent = t; }
  setHudPower(t){ this.el.hudPower.textContent = t; }

  refreshStats(){
    this.el.menuCandies.textContent = String(this.storage.getCandies());
    this.el.menuBestRun.textContent = String(this.storage.getBest('run'));
    this.el.menuBestDef.textContent = String(this.storage.getBest('defense'));
    this.el.toggleSound.checked = !!this.storage.getSettings().sound;
    this.el.toggleVibrate.checked = !!this.storage.getSettings().vibrate;
  }

  setOver({ score, detail, candiesEarned }){
    this.el.overScore.textContent = String(score|0);
    this.el.overDetail.textContent = `${detail} • +${candiesEarned|0} Candies`;
  }

  renderCosmetics(){
    const list = this.storage.listCosmetics();
    const selected = this.storage.selectedCosmetic();
    this.el.cosmeticsList.innerHTML = '';
    for(const item of list){
      const div = document.createElement('div');
      div.className = 'item';
      const left = document.createElement('div');
      left.innerHTML = `<div style="font-weight:900">${item.name}</div><div class="tiny">${item.type.toUpperCase()}</div>`;
      const right = document.createElement('div');

      const unlocked = this.storage.isUnlocked(item.id);
      const badge = document.createElement('span');
      badge.className = 'badge ' + (unlocked ? 'good' : 'lock');
      badge.textContent = unlocked ? (item.id===selected ? 'Selected' : 'Owned') : `${item.cost} Candies`;
      right.appendChild(badge);

      const btn = document.createElement('button');
      btn.className = 'btn small';
      btn.textContent = unlocked ? (item.id===selected ? '✓' : 'Select') : 'Unlock';
      btn.onclick = () => this.handlers.onCosmeticAction(item.id);
      right.appendChild(btn);

      div.appendChild(left);
      div.appendChild(right);
      this.el.cosmeticsList.appendChild(div);
    }
  }

  toast(msg){
    clearTimeout(this.toastT);
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    this.toastT = setTimeout(()=> this.el.toast.classList.add('hidden'), 1400);
  }
}
