const fs=require('fs'); const iconv=require('iconv-lite');
const rev=new Map(); for(let b=0;b<256;b++){const c=iconv.decode(Buffer.from([b]),'cp850'); if(!rev.has(c)) rev.set(c,b);}
function toBytes(str){const bytes=[];for(const c of str){const b=rev.get(c);if(b===undefined)return null;bytes.push(b);}return Buffer.from(bytes);}
const suspect=/[\u00A0-\u00BF\u00C2-\u00FF\u0100-\u0192\u200B\u2500-\u257F\u2591\u25A0-\u25FF\u2600-\u27BF]/u;
const body='Ô£Å´©Å Modifier';
console.log('suspect',suspect.test(body));
const b=toBytes(body); console.log('b',b&&b.toString('hex'));
const out=b.toString('utf8'); console.log('out',JSON.stringify(out), 'repl', out.includes('\uFFFD'));
console.log('regex accent', /[\u00C0-\u024F\u2013\u2014\u2026\u2022\u20AC]|[\u{1F300}-\u{1FAFF}]/u.test(out));
