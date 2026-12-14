'use strict';
const { esc } = require('./problems');
const { randomBytes } = require('node:crypto');
const button = (id, name, active = false) =>
  '<button data-act="' + id + '" class="' + (active ? 'primary' : '') + '">' + name + '</button>';
function html(w, css, p, d, file, hasCPH = false) {
  const nonce = randomBytes(16).toString('hex');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${w.cspSource} 'unsafe-inline'; font-src ${w.cspSource}; img-src https:; script-src 'nonce-${nonce}';">
<link rel="stylesheet" href="${css}">
<style>
body{font:var(--vscode-font-size)/1.72 var(--vscode-font-family);color:var(--vscode-editor-foreground);background:var(--vscode-editor-background);padding:0 18px 36px;max-width:850px;margin:auto;overflow-wrap:anywhere}
nav{position:sticky;top:0;z-index:8;display:flex;flex-wrap:wrap;gap:5px;padding:10px 0;background:var(--vscode-editor-background);border-bottom:1px solid var(--vscode-panel-border)}
button{color:var(--vscode-button-secondaryForeground);background:var(--vscode-button-secondaryBackground);font:inherit;line-height:1.5;padding:4px 9px;border:1px solid var(--vscode-contrastBorder,transparent);border-radius:4px;cursor:pointer}
button:hover{background:var(--vscode-button-secondaryHoverBackground)}button:focus{outline:1px solid var(--vscode-focusBorder)}button.primary{background:var(--vscode-button-background);color:var(--vscode-button-foreground)}button.primary:hover{background:var(--vscode-button-hoverBackground)}
h1{font-size:1.45em;font-weight:630;line-height:1.36;margin:8px 0}h2,h3{font-size:1.14em;font-weight:600;margin:19px 0 6px}h2{font-size:1.25em}p,ul,ol{margin:7px 0}ul,ol{padding-left:22px}
small,.meta{font-size:.92em;color:var(--vscode-descriptionForeground)}.top{color:var(--vscode-textLink-foreground);letter-spacing:.4px;font-weight:600;margin-top:17px}
pre,code{font:var(--vscode-editor-font-size)/1.54 var(--vscode-editor-font-family);background:var(--vscode-textCodeBlock-background)}pre{white-space:pre-wrap;padding:9px 12px;margin:5px 0 12px;border-radius:5px;overflow:auto;border:1px solid var(--vscode-panel-border)}
blockquote{border-left:3px solid var(--vscode-textBlockQuote-border);margin:8px 0;padding-left:14px}
.katex{font-size:1.12em}.katex-display{overflow:auto;padding:5px}img{max-width:100%;height:auto} table{border-collapse:collapse}td,th{padding:5px;border:1px solid var(--vscode-panel-border)}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bad{color:var(--vscode-errorForeground)}.ok{color:var(--vscode-testing-iconPassed,#64cb99)}details{border-top:1px solid var(--vscode-panel-border);padding:9px 0}summary{cursor:pointer;font-weight:600}mark{background:var(--vscode-diffEditor-removedTextBackground,#762c35);color:inherit;text-decoration:underline wavy var(--vscode-errorForeground)}
#results:empty{display:none}#results{padding:10px 0}#status{color:var(--vscode-textLink-foreground)}#test{scroll-margin-top:105px}.actions{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}
</style></head><body>
<nav>${button('run', '▶ 跑样例', true)}${button('tests', '样例 ' + d.samples.length)}${p?.archive ? button('lang', '中文 / 原文') : ''}${p ? button('submit', '复制并去提交') : ''}${button('open', '开新题')}</nav>
<div id="status" role="status"></div><div id="results"></div>
<div class="top">${esc(p?.site || '本地')}　/　${esc(p?.key || file)}</div><h1>${esc(d.name)}</h1>
<div class="meta">${esc(d.source)} · ${esc(d.time)} ms · ${esc(file)}</div>
<div class="actions">${p ? button('web', '官网原题') : ''}${p?.archive ? button('archive', '洛谷题库') : ''}${button('cph', hasCPH ? 'CPH 自测' : '了解 CPH')}${button('attach', '关联题目')}${p?.site === 'AtCoder' ? button('login', 'oj 登录') + button('cli', '终端提交') : ''}</div>
<main id="original">${d.body || '暂无缓存题面，可在官网查看。'}</main><main id="cn" hidden>${d.cn || ''}</main>
<section id="test"><h2>样例</h2>
${d.samples.map((s, i) => '<h3>#' + (i + 1) + '　' + button('copy' + i, '复制输入') + '</h3><div class="grid"><div>输入<pre>' + esc(s.input) + '</pre></div><div>期望输出<pre>' + esc(s.output) + '</pre></div></div>').join('')}
<small>忽略行尾空白及末尾空行。多解、浮点误差与交互题请按题意核对。</small></section>
<script nonce="${nonce}">
const api=acquireVsCodeApi(),el=id=>document.getElementById(id);
let cn=false;
function toggle(){cn=!cn;el('cn').hidden=!cn;el('original').hidden=cn;document.querySelector('[data-act=lang]').textContent=cn?'查看原文':'查看中文'}
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.act;if(!a)return;
 if(a==='tests')el('test').scrollIntoView();else if(a==='lang'&&el('cn').innerHTML)toggle();else api.postMessage(a);
});
window.addEventListener('message',({data:m})=>{
 if(m.status!==undefined){el('status').textContent=m.status;document.querySelector('[data-act=run]').textContent=/^(正在编译|运行样例)/.test(m.status)?'■ 停止':'▶ 跑样例';}
 if(m.cn){el('cn').innerHTML=m.cn;toggle()}
 if(m.results!==undefined){el('results').innerHTML=m.results;window.scrollTo(0,0)}
});
api.postMessage('ready');
</script></body></html>`;
}
function output(s, delta) {
  const lines = String(s).replace(/\r\n?/g, '\n').split('\n');
  return lines
    .map((l, i) =>
      delta && i === delta.row - 1 ? '<mark>' + esc(l || '（空行）') + '</mark>' : esc(l)
    )
    .join('\n');
}
function report(r, samples) {
  if (r.ce) return '<pre class="bad">' + esc(r.ce) + '</pre>';
  const n = r.results.filter((x) => x.status === 'AC').length;
  return (
    '<h2 class="' +
    (n === samples.length ? 'ok' : 'bad') +
    '">' +
    n +
    ' / ' +
    samples.length +
    ' 组样例通过</h2>' +
    r.results
      .map((x, i) => {
        const ok = x.status === 'AC',
          s = samples[i],
          delta = x.status === 'WA' && x.delta;
        return (
          '<details ' +
          (ok ? '' : 'open') +
          '><summary class="' +
          (ok ? 'ok' : 'bad') +
          '">#' +
          (i + 1) +
          '　' +
          esc(x.status) +
          '　' +
          x.ms +
          ' ms' +
          (delta ? ' · 首处差异在第 ' + delta.row + ' 行，第 ' + delta.col + ' 列' : '') +
          '</summary>输入<pre>' +
          esc(s.input) +
          '</pre><div class="grid"><div>期望输出<pre>' +
          output(s.output, delta) +
          '</pre></div><div>实际输出<pre>' +
          output(x.out, delta) +
          '</pre></div></div>' +
          (x.err ? '标准错误<pre>' + esc(x.err) + '</pre>' : '') +
          '</details>'
        );
      })
      .join('')
  );
}
module.exports = { html, report };
