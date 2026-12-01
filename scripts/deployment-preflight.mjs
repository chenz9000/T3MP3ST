// Read-only deployment configuration check. No server, tools, or network calls.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as util from 'node:util';

export function evaluate({ env = {}, platform = process.platform, nodeVersion = process.versions.node, dependencies = false, configKnown = true } = {}) {
  const checks = [];
  const add = (id, status, detail) => checks.push({ id, status, detail });
  const host = env.T3MP3ST_HOST || '127.0.0.1';
  const loopback = ['127.0.0.1', '::1', 'localhost'].includes(host);
  add('local-bind', loopback ? 'pass' : 'block', loopback ? 'Configured loopback only' : 'Non-loopback bind: unauthenticated API exposure is unsafe');
  const port = env.T3MP3ST_PORT || '3333';
  add('port', /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535 ? 'pass' : 'block', 'Port must be an integer from 1 to 65535');
  add('approval-config', /^(1|true|yes|on)$/i.test(env.T3MP3ST_GATE_BUILTINS || '') ? 'pass' : 'warn', 'Review approval policy for intrusive built-ins');
  add('node', Number(nodeVersion.split('.')[0]) >= 18 ? 'pass' : 'block', 'Package requires Node >=18; dependency compatibility is not tested here');
  add('dependencies', dependencies ? 'pass' : 'warn', dependencies ? 'node_modules exists; integrity not checked' : 'Dependencies not present');
  add('platform', 'info', platform === 'win32' ? 'Windows: npm.cmd is available with standard Node installations; Bash-dependent components are not verified' : 'Host platform: ' + platform);
  if (!configKnown) add('config', 'block', 'Unable to parse local configuration; effective settings unknown');
  return { schema: 't3mp3st.deployment-preflight/v1', passed: !checks.some(c => c.status === 'block'), checks, limitations: ['Configuration only; no runtime or network verification', 'No authentication or sandbox guarantee', 'No credentials included in output'] };
}

function run() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  let env = {}, configKnown = true;
  const file = resolve(root, '.env');
  if (existsSync(file)) {
    try {
      // Node 20.12+ parser; fail closed if unavailable or file unreadable.
      if (typeof util.parseEnv !== 'function') throw new Error('parser unavailable');
      env = util.parseEnv(readFileSync(file, 'utf8'));
    } catch { configKnown = false; }
  }
  const result = evaluate({ env: { ...env, ...process.env }, dependencies: existsSync(resolve(root, 'node_modules')), configKnown });
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    console.log('T3MP3ST deployment preflight: ' + (result.passed ? 'NO CONFIGURATION BLOCKERS' : 'BLOCKED'));
    for (const c of result.checks) console.log(c.status.toUpperCase() + ' ' + c.id + ': ' + c.detail);
    for (const note of result.limitations) console.log('NOTE: ' + note);
  }
  process.exitCode = result.passed ? 0 : 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
