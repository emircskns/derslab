// Onaya bağlı analitik. GA4 ölçüm kimliği verilirse sadece kullanıcı "analitik" çerezlere izin verdiğinde yüklenir.
// Ayrıca admin paneli için tarayıcıda yerel olay kaydı tutulur (sunucuya gönderilmez).
import { store } from './store.js';
import { ANALYTICS } from './config.js';

export function getConsent() {
  return store.get('consent', null); // { analytics: bool, at: number, v: 1 }
}

export function setConsent(analytics) {
  const c = { analytics: !!analytics, at: Date.now(), v: 1 };
  store.set('consent', c);
  if (analytics) loadGA(); else disableGA();
  window.dispatchEvent(new CustomEvent('consentchange', { detail: c }));
  return c;
}

let gaLoaded = false;
export function loadGA() {
  if (gaLoaded || !ANALYTICS.ga4Id || !getConsent()?.analytics) return;
  gaLoaded = true;
  window[`ga-disable-${ANALYTICS.ga4Id}`] = false;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.ga4Id}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', ANALYTICS.ga4Id, { anonymize_ip: true, send_page_view: false });
}

function disableGA() {
  if (ANALYTICS.ga4Id) window[`ga-disable-${ANALYTICS.ga4Id}`] = true;
}

export function track(name, props = {}) {
  if (!getConsent()?.analytics) return;
  const ev = { n: name, p: props, t: Date.now(), path: location.pathname };
  const list = store.get('events', []);
  list.push(ev);
  store.set('events', list.slice(-3000));
  if (window.gtag && ANALYTICS.ga4Id) window.gtag('event', name, props);
}

export function pageview(path, title) {
  track('page_view', { page_path: path, page_title: title });
}

export const getEvents = () => store.get('events', []);
