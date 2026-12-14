const fs=require('fs'); const iconv=require('iconv-lite');
const rev=new Map(); for(let b=0;b<256;b++){const c=iconv.decode(Buffer.from([b]),'cp850'); if(!rev.has(c)) rev.set(c,b);}
function toBytes(str){const bytes=[];for(const c of str){const b=rev.get(c);if(b===undefined)return null;bytes.push(b);}return Buffer.from(bytes);}
let s=fs.readFileSync('src/app/core/services/language.service.ts','utf8');
let n=0;
s.replace(/('([^'\\]|\\.)*'|"([^"\\]|\\.)*")/g, (lit)=>{
  const quote=lit[0]; const body=lit.slice(1,-1);
  if(body !== 'Ô£Å´©Å Modifier') return lit;
  const b=toBytes(body); console.log('BODY',JSON.stringify(body),'b',b&&b.toString('hex'));
  const out=b.toString('utf8'); console.log('OUT',JSON.stringify(out));
  console.log('include repl',out.includes('\uFFFD'));
  console.log('regex',/[\u00C0-\u024F\u2013\u2014\u2026\u2022\u20AC]|[\u{1F300}-\u{1FAFF}]/u.test(out));
  n++; return lit;
});
console.log('seen',n);
