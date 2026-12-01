# مصروفي · Masrofi

Arabic-first (RTL) personal expense and budget tracker with an English toggle.
Built with Angular + Ionic and ready to wrap with Capacitor for iOS/Android.

- Log expenses by voice (Web Speech API, Arabic) or text
- Monthly budget, per-category limits with alerts, daily/weekly/monthly dashboard
- High-spending day analysis, month-over-month comparison, weekly report with saving ideas
- Purchase plan for the month with a limit per item
- Offline-capable PWA. All data stays on the device (localStorage). Export CSV/JSON. No accounts, no bank or card data.

## Develop
```
npm install
npm start
```

## Build for the web (GitHub Pages)
```
npx ng build --base-href /masrofi-app/
```
The output in `dist/masrofi-app/browser` is the static site.

## Native apps (Capacitor)
```
npx ng build
npx cap add android   # and/or: npx cap add ios
npx cap sync
npx cap open android
```
`capacitor.config.ts` is included (appId `app.masrofi`).
