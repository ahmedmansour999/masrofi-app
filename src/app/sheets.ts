import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { IonIcon, IonModal } from '@ionic/angular';
import { Store } from './store';
import { ICON_CHOICES } from './icons';
import { parseEntry } from './voice-parse';
import { uid, ymd } from './util';

@Component({
  selector: 'app-sheets', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonModal, IonIcon],
  template: `
  <ion-modal [isOpen]="s.sheet()?.kind === 'expense'" (didDismiss)="closeSheet('expense')" [breakpoints]="[0, 1]" [initialBreakpoint]="1" class="sheet-modal">
    <ng-template>
    <div class="sheet" [attr.dir]="s.isRtl() ? 'rtl' : 'ltr'">
      <div class="sheet-h"><h2>{{ editing() ? s.t('edit_expense') : s.t('add') }}</h2><button type="button" class="icon-btn" (click)="s.sheet.set(null)" aria-label="close"><ion-icon name="close"></ion-icon></button></div>
      <div class="voice">
        <label for="q">{{ s.t('voice_title') }}</label>
        <div class="voice-row">
          <input id="q" type="text" [value]="quick()" [placeholder]="s.t('voice_hint')" (input)="quick.set($any($event.target).value)" (keydown.enter)="parse()" enterkeyhint="done">
          <button type="button" class="mic" [class.on]="listening()" (click)="toggleMic()" [attr.aria-label]="'mic'"><ion-icon [name]="supported ? 'mic' : 'mic-off'"></ion-icon></button>
        </div>
        <div class="voice-msg" [class.err]="voiceErr()">{{ voiceMsg() }}</div>
        @if (quick()) { <button type="button" class="link" (click)="parse()">{{ s.t('fill') }}</button> }
      </div>
      <div class="field"><label for="amt">{{ s.t('amount') }} ({{ s.cur() }})</label>
        <input id="amt" class="amt-in" type="number" inputmode="decimal" min="0" step="0.01" [value]="amount()" placeholder="0" (input)="amount.set($any($event.target).value)"></div>
      <div class="field"><label>{{ s.t('category') }}</label>
        <div class="chips wrap">@for (c of s.categories(); track c.id) { <button type="button" class="chip" [class.on]="cat() === c.id" (click)="cat.set(c.id)"><ion-icon [name]="c.icon"></ion-icon> {{ c[s.lang()] }}</button> }</div></div>
      <div class="field"><label for="nt">{{ s.t('note') }}</label><input id="nt" type="text" [value]="note()" (input)="note.set($any($event.target).value)"></div>
      <div class="two-col">
        <div class="field"><label for="dt">{{ s.t('date') }}</label><input id="dt" type="date" [value]="date()" [max]="s.today()" (input)="date.set($any($event.target).value)"></div>
        @if (s.monthPlans().length) { <div class="field"><label for="pl">{{ s.t('plan') }}</label>
          <select id="pl" (change)="plan.set($any($event.target).value)"><option value="" [selected]="!plan()">{{ s.t('no_plan') }}</option>@for (p of s.monthPlans(); track p.id) { <option [value]="p.id" [selected]="plan() === p.id">{{ p.name }}</option> }</select></div> }
      </div>
      @if (err()) { <div class="alert over small"><span>{{ err() }}</span></div> }
      <div class="btn-row">
        <button type="button" class="btn grow" (click)="save()">{{ s.t('save') }}</button>
        @if (editing()) { <button type="button" class="btn ghost bad-text" (click)="del()" [attr.aria-label]="s.t('delete')"><ion-icon name="trash"></ion-icon></button> }
      </div>
    </div>
    </ng-template>
  </ion-modal>

  <ion-modal [isOpen]="s.sheet()?.kind === 'plan'" (didDismiss)="closeSheet('plan')" [breakpoints]="[0, 1]" [initialBreakpoint]="1" class="sheet-modal">
    <ng-template>
    <div class="sheet" [attr.dir]="s.isRtl() ? 'rtl' : 'ltr'">
      <div class="sheet-h"><h2>{{ planId() ? s.t('plan_edit') : s.t('plan_add') }}</h2><button type="button" class="icon-btn" (click)="s.sheet.set(null)" aria-label="close"><ion-icon name="close"></ion-icon></button></div>
      <div class="field"><label for="pn">{{ s.t('plan_name') }}</label><input id="pn" type="text" [value]="pname()" (input)="pname.set($any($event.target).value)"></div>
      <div class="field"><label for="pm">{{ s.t('plan_limit') }} ({{ s.cur() }})</label><input id="pm" class="amt-in" type="number" inputmode="decimal" min="0" [value]="plimit()" (input)="plimit.set($any($event.target).value)"></div>
      @if (err()) { <div class="alert over small"><span>{{ err() }}</span></div> }
      <div class="btn-row"><button type="button" class="btn grow" (click)="savePlan()">{{ s.t('save') }}</button>
        @if (planId()) { <button type="button" class="btn ghost bad-text" (click)="delPlan()" [attr.aria-label]="s.t('delete')"><ion-icon name="trash"></ion-icon></button> }</div>
    </div>
    </ng-template>
  </ion-modal>

  <ion-modal [isOpen]="s.sheet()?.kind === 'cat'" (didDismiss)="closeSheet('cat')" [breakpoints]="[0, 1]" [initialBreakpoint]="1" class="sheet-modal">
    <ng-template>
    <div class="sheet" [attr.dir]="s.isRtl() ? 'rtl' : 'ltr'">
      <div class="sheet-h"><h2>{{ catId() ? s.t('cat_edit') : s.t('cat_add') }}</h2><button type="button" class="icon-btn" (click)="s.sheet.set(null)" aria-label="close"><ion-icon name="close"></ion-icon></button></div>
      <div class="two-col">
        <div class="field"><label for="ca">{{ s.t('cat_name_ar') }}</label><input id="ca" type="text" dir="rtl" [value]="car()" (input)="car.set($any($event.target).value)"></div>
        <div class="field"><label for="ce">{{ s.t('cat_name_en') }}</label><input id="ce" type="text" dir="ltr" [value]="cen()" (input)="cen.set($any($event.target).value)"></div>
      </div>
      <div>
        <div class="field"><label for="cl">{{ s.t('limit') }} ({{ s.cur() }})</label><input id="cl" type="number" inputmode="decimal" min="0" [value]="clim()" placeholder="0" (input)="clim.set($any($event.target).value)"></div>
      </div>
      <div class="field"><label>{{ s.t('cat_icon') }}</label><div class="icon-grid">@for (n of ICONS; track n) { <button type="button" [class.on]="cic() === n" (click)="cic.set(n)" [attr.aria-label]="n"><ion-icon [name]="n"></ion-icon></button> }</div></div>
      @if (catUsed()) { <p class="muted tiny">{{ s.t('cat_in_use') }}</p> }
      @if (err()) { <div class="alert over small"><span>{{ err() }}</span></div> }
      <div class="btn-row"><button type="button" class="btn grow" (click)="saveCat()">{{ s.t('save') }}</button>
        @if (catId() && catId() !== 'other') { <button type="button" class="btn ghost bad-text" (click)="delCat()" [attr.aria-label]="s.t('delete')"><ion-icon name="trash"></ion-icon></button> }</div>
    </div>
    </ng-template>
  </ion-modal>
  `,
})
export class SheetsHost {
  s = inject(Store); ICONS = ICON_CHOICES;
  // expense form
  quick = signal(''); amount = signal(''); cat = signal('food'); note = signal(''); date = signal(ymd(new Date())); plan = signal('');
  err = signal(''); voiceMsg = signal(''); voiceErr = signal(false); listening = signal(false);
  editing = signal<string | null>(null);
  planId = signal<string | null>(null); pname = signal(''); plimit = signal('');
  catId = signal<string | null>(null); car = signal(''); cen = signal(''); cic = signal('ellipsis-horizontal-circle'); clim = signal('');
  catUsed = computed(() => !!this.catId() && this.s.expenses().some(e => e.cat === this.catId()));
  supported = !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  private rec: any = null;

