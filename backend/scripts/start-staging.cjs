// Keep database credentials isolated; reuse only the local AI configuration.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const dotenv = require('dotenv');

const root = path.resolve(__dirname, '..');
const stagingPath = path.join(root, '.env.staging');
const staging = dotenv.parse(fs.readFileSync(stagingPath));
const localPath = path.join(root, '.env');
const local = fs.existsSync(localPath) ? dotenv.parse(fs.readFileSync(localPath)) : {};
for (const key of ['OPENAI_API_KEY', 'OPENAI_MODEL']) {
  if (!staging[key] && local[key]) staging[key] = local[key];
}
for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY']) {
  if (!staging[key]) throw new Error(`Missing staging configuration: ${key}`);
}
const child = spawn(process.execPath, [
  require.resolve('ts-node-dev/lib/bin.js'), '--respawn', '--transpile-only', 'src/index.ts',
], {
  cwd: root,
  env: { ...process.env, ...staging, DOTENV_CONFIG_PATH: stagingPath },
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 1));
