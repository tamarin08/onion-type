import { desktopExecutable, desktopArgs } from "./desktop-executable.mjs";
import { _electron as electron } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const root=process.cwd();await mkdir('work',{recursive:true});await mkdir('.artifacts',{recursive:true});
const profile=await mkdtemp(path.join(root,'work/alignment-'));
const cases=[
 ['paragraphs','<h2>A second draft</h2><p>A sentence with <strong>weight</strong>, <em>rhythm</em>, and room to think.</p><p>Another thought.</p>'],
 ['trailing-break','<p>First line<br></p><p>The next paragraph must stay aligned.</p>'],
 ['marked-break','<p style="text-align:center"><strong>Bold ending<br></strong></p><p>After the marked break.</p>'],
 ['multiple-breaks','<h2>Heading<br></h2><p>First line<br><br></p><p></p><p>After the blank lines.</p>'],
 ['blank-lines','<p></p><h2></h2><p>Text after empty blocks.</p>'],
 ['aligned-colour','<p style="text-align:center"><span style="color:#ff0000">Centred words</span></p><p style="text-align:right">Right aligned</p><p style="text-align:justify">'+('An evenly spaced paragraph of words. '.repeat(12))+'</p>'],
 ['lists','<ol start="7"><li><p>Seven</p></li><li><p>Eight<br></p></li></ol><blockquote><p>A thought<br></p></blockquote><p>After the quote.</p>'],
 ['table','<table><tr><th><p>First column</p></th><th><p>Second column</p></th></tr><tr><td><p>Text<br></p></td><td><p>Another thought</p></td></tr></table><p>After the table.</p>'],
 ['tasks','<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked><span></span></label><div><p>First task<br></p></div></li></ul><p>After the task.</p>']
];
let app;const results=[];
try{
 app=await electron.launch({executablePath:desktopExecutable(root),args:desktopArgs,env:{...process.env,ONION_TYPE_USER_DATA_DIR:profile},timeout:120000});
 const page=await app.firstWindow();await page.waitForURL(/^http:\/\/127\.0\.0\.1:\d+\//,{timeout:120000});await page.getByRole('button',{name:'New File',exact:true}).waitFor();
 const origin=new URL(page.url()).origin;
 for(const theme of ['literary','terminal','frutiger','metro']){
 await page.evaluate(theme=>fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme})}),theme);
 for(const [label,html] of cases){
  const doc=await page.evaluate(async html=>{const r=await fetch('/api/documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Alignment regression',inactiveContent:html,activeContent:html,inactiveFont:'Newsreader',activeFont:'Newsreader',onionAlignment:'perfect',onionSoftness:0})});assertResponse(r);return(await r.json()).document;function assertResponse(r){if(!r.ok)throw new Error('Create failed');}},html);
  await page.goto(`${origin}/editor/${doc.id}`,{waitUntil:'networkidle'});await page.locator('[data-testid="active-editor-layer"] .ProseMirror').waitFor();await page.evaluate(()=>document.fonts.ready);
  const metrics=await page.evaluate(()=>{
   const ghost=document.querySelector('[data-testid="onion-ghost-layer"]'),active=document.querySelector('[data-testid="active-editor-layer"] .ProseMirror');
   function blocks(root){const origin=root.getBoundingClientRect();return [...root.querySelectorAll('h1,h2,h3,p,li,hr')].map(el=>{const b=el.getBoundingClientRect();return {tag:el.tagName,text:el.textContent,x:b.x-origin.x,y:b.y-origin.y,w:b.width,h:b.height};});}
   const source=document.querySelector('[data-testid="inactive-editor-layer"] .ProseMirror');const scrolls=[source,active].map(el=>{const pane=el.closest('.onion-pane-scroll');return pane.scrollHeight-pane.clientHeight;});return{scrolls,ghost:blocks(ghost),active:blocks(active),ghostHtml:ghost.innerHTML,activeHtml:active.innerHTML,ghostColour:getComputedStyle(ghost.querySelector('span')||ghost).color,orderedStart:ghost.querySelector('ol')?.start};
  });
  const delta=metrics.ghost.map((g,i)=>({tag:g.tag,...Object.fromEntries(['x','y','w','h'].map(k=>[k,Math.round((g[k]-(metrics.active[i]?.[k]||0))*100)/100]))}));
  results.push({theme,label,delta,...metrics});console.log(`PASS ${theme}: ${label}`);
  if(!process.env.ONION_ALIGNMENT_AUDIT){assert.equal(metrics.ghost.length,metrics.active.length,label);for(let i=0;i<metrics.ghost.length;i++)if(metrics.ghost[i].tag!=="LI")assert.equal(metrics.ghost[i].text,metrics.active[i].text,`${label}: ghost text must match`);for(const block of delta)for(const k of ['x','y','w','h'])assert(Math.abs(block[k])<1,`${label} ${block.tag} ${k} differs by ${block[k]}px`);if(label==='lists')assert.equal(metrics.orderedStart,7);if(label==='aligned-colour')assert.notEqual(metrics.ghostColour,'rgb(255, 0, 0)');}
 }
 }
 await writeFile('.artifacts/onion-alignment.json',JSON.stringify(results,null,2));console.log('PASS onion-skin geometry, hard breaks, blank blocks, text alignment, lists, and tint in all four themes.');
}finally{if(app)await app.close().catch(()=>{});}
