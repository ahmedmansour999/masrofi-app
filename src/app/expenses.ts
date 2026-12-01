import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Store } from './store';
import { Expense } from './models';
import { shiftMonth } from './util';
import { IonIcon } from '@ionic/angular';

@Component({
  selector: 'app-expenses', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonIcon],
  template: `
  <section class="monthnav">
    <button type="button" class="icon-btn" (click)="shift(-1)" [attr.aria-label]="s.t('prev')"><ion-icon [name]="s.isRtl() ? 'chevron-forward' : 'chevron-back'"></ion-icon></button>
    <div class="mn"><b>{{ s.monthLabel(mk()) }}</b><small class="num">{{ s.money(total()) }} · {{ list().length }} {{ s.t('expenses_count') }}</small></div>
    <button type="button" class="icon-btn" (click)="shift(1)" [disabled]="mk() >= s.month()" [attr.aria-label]="s.t('next')"><ion-icon [name]="s.isRtl() ? 'chevron-back' : 'chevron-forward'"></ion-icon></button>
  </section>
  <input class="search" type="search" [placeholder]="s.t('search')" [value]="q()" (input)="q.set($any($event.target).value)">
  <div class="chips scroll">
    <button type="button" class="chip" [class.on]="!cat()" (click)="cat.set('')">{{ s.t('all') }}</button>
    @for (c of s.categories(); track c.id) { <button type="button" class="chip" [class.on]="cat() === c.id" (click)="cat.set(c.id)"><ion-icon [name]="c.icon"></ion-icon> {{ c[s.lang()] }}</button> }
  </div>
  @if (groups().length === 0) { <section class="card empty"><ion-icon class="emoji" name="receipt-outline"></ion-icon><h3>{{ s.t('empty_title') }}</h3><p>{{ s.t('empty_text') }}</p></section> }
  @for (g of groups(); track g.date) {
    <section class="card day">
      <div class="card-h"><h3>{{ s.dayLabel(g.date) }}</h3><b class="num">{{ s.money(g.total) }}</b></div>
      @for (e of g.items; track e.id) {
        <button type="button" class="row" (click)="s.sheet.set({kind:'expense', id: e.id})">
          <i class="cat-ic" [style.background]="s.catOf(e.cat).color + '22'" [style.color]="s.catOf(e.cat).color"><ion-icon [name]="s.catOf(e.cat).icon"></ion-icon></i>
          <span class="row-main"><b>{{ e.note || s.catName(e.cat) }}</b><small>{{ s.catName(e.cat) }}</small></span>
          <b class="num amt">{{ s.money(e.amount) }}</b>
        </button>
      }
    </section>
  }
  `,
})
export class ExpensesView {
  s = inject(Store); mk = signal(this.s.month()); q = signal(''); cat = signal('');
  constructor() { }
  shift(n: number) { const m = shiftMonth(this.mk(), n); if (m <= this.s.month()) this.mk.set(m); }
  list = computed(() => this.s.expenses().filter(e => e.date.startsWith(this.mk()) && (!this.cat() || e.cat === this.cat()) && (!this.q() || (e.note || '').toLowerCase().includes(this.q().toLowerCase()))));
  total = computed(() => this.list().reduce((a, e) => a + e.amount, 0));
  groups = computed(() => {
    const m = new Map<string, Expense[]>();
    this.list().forEach(e => { const a = m.get(e.date) || []; a.push(e); m.set(e.date, a); });
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([date, items]) => ({ date, items: [...items].sort((a, b) => b.id.localeCompare(a.id)), total: items.reduce((x, e) => x + e.amount, 0) }));
  });
}
