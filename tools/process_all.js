const fs = require('fs');
const cp = require('child_process');
const path = require('path');

const targetDir = process.argv[2];
if (!targetDir) {
  console.error('Usage: node tools/process_all.js <source-images-directory>');
  process.exit(1);
}

const resolvedDir = path.resolve(targetDir);
const projectRoot = path.resolve(__dirname, '..');
const files = fs.readdirSync(resolvedDir).filter((f) => f.endsWith('.png') && f.includes('_silhouette_'));

for (const file of files) {
  console.log('Processing', file);
  const fullPath = path.join(resolvedDir, file);
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  cp.execFileSync(npmCmd, ['run', 'generate-shape', '--', fullPath], {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}
