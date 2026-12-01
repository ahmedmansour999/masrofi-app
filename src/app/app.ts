import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { IonApp, IonContent, IonIcon } from '@ionic/angular';
import { Store } from './store';
import { registerIcons } from './icons';
import { HomeView } from './home';
import { ExpensesView } from './expenses';
import { PlansView } from './plans';
import { InsightsView } from './insights';
import { SettingsView } from './settings';
import { SheetsHost } from './sheets';

type Tab = 'home' | 'expenses' | 'plans' | 'insights' | 'settings';

@Component({
  selector: 'app-root', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonApp, IonContent, IonIcon, HomeView, ExpensesView, PlansView, InsightsView, SettingsView, SheetsHost],
  template: `
  <ion-app>
    <header class="top">
      <div class="brand"><span class="logo">م</span><div><b>{{ s.t('app') }}</b><small>{{ tabTitle() }}</small></div></div>
      <div class="top-a">
        <button type="button" class="icon-btn" (click)="s.setSettings({lang: s.lang() === 'ar' ? 'en' : 'ar'})" [attr.aria-label]="s.lang() === 'ar' ? 'English' : 'العربية'"><span class="lang-b">{{ s.lang() === 'ar' ? 'EN' : 'ع' }}</span></button>
        <button type="button" class="icon-btn" [class.on]="tab() === 'settings'" (click)="tab.set('settings')" [attr.aria-label]="s.t('settings')"><ion-icon name="settings-outline"></ion-icon></button>
      </div>
    </header>
    <ion-content [fullscreen]="true">
      <main class="view" [class.fade]="true">
        @switch (tab()) {
          @case ('home') { <app-home (go)="tab.set($any($event))" /> }
          @case ('expenses') { <app-expenses /> }
          @case ('plans') { <app-plans /> }
          @case ('insights') { <app-insights /> }
          @case ('settings') { <app-settings /> }
        }
      </main>
    </ion-content>
    <nav class="tabbar" aria-label="main">
      <button type="button" [class.on]="tab() === 'home'" (click)="tab.set('home')"><ion-icon name="home-outline"></ion-icon><span>{{ s.t('tab_home') }}</span></button>
      <button type="button" [class.on]="tab() === 'expenses'" (click)="tab.set('expenses')"><ion-icon name="list-outline"></ion-icon><span>{{ s.t('tab_expenses') }}</span></button>
      <button type="button" class="fab" (click)="s.sheet.set({kind:'expense'})" [attr.aria-label]="s.t('add')"><ion-icon name="add-outline"></ion-icon></button>
      <button type="button" [class.on]="tab() === 'plans'" (click)="tab.set('plans')"><ion-icon name="cart-outline"></ion-icon><span>{{ s.t('tab_plans') }}</span></button>
      <button type="button" [class.on]="tab() === 'insights'" (click)="tab.set('insights')"><ion-icon name="bar-chart-outline"></ion-icon><span>{{ s.t('tab_insights') }}</span></button>
    </nav>
    @if (s.toast(); as t) { <div class="toast" role="status"><span>{{ t.text }}</span>@if (t.undo) { <button type="button" (click)="undo()">{{ s.t('undo') }}</button> }</div> }
    <app-sheets />
  </ion-app>
  `,
})
export class App {
  s = inject(Store); tab = signal<Tab>('home');
  constructor() { registerIcons(); }
  
  tabTitle() { const m: Record<Tab, string> = { home: 'tab_home', expenses: 'tab_expenses', plans: 'tab_plans', insights: 'insights', settings: 'settings' }; return this.s.t(m[this.tab()]); }
  undo() { const t = this.s.toast(); t?.undo?.(); this.s.toast.set(null); }
}
