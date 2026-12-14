# CP Desk · 竞赛助手

[![CI](https://github.com/Code92007/cp-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/Code92007/cp-desk/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Code92007/cp-desk)](https://github.com/Code92007/cp-desk/releases/latest)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

在 VS Code 里刷 Codeforces、AtCoder 和牛客。输入题号，左边写 C++，右边看题。点 **▶ 跑样例** 就能对比期望输出和实际输出。

[下载插件](https://github.com/Code92007/cp-desk/releases/latest) · [动手练习](#第一课-跑通第一组样例) · [快捷键](#快捷键) · [排查问题](#排查问题) · [开发](#开发)

> **已经装好插件？** 打开 [examples/watermelon.cpp](examples/watermelon.cpp)，在代码编辑器里按 **⌘⌥R**（Mac）或 **Ctrl+Alt+R**（Windows / Linux）。如果手头只有 VSIX，直接点底部 **开题**，输入 `CF4A`，按第一课填写代码。

## 安装与检查

1. 准备桌面版 VS Code 1.110+、支持 C++20 的 GNU g++ 和 curl。macOS 可用 `brew install gcc` 安装 GCC。运行下面的练习无需安装 CPH、Node.js 或 Python。
2. 从 [Releases](https://github.com/Code92007/cp-desk/releases/latest) 的 **Assets** 下载文件名以 `.vsix` 结尾的安装包。打开 VS Code 的扩展面板，点右上角 **… → Install from VSIX…**，选中这个文件。
3. 用 **文件 → 打开文件夹** 打开你信任的本地刷题目录。按 **⌘⇧P**（Mac）或 **Ctrl+Shift+P**（Windows / Linux）打开命令面板，搜索 `CP Desk`，执行 **检查 C++ 编译环境**。
4. 看到编译器路径后就可以开题了。如果提示找不到 GNU g++，先看[排查问题](#排查问题)。

## 第一课 跑通第一组样例

用 [CF4A · Watermelon](https://codeforces.com/contest/4/problem/A) 练习。要把重量为 `w` 的西瓜分成两份，每份都得是正偶数。最轻的两份是 2 和 2，所以总重至少是 4，且必须是偶数。

**选择一种开始方式即可。**

| 方式 | 操作 | 随后会看到 |
|---|---|---|
| 在线开题 | 点状态栏 **开题**，输入 `CF4A` 或粘贴题目链接，回车 | 左侧打开 `codeforces/contest4/a.cpp`，右侧显示题面和样例 |
| 离线练习 | 下载并解压[仓库源码](https://github.com/Code92007/cp-desk/archive/refs/heads/main.zip)，打开 `examples/watermelon.cpp` | 配套的 [输入](examples/watermelon.in) 和 [期望输出](examples/watermelon.out) 已在同一目录，运行后显示样例面板 |

在线开题时，把新建的空模板替换为下方完整程序。如果该路径已有自己的解法，保留它，使用离线示例练习。离线示例里已经写好相同的代码。

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int w;
    cin >> w;
    bool canSplit = w >= 4 && w % 2 == 0;
    cout << (canSplit ? "YES" : "NO") << '\n';
    return 0;
}
```

在代码编辑器里按 **⌘⌥R / Ctrl+Alt+R**，也可点题面上的 **▶ 跑样例**。CP Desk 会自动保存源码、编译并运行。展开结果里的 **#1**，对照下表检查。

| 输入 | 期望输出 | 实际输出 | 结果 |
|---|---|---|---|
| `8` | `YES` | `YES` | AC，1 / 1 组样例通过 |

## 第二课 让程序故意答错一次

1. 只把代码里的 `"YES"` 改成 `"Yes"`，保持输入和期望输出不动。
2. 再跑一遍。失败的样例会自动展开，显示 **WA · 首处差异在第 1 行，第 2 列**。
3. 左边是期望输出 `YES`，右边是实际输出 `Yes`。第一个字符都是 `Y`，第二个字符分别是 `E` 和 `e`。面板里的行列号指向**程序输出**，和 C++ 源码行号无关。
4. 把 `"Yes"` 改回 `"YES"`，再跑一次，确认恢复为 AC。

## 第三课 找出样例没覆盖的错误

把 `w >= 4 && w % 2 == 0` 暂时改成 `w % 2 == 0`。输入 8 仍然能通过。现在试试 2，看看程序能否发现两个正偶数加起来至少是 4。

**离线练习**　将 `watermelon.in` 改为 `2`，将 `watermelon.out` 改为 `NO`，保存这两个文件，切回 `watermelon.cpp` 运行。程序会错误地输出 `YES`。这时可先用下方几组数据验证猜想，再把条件改回 `w >= 4 && w % 2 == 0`。输入 2 时，结果应从 WA 变为 AC。

**在线开题**　如果安装了 [CPH](https://github.com/agrawal-d/cph)，可以点 **CPH 自测** 添加下面几组用例。切回源码后按 **Ctrl+Alt+B** 运行 CPH 的测试，Mac 上用 **Control + Option + B**。CP Desk 的 **▶ 跑样例** 仍会运行原题样例。

| 输入 | 期望输出 | 检查什么 |
|---|---|---|
| 2 | `NO` | 最小正偶数无法再拆成两个正偶数 |
| 4 | `YES` | 最小可行值，能拆成 2 和 2 |
| 7 | `NO` | 两个偶数相加不会是奇数 |
| 8 | `YES` | 原题样例，可拆成 2 和 6 |

每次只输入一个数字。这道题的程序只读一个重量。练完后，可以把离线示例恢复成 `8` 和 `YES`。

## 第四课 换一道题独立练习

试试输入 `abc300_a`。先自己看题，再展开下方提示。运行后应看到 3 组样例，点某一组可查看它的输入和输出。

<details>
<summary>提示与自查</summary>

先读入选项数和两个加数，算出目标和。逐个读入选项，输出等于目标和的选项编号。编号从 1 开始。原题三组样例的输出依次为 `2`、`1`、`5`。

如果三组输出都比期望小 1，检查循环下标。如果输出的是两个数的和，回到题面的输出要求，看看题目究竟让你打印什么。

</details>

| 平台 | 可输入的简写 | 相对当前工作区的源码路径 |
|---|---|---|
| Codeforces | [CF4A](https://codeforces.com/contest/4/problem/A) | `codeforces/contest4/a.cpp` |
| AtCoder | [abc300_a](https://atcoder.jp/contests/abc300/tasks/abc300_a) | `atcoder/abc300/a.cpp` |
| 牛客比赛 | [NC106509A](https://ac.nowcoder.com/acm/contest/106509/A) | `nowcoder/106509/a.cpp` |
| 牛客题库 | [NC16649](https://ac.nowcoder.com/acm/problem/16649) | `nowcoder/practice/16649.cpp` |

CF 使用网址中的 contest ID，早期 AtCoder 题目建议粘贴完整单题链接。暂不支持整场导入和 Gym。

### 已经写了代码，怎样接上样例？

打开现有的 `D2.cpp`，在命令面板选择 **CP Desk → 给当前 C++ 文件关联题目**，再粘贴单题链接。原来的源码会保留。下次可以从 **最近打开的题目** 回到这里。

CP Desk 按以下顺序查找样例，使用最先找到的那一份。

1. 已关联题目时，优先使用 CP Desk 的题面样例。
2. 未关联时，尝试读取已有的 CPH 测试数据。
3. 如果两者都没有，再读取同目录同名的 `.in` 和 `.out`。例如 `D2.cpp` 对应 `D2.in` 和 `D2.out`。

## 快捷键

| 操作 | macOS | Linux / Windows |
|---|---|---|
| 打开命令面板，搜索 CP Desk | ⌘⇧P | Ctrl+Shift+P |
| 开题 | ⌘⌥O | Ctrl+Alt+O |
| 显示当前题面 | ⌘⌥I | Ctrl+Alt+I |
| 运行全部样例，再按一次取消 | ⌘⌥R | Ctrl+Alt+R |

Mac 上 ⌘ 是 Command，⌥ 是 Option，⇧ 是 Shift。显示题面和运行样例时请先点进 C++ 编辑器。macOS 已用桌面版 VS Code 验证，Linux 用 CI 测试核心逻辑。Windows 支持仍在试验中，建议使用 MinGW-w64 的 g++。

## 排查问题

| 现象 | 先检查这里 |
|---|---|
| 看不到「开题」 | 确认扩展已启用，当前是受信任的本地工作区。安装后仍看不到时执行 `Developer: Reload Window` |
| 找不到 `bits/stdc++.h` | 在设置里搜索 `cpdesk.compilerPath`，填 GNU g++ 的实际路径。若编译通过但仍有红线，检查 C/C++ 扩展的 `C_Cpp.default.compilerPath` 是否也指向同一程序 |
| 题目导入失败 | 检查是不是公开单题链接，尝试「在 VS Code 查看原题」。网站验证、未报名或比赛尚未公开都可能影响导入，可先做离线练习 |
| 改了 `.in` 结果没变 | 确认文件已保存、与源码同名，并检查是否已有优先级更高的题面或 CPH 样例 |
| 编译失败 | 从第一条编译器报错开始，检查文件名、行号、漏写的符号和头文件 |
| WA | 展开失败样例，对照首个不同的行列，检查大小写、空格、换行和多余的调试输出 |
| RE | 程序异常退出。先排查数组越界、除零和非零返回值 |
| TLE / OLE | 分别表示超时和输出超限。先检查死循环、读入条件和调试输出 |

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
