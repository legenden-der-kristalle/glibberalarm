// Hält das Spiel auf dem neuesten Stand: Neue Fassungen werden von selbst gesucht, geladen und übernommen, nie mitten im Spiel.
// Gesucht wird beim Start, beim Zurückkehren in die App, im Menü und vor „Zu zweit“ (dort brauchen beide dieselbe Fassung).
import { topDialog, ico } from '../ui/dom.js';
import { store } from './store.js';

const LADEN = document.getElementById('laden'); // steht mit allem, was dazugehört, in index.html
const SW = navigator.serviceWorker, pause = (ms, v) => new Promise(f => setTimeout(f, ms, v)), SCHUTZ = 'glibber.fassung';

export class Fassung {
  constructor(app) { this.app = app; this.reg = null; this.had = false; this.alt = 0; this.geht = 0; this.zuletzt = 0; this.gesagt = 0; this.uhr = 0; this.deckt = 0; this.takt = 0; } // alt: Der Offline-Speicher ist schon neu, diese Seite noch alt
  /** gleich zu Beginn, während noch geladen wird. true = die Seite lädt sich gerade neu */
  async start() {
    if (!SW) return false; this.had = !!SW.controller;
    SW.addEventListener('message', e => { if (e.data === 'da?' && e.ports[0]) e.ports[0].postMessage(1); }); // sw.js fragt, ob sich die offene Seite selbst um das Neuladen kümmert
    SW.addEventListener('controllerchange', () => { if (!this.had) { this.had = true; return; } this.alt = 1; if (this.geht) location.reload(); else this.melden(); });
    const an = SW.register('sw.js').then(r => { this.reg = r; const auf = () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') this.melden(); }); }; auf(); r.addEventListener('updatefound', auf); return 1; }).catch(() => 0);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.nachsehen(6e4); }); addEventListener('online', () => this.nachsehen(6e4)); setInterval(() => this.nachsehen(0), 36e5);
    return await Promise.race([an, pause(1500, 0)]) ? this.holen({}, 1500) : false;
  }
  /** Gibt es etwas Neues, das geladen wird oder schon bereitliegt? */
  get da() { const r = this.reg; return this.had && !!(this.alt || r && (r.waiting || r.installing)); }
  /** höchstens so lange suchen, ohne Netz geht es einfach weiter */
  async suchen(frist) { if (!this.reg || !this.had) return false; this.zuletzt = Date.now(); if (!this.da) await Promise.race([this.reg.update().catch(() => {}), pause(frist)]); return this.da; }
  /** nebenbei nachsehen, wenn das letzte Mal lange genug her ist. Gefundenes meldet sich über melden() */
  nachsehen(ab = 6e5) { if (Date.now() - this.zuletzt > ab) this.suchen(9000); }
  /** jetzt suchen, laden und übernehmen. true = die Seite lädt sich gerade neu, ziel sagt, wo es danach weitergeht */
  async holen(ziel, frist = 2000) {
    if (!this.da && Date.now() - this.zuletzt < 2e4 || !(await this.suchen(frist)) || !this.darf()) return false;
    this.decke(1); if (await Promise.race([this.bereit(), pause(3e4, false)]) && this.los(ziel)) return true; this.decke(0); return false;
  }
  bereit() { return new Promise(f => { const r = this.reg, w = r.installing; if (this.alt || r.waiting || !w) return f(!!(this.alt || r.waiting)); w.addEventListener('statechange', () => { if (w.state === 'redundant') f(false); else if (w.state !== 'installing') f(true); }); }); }
  /** nie in einer Schleife neu laden, falls ein Gerät die neue Fassung nicht annimmt */
  darf() { try { const [t, n] = (sessionStorage.getItem(SCHUTZ) || '0 0').split(' ').map(Number); return Date.now() - t > 6e5 || n < 3; } catch (e) { return true; } }
  los(ziel = {}) {
    if (this.geht) return true; if (!this.darf()) return false; const r = this.reg;
    try { const [t, n] = (sessionStorage.getItem(SCHUTZ) || '0 0').split(' ').map(Number), neu = Date.now() - t > 6e5; sessionStorage.setItem(SCHUTZ, (neu ? Date.now() : t) + ' ' + (neu ? 1 : n + 1)); } catch (e) { /* ohne Zähler geht es auch */ }
    this.geht = 1; this.decke(1); store.save(); const u = new URL(location.href); if (ziel.raum) u.searchParams.set('raum', ziel.raum); if (ziel.hash) u.hash = ziel.hash; history.replaceState(null, '', u);
    if (!this.alt && r.waiting) { r.waiting.postMessage('weiter'); setTimeout(() => location.reload(), 6000); } else location.reload(); return true;
  }
  /** Im Menü sofort übernehmen. Im Spiel oder im Raum einmal Bescheid sagen, app.home() fragt danach wieder */
  melden() {
    const r = this.reg, a = this.app; clearTimeout(this.uhr); if (this.geht || !this.had || !(this.alt || r && r.waiting)) return false; const spielt = a.ses || a.net && !a.net.closed;
    if (spielt) { if (!this.gesagt && !(a.ses && a.ses.over)) { this.gesagt = 1; a.toast(ico('gift'), 'Eine neue Fassung ist da. Sie lädt sich von selbst, sobald du im Menü bist.', 5000); } return false; }
    const f = document.activeElement, tippt = f && /INPUT|TEXTAREA/.test(f.tagName); if (!a.ready || topDialog() || tippt || document.querySelector('.namf')) { this.uhr = setTimeout(() => this.melden(), 2000); return false; } return this.los(a.suche && a.suche.an ? { hash: 'suche' } : {});
  }
  /** Ladebildschirm mit der Überraschungstorte davor oder wieder weg */
  decke(an) {
    const l = LADEN; if (!l) return; clearInterval(this.takt); this.takt = 0; this.deckt = an; if (!an) { if (this.app.ready) l.remove(); else l.zeig(0); return; }
    l.classList.remove('weg'); l.zeig(1); if (!l.isConnected) document.body.append(l); if (this.geht) { l.stand(1); return; } this.takt = setInterval(() => this.anteil().then(v => { if (this.deckt && !this.geht) l.stand(v); }), 500);
  }
  /** So viel der neuen Fassung liegt schon im Offline-Speicher, verglichen mit der alten: 0 bis 1 */
  async anteil() { try { const n = await Promise.all((await caches.keys()).filter(k => k.startsWith('glibberalarm-')).map(async k => (await (await caches.open(k)).keys()).length)); return n.length > 1 ? Math.min(...n) / Math.max(...n) : 0; } catch (e) { return 0; } }
}
