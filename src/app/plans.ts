import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Store } from './store';
import { IonIcon } from '@ionic/angular';
import { planSpent } from './analytics';

@Component({
  selector: 'app-plans', changeDetection: ChangeDetectionStrategy.OnPush, imports: [IonIcon],
  template: `
  <section class="card hero2">
    <h2>{{ s.t('plans_title') }}</h2>
    <p class="muted">{{ s.t('plans_intro') }}</p>
    <div class="stats three">
      <div class="stat"><small>{{ s.t('planned_total') }}</small><b class="num">{{ s.money(totalLimit()) }}</b></div>
      <div class="stat"><small>{{ s.t('plan_left') }}</small><b class="num">{{ s.money(s.planRemaining()) }}</b></div>
      <div class="stat" [class.accent]="free() >= 0" [class.bad]="free() < 0"><small>{{ s.t('free_after') }}</small><b class="num">{{ s.budget() > 0 ? s.money(free()) : '-' }}</b></div>
    </div>
  </section>
  <button type="button" class="btn block" (click)="s.sheet.set({kind:'plan'})">+ {{ s.t('plan_add') }}</button>
  @if (items().length === 0) { <section class="card empty"><ion-icon class="emoji" name="cart-outline"></ion-icon><p>{{ s.t('plan_empty') }}</p></section> }
  @for (p of items(); track p.p.id) {
    <section class="card plan" [class.done]="p.p.done">
      <div class="plan-h">
        <b>{{ p.p.name }}</b>
        <button type="button" class="link" (click)="s.sheet.set({kind:'plan', id: p.p.id})">{{ s.t('plan_edit') }}</button>
      </div>
      <div class="plan-n num"><span>{{ s.t('plan_spent') }} <b>{{ s.money(p.spent) }}</b></span><span>{{ s.t('limit') }} <b>{{ s.money(p.p.limit) }}</b></span></div>
      <div class="meter"><i [style.width.%]="Math.min(100, p.pct)" [style.background]="p.pct >= 100 ? 'var(--bad)' : p.pct >= s.settings().alertPct ? 'var(--warn)' : 'var(--primary)'"></i></div>
      @if (p.pct >= 100 && p.spent > p.p.limit) { <div class="alert over small"><span>{{ s.t('plan_over') }}: {{ s.money(p.spent - p.p.limit) }}</span></div> }
      <div class="plan-a">
        <button type="button" class="btn small" (click)="s.sheet.set({kind:'expense', plan: p.p.id})">{{ s.t('plan_add_expense') }}</button>
        <button type="button" class="btn small ghost" (click)="s.togglePlan(p.p.id)">{{ p.p.done ? s.t('plan_reopen') : s.t('plan_done') }}</button>
      </div>
    </section>
  }
  `,
})
export class PlansView {
  s = inject(Store); Math = Math;
  items = computed(() => this.s.monthPlans().map(p => { const spent = planSpent(p, this.s.expenses()); return { p, spent, pct: p.limit > 0 ? spent / p.limit * 100 : 0 }; }).sort((a, b) => Number(!!a.p.done) - Number(!!b.p.done)));
  totalLimit = computed(() => this.s.monthPlans().reduce((a, p) => a + p.limit, 0));
  free = computed(() => this.s.remaining() - this.s.planRemaining());
}
