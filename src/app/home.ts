import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Store } from './store';
import { IonIcon } from '@ionic/angular';

@Component({
  selector: 'app-home', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonIcon],
  template: `
  <section class="card hero">
    @if (s.budget() > 0) {
      <div class="ring-wrap">
        <svg viewBox="0 0 120 120" class="ring" aria-hidden="true">
          <circle cx="60" cy="60" r="52" class="ring-bg"/>
          <circle cx="60" cy="60" r="52" class="ring-fg" [class.over]="pct() >= 100" [class.near]="pct() >= s.settings().alertPct && pct() < 100"
            [attr.stroke-dasharray]="C" [attr.stroke-dashoffset]="C * (1 - Math.min(1, pct() / 100))" transform="rotate(-90 60 60)"/>
        </svg>
        <div class="ring-text"><b class="num">{{ Math.round(pct()) }}%</b><small>{{ s.t('spent') }}</small></div>
      </div>
      <div class="hero-info">
        <div class="lbl">{{ s.t('month_budget') }} · {{ s.monthLabel(s.month()) }}</div>
        <div class="big num" [class.neg]="s.remaining() < 0">{{ s.remaining() >= 0 ? s.money(s.remaining()) : s.t('over_by') + ' ' + s.money(-s.remaining()) }}</div>
        <div class="sub">{{ s.remaining() >= 0 ? s.t('remaining') : '' }}</div>
        <div class="mini"><span>{{ s.t('spent') }}: <b class="num">{{ s.money(s.monthTotal()) }}</b></span><span>{{ s.t('budget') }}: <b class="num">{{ s.money(s.budget()) }}</b></span></div>
      </div>
    } @else {
      <div class="hero-info full">
        <div class="lbl">{{ s.monthLabel(s.month()) }}</div>
        <div class="big num">{{ s.money(s.monthTotal()) }}</div>
        <div class="sub">{{ s.t('no_budget') }}</div>
        <button class="btn small" type="button" (click)="goSettings()">{{ s.t('set_budget') }}</button>
      </div>
    }
  </section>

  @if (s.alerts().length) {
    <section class="alerts" aria-label="alerts">
      @for (a of s.alerts(); track a.text) {
        <div class="alert" [class.over]="a.level === 'over'"><ion-icon [name]="a.level === 'over' ? 'alert-circle' : 'warning'"></ion-icon><span>{{ a.text }}</span></div>
      }
    </section>
  } @else if (s.expenses().length) {
    <section class="alerts"><div class="alert ok"><ion-icon name="checkmark-circle"></ion-icon><span>{{ s.t('all_good') }}</span></div></section>
  }

  <section class="stats">
    <div class="stat"><small>{{ s.t('today') }}</small><b class="num">{{ s.money(s.todayTotal()) }}</b></div>
    <div class="stat"><small>{{ s.t('this_week') }}</small><b class="num">{{ s.money(s.weekTotal()) }}</b></div>
    <div class="stat"><small>{{ s.t('this_month') }}</small><b class="num">{{ s.money(s.monthTotal()) }}</b></div>
  </section>
  <section class="stats two">
    <div class="stat"><small>{{ s.t('daily_avg') }}</small><b class="num">{{ s.money(s.dailyAvg()) }}</b></div>
    @if (s.budget() > 0) { <div class="stat accent"><small>{{ s.t('allowance') }}</small><b class="num">{{ s.money(s.allowance()) }}</b></div> }
    @else { <div class="stat"><small>{{ s.t('projection') }}</small><b class="num">{{ s.money(s.projection()) }}</b></div> }
  </section>

  @if (s.expenses().length === 0) {
    <section class="card empty"><ion-icon class="emoji" name="receipt-outline"></ion-icon><h3>{{ s.t('empty_title') }}</h3><p>{{ s.t('empty_text') }}</p></section>
  } @else {
  <section class="card">
    <div class="card-h"><h3>{{ s.t('daily_chart') }}</h3><span class="legend"><i class="dot hi"></i>{{ s.t('high_day_legend') }}</span></div>
    <svg class="bars" [attr.viewBox]="'0 0 ' + (s.rows().length * 12) + ' 110'" preserveAspectRatio="none" role="img" [attr.aria-label]="s.t('daily_chart')">
      @if (s.budget() > 0) { <line [attr.x1]="0" [attr.x2]="s.rows().length * 12" [attr.y1]="95 - budgetLine() * 85" [attr.y2]="95 - budgetLine() * 85" class="bline"/> }
      @for (r of s.rows(); track r.date) {
        <rect [attr.x]="(r.day - 1) * 12 + 2" [attr.y]="95 - h(r.total)" width="8" [attr.height]="Math.max(h(r.total), r.total > 0 ? 1.5 : 0)" rx="2" [class.hi]="r.high" [class.cur]="r.date === s.today()" class="bar"/>
      }
      @for (r of s.rows(); track r.date) { @if (r.day === 1 || r.day % 5 === 0) { <text [attr.x]="(r.day - 1) * 12 + 6" y="108" class="axis" text-anchor="middle">{{ r.day }}</text> } }
    </svg>
  </section>

  <section class="card">
    <div class="card-h"><h3>{{ s.t('categories') }}</h3></div>
    <div class="cats">
      @for (c of topStats(); track c.cat.id) {
        <div class="cat-row">
          <div class="cat-top"><span class="cat-name"><i class="cat-ic" [style.background]="c.cat.color + '22'" [style.color]="c.cat.color"><ion-icon [name]="c.cat.icon"></ion-icon></i>{{ c.cat[s.lang()] }}</span>
            <span class="num cat-amt">{{ s.money(c.spent) }}@if (c.limit > 0) { <small> / {{ s.money(c.limit) }}</small> }</span></div>
          <div class="meter"><i [style.width.%]="c.limit > 0 ? Math.min(100, c.pct) : share(c.spent)" [style.background]="c.state === 'over' ? 'var(--bad)' : c.state === 'near' ? 'var(--warn)' : c.cat.color"></i></div>
        </div>
      }
    </div>
  </section>

  <section class="card">
    <div class="card-h"><h3>{{ s.t('recent') }}</h3><button type="button" class="link" (click)="go.emit('expenses')">{{ s.t('see_all') }}</button></div>
    @for (e of recent(); track e.id) {
      <button type="button" class="row" (click)="s.sheet.set({kind:'expense', id: e.id})">
        <i class="cat-ic" [style.background]="s.catOf(e.cat).color + '22'" [style.color]="s.catOf(e.cat).color"><ion-icon [name]="s.catOf(e.cat).icon"></ion-icon></i>
        <span class="row-main"><b>{{ e.note || s.catName(e.cat) }}</b><small>{{ s.catName(e.cat) }} · {{ s.dayLabel(e.date) }}</small></span>
        <b class="num amt">{{ s.money(e.amount) }}</b>
      </button>
    }
  </section>
  }
  `,
})
export class HomeView {
  s = inject(Store); Math = Math; C = 2 * Math.PI * 52;
  go = output<string>();
  constructor() { }
  pct = computed(() => this.s.budget() > 0 ? this.s.monthTotal() / this.s.budget() * 100 : 0);
  maxDay = computed(() => Math.max(1, ...this.s.rows().map(r => r.total), this.s.budget() > 0 ? this.s.budget() / this.s.daysTotal() : 0));
  h(v: number) { return v / this.maxDay() * 85; }
  budgetLine() { return (this.s.budget() / this.s.daysTotal()) / this.maxDay(); }
  topStats = computed(() => this.s.stats().filter(x => x.spent > 0 || x.limit > 0).slice(0, 6));
  total = computed(() => Math.max(1, this.s.monthTotal()));
  share(v: number) { return v / this.total() * 100; }
  recent = computed(() => [...this.s.expenses()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5));
  goSettings() { this.go.emit('settings'); }
}
