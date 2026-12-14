# CP Desk · 竞赛助手

[![CI](https://github.com/Code92007/cp-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/Code92007/cp-desk/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Code92007/cp-desk)](https://github.com/Code92007/cp-desk/releases/latest)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

在 VS Code 里刷 Codeforces、AtCoder 和牛客。输入题号，左边写 C++，右边看题。点 **▶ 跑样例**，就能看到哪组没过、第一处差异在哪一行哪一列。

[**下载 VSIX**](https://github.com/Code92007/cp-desk/releases/latest) · [反馈问题](https://github.com/Code92007/cp-desk/issues) · [构建与测试](#开发)

## 第一次使用

1. 准备桌面版 VS Code 1.110+、GNU g++（支持 C++20）和 curl。macOS 可用 `brew install gcc`。VSIX 已包含题面解析和公式排版依赖。
2. 从 [Releases](https://github.com/Code92007/cp-desk/releases/latest) 下载 `.vsix`，打开 VS Code 扩展面板，点右上角 **… → Install from VSIX…**，选择刚下载的文件。
3. 打开你信任的本地刷题文件夹。在命令面板搜索 **CP Desk**，执行 **检查 C++ 编译环境**，确认找到的编译器。
4. 点状态栏 **开题**，输入 `CF4A`。在左边新建的 `main` 函数中，给 `return 0;` 前加上以下代码，再点右边的 **▶ 跑样例**。

```cpp
int w;
cin >> w;
cout << (w > 2 && w % 2 == 0 ? "YES" : "NO");
```

试着把 `YES` 改成 `Yes` 再跑一次。输入为 8 时，面板会显示 **WA · 第 1 行，第 2 列**，并排展示期望和实际输出。

## 导入已有题目

支持粘贴单题网址，也可以输入下表的简写。新文件默认放在所选工作区下。

| 平台 | 输入 | 源文件 |
|---|---|---|
| Codeforces | [CF4A](https://codeforces.com/contest/4/problem/A) | `codeforces/contest4/a.cpp` |
| AtCoder | [abc300_a](https://atcoder.jp/contests/abc300/tasks/abc300_a) | `atcoder/abc300/a.cpp` |
| 牛客比赛 | [NC106509A](https://ac.nowcoder.com/acm/contest/106509/A) | `nowcoder/106509/a.cpp` |
| 牛客题库 | [NC16649](https://ac.nowcoder.com/acm/problem/16649) | `nowcoder/practice/16649.cpp` |

- **已有代码**　打开源文件，执行「给当前 C++ 文件关联题目」。导入时保留已有源码。重开题面可用「最近打开的题目」。
- **本地样例**　没有关联题目或 CPH 数据时，打开 `a.cpp`，运行时自动读取同目录 `a.in` 和 `a.out`。
- **补充边界测试**　可选安装 [CPH](https://github.com/agrawal-d/cph)。首次导入会在 CPH 的样例目录写入 `.prob`，已有文件保留。CP Desk 运行自己的题面样例，在 CPH 增删的测试请在 CPH 里运行。
- **题号说明**　CF 用网址中的 contest ID，早期 AtCoder 题目请用完整链接。暂不支持整场导入和 Gym。

| 操作 | macOS | Linux / Windows |
|---|---|---|
| 开题 | ⌘⌥O | Ctrl+Alt+O |
| 显示当前题面 | ⌘⌥I | Ctrl+Alt+I |
| 运行全部样例，再按一次取消 | ⌘⌥R | Ctrl+Alt+R |

快捷键冲突时在命令面板搜索 `CP Desk`。macOS 已用桌面版 VS Code 验证，Linux 用 CI 测试核心逻辑。Windows 适配为实验性，建议使用 MinGW-w64 的 g++。

## 看题与提交

题面优先取自公开官网。Codeforces、AtCoder 访问失败时默认按题号查询洛谷公开题库，顶部会显示来源。点 **中文 / 原文** 可查询已有中文题面。中文覆盖取决于公开题库，题意以官网为准。新题、需要报名的比赛、网站验证或排版变更可能导致导入失败。

**复制并去提交** 会把对应源码放入剪贴板，打开官方提交页或牛客题目页。请自行登录、核对题号和语言、粘贴并提交。AtCoder 在 macOS、Linux 上可选安装 [online-judge-tools](https://github.com/online-judge-tools/oj)，再用 **oj 登录**、**终端提交** 预填命令，核对后按回车。遇到登录验证请用官网。请遵守比赛规则。

## 配置

| VS Code 设置 | 默认 | 用途 |
|---|---|---|
| `cpdesk.compilerPath` | 空 | 指定编译器程序，不含参数。留空时检查 CPH 配置、Homebrew 和 PATH。macOS 的系统 g++ 通常指向 Apple Clang |
| `cpdesk.timeLimitMs` | 0 | 按题面或本地默认值，每组限制在 1 到 60 秒内，可按毫秒覆盖 |
| `cpdesk.archiveFallback` | true | 允许在官网读取失败时自动查询洛谷。手动点中文或洛谷入口仍会联网 |
| `cpdesk.autoCPH` | true | 当 CPH 已安装时为新题写入样例文件 |

**判题范围**　运行前保存源文件，使用 `-std=gnu++20 -O2` 编译，在临时目录执行。每组标准输出和标准错误合计最多 1 MiB。比较时忽略行尾空白和末尾空行。多解、交互题、浮点误差与特殊判题需人工核对。本地通过只代表样例匹配。

**数据与权限**　只运行你信任的源码。程序以当前用户的权限执行，没有隔离沙箱。读取公开题目时会向相应站点请求题号及图片。缓存和最近打开记录存放在 VS Code 的扩展存储中。CPH 的 `.prob` 会记录本机文件路径，建议把 `.cph/` 加入个人题解仓库的 `.gitignore`。扩展不会自动上传源码或提取浏览器登录信息。

## 开发

使用 Node.js 22+、npm、GNU g++ 和 Python 3.9+。在 macOS 或 Linux 的仓库根目录运行以下命令。

```sh
npm ci --ignore-scripts
npm test
npm run package
```

测试用自建页面片段验证三站解析，用实际 g++ 编译临时代码验证运行器，测试阶段无需访问各题库。可通过环境变量 `CP_DESK_CXX` 为测试指定编译器。安装包在 `dist/` 中，本地调试可使用 `code --extensionDevelopmentPath="$PWD"`。

反馈导入失败请附公开题目链接、系统、VS Code 版本和错误信息。请勿附带 Cookie、账号凭证、私人代码或未公开赛题。

## 许可

[MIT](LICENSE) · Code92007。运行时采用 [parse5](https://github.com/inikulin/parse5)、[KaTeX](https://github.com/KaTeX/KaTeX) 和 [markdown-it](https://github.com/markdown-it/markdown-it)，安装包附相应许可文件。题面和图片的权利归各自权利人所有。
