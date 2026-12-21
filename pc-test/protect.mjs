/* CritterOS deletion-protection regression suite (Tests A-H).
   Drives the real desktop with real pointer input - no shortcuts. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT='/Users/saibyasachiruhan/Desktop/Contact page/tools/pc-test/shots';
fs.mkdirSync(OUT,{recursive:true});
const results=[];
const ok=(n,p,d)=>{results.push({name:n,pass:!!p,detail:d||''});
  console.log((p?'PASS  ':'FAIL  ')+n+(d?'   ['+d+']':''));};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:'new',protocolTimeout:240000,
  args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage',
        '--autoplay-policy=no-user-gesture-required']});
const page=await b.newPage();
const errs=[];
page.on('pageerror',e=>errs.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
await page.evaluateOnNewDocument(()=>{try{localStorage.setItem('cybercritters_crib3d_quality','medium');}catch(e){}
});
await page.setViewport({width:1240,height:800});
await page.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<240;i++){if(await page.evaluate(()=>!!(window.crib3d&&window.crib3d.ready)))break;await wait(250);}
let shotN=0;
const shot=async l=>{shotN++;const f=`${OUT}/p${String(shotN).padStart(2,'0')}-${l}.png`;
  await page.screenshot({path:f});return f;};
const boot=async()=>{await page.evaluate(()=>window.openCyberPC());
  await page.waitForFunction(()=>window.CyberPC.Desktop.booted===true,{timeout:25000});await wait(500);};
const iconBox=async id=>page.evaluate(i=>{
  const e=document.querySelector(`#cyber-pc .pc-ico[data-id="${i}"]`);
  if(!e)return null;const r=e.getBoundingClientRect();
  return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),
          left:e.style.left,top:e.style.top,name:e.querySelector('.pc-ico-l').textContent};},id);
/* a genuine mouse drag, pixel by pixel */
async function dragIcon(fromId,toId,steps=14){
  const a=await iconBox(fromId), c=await iconBox(toId);
  if(!a||!c)return null;
  await page.mouse.move(a.x,a.y); await page.mouse.down();
  for(let i=1;i<=steps;i++){await page.mouse.move(a.x+(c.x-a.x)*i/steps,a.y+(c.y-a.y)*i/steps);await wait(18);}
  await wait(80); await page.mouse.up(); await wait(450);
  return {from:a,to:c};
}
await boot();

/* ============ Test A - Documents protection ============ */
const docsBefore=await page.evaluate(()=>JSON.parse(JSON.stringify(window.CyberPC.VFS.get('docs'))));
await page.evaluate(()=>{const V=window.CyberPC.VFS;
  const a=window.cribArticles[0];
  V.create('docs',a.title.slice(0,32),'link',{articleId:String(a.id)});
  const a2=window.cribArticles[1]||a;
  V.create('docs',a2.title.slice(0,30),'link',{articleId:String(a2.id)});
  window.CyberPC.Desktop.refresh();});
const kidsBefore=await page.evaluate(()=>window.CyberPC.VFS.children('docs').map(n=>n.name).sort());

const noBin=await page.evaluate(()=>({
  binNode: !!window.CyberPC.VFS.get('trash'),
  notepadNode: !!window.CyberPC.VFS.get('app-notepad'),
  binIcon: [...document.querySelectorAll('#cyber-pc .pc-ico .pc-ico-l')].some(e=>/Recycle|Notepad/i.test(e.textContent)),
  folderRefused: window.CyberPC.VFS.create('desktop','Should Not Exist','folder')===null,
  stray: [...window.CyberPC.VFS.nodes.values()].some(n=>n.name==='Should Not Exist')
}));
ok('A0 the Recycle Bin and Notepad are gone from the filesystem and the desktop',
   !noBin.binNode&&!noBin.notepadNode&&!noBin.binIcon, JSON.stringify(noBin));
ok('A0b creating a folder is refused and leaves no record',
   noBin.folderRefused&&!noBin.stray);

