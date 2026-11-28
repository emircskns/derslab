// Tarayıcıda küçük veri saklama (ilerleme, demo kayıt). Gerçek sürümde Supabase'e taşınacak.
const mem = {};
const P = 'dl_';

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(P + key);
      return v == null ? (key in mem ? mem[key] : fallback) : JSON.parse(v);
    } catch {
      return key in mem ? mem[key] : fallback;
    }
  },
  set(key, value) {
    mem[key] = value;
    try {
      localStorage.setItem(P + key, JSON.stringify(value));
    } catch {
      /* depolama yoksa bellekte kalır */
    }
  },
};
