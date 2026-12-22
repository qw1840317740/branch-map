<div align="center">
  <img src="assets/banner.svg" alt="Branch Map：边聊边画，跨路线综合" width="100%">
  <p><strong>用 Codex 头脑风暴时，把每条路线、每次转向和最后的合流留在同一张图里。</strong></p>
  <p><a href="#start">快速开始</a> · <a href="#demo">看演示</a> · <a href="#install">安装</a> · <a href="#english">English</a></p>
</div>

<a id="start"></a>

## 快速开始

在 Codex 里输入：

```text
$branch-map 帮我边聊边画。我有四周、一个人，想验证一个报价管理工具。
A 做网页，B 先靠人工服务，C 做表格模板。今天先看 A。
```

接着像平时一样聊。比如「先切到 B，把 C 搁置」「刚访谈了三个人，这会影响哪条路线？」「把 A 和 B 串起来，C 有什么能复用？」

| 对话里发生的变化 | 图怎么更新 |
| --- | --- |
| 切到另一条路线 | 移动当前焦点，保留原路线和已经得到的结论 |
| 出现新证据或约束 | 保留来源和适用范围，只更新确实受影响的路线 |
| 想把几条路合起来 | 画出一个候选方案，标明各条路线的贡献、先后顺序和改判条件 |
| 暂时不做某条路线 | 标记为搁置，保留路线编号和取舍依据 |
| 分支太多 | 说「展开 B」看细节，或说「回到全局」回到路线总览 |
| 想边聊边看图 | 每次分叉图变化时发送新图片，也可以打开自动更新的预览页 |
| 想从图上转向一条路线 | 在支持内嵌交互图的客户端点节点并确认，原对话就从这条路线继续 |
| 想下次接着聊 | 保存成 Markdown，再从文件恢复路线、证据、跨路线关系和焦点 |

<a id="demo"></a>

## 三条路线怎么合流

客户愿意发旧报价，但不愿把字段重新填一遍。于是先人工收集样本，用表格验证字段，字段稳定后再做网页导入。

```mermaid
flowchart LR
    Q["四周内验证报价管理需求"]
    Q --> A["A · 网页导入"]
    Q --> B["B · 人工整理"]
    Q --> C["C · 内部字段表"]
    Q --> D["D · 先验证，再做导入"]
    B -. 提供真实样本 .-> D
    C -. 验证通用字段 .-> D
    D -. 字段稳定后投入 .-> A
```

[查看完整演练，从三条路线走到保存、续聊和重新评估](examples/quote-workflow.md)

<a id="install"></a>

## 安装到 Codex

```bash
codex plugin marketplace add qw1840317740/branch-map
codex plugin add branch-map@branch-map
```

安装完后，在新的 Codex 会话里输入 `$branch-map`。生成图片需要 Python 3.8+ 和 Graphviz 的 `dot`。环境缺少这些工具时，仍可用 Mermaid 或文字查看路线。

已安装的用户可以运行 `codex plugin marketplace upgrade branch-map` 刷新插件来源。

<details>
<summary>没有 Codex 插件命令时，安装 Skill 文件</summary>

```bash
git clone https://github.com/qw1840317740/branch-map.git
mkdir -p ~/.agents/skills/branch-map
cp -R branch-map/skills/branch-map/. ~/.agents/skills/branch-map/
```

</details>

## 实时看图

说「`$branch-map` 边聊边画，打开实时预览」。把预览页留在旁边，每轮有新路线、发现或取舍时，图会自动更新。也可以直接在聊天里看每轮的图片，之前的图片仍保留当时的样子。

内嵌交互图里可以点路线，也可以点顶部议题回到全局。独立预览页会复制切换指令，回到聊天发送即可。出图和浏览器刷新都在本地执行，只在发送追问时开始新的模型回合。切换路线时默认简短接着聊。

图默认跟着当前对话走。说「把当前分叉图保存成 Markdown」会生成 `branch-map.md`，也可以指定路径。下一次会话可输入「`$branch-map` 从 `branch-map.md` 继续，先展开 B」。支持 Mermaid 的客户端会画图，也可以请 Codex 用同一组路线编号给出纯文字版。

[查看 Skill 源文件](skills/branch-map/SKILL.md) · [查看可直接续聊的 Markdown 示例](examples/quote-map.md)

<a id="english"></a>

## English

Branch Map is a Codex skill for brainstorming. As you talk, it keeps every option, change of direction and final merge on one map, so you can switch between routes without losing what each one found. It can send a new image each round or keep an auto-refreshing preview page open, and it saves the map as Markdown so the next session can pick up where you left off.

```bash
codex plugin marketplace add qw1840317740/branch-map
codex plugin add branch-map@branch-map
```

Then type `$branch-map` in a new Codex session. Images need Python 3.8+ and Graphviz `dot`; without them it falls back to Mermaid or text. [Walkthrough (Chinese)](examples/quote-workflow.md)