  constructor() {
    effect(() => {
      const sh = this.s.sheet(); if (!sh) return;
      untracked(() => {
        this.err.set('');
        if (sh.kind === 'expense') {
          this.quick.set(''); this.voiceMsg.set(this.supported ? '' : this.s.t('voice_unsupported')); this.voiceErr.set(!this.supported);
          const e = sh.id ? this.s.expenses().find(x => x.id === sh.id) : null;
          this.editing.set(e ? e.id : null);
          this.amount.set(e ? String(e.amount) : ''); this.cat.set(e ? e.cat : this.s.categories()[0]?.id || 'other'); this.note.set(e ? e.note : '');
          this.date.set(e ? e.date : this.s.today()); this.plan.set(e?.plan || sh.plan || '');
        } else if (sh.kind === 'plan') {
          const p = sh.id ? this.s.plans().find(x => x.id === sh.id) : null; this.planId.set(p ? p.id : null); this.pname.set(p?.name || ''); this.plimit.set(p ? String(p.limit) : '');
        } else {
          const c = sh.id ? this.s.categories().find(x => x.id === sh.id) : null; this.catId.set(c ? c.id : null); this.car.set(c?.ar || ''); this.cen.set(c?.en || ''); this.cic.set(c?.icon || 'ellipsis-horizontal-circle'); this.clim.set(c && c.limit ? String(c.limit) : '');
        }
      });
    });
  }
  closeSheet(kind: string) { if (this.s.sheet()?.kind === kind) { this.stop(); this.s.sheet.set(null); } }

