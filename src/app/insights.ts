import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Store } from './store';
import { IonIcon } from '@ionic/angular';
import { weekdayAvg } from './analytics';
import { addDays } from './util';

@Component({
  selector: 'app-insights', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonIcon],
  template: `
  <div class="seg" role="tablist">
    @for (t of tabs; track t) { <button type="button" role="tab" [class.on]="seg() === t" (click)="seg.set(t)">{{ s.t('seg_' + t) }}</button> }
  </div>

  @if (seg() === 'analysis') {
    <section class="card">
      <div class="card-h"><h3>{{ s.t('high_days') }}</h3></div>
      <p class="muted">{{ s.t('high_days_note') }}</p>
      @for (r of high(); track r.date) {
        <div class="row static"><i class="cat-ic" style="background:#ef444422;color:#ef4444"><ion-icon name="flame"></ion-icon></i>
          <span class="row-main"><b>{{ s.dayLabel(r.date) }}</b><small>{{ r.topCat ? s.catName(r.topCat) : '' }} · {{ r.count }} {{ s.t('expenses_count') }}</small></span>
          <b class="num amt bad">{{ s.money(r.total) }}</b></div>
      } @empty { <p class="muted ok-text">{{ s.t('no_high_days') }}</p> }
    </section>
    <section class="card">
      <div class="card-h"><h3>{{ s.t('weekday_pattern') }}</h3></div>
      <div class="wd">
        @for (w of wd(); track w.wd) {
          <div class="wd-col"><span class="num wd-v">{{ w.avg > 0 ? s.num(w.avg) : '' }}</span><div class="wd-bar"><i [style.height.%]="w.avg / wdMax() * 100" [class.hi]="w.avg === wdMax() && w.avg > 0"></i></div><small>{{ s.t('ws' + w.wd) }}</small></div>
        }
      </div>
    </section>
    <section class="card">
      <div class="card-h"><h3>{{ s.t('top_cats') }}</h3></div>
      @for (c of s.stats().slice(0, 5); track c.cat.id) { @if (c.spent > 0) {
        <div class="cat-row"><div class="cat-top"><span class="cat-name"><i class="cat-ic" [style.background]="c.cat.color + '22'" [style.color]="c.cat.color"><ion-icon [name]="c.cat.icon"></ion-icon></i>{{ c.cat[s.lang()] }}</span><span class="num cat-amt">{{ s.money(c.spent) }} <small>{{ Math.round(c.spent / Math.max(1, s.monthTotal()) * 100) }}%</small></span></div>
        <div class="meter"><i [style.width.%]="c.spent / Math.max(1, s.monthTotal()) * 100" [style.background]="c.cat.color"></i></div></div>
      } }
    </section>
  }

  @if (seg() === 'compare') {
    <section class="card">
      <div class="card-h"><h3>{{ s.t('compare_title') }}</h3></div>
      @if (!cmp().hasPrev) { <p class="muted">{{ s.t('no_last') }}</p> } @else {
        <div class="cmp-big">
          <div><small>{{ s.monthLabel(s.month()) }}</small><b class="num">{{ s.money(cmp().cur) }}</b></div>
          <div class="vs"><span class="pill" [class.up]="delta() > 3" [class.down]="delta() < -3">{{ deltaText() }}</span><small>{{ s.t('compare_todate') }}</small></div>
          <div><small>{{ s.monthLabel(cmp().pm) }}</small><b class="num">{{ s.money(cmp().prevTo) }}</b></div>
        </div>
        <p class="muted center">{{ s.t('compare_full') }}: <b class="num">{{ s.money(cmp().prevAll) }}</b></p>
      }
    </section>
    @if (cmp().hasPrev) {
    <section class="card">
      <div class="card-h"><h3>{{ s.t('categories') }}</h3><span class="legend"><i class="dot a"></i>{{ s.monthLabel(s.month()) }} <i class="dot b"></i>{{ s.monthLabel(cmp().pm) }}</span></div>
      @for (c of cmp().byCat; track c.id) {
        <div class="cat-row"><div class="cat-top"><span class="cat-name"><i class="cat-ic" [style.background]="s.catOf(c.id).color + '22'" [style.color]="s.catOf(c.id).color"><ion-icon [name]="s.catOf(c.id).icon"></ion-icon></i>{{ s.catName(c.id) }}</span>
          <span class="num cat-amt"><small [class.badtxt]="c.cur > c.prev * 1.1 && c.cur > 0" [class.goodtxt]="c.cur < c.prev * 0.9">{{ catDelta(c.cur, c.prev) }}</small></span></div>
        <div class="pair"><div class="meter"><i class="a" [style.width.%]="c.cur / cmpMax() * 100"></i></div><span class="num">{{ s.num(c.cur) }}</span></div>
        <div class="pair"><div class="meter"><i class="b" [style.width.%]="c.prev / cmpMax() * 100"></i></div><span class="num">{{ s.num(c.prev) }}</span></div></div>
      }
    </section>
    }
  }

  @if (seg() === 'weekly') {
    <section class="card">
      <div class="card-h"><h3>{{ s.t('week_report') }}</h3><small class="num">{{ s.dayLabel(w().from) }} → {{ s.dayLabel(w().to) }}</small></div>
      <div class="cmp-big">
        <div><small>{{ s.t('total') }}</small><b class="num">{{ s.money(w().total) }}</b></div>
        <div class="vs">@if (w().prevTotal > 0) { <span class="pill" [class.up]="wd7() > 3" [class.down]="wd7() < -3">{{ wd7() > 0 ? '+' : '' }}{{ Math.round(wd7()) }}%</span> }<small>{{ s.t('vs_prev') }}</small></div>
        <div><small>{{ s.t('prev_week') }}</small><b class="num">{{ s.money(w().prevTotal) }}</b></div>
      </div>
      <div class="wk">
        @for (d of w().days; track d.date) { <div class="wk-col"><div class="wk-bar"><i [style.height.%]="d.total / wkMax() * 100" [class.hi]="d.date === w().topDay.date && d.total > 0"></i></div><small>{{ dayShort(d.date) }}</small></div> }
      </div>
      <div class="facts">
        @if (w().topCat) { <div><small>{{ s.t('top_cat_week') }}</small><b>{{ s.catOf(w().topCat![0]).icon }} {{ s.catName(w().topCat![0]) }}</b></div> }
        @if (w().topDay && w().topDay.total > 0) { <div><small>{{ s.t('top_day_week') }}</small><b>{{ s.dayLabel(w().topDay.date) }} · <span class="num">{{ s.money(w().topDay.total) }}</span></b></div> }
      </div>
    </section>
    <section class="card">
      <div class="card-h"><h3>{{ s.t('suggestions') }}</h3></div>
      @for (g of s.suggestions(); track g.text) { <div class="sug"><i><ion-icon [name]="g.icon"></ion-icon></i><p>{{ g.text }}</p></div> } @empty { <p class="muted">{{ s.t('no_suggestions') }}</p> }
      @if (s.potentialSaving() > 0) { <div class="saving"><small>{{ s.t('potential_saving') }}</small><b class="num">{{ s.money(s.potentialSaving()) }}</b></div> }
      <p class="muted tiny">{{ s.t('estimate_note') }}</p>
    </section>
  }
  `,
})
export class InsightsView {
  s = inject(Store); Math = Math; seg = signal<'analysis' | 'compare' | 'weekly'>('analysis'); tabs = ['analysis', 'compare', 'weekly'] as const;
  high = computed(() => this.s.rows().filter(r => r.high).sort((a, b) => b.total - a.total).slice(0, 6));
  wd = computed(() => weekdayAvg(this.s.expenses().filter(e => e.date.startsWith(this.s.month()) || e.date >= addDays(this.s.today(), -60))));
  wdMax = computed(() => Math.max(1, ...this.wd().map(w => w.avg)));
  cmp = computed(() => this.s.compare());
  cmpMax = computed(() => Math.max(1, ...this.cmp().byCat.map(c => Math.max(c.cur, c.prev))));
  delta = computed(() => this.cmp().prevTo > 0 ? (this.cmp().cur - this.cmp().prevTo) / this.cmp().prevTo * 100 : 0);
  deltaText() { const d = this.delta(); if (Math.abs(d) <= 3) return this.s.t('same'); return `${Math.round(Math.abs(d))}% ${d > 0 ? this.s.t('more') : this.s.t('less')}`; }
  catDelta(c: number, p: number) { if (p <= 0) return c > 0 ? '+' + this.s.money(c) : ''; const d = (c - p) / p * 100; return (d > 0 ? '+' : '') + Math.round(d) + '%'; }
  w = computed(() => this.s.week());
  wd7 = computed(() => this.w().prevTotal > 0 ? (this.w().total - this.w().prevTotal) / this.w().prevTotal * 100 : 0);
  wkMax = computed(() => Math.max(1, ...this.w().days.map(d => d.total)));
  dayShort(date: string) { return this.s.t('ws' + new Date(date + 'T00:00:00').getDay()); }
}