// try to delete Documents by every route the filesystem exposes
const attempts=await page.evaluate(()=>({
  trash:window.CyberPC.VFS.trash('docs'),
  purge:window.CyberPC.VFS.purge('docs'),
  can:window.CyberPC.VFS.canDelete('docs'),
  intoOldBin:window.CyberPC.VFS.move('docs','trash')
}));
const docsPt=await iconBox('docs');
await page.mouse.click(docsPt.x,docsPt.y);          // select it, as a visitor would
await wait(200);
await page.keyboard.press('Delete');                 // then press Delete for real
await wait(500);
await shot('documents-delete-refused');
const A=await page.evaluate(()=>{
  const V=window.CyberPC.VFS,d=V.get('docs');
  const ic=[...document.querySelectorAll('#cyber-pc .pc-ico')];
  const mine=ic.filter(e=>e.dataset.id==='docs');
  const boxes=ic.map(e=>{const r=e.getBoundingClientRect();
    return {id:e.dataset.id,t:r.top,b:r.bottom,l:r.left,r:r.right};});
  let overlap=0;
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const p=boxes[i],q=boxes[j];
    if(p.l<q.r&&q.l<p.r&&p.t<q.b&&q.t<p.b) overlap++;}
  return {pid:d.pid,trashed:d.trashed,name:d.name,
          label:mine[0]?mine[0].querySelector('.pc-ico-l').textContent:null,
          copies:mine.length, overlap,
          kids:V.children('docs').map(n=>n.name).sort(),
          binCount:ic.filter(e=>/Recycle/i.test(e.textContent)).length,
          toast:(document.querySelector('#cyber-pc .pc-toast')||{}).textContent||''};
});
ok('A1 every delete route refuses Documents',
   attempts.trash===false&&attempts.purge===false&&attempts.can===false&&attempts.intoOldBin===false,
   JSON.stringify(attempts));
ok('A2 Documents stays on the desktop under its own name',
   A.pid==='desktop'&&A.trashed===false&&A.name==='Documents'&&A.label==='Documents',
   `${A.name} @ ${A.pid}`);
ok('A3 exactly one Documents icon', A.copies===1, A.copies+' copies');
ok('A4 no desktop icons overlap', A.overlap===0, A.overlap+' overlapping pairs');
ok('A5 Documents keeps its contents',
   JSON.stringify(A.kids)===JSON.stringify(kidsBefore), A.kids.join(', '));
ok('A6 there is no Recycle Bin icon to drop anything into', A.binCount===0, A.binCount+' bin icons');
ok('A7 the refusal is explained on screen',
   /nothing here can be deleted/i.test(A.toast), JSON.stringify(A.toast));

/* ============ Test F - repeated dragging of an item that cannot move ====
   The original corruption came from a drag that was REFUSED: the icon was
   left stranded between grid cells. App launchers are fixed in place, so
   dragging one onto a folder is refused the same way.                   */
const tgtId='docs';
const posStart=await iconBox('app-settings');
for(let i=0;i<5;i++) await dragIcon('app-settings',tgtId);
const F=await page.evaluate(()=>{
  const ic=[...document.querySelectorAll('#cyber-pc .pc-ico')];
  const boxes=ic.map(e=>{const r=e.getBoundingClientRect();
    return{id:e.dataset.id,t:r.top,b:r.bottom,l:r.left,r:r.right};});
  let overlap=0;
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const p=boxes[i],q=boxes[j];
    if(p.l<q.r&&q.l<p.r&&p.t<q.b&&q.t<p.b) overlap++;}
  const d=document.querySelector('#cyber-pc .pc-ico[data-id="app-settings"]');
  return {n:ic.length, ids:new Set(ic.map(e=>e.dataset.id)).size, overlap,
          left:d.style.left, top:d.style.top,
          ghosts:document.querySelectorAll('#cyber-pc .pc-ico.dragging').length,
          node:JSON.parse(JSON.stringify(window.CyberPC.VFS.get('app-settings')))};
});
await shot('after-5-refused-drags');
ok('F1 five refused drags leave no duplicate icons', F.n===F.ids, `${F.n} icons / ${F.ids} ids`);
ok('F2 five refused drags leave no overlap', F.overlap===0, F.overlap+' overlapping pairs');
ok('F3 the icon returns to exactly its old position',
   F.left===posStart.left&&F.top===posStart.top, `${posStart.left},${posStart.top} -> ${F.left},${F.top}`);
