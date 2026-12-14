'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path'),
  os = require('node:os'),
  fs = require('node:fs/promises');
const { compiler } = require('../compiler'),
  { judge, diff } = require('../judge');

test('Whitespace, Windows line endings and missing lines', () => {
  assert.equal(diff('3 4\r\n5 \r\n', '3 4\n5\n\n'), null);
  assert.deepEqual(diff('abc\n2', 'abc\n3'), { row: 2, col: 1 });
  assert.deepEqual(diff('abc', 'ab'), { row: 1, col: 3 });
  assert.deepEqual(diff('abc', 'abc\nd'), { row: 2, col: 1 });
  assert.deepEqual(diff('a b', 'a  b'), { row: 1, col: 3 });
});
test('Bad explicit compiler paths give a useful error', async () => {
  await assert.rejects(compiler('/no/such/cpdesk/compiler'), /compilerPath/);
});
test('Cancelled jobs stop before compilation', async () => {
  const ctrl = new AbortController();
  ctrl.abort();
  const result = await judge('test.cpp', [{}], 'nonexistent', 500, ctrl.signal);
  assert.match(result.ce, /取消/);
});
test('Real GNU C++20 compile, run, runtime failure and wrong output', async (t) => {
  const cxx = await compiler(process.env.CP_DESK_CXX);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'CP Desk '));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'sample solution.cpp');
  await fs.writeFile(
    file,
    '#include<bits/stdc++.h>\nint main(){int x;std::cin>>x;if(x<0)return 1;if(x==0)while(true){};if(x==100)while(true)std::cout<<"test";std::cout<<2*x;}'
  );
  const samples = ['5', '7', '-1', '100', '0'].map((input) => ({ input, output: '10' }));
  const r = await judge(file, samples, cxx, 2500, new AbortController().signal);
  assert.deepEqual(
    r.results?.map((x) => x.status),
    ['AC', 'WA', 'RE', 'OLE', 'TLE'],
    r.ce
  );
  assert.deepEqual(r.results[1].delta, { row: 1, col: 2 });
  await fs.writeFile(file, 'int main( {');
  assert.match(
    (await judge(file, samples, cxx, 1000, new AbortController().signal)).ce,
    /编译失败/
  );
});
