import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';

const projectUrl = new URL('../', import.meta.url);
const cwd = fileURLToPath(projectUrl);
const packagePath = 'package.json';
const lockPath = 'package-lock.json';
const metadataPath = 'public/app-metadata.json';

function _readJson(path:string):unknown {
  return JSON.parse(readFileSync(new URL(path, projectUrl), 'utf8'));
}

function _writeJson(path:string, value:object):void {
  writeFileSync(new URL(path, projectUrl), JSON.stringify(value, null, 2) + '\n');
}

function _main():void {
  if (process.argv.length !== 2) throw new Error('release accepts no command-line arguments.');
  const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd, encoding:'utf8' });
  if (status) throw new Error(`The Git worktree must be clean before releasing:\n${status.trimEnd()}`);
  execFileSync('npm', ['run', 'check:baseline'], { cwd, stdio:'inherit' });
  
  const packageDefinition = _readJson(packagePath) as { version?:unknown };
  const currentVersion = packageDefinition.version;
  if (typeof currentVersion !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(currentVersion)) {
    throw new Error('Expected a major.minor.patch version in package.json.');
  }
  const [major, minor, patch] = currentVersion.split('.');
  const nextPatch = Number(patch) + 1;
  if (!Number.isSafeInteger(nextPatch)) throw new Error('The patch version is too large to increment.');
  const version = `${major}.${minor}.${nextPatch}`;

  const lock = _readJson(lockPath) as { version:string; packages:Record<string, { version:string }> };
  const metadata = _readJson(metadataPath) as { version:string };
  lock.packages[''].version = version;
  lock.version = version;
  metadata.version = version;
  packageDefinition.version = version;
  _writeJson(packagePath, packageDefinition);
  _writeJson(lockPath, lock);
  _writeJson(metadataPath, metadata);

  execFileSync('git', ['commit', '--only', '-m', `/// Releasing v${version}`, '--', packagePath, lockPath, metadataPath],
    { cwd, stdio:'inherit' });
  try {
    execFileSync('git', ['push'], { cwd, stdio:'inherit' });
  } catch {
    throw new Error(`Release v${version} was committed locally. Resolve the push error and run git push without bumping again.`);
  }
}

try {
  _main();
} catch (error) {
  const message = `Release failed: ${error instanceof Error ? error.message : String(error)}`;
  console.error(styleText('red', message, { stream:process.stderr }));
  process.exitCode = 1;
}