ok('F4 no drag ghost is left behind', F.ghosts===0, F.ghosts+' stuck');
ok('F5 the refused launcher stayed on the desktop and gained no coordinates',
   F.node.pid==='desktop'&&F.node.x===undefined&&F.node.y===undefined,
   JSON.stringify({pid:F.node.pid,x:F.node.x,y:F.node.y}));

/* ============ Test F2 - dragging an icon onto an occupied cell ============
   Reported bug: after dragging, "My Computer" and "About CyberCritters"
   printed on top of each other. A drop wrote the new position but never
   re-ran the layout, so the icon stayed stacked on whatever was there. */
const stackRes = await (async () => {
  const names = () => page.evaluate(() => {
    const ic = [...document.querySelectorAll('#cyber-pc .pc-ico')];
    const boxes = ic.map(e => { const r = e.getBoundingClientRect();
      return { name: e.querySelector('.pc-ico-l').textContent, t: r.top, b: r.bottom, l: r.left, r: r.right }; });
    const pairs = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], c = boxes[j];
      if (a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b) pairs.push(a.name + ' / ' + c.name);
    }
    return { n: ic.length, uniq: new Set(ic.map(e => e.dataset.id)).size, pairs };
  });
  const drag = async (id, dx, dy) => {
    const a = await iconBox(id);
    if (!a) return;
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(a.x + dx * i / 10, a.y + dy * i / 10); await wait(20); }
    await page.mouse.up(); await wait(350);
  };
  await drag('app-settings', 0, -400);     // onto the top cell
  await drag('app-computer', 0, -200);     // onto a cell another icon holds
  const after = await names();
  await drag('app-about', 120, 0);
  const after2 = await names();
  return { after, after2 };
})();
ok('F6 dragging an icon onto an occupied cell leaves nothing stacked',
   stackRes.after.pairs.length === 0, stackRes.after.pairs.join(' ; ') || 'no overlaps');
ok('F7 repeated drags keep every icon distinct and unstacked',
   stackRes.after2.pairs.length === 0 && stackRes.after2.n === stackRes.after2.uniq,
   JSON.stringify(stackRes.after2));
await shot('icons-after-stacking-drags');

/* ============ Test B - folder protection, all four routes ============ */
const B=await page.evaluate(async ()=>{
  const V=window.CyberPC.VFS;
  const f=V.get('docs');
  const r={};
  r.api      = V.trash(f.id)===false;
  r.purge    = V.purge(f.id)===false;
  r.moveToBin= V.move(f.id,'trash')===false;
  r.canDelete= V.canDelete(f)===false;
  r.cannotCreate = V.create('desktop','Another Folder','folder')===null;
  // a shortcut renamed to look like a folder is still undeletable
  const art=window.cribArticles[0];
  const link=V.create('docs','Looks Like A Folder','link',{articleId:String(art.id)});
  r.renameTrick = V.trash(link.id)===false && V.canDelete(link)===false;
  r.movable  = V.move(link.id,'desktop')===true && V.get(link.id).pid==='desktop';
  r.renamable= V.rename(link.id,'My saved read')===true;
  r.id=link.id; r.docsId=f.id;
  window.CyberPC.Desktop.refresh();
  return r;
});
ok('B1 Documents: filesystem trash() refuses', B.api);
ok('B2 Documents: purge() refuses', B.purge);
ok('B3 Documents: move-into-bin refuses', B.moveToBin);
ok('B4 Documents: canDelete() is false', B.canDelete);
ok('B5 no second folder can be created to work around it', B.cannotCreate);
ok('B6 a shortcut named like a folder is still undeletable', B.renameTrick);
ok('B7 shortcuts are still movable and renamable', B.movable&&B.renamable);
// right-click Delete
await page.evaluate(id=>{const n=window.CyberPC.VFS.get(id);
  window.CyberPC.ctxMenu({clientX:500,clientY:300,preventDefault(){}},n,()=>{});},B.id);
await wait(200);
const ctx=await page.$$eval('.pc-ctx button',e=>e.map(x=>({t:x.textContent,dis:x.disabled})));
ok('B8 right-click Delete is disabled',
   ctx.some(c=>/Delete/.test(c.t)&&c.dis), JSON.stringify(ctx.map(c=>c.t+(c.dis?'(off)':''))));
