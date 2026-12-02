import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runDiagnostic, recordResult, validate } from './defensive-codex.mjs';
const run=(script,extra={})=>runDiagnostic({mode:'connection',executable:process.execPath,platform:'linux',...extra,spawnFn:(_exe,args,opts)=>{
  assert.equal(opts.shell,false);
  assert.ok(args.includes('read-only'));
  assert.ok(args.includes('--ephemeral'));
  assert.ok(args.at(-1).startsWith('Reply exactly'));
  return spawn(process.execPath,['-e',script],opts);
}});
test('reject arbitrary modes and nonabsolute executable',()=>{assert.throws(()=>validate('attack',process.execPath));assert.throws(()=>validate('connection','codex'));});
test('fixed connection response',async()=>assert.equal((await run('console.log("DIAGNOSTIC_READY")')).status,'passed'));
test('unexpected response rejected',async()=>assert.equal((await run('console.log("other")')).status,'unexpected-response'));
test('nonzero exit',async()=>assert.equal((await run('process.exit(7)')).exitCode,7));
test('timeout',async()=>assert.equal((await run('setInterval(()=>{},1000)',{timeoutMs:100})).status,'timeout'));
test('cancellation',async()=>{const c=new AbortController();setTimeout(()=>c.abort(),100);assert.equal((await run('setInterval(()=>{},1000)',{signal:c.signal})).status,'cancelled');});
test('output bounded',async()=>assert.equal((await run('console.log("a".repeat(100000))')).status,'output-limit'));
test('metadata excludes content and credentials',async()=>{const d=await mkdtemp(join(tmpdir(),'diag-test-'));try{await recordResult({status:'passed',elapsedMs:2,output:'SECRET'},'connection',d);const s=await readFile(join(d,'diagnostic.jsonl'),'utf8');assert.ok(!s.includes('SECRET'));assert.equal(JSON.parse(s).status,'passed');}finally{await rm(d,{recursive:true,force:true});}});

test('Windows absolute native path only',()=>{assert.doesNotThrow(()=>validate('connection','C:/Tools/codex.exe','win32'));assert.throws(()=>validate('connection','C:/Tools/codex.cmd','win32'));});
