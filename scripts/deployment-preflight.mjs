// Read-only deployment configuration check. No server, tools, or network calls.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';


export function evaluate({ env = {}, platform = process.platform, nodeVersion = process.versions.node, dependencies = false, configKnown = true } = {}) {
  const checks = [];
  const add = (id, status, detail) => checks.push({ id, status, detail });
  const host = env.T3MP3ST_HOST || (env.DOCKER === 'true' ? '0.0.0.0' : '127.0.0.1');
  const loopback = ['127.0.0.1', '::1', 'localhost'].includes(host);
  add('local-bind', loopback ? 'pass' : 'block', loopback ? 'Configured loopback only' : 'Non-loopback bind: unauthenticated API exposure is unsafe');
  const port = env.T3MP3ST_PORT || '3333';
  add('port', /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535 ? 'pass' : 'block', 'Port must be an integer from 1 to 65535');
  add('approval-config', /^(1|true|yes|on)$/i.test(env.T3MP3ST_GATE_BUILTINS || '') ? 'pass' : 'warn', 'Review approval policy for intrusive built-ins');
  add('node', supportsNode(nodeVersion) ? 'pass' : 'block', 'Package requires Node >=22.19.0; dependency compatibility is not tested here');
  add('dependencies', dependencies ? 'pass' : 'warn', dependencies ? 'node_modules exists; integrity not checked' : 'Dependencies not present');
  add('platform', 'info', platform === 'win32' ? 'Windows: npm.cmd is available with standard Node installations; Bash-dependent components are not verified' : 'Host platform: ' + platform);
  if (!configKnown) add('config', 'block', 'Unable to parse local configuration; effective settings unknown');
  return { schema: 't3mp3st.deployment-preflight/v1', passed: !checks.some(c => c.status === 'block'), checks, limitations: ['Configuration only; no runtime or network verification', 'No authentication or sandbox guarantee', 'No credentials included in output'] };
}

export function supportsNode(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) return false;
  return Number(match[1]) > 22 || (Number(match[1]) === 22 && Number(match[2]) >= 19);
}

// Match upstream's first-existing-file and first-nonempty-value semantics.
// Only deployment settings are retained; provider credentials are never collected.
export function readDeploymentEnv({ env = process.env, home = homedir(), read = readFileSync } = {}) {
  const allowed = new Set(['T3MP3ST_HOST', 'T3MP3ST_PORT', 'T3MP3ST_GATE_BUILTINS', 'DOCKER']);
  const selected = Object.fromEntries([...allowed].filter(key => env[key] !== undefined).map(key => [key, env[key]]));
  const dir = env.T3MP3ST_CONFIG_DIR;
  if (dir && !isAbsolute(dir)) return { env: selected, configKnown: false };
  const paths = dir ? [resolve(dir, '.env')] : [resolve(home, '.t3mp3st', '.env'), resolve(home, '.env')];
  for (const path of paths) {
    let content;
    try { content = read(path, 'utf8'); }
    catch (error) {
      if (error?.code === 'ENOENT') continue;
      return { env: selected, configKnown: false };
    }
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const [key, ...parts] = trimmed.split('=');
      const value = parts.join('=').replace(/^["']|["']$/g, '');
      if (allowed.has(key) && value && selected[key] === undefined) selected[key] = value;
    }
    break;
  }
  return { env: selected, configKnown: true };
}

function run() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const settings = readDeploymentEnv();
  const result = evaluate({ ...settings, dependencies: existsSync(resolve(root, 'node_modules')) });
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    console.log('T3MP3ST deployment preflight: ' + (result.passed ? 'NO CONFIGURATION BLOCKERS' : 'BLOCKED'));
    for (const c of result.checks) console.log(c.status.toUpperCase() + ' ' + c.id + ': ' + c.detail);
    for (const note of result.limitations) console.log('NOTE: ' + note);
  }
  process.exitCode = result.passed ? 0 : 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
