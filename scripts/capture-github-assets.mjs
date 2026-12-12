import { _electron as electron } from "playwright";
import sharp from "sharp";
import { mkdtemp, mkdir } from "node:fs/promises";
import path from "node:path";
const root=process.cwd(),output=path.resolve(root,"work/site-assets");await mkdir(output,{recursive:true});
const profile=await mkdtemp(path.join(root,"work/github-preview-"));let app;
try {
 app=await electron.launch({executablePath:path.join(root,"release/win-unpacked/Onion Type.exe"),args:["--disable-gpu"],env:{...process.env,ONION_TYPE_USER_DATA_DIR:profile,ELECTRON_DISABLE_SECURITY_WARNINGS:"true"},timeout:120000});
 const win=await app.firstWindow();
 await win.waitForURL(/^http:\/\/127\.0\.0\.1:\d+\//,{timeout:120000});
 await win.getByRole("button",{name:"New File",exact:true}).waitFor();
 await win.setViewportSize({width:1440,height:900});
 const inactive='<h2>On returning</h2><p>Some mornings the words arrive before the light. They wait at the edge of the desk, asking for a little room.</p><p>I used to think a draft was something to finish. Now I think it is somewhere to begin again.</p><p>The window is open. A page lifts in the breeze. Somewhere in the first sentence, there is a sound I want to keep.</p><p>I read it once, then set it down. The afternoon is still ours.</p>';
 const active='<h2>On returning</h2><p>Before the light reaches the desk, the words are already there. They ask for nothing but a little room.</p><p>A draft is a place to return to. Each time, the door opens a little differently.</p><p>The window is open. A page lifts in the breeze. I let the first sentence keep its rhythm, and follow it somewhere new.</p><p>There is no hurry to make it perfect.</p>';
 const doc=await win.evaluate(async({inactive,active})=>{
  await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:'literary',aspectRatio:'16:10'})});
  const r=await fetch('/api/documents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'On returning',subtitle:'Notes toward a second draft',inactiveContent:inactive,activeContent:active,onionSoftness:68,onionTint:'sepia',onionAlignment:'small-under'})});
  if(!r.ok)throw new Error('Demo manuscript creation failed');return(await r.json()).document;
 },{inactive,active});
 const origin=new URL(win.url()).origin;
 await win.goto(origin,{waitUntil:'networkidle'});await win.evaluate(()=>document.fonts.ready);
 await sharp(await win.screenshot()).resize({width:1440}).webp({quality:88}).toFile(path.join(output,'library.webp'));
 for(const [theme,file] of [['literary','editor-literary.webp'],['terminal','editor-terminal.webp'],['frutiger','editor-lab.webp'],['metro','editor-metro.webp']]){
  await win.evaluate(theme=>fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme})}),theme);
  await win.goto(`${origin}/editor/${doc.id}`,{waitUntil:'networkidle'});
  await win.reload({waitUntil:'networkidle'});await win.locator('[data-testid="active-editor-layer"] .ProseMirror').waitFor();await win.evaluate(()=>document.fonts.ready);
  await sharp(await win.screenshot()).resize({width:1440}).webp({quality:90}).toFile(path.join(output,file));
 }
 console.log('Captured all four themes and library from Onion Type 1.1.0.');
}finally{if(app)await app.close().catch(()=>{});}
