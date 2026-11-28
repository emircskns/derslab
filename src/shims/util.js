// printf kütüphanesi için tarayıcı yedeği
export const inspect = (x) => { try { return typeof x === 'string' ? x : JSON.stringify(x); } catch { return String(x); } };
export const inherits = (ctor, superCtor) => { Object.setPrototypeOf(ctor.prototype, superCtor.prototype); };
export default { inspect, inherits };
