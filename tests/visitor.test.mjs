import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../visitor.js',import.meta.url),'utf8');
const key='cybercritters_anon_identity';
const auth='cybercritters_comment_auth_v2';
let instance=0;
async function load(storage) {
  globalThis.window={localStorage:storage,crypto};
  // Each isolated module has its own page-local fallback.
  return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')+'#'+(++instance));
}
function store() {
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
}
test('Concurrent room and comment lookups retain one name during UID reconciliation',async()=>{
  const storage=store(), bridge=await load(storage);
  const [name,visitor,again]=await Promise.all([bridge.visitorName(),bridge.commentVisitor('uid'),bridge.visitorName()]);
  assert.equal(name,again);
  assert.equal(name,visitor.name);
  assert.deepEqual(JSON.parse(storage.getItem(key)),{name,key:'uid'});
  assert.equal(storage.getItem(auth),undefined);
});
test('Existing local owner is untouched by an offline room visit',async()=>{
  const storage=store(), existing=JSON.stringify({name:'CuriousOtter4821',key:'owner'});
  storage.setItem(key,existing);
  const bridge=await load(storage);
  assert.equal(await bridge.visitorName(),'CuriousOtter4821');
  assert.equal(storage.getItem(key),existing);
});
test('Cached Firebase owner is reused without signing in',async()=>{
  const storage=store();
  storage.setItem(auth,JSON.stringify({uid:'prior',refreshToken:'fixture'}));
  const bridge=await load(storage);
  const name=await bridge.visitorName();
  assert.deepEqual(JSON.parse(storage.getItem(key)),{name,key:'prior'});
  assert.equal(await (await load(storage)).visitorName(),name);
});
test('Denied reads and writes still share one in-memory visitor',async()=>{
  const denied=()=>{throw Error('Storage disabled')};
  const bridge=await load({getItem:denied,setItem:denied});
  assert.equal(await bridge.visitorName(),(await bridge.commentVisitor()).name);
});
