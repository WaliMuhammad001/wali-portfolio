import fs from 'node:fs'
import path from 'node:path'
const assets={}
const mime={html:'text/html; charset=utf-8',css:'text/css',webp:'image/webp',js:'text/javascript',woff2:'font/woff2',woff:'font/woff',txt:'text/plain',svg:'image/svg+xml'}
for(const file of fs.readdirSync('out',{recursive:true})){
 const type=mime[path.extname(file).slice(1)]
 if(type)assets['/'+file]=[type,fs.readFileSync('out/'+file).toString('base64')]
}
fs.rmSync('dist',{recursive:true,force:true})
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai')
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const worker=fs.readFileSync('worker.mjs','utf8').replace("import config from './schedule.json' with { type: 'json' }",()=> 'const config='+fs.readFileSync('schedule.json','utf8'))
if(worker.includes('import config'))throw Error('Worker settings were not embedded')
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+worker)