await shot('shortcut-context-menu');
await page.evaluate(()=>window.CyberPC.closeMenus());
// keyboard Delete on the desktop
await page.evaluate(()=>window.CyberPC.Desktop.refresh());
await wait(200);
const bPt=await iconBox(B.id);
if(bPt){ await page.mouse.click(bPt.x,bPt.y); await wait(200); await page.keyboard.press('Delete'); await wait(400); }
ok('B9 keyboard Delete refuses',
   await page.evaluate(id=>{const n=window.CyberPC.VFS.get(id);return !!n&&!n.trashed;},B.id));
// explorer delete
await page.evaluate(()=>window.CyberPC.apps.openExplorer('desktop','My Computer'));
await wait(400);
const B10=await page.evaluate(id=>{
  const rec=window.CyberPC._wins.get('exp-desktop');
  const tile=[...rec.el.querySelectorAll('.pc-item')].find(x=>x.dataset.id===id);
  if(tile){ tile.click();
    rec.el.querySelector('.pc-exp').dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true})); }
  const n=window.CyberPC.VFS.get(id);
  return {survived:!!n&&!n.trashed};},B.id);
ok('B10 File Explorer Delete refuses', B10.survived);
await page.evaluate(()=>window.CyberPC.WM.closeAll());

/* ============ Test C - articles and shortcuts ============ */
const C=await page.evaluate(id=>{
  const V=window.CyberPC.VFS;
  const art=window.cribArticles[0];
  const link=V.create('desktop',art.title.slice(0,40),'link',{articleId:String(art.id)});
  const r={ linkTrash:V.trash(link.id)===false, linkPurge:V.purge(link.id)===false,
            linkToBin:V.move(link.id,'trash')===false,
            appTrash:V.trash('app-articles')===false, appPurge:V.purge('app-articles')===false,
            binTrash:V.trash('trash')===false, settings:V.trash('app-settings')===false };
  r.linkMovable = V.move(link.id,id)===true && V.get(link.id).pid===id;
  r.linkId=link.id;
  window.CyberPC.Desktop.refresh();
  return r;},'docs');
ok('C1 article shortcut cannot be deleted', C.linkTrash&&C.linkPurge&&C.linkToBin);
ok('C2 the Articles application cannot be deleted', C.appTrash&&C.appPurge);
ok('C3 Settings cannot be deleted, and the old bin id is inert',
   C.settings&&C.binTrash, JSON.stringify({settings:C.settings,oldBin:C.binTrash}));
ok('C4 article shortcuts are still movable into folders', C.linkMovable);

/* ============ Test D - nothing is deletable any more ============ */
const D=await page.evaluate(()=>{
  const V=window.CyberPC.VFS;
  const folder=V.get('docs');
  const inner=V.get('app-articles');
  const art=window.cribArticles[0];
  const link=V.create(folder.id,art.title.slice(0,32),'link',{articleId:String(art.id)});
  const before=[...V.nodes.values()].length;
  const attempts={
    folder:V.trash(folder.id), inner:V.trash(inner.id), link:V.trash(link.id),
    docs:V.trash('docs'), app:V.trash('app-articles'),
    purgeFolder:V.purge(folder.id), purgeLink:V.purge(link.id),
    canFolder:V.canDelete(folder), canLink:V.canDelete(link)
  };
  return {attempts, refusedAll:Object.values(attempts).every(v=>v===false),
          survived:[...V.nodes.values()].length===before,
          stillThere:!!V.get(folder.id)&&!!V.get(inner.id)&&!!V.get(link.id),
          folderId:folder.id};
});
ok('D1 every delete route refuses, for folders, shortcuts and built-ins',
   D.refusedAll, JSON.stringify(D.attempts));
ok('D2 not a single record was removed', D.survived&&D.stillThere);
// and the UI says so rather than doing nothing
await page.evaluate(()=>window.CyberPC.Desktop.refresh());
await wait(250);
const dPt=await iconBox(D.folderId);
if(dPt){ await page.mouse.click(dPt.x,dPt.y); await wait(200); await page.keyboard.press('Delete'); await wait(500); }
const D3=await page.evaluate(()=>({
  toast:(document.querySelector('#cyber-pc .pc-toast')||{}).textContent||'',
  alive:!!window.CyberPC.VFS.get('docs')}));
