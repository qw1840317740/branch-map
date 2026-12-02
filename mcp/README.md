# Branch Map MCP App

在 Claude 对话里显示可点击的分叉图。点一条路线选「聊这条」，Claude 直接接着聊这条；「先放一放」「不做了」「恢复」在图上立刻生效，不打断对话，Claude 下一轮会知道。

## 用法

需要 Node.js 20 或更高版本。`dist/server.js` 已经打包好，不用安装依赖。

### Claude 桌面版

打开 设置 → 开发者 → 编辑配置，在 `claude_desktop_config.json` 里加上（路径换成你的仓库位置）：

```json
{
  "mcpServers": {
    "branch-map": {
      "command": "node",
      "args": ["/path/to/branch-map/mcp/dist/server.js"]
    }
  }
}
```

重启 Claude 桌面版。再把 `skills/branch-map` 作为 Skill 加进 Claude，然后像平时一样说「用 branch-map 边聊边画」。

第一次点「聊这条」时，Claude 会问是否允许这个应用发消息。选总是允许，之后点一下就直接接着聊。

### Claude 网页版

网页版只能连远程服务器。运行 `node dist/server.js --http`（默认端口 3001，可用 `PORT` 修改），把 `http://<地址>/mcp` 通过公网地址或隧道暴露出去，再在 设置 → 连接器 里添加自定义连接器。

### Claude Code

Claude Code 不显示交互界面，工具会返回文字版的路线大纲：

```bash
claude mcp add branch-map -- node /path/to/branch-map/mcp/dist/server.js
```

## 数据

图保存在 `~/.branch-map/maps.json`，可用环境变量 `BRANCH_MAP_DIR` 换位置。

## 开发

```bash
cd mcp && npm install && npm run build
```

源码在 `src/`：`server.js` 是 MCP 服务器，`view.js` 和 `view.html` 是图的界面，`map.js` 是两边共用的数据逻辑。改完运行 `npm run build` 重新生成 `dist/`。
