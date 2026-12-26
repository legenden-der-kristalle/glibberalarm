// Anmelden mit Name und Passwort, ohne E-Mail und ohne Speichercode.
// Das Gerät rechnet aus beidem einen Schlüssel aus. Unter saves/<Schlüssel> liegt nur ein Wegweiser zum Speicherplatz, das Passwort selbst verlässt das Gerät nie.
// Unter saves/<Namensschlüssel> steht, dass ein Name vergeben ist. Dort liegt sonst nichts, wer nur den Namen kennt, kommt also nicht weiter.
// Im Spielstand steht konto = { n: Name, k: Schlüssel, t: Zeitpunkt }, so wissen alle Geräte Bescheid und können das Passwort ändern.
import { zeichen, valid, fehl } from './cloud.js';
import { parse } from './abgleich.js';

export const NAME = [3, 20], PASS = [6, 60], LEER = '-'.repeat(12);
export const glatt = t => String(t || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
const klein = n => glatt(n).toLowerCase(), wort = p => String(p || '').normalize('NFKC').trim(), LEICHT = /^(.)\1*$|^(abcdef(gh)?|qwert[yz](uiop)?|passwor[dt]\d*|hallo\d*|glibber(alarm)?\d*|geheim\d*)$/;
/** Einwand gegen Name oder Passwort, sonst '' */
export const passtName = n => { const l = [...glatt(n)].length; return l < NAME[0] ? 'Der Name braucht mindestens drei Zeichen.' : l > NAME[1] ? 'Der Name darf höchstens zwanzig Zeichen haben.' : ''; };
export const passtWort = (p, n = '') => { const w = wort(p), l = [...w].length; return l < PASS[0] ? 'Das Passwort braucht mindestens sechs Zeichen.' : l > PASS[1] ? 'Das Passwort ist zu lang.' : LEICHT.test(w.toLowerCase()) || '01234567890 09876543210'.includes(w) || w.toLowerCase() === klein(n) ? 'Dieses Passwort ist zu leicht zu erraten.' : ''; };

const enc = new TextEncoder();
async function rechne(geheim, salz, runden) { const s = globalThis.crypto.subtle, k = await s.importKey('raw', enc.encode(geheim), 'PBKDF2', false, ['deriveBits']); return zeichen(new Uint8Array(await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salz), iterations: runden }, k, 96))); }
const namenKey = n => rechne(klein(n), 'glibberalarm.name', 1000);
/** absichtlich viel Rechenarbeit, damit sich Passwörter nicht im Schnelldurchlauf raten lassen */
export const loginKey = (n, p) => rechne(wort(p), 'glibberalarm.konto.' + klein(n), 300000);

export class Konto {
  /** net: Cloud-Speicher · cloud: Abgleich · lesen(): konto aus dem Spielstand · merken(konto): dort eintragen und sichern */
  constructor(o) { Object.assign(this, o); }
  /** Wohin zeigt ein Schlüssel? { r: laufende Nummer oder 0, zu: Speicherplatz oder '' } */
  async weg(k) { const c = await this.net.get(k), zu = c && (parse(c.p) || {}).zu; return { r: c ? c.r : 0, zu: valid(String(zu || '')) ? zu : '' }; }
  zeige(k, w, code) { return this.net.patch(k, { r: w.r + 1, t: this.net.jetzt, p: JSON.stringify({ zu: code }) }); }

  /** Name und Passwort für den Spielstand hier festlegen. Bricht es mittendrin ab, führt derselbe Versuch noch einmal zum Ziel */
  async anlegen(name, pass) {
    const n = glatt(name), code = await this.cloud.fest(); if (this.lesen()) return; // inzwischen auf einem anderen Gerät angelegt
    const nk = await namenKey(n), k = await loginKey(n, pass), da = await this.net.get(nk + '/r'), w = await this.weg(k); if (w.zu ? w.zu !== code : da) throw fehl('vergeben');
    if (!w.zu) await this.zeige(k, w, code);
    if (!da) try { await this.net.patch(nk, { r: 1, t: this.net.jetzt, p: '{"name":1}' }); } catch (e) { if (e.code === 'nein') { await this.zeige(k, await this.weg(k), LEER).catch(() => {}); throw fehl('vergeben'); } throw e; }
    this.merken({ n, k, t: Date.now() }); await this.cloud.sync();
  }
  /** neues Passwort; das alte gilt danach nicht mehr */
  async aendern(pass) {
    const code = await this.cloud.fest(), q = this.lesen(); if (!q) throw fehl('weg'); const k = await loginKey(q.n, pass); if (k === q.k) return;
    const neu = await this.weg(k); if (neu.zu && neu.zu !== code) throw fehl('vergeben'); if (!neu.zu) await this.zeige(k, neu, code);
    const alt = await this.weg(q.k); if (alt.zu === code) await this.zeige(q.k, alt, LEER); this.merken({ n: q.n, k, t: Date.now() }); await this.cloud.sync();
  }
  /** Spielstand zu Name und Passwort; null = stimmt nicht */
  async suchen(name, pass) { const k = await loginKey(name, pass), w = await this.weg(k); if (!w.zu) return null; const f = await this.cloud.look(w.zu); if (!f) throw fehl('weg'); return { ...f, konto: { n: glatt(name), k, t: Date.now() } }; }
  async stimmt(q, pass) { return !!q && await loginKey(q.n, pass) === q.k; }

  /** Gerät mit einem gefundenen Spielstand verbinden, siehe Cloud.join. Beim Zusammenführen führt eine eigene Anmeldung von hier danach ebenfalls zum gemeinsamen Stand */
  async verbinden(f, nur) {
    const alt = this.lesen(); if (!nur) this.merken(null, 1);
    try { await this.cloud.join(f, nur); } catch (e) { this.merken(alt, nur); throw e; }
    if (!nur && alt && this.cloud.code === f.code && !(f.konto && f.konto.k === alt.k)) try { await this.zeige(alt.k, await this.weg(alt.k), f.code); if (!f.konto && !this.lesen()) f = { ...f, konto: { ...alt, t: Date.now() } }; } catch (e) { /* dann zeigt sie weiter auf den alten Stand, der auch noch da ist */ }
    const q = this.lesen(); if (f.konto && (!q || q.k !== f.konto.k)) this.merken(f.konto);
  }
}
