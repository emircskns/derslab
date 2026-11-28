// JSCPP string kaçışlarını eval() yerine güvenli bir fonksiyonla çözer (CSP uyumu + güvenlik)
const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..', 'node_modules', 'JSCPP', 'lib');
const helper = `function __cEsc(q){var s=q.slice(1,-1),o="",i=0;var m={n:"\\n",t:"\\t",r:"\\r",a:"\\x07",b:"\\b",f:"\\f",v:"\\v","\\\\":"\\\\","'":"'",'"':'"',"?":"?"};while(i<s.length){var c=s[i];if(c!=="\\\\"){o+=c;i++;continue}var d=s[i+1];if(m[d]!==undefined){o+=m[d];i+=2}else if(d==="x"){var h=s.slice(i+2).match(/^[0-9a-fA-F]+/)[0];o+=String.fromCharCode(parseInt(h,16));i+=2+h.length}else if(d==="u"||d==="U"){var n=d==="u"?4:8;o+=String.fromCodePoint(parseInt(s.substr(i+2,n),16));i+=2+n}else if(/[0-7]/.test(d)){var oc=s.slice(i+1).match(/^[0-7]{1,3}/)[0];o+=String.fromCharCode(parseInt(oc,8));i+=1+oc.length}else{o+=d;i+=2}}return o}\n`;
for (const f of ['ast.js', 'prepast.js']) {
  const p = path.join(base, f);
  let src = fs.readFileSync(p, 'utf8');
  if (src.includes('__cEsc')) continue;
  src = src.replace(/\beval\(/g, '__cEsc(');
  fs.writeFileSync(p, helper + src);
}
const cs = path.join(base, 'includes', 'cstdlib.js');
let c = fs.readFileSync(cs, 'utf8');
c = c.replace('const ret = eval(s);', 'const ret = null; /* system() devre dışı */');
fs.writeFileSync(cs, c);
console.log('JSCPP yamalandı');
