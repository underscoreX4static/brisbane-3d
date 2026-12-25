const {chromium}=require('playwright');const fs=require('fs'),http=require('http'),path=require('path');
const R=path.join(__dirname,'../public'),srv=http.createServer((q,s)=>{const f=path.join(R,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(f)]});fs.createReadStream(f).pipe(s)}).listen(0);
(async()=>{const shots=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const mode=process.argv[3]||"";const phone=mode==="phone"||mode==="ipad";const c=await b.newContext(phone?{viewport:mode==="ipad"?{width:1133,height:700}:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1100,height:680}});
const p=await c.newPage();p.on('console',m=>/error|warn/i.test(m.type())&&!/GPU stall|ReadPixels/.test(m.text())&&console.log(m.type(),m.text().slice(0,900)));p.on('pageerror',e=>console.log('PE',e.stack.slice(0,600)));
await p.addInitScript(()=>{window.__still=true});

const t=Date.now();await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.city||/pas pu/.test(document.getElementById('msg')?.textContent),null,{timeout:90000});await p.waitForTimeout(900);console.log('load ms',Date.now()-t);
for(const s of shots){const r=await p.evaluate(async js=>{const c=window.city;const r=await (new Function('c','return (async()=>{'+js+'})()'))(c);return r},s.js);if(r!==undefined)console.log(s.n,JSON.stringify(r));if(!s.no){await p.evaluate(()=>{const c=window.city;for(let i=0;i<30;i++)c.update(.04);c.render()});await p.screenshot({path:`/tmp/s_${mode?mode+"_":""}${s.n}.jpg`,type:'jpeg',quality:82});}}
await b.close();srv.close()})().catch(e=>{console.log(e);process.exit(1)});
