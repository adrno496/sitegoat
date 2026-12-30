'use strict';
// Vercel assembles the checked chunks without a bundler or package install.
const fs=require('node:fs');
const {join,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {files,base}=JSON.parse(fs.readFileSync('release.json','utf8'));
const dest='dist';
if(!/^Build\/rive-[0-9a-f]{16}$/.test(base))throw Error('Version incorrecte');
fs.mkdirSync(dest,{recursive:true});
for(const f of files){
  if(!/^[A-Za-z0-9_.\/-]+$/.test(f.name)||f.name.includes('..')||f.name.startsWith('/'))throw Error('Nom de ressource invalide');
  const output=join(dest,f.name);
  fs.mkdirSync(dirname(output),{recursive:true});
  const fd=fs.openSync(output,'w');
  const sum=createHash('sha256');
  let length=0;
  try{
    for(let i=0;i<f.count;i++){
      const buf=fs.readFileSync(join('jeu',f.name+(f.count>1?'.'+i:'')));
      sum.update(buf);
      fs.writeFileSync(fd,buf);
      length+=buf.length;
    }
  }finally{fs.closeSync(fd)}
  if(length!==f.size||sum.digest('hex')!==f.sha)throw Error('Ressource altérée '+f.name);
}
const index=JSON.parse(fs.readFileSync(join(dest,'StreamingAssets','index.json'),'utf8'));
for(const f of index.files){
  if(!files.some(other=>other.name==='StreamingAssets/'+f.name&&other.sha===f.sha&&other.size===f.size))throw Error(f.name);
}
fs.writeFileSync(join(dest,'version.json'),JSON.stringify({base}));
console.log('Version',base,'·',files.length,'fichiers contrôlés');
