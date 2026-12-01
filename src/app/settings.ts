import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Store } from './store';
import { IonIcon } from '@ionic/angular';
import { CURRENCIES } from './models';

declare global { interface Window { __bip?: any; } }

@Component({
  selector: 'app-settings', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonIcon],
  template: `
  <section class="card">
    <div class="card-h"><h3>{{ s.t('settings_general') }}</h3></div>
    <div class="field"><label>{{ s.t('language') }}</label>
      <div class="seg small"><button type="button" [class.on]="s.lang() === 'ar'" (click)="s.setSettings({lang:'ar'})">العربية</button><button type="button" [class.on]="s.lang() === 'en'" (click)="s.setSettings({lang:'en'})">English</button></div></div>
    <div class="field"><label for="bud">{{ s.t('budget') }}</label>
      <input id="bud" type="number" inputmode="decimal" min="0" [value]="s.budget() || ''" placeholder="0" (change)="setBudget($any($event.target).value)"></div>
    <div class="field"><label for="cur">{{ s.t('currency') }}</label>
      <select id="cur" (change)="s.setSettings({currency: $any($event.target).value})">@for (c of curs; track c) { <option [value]="c" [selected]="c === s.settings().currency">{{ CURS[c][s.lang()] }} ({{ c }})</option> }</select></div>
    <div class="field"><label for="al">{{ s.t('alert_at') }}</label>
      <input id="al" type="number" inputmode="numeric" min="50" max="100" [value]="s.settings().alertPct" (change)="s.setSettings({alertPct: clampPct($any($event.target).value)})"></div>
    <div class="field inline"><label for="dk">{{ s.t('dark') }}</label><button id="dk" type="button" class="switch" role="switch" [attr.aria-checked]="s.settings().dark" [class.on]="s.settings().dark" (click)="s.setSettings({dark: !s.settings().dark})"><i></i></button></div>
  </section>

  <section class="card">
    <div class="card-h"><h3>{{ s.t('cats_manage') }}</h3></div>
    @for (c of s.categories(); track c.id) {
      <button type="button" class="row" (click)="s.sheet.set({kind:'cat', id: c.id})">
        <i class="cat-ic" [style.background]="c.color + '22'" [style.color]="c.color"><ion-icon [name]="c.icon"></ion-icon></i>
        <span class="row-main"><b>{{ c[s.lang()] }}</b><small>{{ c.limit > 0 ? s.t('limit') + ': ' + s.money(c.limit) : s.t('no_limit') }}</small></span>
      </button>
    }
    <button type="button" class="btn block ghost" (click)="s.sheet.set({kind:'cat'})">+ {{ s.t('cat_add') }}</button>
  </section>

  <section class="card">
    <div class="card-h"><h3>{{ s.t('data') }}</h3></div>
    <p class="muted">{{ s.t('privacy') }}</p>
    @if (s.saveError()) { <div class="alert over"><span>Storage error: the browser refused to save data (private mode or storage full).</span></div> }
    <div class="btn-col">
      <button type="button" class="btn ghost" (click)="dl('csv')">{{ s.t('export_csv') }}</button>
      <button type="button" class="btn ghost" (click)="dl('json')">{{ s.t('export_json') }}</button>
      <label class="btn ghost file">{{ s.t('import_json') }}<input type="file" accept="application/json,.json" (change)="imp($event)" hidden></label>
      @if (can()) { <button type="button" class="btn" (click)="install()">{{ s.t('install') }}</button> } @else { <p class="muted tiny">{{ s.t('install_hint') }}</p> }
    </div>
  </section>

  <section class="card danger-zone">
    @if (ask() === 'sample') { <p>{{ s.t('sample_warn') }}</p><div class="btn-row"><button type="button" class="btn" (click)="s.loadSample(); ask.set(''); s.showToast(s.t('saved'))">{{ s.t('confirm') }}</button><button type="button" class="btn ghost" (click)="ask.set('')">{{ s.t('cancel') }}</button></div> }
    @else if (ask() === 'wipe') { <p>{{ s.t('wipe_warn') }}</p><div class="btn-row"><button type="button" class="btn bad" (click)="s.wipe(); ask.set(''); s.showToast(s.t('deleted'))">{{ s.t('confirm') }}</button><button type="button" class="btn ghost" (click)="ask.set('')">{{ s.t('cancel') }}</button></div> }
    @else { <div class="btn-col"><button type="button" class="btn ghost" (click)="ask.set('sample')">{{ s.t('sample') }}</button><button type="button" class="btn ghost bad-text" (click)="ask.set('wipe')">{{ s.t('wipe') }}</button></div> }
  </section>
  <p class="muted center tiny">{{ s.t('app') }} · {{ s.t('version') }} 1.0</p>
  `,
})
export class SettingsView {
  s = inject(Store); CURS = CURRENCIES; curs = Object.keys(CURRENCIES); ask = signal('');
  can = signal(!!window.__bip);
  constructor() { window.addEventListener('beforeinstallprompt', () => this.can.set(true)); }
  setBudget(v: string) { const n = parseFloat(v); this.s.setSettings({ budget: isFinite(n) && n > 0 ? n : 0 }); this.s.showToast(this.s.t('saved')); }
  clampPct(v: string) { const n = parseInt(v, 10); return isFinite(n) ? Math.min(100, Math.max(50, n)) : 80; }
  async install() { const e = window.__bip; if (!e) return; e.prompt(); await e.userChoice; window.__bip = undefined; this.can.set(false); }
  dl(kind: 'csv' | 'json') {
    const body = kind === 'csv' ? this.s.exportCsv() : this.s.exportJson();
    const blob = new Blob([body], { type: kind === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `masrofi-${this.s.today()}.${kind}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async imp(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
    const ok = this.s.importJson(await f.text()); this.s.showToast(ok ? this.s.t('import_ok') : this.s.t('import_fail')); (ev.target as HTMLInputElement).value = '';
  }
}
