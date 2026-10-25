import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createActionHistory } from '../public/action-history.mjs';

const source=await readFile(new URL('../public/navigation.mjs',import.meta.url),'utf8');
const code=source.slice(source.indexOf('  function openRename('),source.indexOf('  async function togglePin('));
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return{promise,resolve};};
function harness(t){
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1000});
  const elements=new Map(),writes=[],notices=[],updates=[],names=new Map([['a','Original A'],['b','Original B']]);
  let selected='a',handler;
  const $=id=>{if(!elements.has(id))elements.set(id,{listeners:new Map(),value:'',hidden:true,open:false,
    addEventListener(type,callback){this.listeners.set(type,callback);},showModal(){this.open=true;},close(){this.open=false;},select(){}});return elements.get(id);};
  const history=createActionHistory({$,available:()=>true,navigate:()=>assert.fail('rename uses its captured location'),showNotice:text=>notices.push(text)});
  const apply=(path,options)=>{
    const id=decodeURIComponent(path.split('/')[3]);
    if(options?.body)names.set(id,options.body.name);
    return{thread:{id,name:names.get(id)}};
  };
  const c={$,Date,renameBusy:false,renameTarget:null,pendingRenames:new Map(),
    context:()=>({status:{connected:true},streamConnected:true}),
    actionHistory:()=>history,
    captureNavigation:()=>{const original=selected;return async()=>{selected=original;return true;};},
    api:async(path,options)=>{writes.push({path,...options});return handler?handler(path,options,apply):apply(path,options);},
    metadata:thread=>updates.push(thread),showNotice:text=>notices.push(text)};
  vm.createContext(c);vm.runInContext(code,c);
  return{c,$,history,writes,names,notices,updates,get selected(){return selected;},set selected(value){selected=value;},set handler(value){handler=value;},
    async rename(id,name){c.openRename({id,name:names.get(id)});$('rename-input').value=name;await c.rename({preventDefault(){}});},
    check:()=>$('action-history-check').listeners.get('click')()};
}

test('chat rename joins application undo and redo and returns to the original location',async t=>{
  const h=harness(t);await h.rename('a','New A');
  assert.equal(h.history.can('undo'),true);
  h.selected='b';await h.history.run('undo');
  assert.equal(h.selected,'a');assert.equal(h.names.get('a'),'Original A');
  await h.history.run('redo');assert.equal(h.names.get('a'),'New A');
  assert.deepEqual(h.writes.map(call=>call.body?.name),['New A','Original A','New A']);
  assert.equal(h.$('rename-dialog').open,false);
});

test('consecutive renames reverse individually and a no-op creates no extra history',async t=>{
  const h=harness(t);await h.rename('a','First');await h.rename('a','Second');await h.rename('a','Second');
  await h.history.run('undo');assert.equal(h.names.get('a'),'First');
  await h.history.run('undo');assert.equal(h.names.get('a'),'Original A');
  assert.equal(h.history.can('undo'),false);await h.history.run('redo');await h.history.run('redo');
  assert.equal(h.names.get('a'),'Second');
});

test('a definite failed rename preserves the old redo and leaves the form open',async t=>{
  const h=harness(t);await h.rename('a','New A');await h.history.run('undo');
  h.handler=()=>{throw new Error('write refused');};await h.rename('b','New B');
  assert.equal(h.names.get('b'),'Original B');assert.equal(h.history.can('redo'),true);
  assert.equal(h.$('rename-dialog').open,true);assert.match(h.$('rename-error').textContent,/write refused/);
});

test('pending rename submits once and blocks redo until its acknowledgement',async t=>{
  const h=harness(t);await h.rename('a','New A');await h.history.run('undo');
  const held=deferred();h.handler=async(path,options,apply)=>{await held.promise;return apply(path,options);};
  const saving=h.rename('b','New B');assert.equal(h.history.can('redo'),false);assert.equal(h.$('save-rename').disabled,true);
  await h.c.rename({preventDefault(){}});assert.equal(h.writes.length,3);
  held.resolve();await saving;assert.equal(h.history.can('redo'),false);assert.equal(h.names.get('b'),'New B');
});

test('a lost rename acknowledgement is checked by reading without a second write',async t=>{
  const h=harness(t);h.handler=(path,options,apply)=>{apply(path,options);throw Object.assign(new Error('lost'),{uncertain:true});};
  await h.rename('a','New A');assert.equal(h.history.can('undo'),false);assert.equal(h.$('rename-dialog').open,false);
  assert.equal(h.c.renamePending('a'),true);await h.rename('a','Duplicate');assert.equal(h.writes.length,1);
  h.handler=null;await h.check();assert.equal(h.writes.length,2);assert.equal(h.writes[1].body,undefined);
  assert.equal(h.history.can('undo'),true);assert.equal(h.c.renamePending('a'),false);
  await h.history.run('undo');assert.equal(h.names.get('a'),'Original A');
});

test('unknown undo remains blocked until a matching title is read and then enables redo',async t=>{
  const h=harness(t);await h.rename('a','New A');
  h.handler=(path,options,apply)=>{apply(path,options);throw Object.assign(new Error('lost'),{uncertain:true});};
  await h.history.run('undo');assert.equal(h.names.get('a'),'Original A');assert.equal(h.history.can('redo'),false);
  h.handler=null;await h.check();assert.equal(h.history.can('redo'),true);
  assert.equal(h.writes.filter(call=>call.body).length,2);
});

test('malformed receipts and nonmatching reads stay unknown without replaying a rename',async t=>{
  const h=harness(t);h.handler=()=>({thread:{id:'different',name:'New A'}});await h.rename('a','New A');
  assert.equal(h.$('rename-dialog').open,false);assert.equal(h.history.can('undo'),false);
  h.handler=null;await h.check();assert.equal(h.history.can('undo'),false);assert.equal(h.c.renamePending('a'),true);
  assert.equal(h.writes.filter(call=>call.body).length,1);
});

test('each confirmed rename transition refreshes its sixty-second undo window',async t=>{
  const h=harness(t);await h.rename('a','New A');t.mock.timers.tick(59000);await h.history.run('undo');
  t.mock.timers.tick(59000);assert.equal(h.history.can('redo'),true);t.mock.timers.tick(1001);assert.equal(h.history.can('redo'),false);
});
