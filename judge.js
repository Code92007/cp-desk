'use strict';
const fs = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path');
const { spawn } = require('node:child_process');
function execute(exe, args, cwd, input, ms, signal) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const child = spawn(exe, args, {
      cwd,
      detached: process.platform !== 'win32',
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = [],
      err = [],
      size = 0,
      reason = '';
    function stop(r) {
      if (reason) return;
      reason = r;
      if (child.pid) {
        try {
          if (process.platform === 'win32') child.kill('SIGKILL');
          else process.kill(-child.pid, 'SIGKILL');
        } catch {
          child.kill('SIGKILL');
        }
      }
    }
    const abort = () => stop('已取消');
    const timer = setTimeout(() => stop('TLE'), ms);
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    child.on('error', reject);
    for (const [stream, arr] of [
      [child.stdout, out],
      [child.stderr, err],
    ])
      stream.on('data', (b) => {
        size += b.length;
        if (size > 1024 * 1024) stop('OLE');
        else arr.push(b);
      });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    child.on('close', (code, sig) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      resolve({
        code,
        status: reason || (sig || code !== 0 ? 'RE' : ''),
        out: Buffer.concat(out).toString(),
        err: Buffer.concat(err).toString() || sig || '',
        ms: Math.round(performance.now() - start),
      });
    });
  });
}
function diff(a, b) {
  const norm = (x) =>
    String(x)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((t) => t.trimEnd())
      .join('\n')
      .trimEnd()
      .split('\n');
  const x = norm(a),
    y = norm(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    let j = 0;
    while (j < (x[i]?.length || 0) && x[i]?.[j] === y[i]?.[j]) j++;
    return { row: i + 1, col: j + 1 };
  }
  return null;
}
async function judge(file, samples, compiler, timeout, signal, progress = () => {}) {
  if (!samples.length) throw Error('没有可运行的样例');
  if (signal.aborted) return { ce: '已取消' };
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cpdesk-'));
  const bin = path.join(dir, process.platform === 'win32' ? 'solution.exe' : 'solution');
  try {
    progress('正在编译 · GNU C++20');
    const c = await execute(
      compiler,
      ['-std=gnu++20', '-O2', '-fmax-errors=5', file, '-o', bin],
      dir,
      '',
      45000,
      signal
    );
    if (signal.aborted) return { ce: '已取消' };
    if (c.status) return { ce: (c.status === 'RE' ? '编译失败' : c.status) + '\n' + c.err };
    const results = [];
    for (const t of samples) {
      if (signal.aborted) return { ce: '已取消' };
      progress('运行样例 ' + (results.length + 1) + ' / ' + samples.length);
      const r = await execute(
        bin,
        [],
        dir,
        t.input + (t.input && !t.input.endsWith('\n') ? '\n' : ''),
        timeout,
        signal
      );
      if (signal.aborted) return { ce: '已取消' };
      r.delta = diff(t.output, r.out);
      r.status = r.status || (r.delta ? 'WA' : 'AC');
      results.push(r);
    }
    return { results };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
module.exports = { judge, diff };
