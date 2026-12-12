import { _electron as electron } from "playwright";
import mammoth from "mammoth";
import HTMLtoDOCX from "@turbodocx/html-to-docx";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { desktopExecutable, desktopArgs } from "./desktop-executable.mjs";
const root=process.cwd();await mkdir("work",{recursive:true});await mkdir(".artifacts",{recursive:true});
const profile=await mkdtemp(path.join(root,"work/features-"));let app,page;let nativeLog='';
const messages=JSON.parse(await readFile("src/data/daily-messages.json","utf8"));
for(let day=new Date(2025,0,1);day.getFullYear()===2025;day.setDate(day.getDate()+1)){const key=String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');assert.equal(typeof messages[key],'string',`Missing daily message: ${key}`);}
const version=JSON.parse(await readFile("package.json","utf8")).version;
const rich='<h1 style="text-align:center">A new layer</h1><p><strong>Bold words</strong>, <em>quiet emphasis</em>, <u>a useful underline</u>, and café 🌱.</p><p style="text-align:right">Right aligned</p><p><a href="https://example.com/notes?a=1&amp;b=2">Notes link</a></p><ol start="7"><li><p>Seven</p></li><li><p>Eight</p></li></ol><table><tr><th><p>Idea</p></th><th><p>Next step</p></th></tr><tr><td><p>Keep the rhythm</p></td><td><p>Try another pass</p></td></tr></table><p></p>';
async function until(check,message,attempts=70){for(let i=0;i<attempts;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}throw new Error(message);}
try{
 app=await electron.launch({executablePath:desktopExecutable(root),args:desktopArgs,env:{...process.env,ONION_TYPE_USER_DATA_DIR:profile},timeout:120000});
 app.process().stderr?.on('data',chunk=>{nativeLog+=chunk.toString();});
 page=await app.firstWindow();await page.waitForURL(/^http:\/\/127\.0\.0\.1:\d+\//,{timeout:120000});await page.getByRole('button',{name:'New File',exact:true}).waitFor();
 assert.equal(await app.evaluate(({app})=>app.getVersion()),version);
 const origin=new URL(page.url()).origin;
 await page.getByRole('complementary',{name:"Today's mindful message"}).waitFor();
 await page.clock.setFixedTime(new Date(2028,1,29,12));await page.reload({waitUntil:'networkidle'});
 assert(await page.getByText(messages['02-28'],{exact:true}).isVisible(),'Leap day uses February 28');
 await page.clock.setFixedTime(new Date());await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 const now=new Date(),key=String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
 assert(await page.getByText(messages[key]||messages['02-28'],{exact:true}).isVisible());
 console.log('PASS local-date daily messages and leap-day fallback');
 await page.getByRole('button',{name:'Enter fullscreen',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.onion-desktop-stage').dataset.fullscreen==='true');
 assert(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()));
 for(const [id,ratio] of [['16:10',1.6],['16:9',16/9],['4:3',4/3],['3:2',1.5]]){
  await page.evaluate(id=>fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({aspectRatio:id})}),id);
  await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(({id,ratio})=>{const el=document.querySelector('.onion-window-chassis');const b=el.getBoundingClientRect();return el.dataset.aspectRatio===id&&el.dataset.fit==='false'&&Math.abs(b.width/b.height-ratio)<.01;},{id,ratio});
  assert(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()));
 }
 console.log('PASS aspect ratio presets retain their dimensions in native fullscreen');

 await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelector('.onion-desktop-stage').dataset.fullscreen==='false');
 await page.keyboard.press('F11');await page.waitForFunction(()=>document.querySelector('.onion-desktop-stage').dataset.fullscreen==='true');
 await page.getByRole('button',{name:'Leave fullscreen',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.onion-desktop-stage').dataset.fullscreen==='false');
 console.log('PASS native fullscreen, full-display layout, F11 and Escape');
 const converted=await HTMLtoDOCX(rich,null,{title:'Word import fixture',browserLayout:true});
 const fixture=Buffer.isBuffer(converted)?converted:Buffer.from(converted instanceof Blob?await converted.arrayBuffer():converted);
 const imported=await page.evaluate(async b64=>{
  const form=new FormData();form.append('file',new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'A new layer.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
  form.append('targetPane','inactive');const r=await fetch('/api/documents/import',{method:'POST',body:form});return {status:r.status,...await r.json()};
 },fixture.toString('base64'));
 assert.equal(imported.status,201,JSON.stringify(imported));const doc=imported.document;
 assert.match(doc.inactiveContent,/<h1/);assert.match(doc.inactiveContent,/<strong>Bold words/);assert.match(doc.inactiveContent,/<table/);assert.match(doc.inactiveContent,/<u>a useful underline/);assert.match(doc.inactiveContent,/href="https:\/\/example.com/);assert.match(doc.inactiveContent,/text-align: center/);assert.match(doc.inactiveContent,/text-align: right/);assert.match(doc.inactiveContent,/café/);
 const invalid=await page.evaluate(async()=>{const fd=new FormData();fd.append('file',new File(['not a Word document'],'broken.docx'));return(await fetch('/api/documents/import',{method:'POST',body:fd})).status;});assert.equal(invalid,400);
 console.log('PASS DOCX import: headings, emphasis, links, alignment, Unicode, tables; invalid files rejected');
 await page.evaluate(async id=>{await fetch(`/api/documents/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({activeContent:'<p>Original active draft — keep this backup.</p>'})});},doc.id);
 await page.goto(`${origin}/editor/${doc.id}`,{waitUntil:'networkidle'});await page.locator('[data-testid="active-editor-layer"] .ProseMirror').waitFor();
 const originalSource=await page.evaluate(async id=>(await(await fetch(`/api/documents/${id}`)).json()).document.inactiveContent,doc.id);
 await page.getByRole('button',{name:'Trace Forward: copy reference to active draft',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Trace the reference forward?'});await dialog.waitFor();
 const snapshotRoute=`**/api/documents/${doc.id}/snapshots`;
 await page.route(snapshotRoute,r=>r.request().method()==='POST'?r.fulfill({status:500,contentType:'application/json',body:'{"error":"simulated failure"}'}):r.continue());
 await dialog.getByRole('button',{name:'Save backup & trace',exact:true}).click();await dialog.getByRole('alert').waitFor();
 assert((await page.locator('[data-testid="active-editor-layer"]').innerText()).includes('Original active draft'));
 await page.unroute(snapshotRoute);await dialog.getByRole('button',{name:'Save backup & trace',exact:true}).click();await dialog.waitFor({state:'hidden'});
 const saved=await page.evaluate(async id=>{const data=await(await fetch(`/api/documents/${id}`)).json();return{doc:data.document,snapshots:data.snapshots};},doc.id);
 assert.equal(saved.doc.inactiveContent,originalSource);assert.match(saved.doc.activeContent,/Bold words/);assert.match(saved.doc.activeContent,/<table/);assert(saved.snapshots.some(s=>s.label==='Before Trace Forward'&&s.activeContent.includes('Original active draft')));assert.equal(saved.doc.passNumber,1);
 console.log('PASS Trace Forward preserves the reference, backs up the active draft, and safely retries failed backups');
 const exported=await page.evaluate(async id=>{const r=await fetch(`/api/documents/${id}/export?format=docx`);const b=new Uint8Array(await r.arrayBuffer());let s='';for(const v of b)s+=String.fromCharCode(v);return{status:r.status,type:r.headers.get('content-type'),body:btoa(s)};},doc.id);
 assert.equal(exported.status,200);assert(exported.type.includes('wordprocessingml'));const bytes=Buffer.from(exported.body,'base64');assert.equal(bytes.subarray(0,2).toString(),'PK');
 const roundtrip=await mammoth.convertToHtml({buffer:bytes});assert.match(roundtrip.value,/<table/);assert.match(roundtrip.value,/Bold words/);assert.match(roundtrip.value,/café/);assert.match(roundtrip.value,/https:\/\/example.com/);
 await writeFile('.artifacts/word-roundtrip.docx',bytes);
 const markdown=await page.evaluate(async id=>(await fetch(`/api/documents/${id}/export?format=md`)).text(),doc.id);assert(markdown.includes('| Idea | Next step |'));assert(markdown.includes('https://example.com'));
 console.log('PASS DOCX round-trip and Markdown table/link export');
 const pdfPath=path.join(profile,'manuscript.pdf');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},pdfPath);
 await page.getByTitle('Export manuscript',{exact:true}).click();await page.getByRole('button',{name:/^PDF \/ Print/}).click();
 await until(async()=>{try{return(await readFile(pdfPath)).subarray(0,5).toString()==='%PDF-';}catch{return false;}},'PDF export did not finish',600);
 const pdf=await readFile(pdfPath);assert(pdf.length>2000);assert(pdf.subarray(-1024).toString().includes('%%EOF'));await writeFile('.artifacts/manuscript.pdf',pdf);
 console.log('PASS native PDF export of manuscript content');
 await page.getByRole('button',{name:'Table actions',exact:true}).click();await page.getByRole('menuitem',{name:'Insert 3 × 3 table',exact:true}).click();assert(await page.locator('[data-testid="active-editor-layer"] table').count()>=1);
 await page.getByRole('button',{name:'Insert or edit link',exact:true}).click();await page.getByLabel('Link address',{exact:true}).fill('javascript:alert(1)');await page.getByRole('button',{name:'Apply link',exact:true}).click();await page.getByRole('form',{name:'Edit hyperlink'}).getByRole('alert').waitFor();
 await page.getByLabel('Link address',{exact:true}).fill('https://example.com/new');await page.getByRole('button',{name:'Apply link',exact:true}).click();
 console.log('PASS table controls and hyperlink validation');
 await page.screenshot({path:'.artifacts/new-features.png'});
 console.log('ALL DESKTOP FEATURE CHECKS PASSED');
}catch(error){await writeFile('.artifacts/features-native.log',nativeLog);console.error(nativeLog.slice(-8000));if(page)await page.screenshot({path:'.artifacts/features-failure.png'}).catch(()=>{});throw error;}
finally{if(app)await app.close().catch(()=>{});}