  parse() {
    const r = parseEntry(this.quick(), this.s.categories(), this.s.monthPlans(), this.s.today());
    if (r.amount !== null) this.amount.set(String(r.amount));
    if (r.cat) this.cat.set(r.cat); if (r.note) this.note.set(r.note); this.date.set(r.date); if (r.plan) this.plan.set(r.plan);
  }
  toggleMic() {
    if (!this.supported) { this.voiceMsg.set(this.s.t('voice_unsupported')); this.voiceErr.set(true); return; }
    if (this.listening()) { this.stop(); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const r = new SR(); this.rec = r; r.lang = this.s.lang() === 'ar' ? 'ar-EG' : 'en-US'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
    r.onstart = () => { this.listening.set(true); this.voiceErr.set(false); this.voiceMsg.set(this.s.t('voice_listening')); };
    r.onresult = (ev: any) => { let txt = ''; let fin = false; for (let i = 0; i < ev.results.length; i++) { txt += ev.results[i][0].transcript; if (ev.results[i].isFinal) fin = true; } this.quick.set(txt); this.voiceMsg.set(this.s.t('voice_heard') + ': ' + txt); if (fin) this.parse(); };
    r.onerror = (ev: any) => { this.voiceErr.set(true); this.voiceMsg.set(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? this.s.t('voice_denied') : this.s.t('voice_error')); this.listening.set(false); };
    r.onend = () => { this.listening.set(false); if (this.quick()) this.parse(); };
    try { r.start(); } catch { this.voiceErr.set(true); this.voiceMsg.set(this.s.t('voice_error')); }
  }
  private stop() { try { this.rec?.stop(); } catch { } this.listening.set(false); }

  save() {
    const amt = parseFloat(String(this.amount()).replace(',', '.'));
    if (!isFinite(amt) || amt <= 0) { this.err.set(this.s.t('need_amount')); return; }
    const warnings = this.s.saveExpense({ id: this.editing() || undefined, amount: Math.round(amt * 100) / 100, cat: this.cat(), note: this.note().trim(), date: this.date() || this.s.today(), plan: this.plan() || undefined });
    this.stop(); this.s.sheet.set(null);
    this.s.showToast(warnings.length ? warnings[0] : '✓ ' + this.s.t('saved'));
  }
  del() { const id = this.editing(); if (id) { this.stop(); this.s.sheet.set(null); this.s.deleteExpense(id); } }
  savePlan() {
    const l = parseFloat(String(this.plimit()).replace(',', '.')); const n = this.pname().trim();
    if (!n) { this.err.set(this.s.t('plan_name')); return; } if (!isFinite(l) || l <= 0) { this.err.set(this.s.t('need_amount')); return; }
    const ex = this.planId() ? this.s.plans().find(p => p.id === this.planId()) : null;
    this.s.savePlan({ id: ex?.id, name: n, limit: l, month: ex?.month || this.s.month(), done: ex?.done }); this.s.sheet.set(null); this.s.showToast('✓ ' + this.s.t('saved'));
  }
  delPlan() { const id = this.planId(); if (id) { this.s.sheet.set(null); this.s.deletePlan(id); } }
  saveCat() {
    const ar = this.car().trim(), en = this.cen().trim();
    if (!ar && !en) { this.err.set(this.s.t('cat_name_ar')); return; }
    const l = parseFloat(String(this.clim()).replace(',', '.'));
    this.s.saveCat({ id: this.catId() || 'c' + uid(), ar: ar || en, en: en || ar, icon: this.cic() || 'ellipsis-horizontal-circle', limit: isFinite(l) && l > 0 ? l : 0 });
    this.s.sheet.set(null); this.s.showToast('✓ ' + this.s.t('saved'));
  }
  delCat() { const id = this.catId(); if (id) { this.s.sheet.set(null); this.s.deleteCat(id); } }
}
