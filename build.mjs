import { buildOfflineDemo } from './build-offline.mjs';
import{readFileSync,writeFileSync,mkdirSync,copyFileSync}from'node:fs';
const template=readFileSync('web/index.html','utf8');
const html=template.replace('</head>','<script src="/did-panel.js" defer></script></head>'),css=readFileSync('web/style.css','utf8'),js=readFileSync('web/app.js','utf8'),didJS=readFileSync('web/did-panel.js','utf8');
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
const source=readFileSync('server.mjs','utf8').replace('/*ASSETS*/',()=>`const assets=${JSON.stringify({'/':{type:'text/html; charset=utf-8',body:html},'/style.css':{type:'text/css; charset=utf-8',body:css},'/app.js':{type:'text/javascript; charset=utf-8',body:js},'/did-panel.js':{type:'text/javascript; charset=utf-8',body:didJS},'/video-url.mjs':{type:'text/javascript; charset=utf-8',body:readFileSync('web/video-url.mjs','utf8')}})};`);
writeFileSync('dist/server/index.js',source);copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');console.log('Built self-contained Worker');
buildOfflineDemo(template, css, js);
console.log('Built dist/Qamqor-demo.html');
