# dsh-image-editor · 图片编辑器（DeepSeek Harness 插件）

在 DSH 对话里**右键任意图片 → 编辑图片**，直接用画笔、直线、箭头、矩形、椭圆、文字、裁剪修改图片；点「完成」后，改好的图片会**自动放进输入框的待发送附件区**，你可以继续补充文字、再编辑或移除，确认后再发送。不自动发送，也不覆盖原图。

输入框里**已上传、尚未发送**的图片附件缩略图也可以直接**右键 → 编辑图片**：改完点「完成」会原地替换待发送区里的那张缩略图，仍然不会自动发送，你可以继续编辑或补充文字后再发。

适用于「截图发错了 / 想圈出重点再问」这类场景：不用下载图片、外部编辑、再重新上传。

![图片编辑器预览](docs/preview.svg)

## 功能

- **右键进入**：对话中的图片（用户发送、助手生成、本地/远程图片）右键菜单多出「编辑图片」；输入框里待发送的图片附件缩略图也可以直接右键编辑。
- **编辑工具**：拖动（鼠标图标，位于画笔前）、画笔、直线、箭头、矩形、椭圆、文字、裁剪、序号（1、2、3… 圆形编号）；8 种颜色；线宽 1–24px。
- **缩放与平移**：工具栏右侧「缩小 / 放大」按钮（25%–800%，显示当前百分比），或按住 `Ctrl` 滚动滚轮以鼠标所在位置为中心缩放图片；放大后用「拖动」工具按住左键拖图片，或直接拖动图片外的空白区域，即可平移查看（滚动条照常可用）；绘制/文字/序号/裁剪的位置与显示一致。
- **撤销 / 重做**：`Ctrl+Z` / `Ctrl+Y`（或 `Ctrl+Shift+Z`），最多 12 步。
- **成品进输入框**：点「完成」，导出 PNG 并作为待发送附件填入当前会话输入框，保留缩略图、可移除、可继续添加文字。与原图共存，不修改原图。
- **待发送图原地替换**：从待发送缩略图进入编辑的，完成后新图会替换原待发送附件（旧草稿释放），不会多出一张、也不会自动发送。
- **支持「插话」框**：在插话（dsh-steer-note）的待发送图片上，右下角的小铅笔或右键菜单同样可以打开编辑器；完成后编辑后的图片会替换回插话框，原图自动移除，不自动发送。
- **自适应**：超大图按最长边 2560px 缩放，避免浏览器画布内存问题。
- **深浅主题**：对话框跟随 DSH 主题变量。
- **中英双语**：界面文案随 DSH 语言切换。

## 安装

插件在 DSH 的 Web 插件页（插件库 → 上传/本地包），或用 Agent 的 `plugin_manager` 工具安装本目录：

```
plugin_manager install_bundle { "target": "<本仓库绝对路径>" }
```

仓库地址：<https://github.com/ET-010/dsh-image-editor>

从 GitHub 安装：

```
plugin_manager install_bundle { "target": "github:ET-010/dsh-image-editor" }
```

需要 DeepSeek Harness Web / Desktop（`dsh.client.platform: "web"`）。安装后即时生效，无需重启；如果客户端缓存了旧文件，刷新页面即可。

## 使用

1. 在任意对话里右键一张图片 → 选择「编辑图片」；或者把图片粘贴/拖入输入框后，右键那张**待发送缩略图**。
2. 在编辑窗口里标注，点「完成」。
3. 对话图片的结果会出现在输入框的附件区（缩略图旁有移除按钮）；待发送缩略图的结果会直接替换原图。补充文字后正常发送即可。

## 更新与升级

- 仓库使用语义化版本号与 `vX.Y.Z` git tag，每次改动记录在 [CHANGELOG.md](CHANGELOG.md)。
- 如果是从本仓库链接（`link:`）安装：`git pull` 后刷新 DSH 页面（或重启）。
- 如果是从 GitHub 安装且已固定到某个 commit：在插件库中更新到新的 commit，或让 Agent 重新安装最新版本。
- 发布到 npm 后（把包发布为 `dsh-image-editor`），插件库会自动检测新版本并一键升级。

## 开发

- 纯 ES 模块，无构建步骤：`client.js` 由 DSH 客户端模块加载器直接加载；`index.js` 是空的 Host 端入口。
- 修改 `client.js` 后，本地链接安装会直接读取新文件；刷新页面验证。
- 语法检查：`node --check client.js`。
- 目录结构：

```
dsh-image-editor/
├─ package.json          # 插件清单（dsh.bundle / dsh.client）
├─ cordis.patch.yml      # 插件注册补丁
├─ index.js              # Host 入口（无服务端逻辑）
├─ client.js             # Client 入口：右键菜单 + 编辑器 + 写入草稿附件
├─ locale/{zh,en}.json   # 插件库展示文案
├─ docs/DETAIL.md        # 插件详情页（一行预览图）
├─ docs/preview.svg      # 详情预览图
└─ icon.svg              # 插件图标
```

### 实现要点

- 通过 `ctx.contextMenus.register({ target: 'image', ... })` 在图片右键菜单加入「编辑图片」。
- 通过 `ctx.slots.register({ name: 'conversation.input.dock', ... })` 在会话作用域挂载无占位组件，从而拿到 `sessionId`、`inputActions`、`useSession`、`useInput`。
- 待发送附件：在 document 捕获阶段监听 `contextmenu`，匹配 `[data-slot="conversation.input.attachments"]` 内的缩略图 `img`，并用 `conversation.resolveDraftAttachments(input.attachmentIds)` 把预览 blob URL 解析回草稿附件；编辑完成后 `addAttachments` 新草稿、`removeAttachment` + `releaseDraftAttachment` 旧草稿，实现原地替换。
- 完成时调用 `ctx.get('conversation').createDrafts(sessionId, [file], ordinary)` 生成 `image` 类型的草稿附件，再用 `inputActions.addAttachments(ids)` 放进输入框；失败时 `releaseDraftAttachments` 回收。
- 「插话」（dsh-steer-note）框的待发送图片不走官方附件槽：通过 `.dsh-steer-note-root` / `.dsh-steer-note-preview` 识别它的缩略图、隐藏文件输入框和移除按钮；完成时先经文件输入框加入新图，再点掉原预览。
- 编辑器为原生 `<dialog>` + `<canvas>`，无第三方依赖。

## 已知限制

- 只能编辑对话里可见的图片，以及输入框待发送附件区里的图片缩略图；暂不支持把图片拖进编辑器窗口。
- 输出固定为 PNG，最大边 2560px。
- 文字仅支持单行输入、固定字号（随线宽变化）。
- 不支持旋转、马赛克、形状拖动调整（撤销后重画）。

## 许可

[MIT](LICENSE)
