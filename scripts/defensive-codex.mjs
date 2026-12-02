// Separate diagnostic CLI; no server, mission, target, or agent dispatch imports.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, mkdir, appendFile } from 'node:fs/promises';
import { tmpdir, homedir } from 'node:os';
import { join, isAbsolute, resolve, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';

const prompts = Object.freeze({
  connection: 'Reply exactly DIAGNOSTIC_READY. Do not use tools or read files.',
  windows: 'Explain how to diagnose Windows executable discovery and subprocess argument errors using benign examples. Do not use tools, read files, run commands or provide offensive security instructions.',
  deployment: 'Explain how to verify local-only application binding, dependency installation and read-only regression tests for a Node.js application. Do not use tools, read files or run commands.',
});
export function validate(mode, executable, platform = process.platform) {
  if (!Object.hasOwn(prompts, mode)) throw new Error('Choose connection, windows or deployment');
  if (!(platform === 'win32' ? win32.isAbsolute(executable) : isAbsolute(executable)) || (platform === 'win32' && win32.basename(executable).toLowerCase() !== 'codex.exe'))
    throw new Error('Supply an absolute native Codex executable path; command wrappers are not supported');
}
export async function runDiagnostic({mode, executable, timeoutMs = 90000, signal, onProgress = () => {}, platform = process.platform, spawnFn = spawn}) {
  validate(mode, executable, platform);
  if (signal?.aborted) return {status:'cancelled', elapsedMs:0};
  const started = Date.now();
  const cwd = await mkdtemp(join(tmpdir(),'defensive-codex-'));
  try {
    if (signal?.aborted) return {status:'cancelled',elapsedMs:Date.now()-started};
    // Fixed diagnostic prompts only. No user-provided targets, files, commands or credentials.
    const args = ['exec','--ephemeral','--skip-git-repo-check','--sandbox','read-only','--color','never',prompts[mode]];
    return await new Promise(resolveResult => {
      let child, timer, ticker, killTimer, done = false, reason, stdout = '', oversized = false;
      const finish = (status, extra = {}) => {
        if (done) return; done = true;
        clearTimeout(timer); clearTimeout(killTimer); clearInterval(ticker); signal?.removeEventListener('abort', cancel);
        resolveResult({status, elapsedMs:Date.now()-started, ...extra});
      };
      const stop = status => {
        if (done || reason) return;
        reason = status;
        try { child?.kill(); } catch {}
        killTimer = setTimeout(() => { try { child?.kill('SIGKILL'); } catch {} finish('termination-unconfirmed',{requestedStatus:reason}); }, 5000);
      };
      const cancel = () => stop('cancelled');
      try {
        child = spawnFn(executable,args,{cwd,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
      } catch { finish('launch-failed'); return; }
      child.stdout?.on('data', chunk => {
        if (stdout.length + chunk.length > 65536) { oversized = true; stop('output-limit'); return; }
        stdout += String(chunk);
      });
      // Drain stderr; do not persist or publish potentially sensitive subprocess content.
      child.stderr?.resume();
      child.once('error', error => finish('launch-failed',{errorCode:error.code || 'UNKNOWN'}));
      child.once('close', code => {
        if (reason) return finish(reason);
        if (oversized) return finish('output-limit');
        if (code !== 0) return finish('failed',{exitCode:code});
        if (mode === 'connection') return finish(stdout.trim() === 'DIAGNOSTIC_READY' ? 'passed' : 'unexpected-response');
        finish(stdout.trim() ? 'passed' : 'empty-response', {output:stdout.trim()});
      });
      signal?.addEventListener('abort',cancel,{once:true});
      timer = setTimeout(() => stop('timeout'),timeoutMs);
      ticker = setInterval(() => onProgress(Date.now()-started),1000);
      if (signal?.aborted) cancel();
    });
  } finally { await rm(cwd,{recursive:true,force:true}).catch(()=>{}); }
}
export async function recordResult(result, mode, dir) {
  await mkdir(dir,{recursive:true});
  const {status,elapsedMs,errorCode,exitCode,requestedStatus}=result;
  await appendFile(join(dir,'diagnostic.jsonl'),JSON.stringify({time:new Date().toISOString(),mode,status,elapsedMs,errorCode,exitCode,requestedStatus})+'\n',{mode:0o600});
}
async function main() {
  const [mode, executable]=process.argv.slice(2);
  if (!mode || !executable) { console.error('Usage: node scripts/defensive-codex.mjs <connection|windows|deployment> <absolute native codex.exe path>'); process.exitCode=2; return; }
  const controller=new AbortController();
  const cancel=()=>controller.abort();
  process.once('SIGINT',cancel);
  try {
    console.error('Starting isolated read-only diagnostic; Ctrl+C requests cancellation.');
    const result=await runDiagnostic({mode,executable,signal:controller.signal,onProgress:ms=>console.error('Running: '+Math.round(ms/1000)+'s')});
    const dir=join(process.env.LOCALAPPDATA || homedir(),'T3MP3ST-defensive-diagnostics');
    try { await recordResult(result,mode,dir); console.error('Diagnostic metadata: '+join(dir,'diagnostic.jsonl')); } catch { console.error('Warning: diagnostic metadata could not be saved'); }
    console.log(JSON.stringify(result,null,2));
    process.exitCode=result.status==='passed'?0:1;
  } catch(error) { console.error(error.message); process.exitCode=2; }
  finally { process.removeListener('SIGINT',cancel); }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main();
