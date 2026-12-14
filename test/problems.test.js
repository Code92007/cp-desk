'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spec, official, archive } = require('../problems');
const ui = require('../panel');

for (const [id, url] of [
  ['CF4A', 'https://codeforces.com/problemset/problem/4/A'],
  ['CF1931D2', 'https://codeforces.com/contest/1931/problem/D2?locale=en'],
  ['abc300_a', 'https://atcoder.jp/contests/abc300/tasks/abc300_a?lang=en'],
  ['NC106509A', 'https://ac.nowcoder.com/acm/contest/106509/A'],
  ['NC16649', 'https://ac.nowcoder.com/acm/problem/16649'],
]) {
  test(id + ' and its full link select the same file', () => assert.deepEqual(spec(id), spec(url)));
}
test('Only supported single-problem URLs are accepted', () => {
  for (const x of [
    'https://attacker.test/CF4A',
    'https://codeforces.com/contest/4',
    'cf4a/..',
    'https://atcoder.jp/contests/../tasks/abc',
    'NC12345;ls',
  ])
    assert.throws(() => spec(x));
});
test('CF multiline input, formula and HTML escaping', () => {
  const html =
    '<div class="problem-statement"><div class="header"><div class="title">A</div></div><script>danger</script><p>$$$x_1$$$</p><div class="sample-test"><div class="input"><pre><div>2</div><div>7  4</div></pre></div><div class="output"><pre>11<br></pre></div></div></div>';
  const d = official(html, spec('cf1a'));
  assert.deepEqual(d.samples, [{ input: '2\n7  4', output: '11' }]);
  assert.match(d.body, /katex/);
  assert.doesNotMatch(d.body, /danger/);
});
test('AtCoder keeps one language and skips the format example', () => {
  const html =
    '<div id="task-statement"><span class="lang-ja">ja</span><span class="lang-en"><h3>Input</h3><pre>N</pre><h3>Sample Input 1</h3><pre>5</pre><h3>Sample Output 1</h3><pre>10</pre></span></div>';
  const d = official(html, spec('abc300_a'));
  assert.deepEqual(d.samples, [{ input: '5', output: '10' }]);
  assert.doesNotMatch(d.body, /ja/);
});
test('Nowcoder uses the paired text areas instead of explanation blocks', () => {
  const html =
    '<div class="subject-describe"><div class="question-oi"><textarea data-clipboard-text-id="input1">3\n9</textarea><textarea data-clipboard-text-id="output1">12</textarea><pre>Test</pre></div></div>';
  assert.deepEqual(official(html, spec('NC12A')).samples, [{ input: '3\n9', output: '12' }]);
});
test('Archive rejects mismatched problems and incomplete pairs', () => {
  function fixture(pid, samples) {
    return (
      '<script id="lentille-context">' +
      JSON.stringify({
        data: {
          problem: {
            pid,
            samples,
            content: { description: 'sample' },
            contenu: { description: '中文', locale: 'zh-CN' },
          },
        },
      }) +
      '</script>'
    );
  }
  const p = spec('CF4A');
  const a = archive(fixture('CF4A', [['1', '2']]), p);
  assert.match(a.cn, /中文/);
  assert.match(a.body, /sample/);
  assert.throws(() => archive(fixture('CF5B', [['1', '2']]), p));
  assert.throws(() => archive(fixture('CF4A', [['1']]), p));
  assert.throws(() => official('<title>Login</title>', p));
});
test('Webview escapes titles and program output', () => {
  const evil = '<script>boom()</script>';
  const h = ui.html(
    { cspSource: 'https://example.invalid' },
    'safe.css',
    null,
    { name: evil, time: 1000, source: 'test', samples: [{ input: evil, output: evil }] },
    'main.cpp'
  );
  assert(!h.includes(evil));
  assert.match(h, /default-src 'none'/);
  const r = ui.report(
    { results: [{ status: 'WA', out: evil, err: evil, delta: { row: 1, col: 3 } }] },
    [{ input: evil, output: '42' }]
  );
  assert(!r.includes(evil));
  assert.match(r, /第 3 列/);
});
