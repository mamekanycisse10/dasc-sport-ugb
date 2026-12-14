const fs=require('fs');
function walk(d){ let r=[]; for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=d+'/'+f.name; if(f.isDirectory()) r.push(...walk(p)); else if(/\.(ts|html)$/.test(p)) r.push(p); } return r; }
const seqs=['\u251c','\u00d4','\u0192','\u00c3','\u00c2','\u00ad','\u2557','\u2591','\u00a3','\u00b4','\u00e5','\u00e6'];
const hits=[];
for(const p of walk('src/app')){
  const lines=fs.readFileSync(p,'utf8').split(/\r?\n/);
  lines.forEach((line,i)=>{
    for(const seq of seqs){ if(line.includes(seq)) hits.push(p.replace(/\\/g,'/')+':'+(i+1)+' ['+seq.charCodeAt(0).toString(16)+'] '+line.trim().slice(0,180)); }
  });
}
console.log('HITS='+hits.length); hits.slice(0,200).forEach(h=>console.log(h));
