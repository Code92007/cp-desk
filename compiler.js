'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const exec = promisify(execFile);
const windows = process.platform === 'win32';
function locate(name) {
  if (!name) return;
  const names = windows && !name.toLowerCase().endsWith('.exe') ? [name + '.exe'] : [name];
  const dirs = path.isAbsolute(name)
    ? ['']
    : (process.env.PATH || '').split(path.delimiter).filter((x) => path.isAbsolute(x));
  for (const dir of dirs)
    for (const n of names) {
      const file = path.resolve(dir, n);
      try {
        fs.accessSync(file, fs.constants.X_OK);
        if (fs.statSync(file).isFile()) return file;
      } catch {}
    }
}
function candidates(cph) {
  const apps = [];
  if (cph && cph !== 'g++') apps.push(cph);
  if (process.platform === 'darwin') {
    for (const dir of ['/opt/homebrew/bin', '/usr/local/bin']) {
      try {
        apps.push(
          ...fs
            .readdirSync(dir)
            .filter((x) => /^g\+\+-\d+$/.test(x))
            .sort((a, b) => Number(b.slice(4)) - Number(a.slice(4)))
            .map((x) => path.join(dir, x))
        );
      } catch {}
    }
  }
  apps.push('g++');
  return apps;
}
let cached = '';
async function compiler(custom, cph) {
  if (custom) {
    const exe = locate(custom.trim());
    if (!exe) throw Error('找不到配置的编译器，请检查 cpdesk.compilerPath。这里仅填写程序路径。');
    return exe;
  }
  const key = cph || '';
  if (cached.key === key && locate(cached.path)) return cached.path;
  for (const name of candidates(cph)) {
    const file = locate(name);
    if (!file) continue;
    try {
      const { stdout } = await exec(file, ['--version'], { timeout: 4000, windowsHide: true });
      if (/clang/i.test(stdout)) continue;
      cached = { key, path: file };
      return file;
    } catch {}
  }
  throw Error(
    '没有找到 GNU g++。请安装 GCC 并设置 cpdesk.compilerPath。Mac 可用 brew install gcc。'
  );
}
module.exports = { compiler, locate };
