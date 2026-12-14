'use strict';
const parse5 = require('parse5');
const md = require('./node_modules/markdown-it/dist/markdown-it.min.js')({
  html: false,
  linkify: false,
});
const katex = require('./node_modules/katex/dist/katex.min.js');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
function math(tex, displayMode = false) {
  const clean = tex.trim().replace(/\\hspace\{\d+pt\}/g, '');
  if (!clean) return '';
  try {
    return katex.renderToString(clean, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      maxSize: 10,
      maxExpand: 500,
      output: 'html',
    });
  } catch {
    return esc(clean);
  }
}
function spec(s) {
  s = String(s).trim();
  let m;
  if (
    (m = s.match(/^(?:nc|牛客|nowcoder)\s*(\d{1,9})$/i)) ||
    (m = s.match(/^https?:\/\/(?:ac|www)\.nowcoder\.com\/acm\/problem\/(\d{1,9})\/?(?:[?#].*)?$/i))
  ) {
    const c = m[1],
      url = 'https://ac.nowcoder.com/acm/problem/' + c;
    return {
      site: '牛客',
      key: 'NC' + c,
      c,
      url,
      folder: 'nowcoder/practice',
      file: c + '.cpp',
      submit: url,
    };
  }
  if (
    (m = s.match(/^cf\s*(\d{1,7})[\s_-]*([a-z]\d?)$/i)) ||
    (m = s.match(
      /^https?:\/\/(?:www\.)?codeforces\.com\/(?:problemset\/problem\/|contest\/)(\d{1,7})\/(?:problem\/)?([a-z]\d?)\/?(?:[?#].*)?$/i
    ))
  ) {
    const c = m[1],
      i = m[2].toUpperCase(),
      key = 'CF' + c + i;
    return {
      site: 'Codeforces',
      key,
      c,
      i,
      url: 'https://codeforces.com/contest/' + c + '/problem/' + i,
      folder: 'codeforces/contest' + c,
      file: i.toLowerCase() + '.cpp',
      archive: 'https://www.luogu.com.cn/problem/' + key,
      submit: 'https://codeforces.com/contest/' + c + '/submit/' + i,
    };
  }
  if (
    (m = s.match(/^https?:\/\/atcoder\.jp\/contests\/([\w-]+)\/tasks\/([\w-]+)\/?(?:[?#].*)?$/i)) ||
    (m = s.match(/^(?:at\s*[_-]?)?((?:abc|arc|agc|ahc)\d{3})[\s_-]*([a-z]\d?)$/i))
  ) {
    const c = m[1].toLowerCase(),
      suffix = m[2].toLowerCase(),
      t = suffix.length <= 2 ? c + '_' + suffix : suffix;
    const i = t.startsWith(c + '_') ? t.slice(c.length + 1) : t;
    if (!/^[a-z0-9][\w-]{0,89}$/.test(c) || !/^[a-z0-9][\w-]{0,89}$/.test(i))
      throw Error('请检查题目链接');
    const base = 'https://atcoder.jp/contests/' + c;
    return {
      site: 'AtCoder',
      key: t,
      c,
      i,
      url: base + '/tasks/' + t,
      folder: 'atcoder/' + c,
      file: i + '.cpp',
      archive: 'https://www.luogu.com.cn/problem/AT_' + t,
      submit: base + '/submit?taskScreenName=' + t,
    };
  }
  if (
    (m = s.match(/^(?:nc|牛客|nowcoder)\s*(\d{1,9})[\s_-]*([a-z]\d?)$/i)) ||
    (m = s.match(
      /^https?:\/\/(?:ac|www)\.nowcoder\.com\/acm\/contest\/(\d{1,9})\/([a-z]\d?)\/?(?:[?#].*)?$/i
    ))
  ) {
    const c = m[1],
      i = m[2].toUpperCase(),
      url = 'https://ac.nowcoder.com/acm/contest/' + c + '/' + i;
    return {
      site: '牛客',
      key: 'NC' + c + i,
      c,
      i,
      url,
      folder: 'nowcoder/' + c,
      file: i.toLowerCase() + '.cpp',
      submit: url,
    };
  }
  throw Error('请粘贴单题链接，或输入 CF4A、abc300_a、NC106509A');
}
const attr = (n, key) => n?.attrs?.find((a) => a.name === key)?.value || '';
const cls = (n, c) => attr(n, 'class').split(/\s+/).includes(c);
const kids = (n) => n?.childNodes || [];
function all(n, test) {
  const r = [],
    q = [n];
  while (q.length) {
    let el = q.pop();
    if (!el) continue;
    if (test(el)) r.push(el);
    for (let i = kids(el).length - 1; i >= 0; i--) q.push(el.childNodes[i]);
  }
  return r;
}
const one = (n, test) => all(n, test)[0];
const byClass = (n, s) => one(n, (x) => cls(x, s));
const tag = (n, t) => one(n, (x) => x.tagName === t);
function raw(n) {
  if (!n) return '';
  if (n.nodeName === '#text') return n.value;
  if (n.tagName === 'br') return '\n';
  return kids(n).map(raw).join('');
}
const clean = (s) =>
  String(s ?? '')
    .replace(/\r/g, '')
    .replace(/\n+$/, '');
function pre(n) {
  const divs = kids(n).filter((x) => x.tagName === 'div');
  return clean(divs.length ? divs.map((x) => clean(raw(x))).join('\n') : raw(n));
}
function markedText(s) {
  return s
    .split(/(\${3}[^$]+\${3}|\${2}[^$]+\${2}|\\\([\s\S]*?\\\))/g)
    .map((a, i) => {
      if (!(i % 2)) return esc(a);
      const len = a.startsWith('$$$') ? 3 : 2;
      return math(a.slice(len, -len), a.startsWith('$$') && len === 2);
    })
    .join('');
}
function safeImage(src, alt, url) {
  try {
    const u = new URL(src, url);
    if (
      u.protocol === 'https:' &&
      /(^|\.)(atcoder\.jp|atcoder\.jp\.imgix\.net|codeforces\.(org|com)|nowcoder\.(com|net)|uploadfiles\.nowcoder\.com|luogu\.com\.cn|s3\.amazonaws\.com)$/.test(
        u.hostname
      )
    )
      return '<img loading="lazy" src="' + esc(u.href) + '" alt="' + esc(alt) + '">';
  } catch {}
  return '<i>' + esc(alt || '插图请看原题') + '</i>';
}
function render(n, url) {
  if (!n) return '';
  const t = n.tagName;
  if (n.nodeName === '#text') return markedText(n.value);
  if (
    [
      'script',
      'style',
      'iframe',
      'form',
      'textarea',
      'button',
      'svg',
      'object',
      'noscript',
    ].includes(t) ||
    cls(n, 'sample-test') ||
    cls(n, 'header') ||
    cls(n, 'question-oi') ||
    cls(n, 'input-output-copier')
  )
    return '';
  if (t === 'var') return math(raw(n));
  if (t === 'img')
    return attr(n, 'src').includes('/equation?')
      ? math(attr(n, 'alt'))
      : safeImage(attr(n, 'src'), attr(n, 'alt'), url);
  if (t === 'br' || t === 'hr') return '<' + t + '>';
  if (t === 'pre' && kids(n).some((x) => x.tagName === 'div'))
    return '<pre>' + esc(pre(n)) + '</pre>';
  const inner = kids(n)
    .map((c) => render(c, url))
    .join('');
  if (cls(n, 'section-title')) return '<h3>' + inner + '</h3>';
  return /^(p|ul|li|ol|strong|b|em|i|u|blockquote|sub|sup|div|pre|code|h[1-6]|table|tr|th|td|thead|tbody|section|s|del|center)$/.test(
    t
  )
    ? '<' + t + '>' + inner + '</' + t + '>'
    : inner;
}
function markdown(str, url) {
  const formula = [];
  const protectedText = String(str)
    .replace(/^\[problemUrl\]:.*$/gm, '')
    .replace(
      /\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$/g,
      (_, d, s) => 'CPFORMULA' + (formula.push(math(d || s || '', d !== undefined)) - 1) + 'END'
    );
  md.renderer.rules.image = (tokens, i) =>
    safeImage(tokens[i].attrGet('src'), tokens[i].content, url);
  md.renderer.rules.link_open = md.renderer.rules.link_close = () => '';
  return md.render(protectedText).replace(/CPFORMULA(\d+)END/g, (v, i) => formula[i] || v);
}
function archive(html, p) {
  const text = raw(one(parse5.parse(html), (x) => attr(x, 'id') === 'lentille-context'));
  if (!text) throw Error('洛谷暂时没有可读取的公开题目');
  const data = JSON.parse(text).data,
    b = data.problem;
  if (
    !Array.isArray(b?.samples) ||
    b.samples.some((t) => !Array.isArray(t) || t.length < 2 || t.some((v) => typeof v !== 'string'))
  )
    throw Error('题库样例格式无效');
  if (b.pid.toLowerCase() !== p.archive.split('/').pop().toLowerCase()) throw Error('题号不符');
  const lang = data.translations || {};
  const cn = lang['zh-CN'] || (b.contenu?.locale === 'zh-CN' ? b.contenu : null);
  const en = lang.en || b.content || lang.ja;
  const section = (c) =>
    c
      ? ['background', 'description', 'formatI', 'formatO', 'hint']
          .map((k, i) =>
            c[k]
              ? '<h3>' +
                ['背景', '题目描述', '输入格式', '输出格式', '说明'][i] +
                '</h3>' +
                markdown(c[k], p.archive)
              : ''
          )
          .join('')
      : '';
  return {
    name: b.name,
    body: section(en),
    cn: section(cn),
    source: '洛谷公开题库',
    samples: (b.samples || []).map(([a, b]) => ({ input: clean(a), output: clean(b) })),
    time: +b.limits?.time?.[0] || 3000,
  };
}
function official(html, p) {
  const dom = parse5.parse(html);
  let name = raw(tag(dom, 'title')).trim(),
    body = '',
    inputs = [],
    outputs = [],
    time = 3000;
  if (p.site === 'AtCoder') {
    const task = one(dom, (x) => attr(x, 'id') === 'task-statement');
    const group = byClass(task, 'lang-en') || byClass(task, 'lang-ja') || task;
    if (!group) throw Error('题目尚未公开或需要登录');
    time = Number(html.match(/Time Limit:\s*([.\d]+)\s*sec/i)?.[1]) * 1000 || 3000;
    let next = null;
    for (const n of all(group, (x) => ['h3', 'pre'].includes(x.tagName))) {
      if (n.tagName === 'h3') {
        const h = raw(n).trim();
        next = /^(Sample Input|入力例)/i.test(h)
          ? inputs
          : /^(Sample Output|出力例)/i.test(h)
            ? outputs
            : null;
        if (next === inputs) n.childNodes = [];
        if (next === outputs)
          n.childNodes = [{ nodeName: '#text', value: '样例 ' + (outputs.length + 1) + ' 说明' }];
      } else if (next) {
        next.push(pre(n));
        n.childNodes = [];
        next = null;
      }
    }
    body = render(group, p.url)
      .replace(/<(h3|pre)><\/\1>/g, '')
      .replace(/<hr>/g, '')
      .replace(/<h3>样例 \d+ 说明<\/h3>\s*(?=<\/section>)/g, '');
  } else if (p.site === '牛客') {
    const task = byClass(dom, 'subject-describe');
    if (!task) throw Error('牛客未返回题面，请检查是否需要报名或登录');
    time =
      Number(raw(byClass(dom, 'subject-item-wrap')).match(/([.\d]+)\s*秒/)?.[1]) * 1000 || 3000;
    for (const block of all(task, (x) => cls(x, 'question-oi'))) {
      const boxes = all(block, (x) => x.tagName === 'textarea');
      const pres = all(block, (x) => x.tagName === 'pre');
      const a = boxes.find((x) => /^input/i.test(attr(x, 'data-clipboard-text-id'))) || pres[0];
      const b = boxes.find((x) => /^output/i.test(attr(x, 'data-clipboard-text-id'))) || pres[1];
      if (a && b) {
        inputs.push(pre(a));
        outputs.push(pre(b));
      }
      if (pres[2]) body += '<h3>样例 ' + inputs.length + ' 说明</h3>' + render(pres[2], p.url);
    }
    body = render(task, p.url) + body;
  } else {
    const task = byClass(dom, 'problem-statement');
    if (!task) throw Error('Codeforces 页面需要验证');
    time =
      Number(raw(byClass(task, 'time-limit')).match(/([.\d]+)\s*seconds?/i)?.[1]) * 1000 || 3000;
    name = raw(byClass(task, 'title')).trim() || name;
    for (const sample of all(task, (x) => cls(x, 'sample-test'))) {
      for (const kind of ['input', 'output'])
        for (const n of all(sample, (x) => cls(x, kind))) {
          const box = tag(n, 'pre');
          if (box) (kind === 'input' ? inputs : outputs).push(pre(box));
        }
    }
    body = render(task, p.url);
  }
  if (!inputs.length || inputs.length !== outputs.length)
    throw Error('未解析到配对的输入和输出，交互题请看官网');
  return {
    name,
    body,
    time,
    source: p.site + ' 官网',
    samples: inputs.map((input, i) => ({ input, output: outputs[i] })),
  };
}
async function get(url) {
  const { stdout } = await promisify(execFile)(
    process.platform === 'win32' ? 'curl.exe' : 'curl',
    [
      '-q',
      '-fsSL',
      '--proto',
      '=https',
      '--proto-redir',
      '=https',
      '--max-redirs',
      '3',
      '--max-time',
      '14',
      '--max-filesize',
      '5242880',
      url,
    ],
    { maxBuffer: 6 * 1024 * 1024, timeout: 16000 }
  );
  return stdout;
}
async function load(p, useArchive = true) {
  let data;
  try {
    data = official(await get(p.url + (p.site === 'AtCoder' ? '?lang=en' : '')), p);
  } catch (e) {
    if (!p.archive || !useArchive) throw e;
    try {
      data = archive(await get(p.archive), p);
    } catch {
      throw Error('官网未返回可用的样例，洛谷题库也未找到可用副本。' + e.message.slice(0, 110));
    }
  }
  if (
    !data.samples.length ||
    data.samples.length > 100 ||
    data.samples.some((t) => !t || typeof t.input !== 'string' || typeof t.output !== 'string')
  )
    throw Error('没有可用的公开样例');
  return data;
}
module.exports = { spec, official, archive, load, get, esc };
