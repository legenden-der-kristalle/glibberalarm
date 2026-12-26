// Cloud-Speicher: einzelne Abrufe statt einer stehenden Verbindung. Das spart Strom und klappt auch noch beim Schließen der Seite.
import { FIREBASE } from './config.js';
import { EMU } from './transport.js';
const KONTO = 'glibberalarm.wolke.konto', KEY = FIREBASE ? FIREBASE.apiKey : 'demo';
const AUTH = EMU ? `http://${EMU}:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo` : `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, NEU = EMU ? `http://${EMU}:9099/securetoken.googleapis.com/v1/token?key=demo` : `https://securetoken.googleapis.com/v1/token?key=${KEY}`;
const url = (p, q) => (EMU ? `http://${EMU}:9000/saves/${p}.json?ns=demo-glibber-default-rtdb&${q}` : `${FIREBASE.databaseURL.replace(/\/$/, '')}/saves/${p}.json?${q}`);
const err = (code, m) => Object.assign(new Error(m || code), { code });
let konto = null, holen = null;

/** Abruf mit Zeitgrenze. Fehler: 'netz' keine Verbindung, 'dienst' Störung beim Anbieter */
async function ruf(u, o = {}, ms = 15000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms); let r;
  try { r = await fetch(u, { cache: 'no-store', credentials: 'omit', ...o, signal: c.signal }); const s = await r.text(); let d = null; try { d = s ? JSON.parse(s) : null; } catch (e) { if (r.ok) throw err('dienst', 'unlesbare Antwort'); } if (r.status >= 500 || r.status === 429) throw err('dienst', 'Antwort ' + r.status); return { ok: r.ok, status: r.status, d }; } catch (e) { throw e.code && typeof e.code === 'string' ? e : err('netz', e.message); } finally { clearTimeout(t); }
}
const merken = (t, sek, neu) => { konto = { t, bis: Date.now() + sek * 1000, neu }; try { localStorage.setItem(KONTO, JSON.stringify(konto)); } catch (e) { /* dann eben nur für diese Sitzung */ } return t; };
/** anonyme Anmeldung: verlangt keine Angaben, gilt eine Stunde und wird still verlängert */
async function schein(frisch) {
  if (!konto) try { konto = JSON.parse(localStorage.getItem(KONTO)); } catch (e) { konto = null; }
  if (konto && !frisch && konto.bis - Date.now() > 60000) return konto.t;
  if (!holen) holen = (async () => {
    if (konto && konto.neu) { const r = await ruf(NEU, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: konto.neu }) }); if (r.ok && r.d) return merken(r.d.id_token, +r.d.expires_in, r.d.refresh_token); }
    const r = await ruf(AUTH, { method: 'POST', body: '{"returnSecureToken":true}', headers: { 'content-type': 'application/json' } }); if (!r.ok || !r.d) throw err('nein', 'Anmeldung abgelehnt'); return merken(r.d.idToken, +r.d.expiresIn, r.d.refreshToken);
  })().finally(() => { holen = null; }); return holen;
}
/** 'nein' = Regeln erlauben es nicht (oder jemand war schneller) */
async function frage(p, q, o) { for (let i = 0; ; i++) { const r = await ruf(url(p, `${q}auth=${await schein(i)}`), o); if (r.ok) return r.d; if (r.status === 401 && !i && !/permission/i.test((r.d && r.d.error) || '')) continue; throw err('nein', (r.d && r.d.error) || 'Antwort ' + r.status); } }
export const speicher = {
  get: p => frage(p, ''),
  /** einzelne Teile ändern, null löscht. Als einfacher POST, damit der Browser nicht jedes Mal vorher nachfragt; letzte = Seite wird gerade geschlossen */
  patch: (p, o, letzte) => { const body = JSON.stringify(o); return frage(p, 'print=silent&x-http-method-override=PATCH&', { method: 'POST', body, keepalive: !!letzte && body.length < 60000 }); },
  del: p => frage(p, 'print=silent&x-http-method-override=DELETE&', { method: 'POST', body: '' }),
  jetzt: { '.sv': 'timestamp' },
};
