import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pages=['index.html','engineering/report.html','engineering/android-review.html'];
for(const name of pages){
 const page=path.join(root,name),html=fs.readFileSync(page,'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(ids).size,ids.length,'Duplicate IDs in '+name);
 for(const [,href] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
  if(href.startsWith('#'))assert(ids.includes(href.slice(1)),name+' missing anchor '+href);
  else if(!/^(https?:|mailto:|data:)/.test(href))assert(fs.statSync(path.resolve(path.dirname(page),href.split('#')[0])).isFile(),name+' missing asset '+href);
 }
}
const app=fs.readFileSync(path.join(root,'assets/app.e18ecee779.js'),'utf8');
new Function(app);
for(const id of ['elan','altura','safe','notes','tasks'])assert(app.includes("id:'"+id+"'"),'Missing project '+id);
assert.equal(fs.readFileSync(path.join(root,'Wali_Muhammad_Resume.pdf')).subarray(0,4).toString(),'%PDF');
assert.equal(fs.readFileSync(path.join(root,'assets/style.146dfe8b55.css'),'utf8'),fs.readFileSync(path.join(root,'assets/style.css'),'utf8'),'fingerprinted CSS mismatch');
assert.equal(fs.readFileSync(path.join(root,'assets/app.e18ecee779.js'),'utf8'),fs.readFileSync(path.join(root,'assets/app.js'),'utf8'),'fingerprinted JS mismatch');
console.log('PASS: static assets, internal navigation, JavaScript syntax, five project records, PDF signature');
