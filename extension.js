'use strict';
const v = require('vscode'),
  f = require('node:fs/promises'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  crypto = require('node:crypto');
const problems = require('./problems'),
  ui = require('./panel'),
  { judge } = require('./judge');
const { compiler, locate } = require('./compiler');
const { window: win, workspace: ws } = v;
const panes = new Map(),
  running = new Map();
let ctx;
const cfg = (k) => ws.getConfiguration('cpdesk').get(k);
const getCompiler = () =>
  compiler(cfg('compilerPath'), ws.getConfiguration('cph').get('language.cpp.Command'));
const hasCPH = () => !!v.extensions.getExtension('divyanshuagrawal.competitive-programming-helper');
const hash = (s, alg = 'sha256') => crypto.createHash(alg).update(s).digest('hex');
const cacheKey = (file) => path.join(ctx.globalStorageUri.fsPath, hash(file) + '.json');
const cphFile = (file) =>
  path.join(
    ws.getConfiguration('cph').get('general.saveLocation') || path.join(path.dirname(file), '.cph'),
    '.' + path.basename(file) + '_' + hash(file, 'md5') + '.prob'
  );
const template =
  '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    \n    return 0;\n}\n';
const guard =
  (fn) =>
  async (...args) => {
    try {
      return await fn(...args);
    } catch (e) {
      win.showErrorMessage('CP Desk · ' + e.message);
    }
  };
function active() {
  const doc = win.activeTextEditor?.document;
  if (doc?.uri.scheme === 'file' && doc.languageId === 'cpp') return doc.fileName;
  const focused = [...panes].find(([, x]) => x.panel.active);
  if (focused) return focused[0];
  throw Error('请先打开本地 C++ 文件，或用「CP Desk · 打开竞赛题目」新建。');
}
async function document(file) {
  const doc = await ws.openTextDocument(v.Uri.file(file));
  if (doc.isDirty && !(await doc.save())) throw Error('未保存，已中止');
  return doc;
}
async function openWeb(url) {
  try {
    await v.commands.executeCommand('workbench.action.browser.open', { url, openToSide: true });
  } catch {
    await v.env.openExternal(v.Uri.parse(url));
  }
}
async function submit(file, p) {
  if (!p) throw Error('请先关联题目。');
  const doc = await document(file);
  await v.env.clipboard.writeText(doc.getText());
  await openWeb(p.submit);
  win.showInformationMessage(
    '已复制 ' + path.basename(file) + '，请核对 ' + p.key + ' 和语言，再粘贴提交。'
  );
}
async function cli(file, p) {
  if (file && p?.site !== 'AtCoder')
    throw Error('oj 终端提交仅用于 AtCoder。其他平台请点「复制并去提交」。');
  if (file) await document(file);
  if (process.platform === 'win32')
    throw Error('oj 终端入口仅适配 macOS 和 Linux，请用「复制并去提交」。');
  const exe = locate(path.join(os.homedir(), '.local/bin/oj')) || locate('oj');
  if (!exe) throw Error('未找到 oj。可以安装 online-judge-tools 或使用「复制并去提交」。');
  const q = (str) => {
    if (/[\x00-\x1f\x7f]/.test(str)) throw Error('文件路径含控制字符');
    return "'" + str.replaceAll("'", "'\\''") + "'";
  };
  const cmd =
    q(exe) + (file ? ' submit ' + q(p.url) + ' ' + q(file) : ' login https://atcoder.jp/');
  const term = win.createTerminal({
    name: 'AtCoder · 确认后按回车',
    shellPath: process.platform === 'darwin' ? '/bin/zsh' : '/bin/sh',
  });
  term.show();
  term.sendText(cmd, false);
}
async function cache(file, p, d) {
  await f.mkdir(ctx.globalStorageUri.fsPath, { recursive: true });
  const dest = cacheKey(file),
    temp = dest + '.' + crypto.randomUUID();
  await f.writeFile(temp, JSON.stringify({ url: p?.url, d }), { mode: 0o600 });
  await f.rename(temp, dest);
}
async function saveCph(file, p, d) {
  const dest = cphFile(file);
  if (!cfg('autoCPH') || !hasCPH()) return;
  const prob = {
    name: d.name,
    url: p.url,
    srcPath: file,
    group: p.site,
    interactive: false,
    local: false,
    timeLimit: d.time,
    memoryLimit: 1024,
    tests: d.samples.map((x, i) => ({ ...x, id: Date.now() + i })),
  };
  try {
    await f.mkdir(path.dirname(dest), { recursive: true });
    await f.writeFile(dest, JSON.stringify(prob, null, 2), { flag: 'wx' });
  } catch (err) {
    if (err.code === 'EEXIST') {
      let old;
      try {
        old = JSON.parse(await f.readFile(dest, 'utf8'));
      } catch {}
      if (old?.url !== p.url)
        win.showWarningMessage('保留了原有 CPH 自测数据。新题的样例请使用 CP Desk 的「跑样例」。');
    } else win.showWarningMessage('CPH 同步失败，CP Desk 可独立使用。' + err.message);
  }
}
async function read(file) {
  if (panes.get(file)?.d.body) return panes.get(file);
  try {
    const { url, d } = JSON.parse(await f.readFile(cacheKey(file), 'utf8'));
    return { p: url ? problems.spec(url) : null, d };
  } catch {}
  try {
    const c = JSON.parse(await f.readFile(cphFile(file), 'utf8'));
    if (c.tests?.length) {
      let p;
      try {
        p = problems.spec(c.url);
      } catch {}
      return {
        p,
        d: {
          name: c.name || path.basename(file),
          time: c.timeLimit || 3000,
          source: 'CPH 自测',
          samples: c.tests.map((t) => ({
            input: String(t.input ?? ''),
            output: String(t.output ?? ''),
          })),
        },
      };
    }
  } catch {}
  const base = file.slice(0, -path.extname(file).length);
  try {
    const [input, output] = await Promise.all(
      ['.in', '.out'].map((ext) => f.readFile(base + ext, 'utf8'))
    );
    return {
      p: null,
      d: {
        name: path.basename(file),
        time: 3000,
        source: '同名 .in / .out',
        samples: [{ input, output }],
      },
    };
  } catch {}
}
async function run(file, info) {
  if (running.has(file)) {
    running.get(file).abort();
    return;
  }
  const model = info?.d.body ? info : await read(file);
  if (!model && panes.has(file))
    throw Error('找不到对应的样例文件，请检查 .in 和 .out 或 CPH 样例。');
  if (
    panes.has(file) &&
    model &&
    JSON.stringify(panes.get(file).d.samples) !== JSON.stringify(model.d.samples)
  )
    panes.get(file).panel.dispose();
  if (!model) return importProblem(file);
  const { d } = model;
  await document(file);
  if (running.has(file)) return;
  const pane = show(file, model);
  const ctrl = new AbortController();
  running.set(file, ctrl);
  try {
    const cxx = await getCompiler();
    const timeout = Math.min(60000, Math.max(1000, +cfg('timeLimitMs') || +d.time || 3000));
    const result = await win.withProgress(
      {
        location: v.ProgressLocation.Notification,
        title: 'CP Desk · ' + path.basename(file),
        cancellable: true,
      },
      async (pr, tok) => {
        tok.onCancellationRequested(() => ctrl.abort());
        return judge(file, d.samples, cxx, timeout, ctrl.signal, (status) => {
          pr.report({ message: status });
          pane.send({ status, results: '' });
        });
      }
    );
    pane.send({ status: '', results: ui.report(result, d.samples) });
    return result;
  } catch (error) {
    pane.send({ status: '', results: ui.report({ ce: error.message }, []) });
    throw error;
  } finally {
    running.delete(file);
  }
}
function show(file, info) {
  if (panes.has(file)) {
    const prev = panes.get(file);
    prev.panel.reveal(prev.panel.viewColumn, true);
    return prev;
  }
  const { d, p } = info;
  const folder = v.Uri.joinPath(ctx.extensionUri, 'node_modules', 'katex', 'dist');
  const panel = win.createWebviewPanel(
    'cpdesk.statement',
    p?.key || path.basename(file),
    { viewColumn: v.ViewColumn.Beside, preserveFocus: true },
    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [folder] }
  );
  const w = panel.webview;
  let ready = false,
    pending = {};
  const send = (m) => {
    if (panes.get(file)?.panel !== panel) return;
    if (ready) w.postMessage(m);
    else Object.assign(pending, m);
  };
  const state = { panel, p, d, send };
  panes.set(file, state);
  panel.onDidDispose(() => {
    panes.delete(file);
    running.get(file)?.abort();
  });
  w.onDidReceiveMessage(
    guard(async (a) => {
      if (a === 'ready') {
        ready = true;
        send(pending);
        pending = {};
        return;
      }
      if (a === 'run') return run(file, state);
      if (a === 'open') return importProblem();
      if (a === 'attach') return importProblem(file);
      if (a === 'cph') {
        if (!hasCPH())
          return v.commands.executeCommand(
            'extension.open',
            'DivyanshuAgrawal.competitive-programming-helper'
          );
        await win.showTextDocument(await document(file), v.ViewColumn.One);
        return v.commands.executeCommand('cph.judgeView.focus');
      }
      if (a === 'submit') return submit(file, p);
      if (a === 'web' && p) return openWeb(p.url);
      if (a === 'archive' && p?.archive) return openWeb(p.archive);
      if (a === 'lang' && p?.archive) {
        send({ status: '正在查询洛谷中文题面…' });
        try {
          const archived = problems.archive(await problems.get(p.archive), p);
          if (!archived.cn) throw Error('暂无公开中文题面');
          d.cn = '<div class="meta">中文题面来自洛谷，样例沿用上方标注的来源。</div>' + archived.cn;
          if (d.body) await cache(file, p, d);
          send({ cn: d.cn });
        } finally {
          send({ status: '' });
        }
      }
      if (a === 'login') return cli();
      if (a === 'cli') return cli(file, p);
      if (/^copy\d+$/.test(a)) {
        await v.env.clipboard.writeText(d.samples[Number(a.slice(4))].input);
        win.setStatusBarMessage('已复制输入', 1500);
      }
    })
  );
  w.html = ui.html(
    w,
    w.asWebviewUri(v.Uri.joinPath(folder, 'katex.min.css')).toString(),
    p,
    d,
    path.basename(file),
    hasCPH()
  );
  return state;
}
async function importProblem(existing, value) {
  const s =
    value ||
    (await win.showInputBox({
      title: existing ? '关联到 ' + path.basename(existing) : 'CP Desk · 打开竞赛题目',
      placeHolder: 'CF4A  /  abc300_a  /  NC106509A  /  单题网址',
      prompt: 'CF 使用比赛网址中的数字 ID。已有源文件会保留。',
      ignoreFocusOut: true,
    }));
  if (!s) return;
  const p = problems.spec(s);
  let file = existing;
  if (!file) {
    const folders = ws.workspaceFolders || [];
    const root =
      folders.length === 1
        ? folders[0].uri
        : folders.length
          ? (await win.showWorkspaceFolderPick())?.uri
          : (
              await win.showOpenDialog({
                canSelectFolders: true,
                canSelectFiles: false,
                canSelectMany: false,
                openLabel: '选择刷题根目录',
              })
            )?.[0];
    if (!root || root.scheme !== 'file') return;
    file = path.join(root.fsPath, p.folder, p.file);
  }
  let d;
  try {
    d = await win.withProgress(
      { location: v.ProgressLocation.Notification, title: '正在读取 ' + p.key + ' 的题面和样例' },
      () => problems.load(p, cfg('archiveFallback'))
    );
  } catch (err) {
    const old = await read(file);
    if (old?.p?.url === p.url) {
      win.showWarningMessage('在线读取失败，已打开本地缓存。');
      d = old.d;
    } else {
      const act = await win.showWarningMessage(
        '无法导入 ' +
          p.key +
          '。' +
          err.message.slice(0, 210) +
          '。需要验证时可在浏览器配合 Competitive Companion 和 CPH 导入。',
        '在 VS Code 查看原题'
      );
      if (act) return openWeb(p.url);
      return;
    }
  }
  let created = false;
  if (!existing) {
    await f.mkdir(path.dirname(file), { recursive: true });
    try {
      await f.writeFile(file, template, { flag: 'wx' });
      created = true;
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }
  panes.get(file)?.panel.dispose();
  await cache(file, p, d);
  await saveCph(file, p, d);
  const recent = ctx.globalState.get('recent', []).filter((r) => r.file !== file);
  await ctx.globalState.update(
    'recent',
    [{ file, label: p.key, description: d.name }, ...recent].slice(0, 50)
  );
  const editor = await win.showTextDocument(v.Uri.file(file), {
    viewColumn: v.ViewColumn.One,
    preview: false,
  });
  if (created) editor.selection = new v.Selection(7, 4, 7, 4);
  show(file, { p, d });
  return file;
}
async function recent() {
  const a = ctx.globalState.get('recent', []).filter((r) => fs.existsSync(r.file));
  if (!a.length) return importProblem();
  const r = await win.showQuickPick(a, { placeHolder: '打开最近题目', matchOnDescription: true });
  if (r) {
    await win.showTextDocument(v.Uri.file(r.file), {
      viewColumn: v.ViewColumn.One,
      preview: false,
    });
    const info = await read(r.file);
    if (info) show(r.file, info);
  }
}
function activate(context) {
  ctx = context;
  const actions = {
    check: async () => {
      const exe = await getCompiler();
      win.showInformationMessage('CP Desk · GNU C++20 · ' + exe);
      return exe;
    },
    open: (s) => importProblem(null, typeof s === 'string' ? s : undefined),
    attach: () => importProblem(active()),
    recent,
    show: async () => {
      const file = active(),
        info = await read(file);
      if (info) show(file, info);
      else return importProblem(file);
    },
    run: () => run(active()),
    submit: async () => {
      const file = active();
      return submit(file, (await read(file))?.p);
    },
    cli: async () => {
      const file = active();
      return cli(file, (await read(file))?.p);
    },
    login: () => cli(),
  };
  for (const [k, fn] of Object.entries(actions))
    ctx.subscriptions.push(v.commands.registerCommand('cpdesk.' + k, guard(fn)));
  const bar = win.createStatusBarItem(v.StatusBarAlignment.Left, 110);
  bar.text = '$(book) 开题';
  bar.tooltip =
    'CP Desk · 粘贴题目网址或输入题号  ' + (process.platform === 'darwin' ? '⌘⌥O' : 'Ctrl+Alt+O');
  bar.command = 'cpdesk.open';
  bar.show();
  ctx.subscriptions.push(bar);
}
function deactivate() {
  for (const c of running.values()) c.abort();
}
module.exports = { activate, deactivate };