ok('D3 pressing Delete explains itself and changes nothing',
   /nothing here can be deleted/i.test(D3.toast)&&D3.alive, JSON.stringify(D3.toast));
await shot('delete-refused');

/* ============ Test E - recovery from an older corrupted save ============ */
const eKidsBefore=await page.evaluate(()=>window.CyberPC.VFS.children('docs')
  .filter(n=>n.kind!=='note').map(n=>n.name).sort());
const E=await page.evaluate(async ()=>{
  const V=window.CyberPC.VFS;
  // forge exactly what an older build could persist: Documents dumped in the
  // bin with its children marked trashed and a stranded coordinate, plus the
  // retired Notepad launcher, a Recycle Bin node and a leftover note
  const docs=V.get('docs');
  docs.prevPid='desktop'; docs.pid='trash'; docs.trashed=true; docs.x=102; docs.y=-40;
  V.persist(docs);
  [...V.nodes.values()].filter(n=>n.pid===docs.id).forEach(c=>{c.trashed=true;V.persist(c);});
  const link=[...V.nodes.values()].find(n=>n.kind==='link');
  if(link){link.prevPid=link.pid;link.pid='trash';link.trashed=true;V.persist(link);}
  const mk=(id,name,kind,pid,extra)=>{
    const n=Object.assign({id,pid,name,kind,protected:true,origin:'system',
      createdAt:Date.now(),updatedAt:Date.now(),trashed:false},extra||{});
    V.nodes.set(id,n); V.persist(n); return n;};
  mk('trash','Recycle Bin','trash','desktop');
  mk('app-notepad','Notepad','app','desktop',{app:'notepad'});
  // notes cannot be created any more, so forge them the way an old build left them
  const oldNote=mk('old-note-1','Old note.txt','note','docs',{protected:false,origin:'user',body:'written in the old build'});
  const noteInBin=mk('old-note-2','Deleted note.txt','note','trash',{protected:false,origin:'user',body:'was in the bin'});
  noteInBin.prevPid='desktop'; noteInBin.trashed=true; V.persist(noteInBin);
  // and a folder a visitor made before folders were fixed, holding a shortcut
  const oldFolder=mk('old-folder-2','My Research','folder','desktop',{protected:false,origin:'user'});
  const artX=window.cribArticles[0];
  const inFolder=mk('old-link-1',artX.title.slice(0,30),'link','old-folder-2',
                    {protected:false,origin:'user',articleId:String(artX.id)});
  const artY=window.cribArticles[1]||window.cribArticles[0];
  const folderInBin=mk('old-link-2','Rescue Me','link','trash',
                       {protected:false,origin:'user',articleId:String(artY.id)});
  folderInBin.prevPid='desktop'; folderInBin.trashed=true; V.persist(folderInBin);
  V.flushLS();
  return {oldNoteId:oldNote.id, binNoteId:noteInBin.id, rescueId:folderInBin.id,
          oldFolderId:oldFolder.id, inFolderId:inFolder.id,
          linkId:link?link.id:null,
          kids:[...V.nodes.values()].filter(n=>n.pid==='docs'&&n.kind!=='note').map(n=>n.name).sort()};
});
await page.evaluate(()=>window.closeCyberPC()); await wait(1200);
await page.reload({waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<240;i++){if(await page.evaluate(()=>!!(window.crib3d&&window.crib3d.ready)))break;await wait(250);}
await boot();
await shot('recovered-after-reload');
const E2=await page.evaluate(ids=>{
  const V=window.CyberPC.VFS, d=V.get('docs');
  const ic=[...document.querySelectorAll('#cyber-pc .pc-ico')];
  return {docsPid:d.pid, docsTrashed:d.trashed, docsName:d.name, docsX:d.x, docsY:d.y,
          kids:V.children('docs').map(n=>n.name).sort(),
          linkOk: ids.linkId? (()=>{const l=V.get(ids.linkId);return !!l&&!l.trashed&&l.pid!=='trash';})():true,
          rescued: (()=>{const f=V.get(ids.rescueId);return !!f&&!f.trashed&&f.pid==='desktop';})(),
          noteGone: !V.get(ids.oldNoteId), binNoteGone: !V.get(ids.binNoteId),
          notepadGone: !V.get('app-notepad'), binGone: !V.get('trash'),
          anyNotes:[...V.nodes.values()].filter(n=>n.kind==='note'||n.kind==='trash').length,
          oldFolderGone: !V.get(ids.oldFolderId),
          shortcutKept: (()=>{const l=V.get(ids.inFolderId);
            return !!l&&!l.trashed&&(l.pid==='docs'||l.pid==='desktop');})(),
          userFolders:[...V.nodes.values()].filter(n=>n.kind==='folder'&&!n.protected).length,
          iconNames:ic.map(e=>e.querySelector('.pc-ico-l').textContent),
          icons:ic.length, uniq:new Set(ic.map(e=>e.dataset.id)).size,
          repair:V.repairLog};},E);
ok('E1 Documents is restored to the desktop after reload',
   E2.docsPid==='desktop'&&E2.docsTrashed===false&&E2.docsName==='Documents',
   `${E2.docsName} @ ${E2.docsPid}`);
ok('E2 its surviving contents came back with it, plus the rescued shortcut',
   eKidsBefore.every(k=>E2.kids.includes(k)) && E2.kids.length===eKidsBefore.length + 1,
   'before: '+eKidsBefore.join(' | ')+'   after: '+E2.kids.join(' | '));
ok('E3 the stranded coordinates were discarded',
   E2.docsX===undefined&&E2.docsY===undefined, JSON.stringify({x:E2.docsX,y:E2.docsY}));
ok('E4 a trashed article shortcut was rescued, not lost', E2.linkOk);
ok('E5 a shortcut that was sitting in the old bin came back to the desktop', E2.rescued);
ok('E6 the retired Notepad and Recycle Bin records are cleared away',
   E2.notepadGone&&E2.binGone&&!E2.iconNames.some(t=>/Notepad|Recycle/i.test(t)),
   E2.iconNames.join(' | '));
ok('E7 leftover notes are retired too, in folders and in the old bin',
   E2.noteGone&&E2.binNoteGone&&E2.anyNotes===0, E2.anyNotes+' note records left');
ok('E8 no duplicate icons after recovery', E2.icons===E2.uniq, `${E2.icons}/${E2.uniq}`);
ok('E9 the repair reported what it rescued and retired',
   !!E2.repair&&E2.repair.rescued.length>0&&E2.repair.retired.length>0, JSON.stringify(E2.repair));
const E10=await page.evaluate(()=>{
  const V=window.CyberPC.VFS;
  const before=JSON.stringify([...V.nodes.values()].map(n=>n.id+':'+n.pid+':'+n.trashed).sort());
  V.repair(); V.repair();
  const after=JSON.stringify([...V.nodes.values()].map(n=>n.id+':'+n.pid+':'+n.trashed).sort());
  return {same:before===after, log:V.repairLog};});
ok('E9b a folder made under the old build is retired, its shortcut kept',
   E2.oldFolderGone&&E2.shortcutKept&&E2.userFolders===0,
   JSON.stringify({gone:E2.oldFolderGone,kept:E2.shortcutKept,left:E2.userFolders}));
ok('E10 repair is idempotent',
   E10.same&&E10.log.rescued.length===0&&E10.log.retired.length===0&&
   E10.log.foldersRetired.length===0, JSON.stringify(E10.log));

/* ============ Test G - persistence ============ */
await page.evaluate(()=>{const V=window.CyberPC.VFS;
  const a=window.cribArticles[1]||window.cribArticles[0];
  V.create('desktop','Persisted Shortcut','link',{articleId:String(a.id)});
  V.create('docs',a.title.slice(0,32),'link',{articleId:String(a.id)});
  V.flushLS();});
await page.evaluate(()=>window.closeCyberPC()); await wait(1200);
await page.reload({waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<240;i++){if(await page.evaluate(()=>!!(window.crib3d&&window.crib3d.ready)))break;await wait(250);}
await boot();
const G=await page.evaluate(()=>{const V=window.CyberPC.VFS;
  const all=[...V.nodes.values()];
  return {docs:!!V.get('docs')&&V.get('docs').pid==='desktop',
          folder:all.some(n=>n.name==='Persisted Shortcut'),
          linksInDocs:V.children('docs').filter(n=>n.kind==='link').length,
          link:all.some(n=>n.kind==='link'&&!n.trashed),
          notes:all.filter(n=>n.kind==='note').length,
          names:all.filter(n=>!n.protected).map(n=>n.name),
          icons:document.querySelectorAll('#cyber-pc .pc-ico').length};});
ok('G2 Documents and article shortcuts all survive a reload',
   G.docs&&G.folder&&G.link&&G.linksInDocs>=1, JSON.stringify(G.names));
ok('G3 no note records reappear after a reload', G.notes===0, G.notes+' notes');
await shot('after-persistence-reload');

/* ============ Test H - everything else still works ============ */
await page.evaluate(()=>window.CyberPC.apps.launch('articles')); await wait(400);
const H1=await page.$$eval('#cyber-pc .pc-art',e=>e.length);
await page.evaluate(()=>window.CyberPC.apps.openArticle(window.cribArticles[0].id)); await wait(500);
const H2=await page.evaluate(()=>{const r=document.querySelector('#cyber-pc .pc-reader');
  return r?r.querySelector('.pc-r-b').textContent.trim().length:0;});
await page.evaluate(()=>window.CyberPC.apps.launch('computer')); await wait(300);
const H3=await page.evaluate(()=>!!document.querySelector('#cyber-pc .pc-exp'));
const H4=await page.evaluate(()=>{
  const r=[...window.CyberPC._wins.values()][0];
  r.el.querySelector('[data-a="min"]').click(); const min=r.min;
  r.el.querySelector('[data-a="close"]').click();
  return {min,closed:!window.CyberPC._wins.has(r.id)};});
await page.evaluate(()=>window.CyberPC.apps.launch('settings')); await wait(300);
const H5=await page.evaluate(()=>{
  const rows=[...document.querySelectorAll('#cyber-pc .pc-set-row')];
  const r=rows.find(x=>x.firstElementChild.textContent==='Wallpaper');
  const s=r.querySelector('select'); s.value='deep'; s.dispatchEvent(new Event('change'));
  return document.getElementById('cyber-pc').dataset.wall;});
ok('H1 Articles app still lists every article', H1===(await page.evaluate(()=>window.cribArticles.length)), H1+' listed');
ok('H2 article reader still renders real content', H2>400, H2+' chars');
ok('H3 File Explorer still opens', H3);
ok('H4 window minimise and close still work', H4.min&&H4.closed, JSON.stringify(H4));
ok('H5 settings still apply live', H5==='deep', H5);
await page.evaluate(()=>window.CyberPC.WM.closeAll());
const H6=await page.evaluate(()=>({
  boot:typeof window.openCyberPC==='function',
  audio:!!window.CyberPC.Snd.ctx,
  blog:!!document.getElementById('win-blog'),
  arcade:typeof window.openCyberArcade==='function',
  bitz:!!(window.state&&typeof window.state.bitz!=='undefined'),
  fire:typeof window.toggleFireplace==='function',
  room:!!(window.crib3d&&window.crib3d.ready)}));
ok('H6 boot audio, blog, arcade, BITZ, fireplace and the 3D room are untouched',
   Object.values(H6).every(Boolean), JSON.stringify(H6));
await page.evaluate(()=>window.closeCyberPC()); await wait(1200);
await page.evaluate(()=>window.openCyberArcade()); await wait(1000);
ok('H7 the arcade still opens after using the PC',
   (await page.evaluate(()=>{const a=document.getElementById('cyber-arcade');
     return a?getComputedStyle(a).display:'none';}))==='flex');

const real=errs.filter(e=>!/favicon|Failed to load resource/.test(e));
real.slice(0,10).forEach(e=>console.log('  '+e));
ok('Z1 no uncaught JS errors in the whole run', real.length===0, real.length+' errors');
const pass=results.filter(r=>r.pass).length;
console.log(`\n================  ${pass}/${results.length} checks passed  ================`);
results.filter(r=>!r.pass).forEach(r=>console.log('  FAILED: '+r.name+'  '+r.detail));
fs.writeFileSync('/Users/saibyasachiruhan/Desktop/Contact page/tools/pc-test/protect-report.json',
  JSON.stringify({results,errors:real},null,2));
await b.close();
process.exit(pass===results.length?0:1);
