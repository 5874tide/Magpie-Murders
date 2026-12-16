# 喜鹊谜案 · 七声秘密 —— 完全版 4.13

一部手稿里的凶案，一场被写成自杀的坠楼，一桩沉在青梧镇二十七年的旧账。
你扮演青梧出版社的编辑沈知夏，用一个读者的固执，把三本书读成同一本。

> 灵感致敬 安东尼·霍洛维茨《喜鹊谋杀案》。剧情、人物、童谣与全部谜题均为独立创作。

---

## 规模

| 项目 | 数量 |
| --- | --- |
| 幕 / 节 | 序 + 四幕 + 后日谈 + 书中书 + 第七个读者 + 四个终幕，41 节（30 章正文 + 6 段幕间） |
| 地图 / 场景 | 7 张 / 45 个 |
| 线索 | 94 条（含 13 条推演结论） |
| 证物 | 7 件 |
| 谜题 | 40 个 / 7 种类型 |
| 推演配方 | 13 组 |
| 对话 | 18 人 / 58 个话题（随剧情、线索、信任解锁） |
| 搭档 | 9 位（随时陪解：提示、划错误项、圈关键） |
| 审问 / 举证 | 18 段问答 / 6 次拆谎 |
| 结局 | 16 种（含「双书」「第八声」、后日谈双结局、书中书双结局、读者双结局） |
| 成就 | 70 项 |
| 插画 | 236 幅程序化图像（插画 / 肖像 / 章节画板 / 线索卡 / 街区 / 内景 / 背景） |
| 动态 | 天气粒子、推镜、视差、动态光尘、雨雾、光漏、等距现场、全案红线 |
| 档案 | 全量检索：线索 / 证物 / 章节 / 场景 / 对话 / 人物 / 时间轴；人物关系图谱 |
| 对质 | 3 场，9 处矛盾；压力 / 镇定 / 追问 / 出示 / 沉默 |
| 读书会 | 程序化案件：6 嫌疑人 / 6 房间 / 6 时间 / 唯一凶手 |
| 法证 | 指纹比对 / 墨迹展开 / 纸张纤维，三套 Canvas 小游戏 |
| 音频 | 5 层程序化配乐 + 动态混音 + 频谱可视化 |
| 存档 | v2 校验和快照 / 迁移 / 损坏修复 / 行动回放 |
| 二周目 | 继承结论 / 导演旁白 / 删除场景 / 结局图谱 |
| 工坊 | 自定义 6 人案件 / 校验 / 试玩 / JSON |
| 无障碍 | 焦点陷阱 / 屏幕阅读器 / 字号 / 高对比 / 手柄 |
| 双语 | UI 词典实时中英切换（剧情文本保持中文） |
| 自检 | FPS / 内存 / 错误计数 / 系统状态 / 可访问性评分 |
| 街区 | 青梧镇 20 地点 / 内景 / 日程 / 事件 / 10 支线 / 委托 |
| 英文 | 章节 / 结局 / 地点标题 + 41 节英文摘要 |
| 回放 | 12 个关键场景 / 镜头 / 字幕 / 音频分层 |
| MOD | mq3-mod/1 包 / 版本依赖 / 校验 / 安装启停 |
| 挑战 | 每日 / 冲刺 / 单案 / 单线索 / 计时 / 本地榜 |
| 图像玩法 | 证物记忆翻牌 / 异常侦测找不同 / 证物拼图 / 分镜剧场 |
| 画室 | 六套 Canvas 实时场景 / 雨雾滑杆 / 保存 PNG |
| 暗房 | 六套显影预设 / 曝光对比饱和 / 颗粒暗角漏光 |
| 长廊 | 195 张画面 3D 圆廊 / 拖拽 / 自动旋转 / 分组 |
| 画坊 | 章节画板 / 线索卡浏览器内重绘 / 种子 / PNG |
| 阅读 | 字号 / 行距 / 宽幅 / 章节书签 |
| 视觉 | 全屏封面 / 工具收纳 / 羊皮纸阅读 / 画册分页 / 放映厅 / 章节画板 |
| 代码 | 约 21,000 行（含数据与样式），零依赖、零构建、零联网 |

## 快速开始

- **玩家**：双击 `启动游戏.bat`。想放到桌面就双击 `创建桌面快捷方式.bat`。
- **开发者**：直接双击 `index.html` 也能玩；建议用本地 HTTP 服务打开以便调试
  （`npx serve .` 或任意静态服务器）。工程刻意使用传统 `<script>` 而非 ES Module，
  因此 `file://` 协议下也能完整运行。

## 目录结构

```
喜鹊谜案-完全版/
├─ index.html                  页面骨架（顶栏 / 主区 / 抽屉 / 幕布 / 提示）
├─ 启动游戏.bat                启动器（ASCII，自动寻找 Edge/Chrome，应用窗口模式）
├─ 创建桌面快捷方式.bat        生成带图标的 .lnk
├─ game.ico
├─ assets/
│  ├─ css/style.css            三幕主题、纸张质感、谜题组件、响应式
│  └─ js/
│     ├─ core.js               MG 命名空间：状态、存档槽、成就、音效、粒子、低语
│     ├─ puzzles.js            PUZZLE：七种谜题的渲染与判定
│     ├─ ui.js                 UI：封面、章节、地图、场景、对话、画册、指认、结局
│     ├─ main.js               启动、路由、键盘、深夜成就
│     └─ data/
│        ├─ clues.js           CLUES / ITEMS / DEDUCE / CHARS
│        ├─ chapters.js        ACTS / CHAPTERS
│        ├─ scenes.js          MAPS / SCENES
│        ├─ endings.js         ENDINGS / ACHS / GALLERY / resolveEnding
│        ├─ dialogues.js       DIALOGUES（人物、话题、解锁条件）
│        ├─ companions.js      COMPANIONS / MESSAGES（搭档与随时留言）
│        └─ omens.js           OMENS（七种夜巡征兆）
├─ assets/img/                 236 幅程序化图像（插画 / 章节 / 线索 / 街区 / 内景 / 背景）
├─ docs/                       项目说明、设定集、全流程攻略、更新日志
├─ tools/
│  ├─ validate.js              数据完整性校验（Node.js）
│  ├─ art/generate_art.py      油画生成器（Python + Pillow + numpy）
│  └─ create-shortcut.ps1      快捷方式脚本
├─ 使用说明.txt
└─ 安装指导.txt
```

## 架构要点

### 1. 纯静态、零依赖
所有脚本按顺序以传统 `<script>` 加载，共享全局词法作用域（`CHAPTERS`、`SCENES`
等 `const` 声明可被后续脚本直接读取，但不会挂到 `window` 上——调试时需用
`eval('CHAPTERS')`）。没有打包器、没有 CDN、没有网络请求。

### 2. 数据 / 渲染分离
`data/*.js` 只描述内容，`ui.js` 只负责呈现，`core.js` 维护状态与横切能力。
新增内容通常只需要改数据文件。

### 3. 状态
单一状态对象，自动存档：

```js
{
  screen, chapter, maxChapter, map, scene,
  clues: [], items: [], flags: {}, solved: {},
  asked: {}, liesBroken: {}, hotDone: {}, choiceMade: {},
  explored: {}, deductions: [], accused: null, ended: null,
  hints, startedAt, playedMs
}
```

跨周目数据单独存放：成就、十二种结局、已见抉择、开局次数。

### 4. 谜题引擎
`PUZZLE.render(p, host, onSolved)`，支持：

- `dial` 三位/四位铜转盘
- `code` 数字锁
- `text` 文字答案（含全角/标点归一化与备选答案）
- `choice` 单选
- `order` 时间线排序
- `multi` 多选（找出 N 个异常）
- `match` 左单据 / 右含义配对

每个谜题可带 `clue`、`extraClue`、`flag`、`hints[]`。使用提示不会解锁「自信如白羽」。

### 5. 推演
`DEDUCE` 中任意两线索按无序匹配得到一条 `synth` 线索。推演结论计入线索总数，
也是全收集成就的一部分。

### 6. 举证
审问问题可带：

```js
lie: { need: 'charcard', reveal: 'missingpage', text: '……' }
```

玩家从已入册的线索里选一条出示；选对即拆穿，获得新线索，并计入「举证如山」。

### 7. 门禁
章节可声明 `requireClues`。未满足时不会显示「继续」，而是给出缺什么、
去哪里找的提示，并提供地图 / 线索本入口，避免软锁。

### 8. 人物对话
`dialogues.js` 中每位人物有一组 `topics`，每个话题可声明：

```js
{ id, t, need: { chapter, clue, flag, item, trust }, lines, clue, item, flag }
```

- `chapter` 比较的是 `maxChapter`（读到第几节）。
- `trust` 由「与这个人聊过几个话题」累加，用于二段式追问。
- 未满足的话题不显示；界面只提示"他还有 N 件事没说"。
- 台词支持旁白、对白与 `{ whisper }` 低语三种形态。

### 9. 程序化油画
`tools/art/generate_art.py` 不读取任何素材：
1. 先用 numpy/Pillow 合成底画（多段渐变、雾、体积光、剪影、窗光）。
2. 对底画做结构张量分析，按局部颜色与边缘方向分层铺笔触。
3. 压上清晰剪影与光源，再做画布纹理、龟裂、罩染、暗角与颗粒。
4. 输出 JPEG，接入章节横幅、地图横幅、画册与人物对话立绘。

画册的解锁条件写在 `endings.js` 的 `GALLERY`；立绘路径写在 `dialogues.js`。

### 10. 搭档与通讯器
- `COMPANIONS` 声明 6 位搭档的解锁条件与语气；`MESSAGES` 声明随进度出现的留言。
- 顶栏「对话」/ `T` 打开通讯器：左侧通讯录、右侧聊天气泡、底部话题。
  不依赖玩家当前在哪个场景，任何非封面状态都能打开。
- 谜题底部「叫搭档」：调用 `PUZZLE` 内部的搭档面板。
  - 「问一句 / 再问一句」按 `p.hints` 逐级给提示；
  - 「圈出关键」按题型消除错误选项、圈出排序第一步、标记配对、
    或说出文字/密码的第一位；
  - 只要用过搭档，就不会再解锁「自信如白羽」。
- 推演板也有「问问搭档」，会提示一对可用线索的方向（`why`）。

### 11. 宽屏挂画
- 屏幕 ≥1280px 时，`.side-art` 在正文左右各挂一幅竖幅油画，随 `body[data-theme]`
  从 `SIDE_ART` 取图；宽度按 `(100vw - 980px) / 2` 自动计算，不会压到 940px 主栏。
- 图框、竖排题签与印章由 CSS 绘制；点击调用 `openImageView()` 放大。
- 受 `settings.art` 控制，与章节横幅、画册共用「油画插画」开关。
- 通过 `mask-image` 做上下与靠中心两侧的渐隐，避免硬边。

### 12. 后日谈 · 二〇二四
- `CHAPTERS` 末尾追加 6 节（`act >= 6`），默认隐藏，需 `flags.after` 解锁。
- 真结局 e6 的结局页出现「开始后日谈」，点击设置 `after` 并跳到第 25 节。
- `accuseMode` 区分两套指认：主线的 `SUSPECTS / EVIDENCE / resolveEnding`，
  后日谈的 `SUSPECTS2 / EVIDENCE2 / resolveEnding2`。
- 后日谈有独立地图 `aftermath`、独立线索组 `after`、独立双结局 e11/e12。
- 「手不释卷」在主线终章（`mainEnd`）解锁，不要求后日谈。

### 13. 动态演出与夜巡
- `FX` 是一个 canvas 粒子层，`setMode()` 支持 `rain / ash / spore / dust / birds / mote`。
  主题只决定默认模式；后日谈通过 `updateAtmosphere()` 强制切 `dust`。
- 章节/地图/场景横幅使用 CSS `kenburns` 推镜；`.chapter-art` 外层接收
  `--mx/--my` 视差变量，避免和图片自身的缩放动画冲突。
- 每个场景顶部新增 `scene-stage`：用地图油画按 `sc.x/sc.y` 裁切，作为“现场镜头”。
- `OMENS` 七条数据在 `omens.js`；`MG.triggerOmen(id)` 写 `meta.omens`、发
  `mg:omen` 事件、解锁 `omen1/omen7`。UI 监听事件并播放 `.ox-*` 特效。
- `MG.scheduleHaunt()` 只在 `chapter/map/scene` 且未集齐时排下一次；
  默认 38–55 秒第一声，之后 62–96 秒。关闭「夜巡事件」或「减少动画」即停止。
- 设置项：`dynamic`（天气/推镜/视差）与 `omens`（夜巡）独立于 `horrorFx`。

### 14. 书中书 · 一九四七
- `CHAPTERS` 末尾再追加 6 节（`act >= 8`），需 `flags.past`；在 e11/e12 结局页翻开《鹊桥》。
- 第三套指认：`SUSPECTS3 / EVIDENCE3 / FINAL_ACTIONS3 / resolveEnding3`，`accuseMode === '1947'`。
- 新地图 `bridge47`、线索组 `past`、推演 `d_lu47`、双结局 e13/e14。
- 手稿的“最后一页”由 `lastpage47` 热点在真相后补上，呼应主线“被撕掉的最后一页”。

### 15. 第七个读者 · 二〇二五
- 第四层故事接在 e13「桥下」之后：需 `flags.reader`，由结局页或章节列表进入。
- 新地图 `library25`（3 场景）、线索组 `reader`、推演 `d_mu25`。
- 终章 `accuse4` 使用 `EVIDENCE25 / FINAL_ACTIONS25`，不再做嫌疑人网格，
  只在“交出残页”与“合上书”之间二选一，对应 e15/e16。
- 这一层把“读者”本身变成案件的一部分：密室、七个名字、第七个座位。

### 16. 专属场景插画与美术馆
- `SCENE_ART` 用 `kind:id` 映射场景专属油画；`renderScene` 优先用它，
  没有时才回退到地图画的坐标裁切。
- 新增 8 幅场景画：夜校、印刷厂、儿童房、第七间房、阅览室、书库、旧书店、养老院。
- `GALLERY` 从 12 幅扩到 20 幅；`checkGalleryAll()` 在所有画解锁时授予「纸上美术馆」。
- 肖像总数 19 幅：18 位可对话人物，加上对质用的江澈。

### 17. 全案红线
- `TIMELINE` 十三张事件卡跨 1947 / 1984 / 2011 / 2024 / 2025；`TIMELINE_YEARS` 是五列。
- `Y` 或顶栏「案卷」打开 `#casewall`；卡片可拖拽，也可点选卡片再点年份（移动端）。
- `MG.caseWallPlace(id, year)` 校验年份与 `need`，写入 `meta.casewall`；
  十三张全部归位后解锁「红线」。
- 已归位的卡片按 `links` 画 SVG 红线（`pathLength=100` + `stroke-dashoffset` 动画）；
  完成后叠加「四代人的账」全案复盘。

### 18. 地图平面图
- `floorPlanSvg()` 读取 `SCENES[kind]` 的 `x/y/w/h`，生成 1000×600 的 SVG。
- 图元：双线外墙、房间墙线、门洞与门弧、家具示意、网格、指北针、比例尺、图签。
- 房间仍是 HTML `.room` 覆盖层，沿用点击、锁定、已勘查、红点逻辑。
- `settings.floorplan` 控制默认视图；地图页右上角按钮即时切换。

### 19. 等距现场
- `assets/js/engine/iso.js` 是独立 Canvas 2D 渲染器，输入 `SCENES` 的百分比坐标。
- 房间转为 1000×600 世界坐标，`isoProject` 做 2:1 等距投影；支持 0/90/180/270 旋转。
- 画建筑底板、最小生成树走廊、双面墙体、窗、门洞、家具盒、人物标记和房间标签。
- 鼠标拖动平移、滚轮缩放、双指捏合；点击房间命中测试后进入场景。
- 工具栏：放大、缩小、旋转、复位；无 Canvas 环境（jsdom）退化为空控制器。
- 地图页三种视图：`plan` / `iso` / `oil`，由 `settings.mapview` 记忆。

### 20. 全档案检索与关系图谱
- `assets/js/engine/archive.js`：把 `CLUES / ITEMS / CHAPTERS / SCENES / DIALOGUES / CHARS / TIMELINE`
  统一转成文档，支持 `"原句"`、`人物:`、`年份:`、`-排除`。
- 检索按标题/正文加权，`needOk` 过滤未解锁内容，避免提前剧透。
- `assets/js/engine/graph.js`：Canvas 力导向图，节点拖拽、画布平移、滚轮缩放、边标签。
- `assets/js/data/relations.js`：23 个节点、27 条边；血缘 / 旧识 / 共谋 / 债 / 谎言 / 调查。
- 入口：顶栏「档案」或 `K`；`Esc` 关闭；检索结果可直接跳回线索、章节、场景、对话或时间轴。

### 21. 对质审问
- `assets/js/engine/interrogation.js`：纯状态机，不依赖 UI。
- 资源：压力 0–100、镇定 0–100、回合、已揭示陈述、已拆穿破绽、行动日志。
- 行动：`ask` 追问、`press` 施压、`present(陈述, 证据)` 出示、`silence` 沉默。
- 正确证据 `+pressure`、暴露破绽；错误证据 `-pressure / -composure`；镇定归零则失败。
- 三场：韩守拙（2024）、江澈（1984/2011）、周牧（2025）；共 9 处矛盾。
- 评价 S/A/B；胜利写入 `meta.confront`，解锁「对质者」「让所有人开口」。
- 入口：顶栏「对质」或 `J`；人物立绘、证物托盘、陈述选择、日志。

### 22. 读书会程序化案件
- `assets/js/data/case_data.js`：6 名死者、12 名嫌疑人、6 房间、6 凶器、6 时间、6 动机。
- `assets/js/engine/casegen.js`：种子 RNG → 房间/时间双排列 → 线索池 → 约束过滤 → 唯一凶手。
- `518,400` 个房间×时间组合只用于求解，不全部渲染；生成约 80ms。
- 线索类型：直接房间/时间、排除、先后、凶器指纹、房间—时间交叉。
- `assets/js/engine/caseplay.js`：指认、三次机会、提示、评分。
- 入口：顶栏「读书会」或 `B`；每日一案 / 换一案；会生成等距现场。

### 23. 法证室
- `assets/js/engine/forensics.js`：三套 Canvas 小游戏，无外部素材。
- 指纹：程序化脊线 + 参数签名；四枚候选，相似度评分。
- 墨迹：溶剂滑杆驱动三色色带；与参考带比较，≥88 分通过。
- 纤维：纸纤维纹理 + 放大镜遮罩，找到水印并点击。
- 入口：顶栏「法证」或 `V`；成就「法证入门」「物证说话」。

### 24. 程序化音频 v2
- `assets/js/engine/audio.js`：Web Audio 分层合成，无音频文件。
- 5 层：低频 drone、弦乐、雨声、心跳、钢琴；各有独立推子。
- 程序化混响：2.6 秒噪声脉冲响应，弦乐/钢琴发送。
- `setTheme` 按手稿/现实/旧档/魇切换配乐比例；`setTension` 推高心跳与滤波。
- 混音台：顶栏「音频」或 `U`；6 路推子、紧张度、频谱可视化。
- `settings.score` 控制配乐层；音量写入 `mq3_audio_mix`。

### 25. 存档 v2 与回放
- `assets/js/engine/save2.js`：快照带版本、时间、标签、FNV-1a 校验和。
- `mq3_save_v2` 保存最多 12 张快照；`capture` / `restore` / `remove` / `repair`。
- `MQV2.` 导出码；载入时校验结构 + 校验和，截断会拒绝。
- 行动日志写入 `state.replay`；档案库可按时间轴逐步高亮回放。
- 快照对比：章节、线索增减、标记变化、结局差异。
- 入口：顶栏「存档」或 `P`。

### 26. 二周目 / 导演剪辑
- `assets/js/engine/ngplus.js`：至少一个结局后解锁。
- 继承：从三条推演结论里最多带三条；再给旧识 +10 信任。
- 导演剪辑：`state.director`，章节末尾追加 `DIRECTOR_NOTES` 旁白。
- 删除场景：`DELETED_SCENES` 三场，可在二周目界面展开阅读。
- 结局图谱：16 个节点按圆环排布，已见证节点亮起，按 kicker 分组统计。
- 入口：顶栏「二周目」或 `O`；标题页在解锁后也会出现。

### 27. 案件工坊
- `assets/js/engine/workshop.js`：自定义案件 schema、校验、存储、导入导出。
- 规则：6 嫌疑人；6 房间/6 时间各用一次；凶手必须在案发房间与时间。
- 校验调用 `CASEGEN.solve`，必须得到唯一凶手。
- 线索 7 种：直接房间/时间、排除房间/时间、先后、凶器指纹、房间—时间。
- 工坊案件可试玩、保存到 `mq3_workshop_cases`、导出 JSON。
- 入口：顶栏「工坊」或 `W`；成就「工坊主」。

### 28. 无障碍与手柄
- `assets/js/engine/a11y.js`：对话框焦点陷阱、`aria-hidden`、屏幕阅读器播报、字号 85–135%、高对比、减少动画。
- 无障碍自检：按钮名称、图片 alt、表单标签；评分显示在 `?` 面板。
- `assets/js/engine/gamepad.js`：标准 Gamepad API 轮询。
- 映射：A 确认 / B 返回 / X 对话 / Y 地图 / 十字键移动焦点 / Start 设置。
- 手柄连接/断开 toast；支持 `vibrationActuator`。
- 入口：`?` 或 `F1`；顶栏「?」。

### 29. 双语 UI 与性能自检
- `assets/js/engine/i18n.js`：精确词典替换文字节点与 title/placeholder/aria-label。
- MutationObserver 覆盖动态渲染；切换语言不重绘页面。
- 词典只覆盖 UI 词汇，剧情文本保持中文；`localStorage` 记住语言。
- `assets/js/engine/perf.js`：FPS、最差帧时间、内存、错误计数。
- `F3` 显示性能角标；`?` 面板显示系统状态。
- 错误捕获 window.error / unhandledrejection。

### 30. 青梧镇街区（4.1 / 4.1b / 4.1c）
- `assets/js/data/town.js`：20 个地点、27 条道路、10 位 NPC 日程、6 条街谈、3 条支线。
- `assets/js/data/town_extra.js`：内景、跨地点日程、天气事件、7 条追加支线、商店。
- `assets/js/engine/town.js`：时间（6–23 点）、天气、移动、快速旅行、NPC 在场判断、街谈与支线状态。
- `assets/js/engine/town_social.js`：好感、每日三件委托、随机事件、过夜。
- `assets/js/engine/townmap.js`：Canvas 街区图，道路、建筑、河、雨/雾、玩家位置。
- 内景：20 个地点全部有定制房间与可查看点。
- 事件：集市日、宵禁、涨水、浓雾；关闭部分地点。
- 访问条件：`map_real`；入口顶栏「街区」或 `R`。
- 成就「街上的人」「走遍青梧」「熟人」。

### 31. 英文内容层
- `assets/js/data/en.js`：章节标题、幕标题、结局、20 个地点名。
- `EN_GUIDE`：41 节英文摘要；英文模式下附在章节末尾。
- `I18N` 启动时把 `EN_TITLES` 合并进词典，标题/结局/地点随语言切换。
- 说明：章节正文仍是中文；英文层是阅读指南，不是全文翻译。
- 入口：`?` 面板切换 English。

### 32. 回放剧场
- `assets/js/data/replay.js`：12 个关键场景，含背景、演员、镜头关键帧、字幕、主题与紧张度。
- `assets/js/engine/replay.js`：场景列表、时长、字幕时间轴、镜头插值。
- `assets/js/engine/replaystage.js`：Canvas 背景 + 演员 + 雨 + 颗粒 + 暗角 + 遮幅。
- 控制：播放 / 暂停、上一场 / 下一场、进度条、1× / 1.5× / 2×。
- 与音频：播放时切换主题与紧张度；与结局图谱共用结局解锁。
- 入口：顶栏「回放」或 `X`；成就「放映员」。

### 33. MOD SDK
- `assets/js/engine/modsdk.js`：`mq3-mod/1` 包格式、semver、版本范围、依赖拓扑、校验和。
- `assets/js/data/mods.js`：两个示例包（雨夜补遗 / 第七声注释）。
- 包结构：`manifest` + `content{ cases, clues, dialogues, townNotes }`。
- 校验：格式、id、版本、游戏版本、重复 id、依赖、案件唯一解、资源路径。
- 打包码 `MQMOD.`；安装到 `mq3_mods`；启停、删除、拓扑排序。
- 工坊案件可一键导出为 MOD。
- 入口：顶栏「MOD」或 `N`；成就「装订工」。

### 34. 挑战模式
- `assets/js/engine/challenge.js`：每日一案 / 五案冲刺 / 单案限时 / 一条线索。
- 案件由 `CASEGEN` 生成；单线索模式会搜索能锁定唯一凶手的线索子集。
- 计分：答对 100 + 剩余秒数 × 2；单线索额外 +120；答错 -25。
- 计时结束自动结算；本地榜 `mq3_challenge_scores` 保留前 30。
- 入口：顶栏「挑战」或 `Q`；成就「限时读者」「五案连破」。

### 35. 视觉重制
- 见 `docs/视觉重制.md`：色彩、封面、顶栏、羊皮纸阅读、画册、放映厅、动态层、236 幅资产与验收。
- `assets/css/atelier.css`：全屏封面、顶栏工具收纳、羊皮纸正文、面板背景、画册查看器、放映厅。
- `assets/js/engine/atelier.js`：顶栏分组与搜索、阅读进度、标题计数、入场。
- `assets/js/engine/slideshow.js`：195 张画面自动放映。
- `assets/js/engine/liveart.js`：封面光尘、章节雨雾、动态颗粒。

### 36. 图像玩法
- 证物记忆（`E`）：从章节 / 线索 / 街区图里抽 6 / 8 / 10 对，3D 翻牌，计时、步数、得分、本地最佳。
- 异常侦测（`F`）：6 个场景左右并排，点中三处被改动的位置；提示、换一张、计时、得分。
- 证物拼图（`Z`）：3×3 / 4×4 / 5×5，点击两块交换位置；看原图、换图、计时、步数、得分。
- 入口都在顶栏工具面板；成就「过目不忘」「目击者」「拼图师」。
- 图片：`assets/img/spot/` 6 张改动图；场景数据 `assets/js/data/spot_data.js`。

### 37. 阅读工具条
- 章节页内置：字号 A− / A＋、行距 − / ＋、宽幅、章节书签。
- 字号范围 85–135%，行距 1.7–2.6，宽幅把 `shell` 扩到 1140px。
- 书签保存在 `MG.meta.bookmarks`，章节列表显示 `★ 书签`。
- 所有设置写入 `MG.settings`，下次打开沿用。

### 38. 分镜剧场
- 按 `A`：41 节章节画板，每节三个镜头（全景 / 推近 / 偏移）。
- 4.2 秒自动换镜，可暂停、上一镜 / 下一镜、上节 / 下节。
- 镜头用 CSS `background-size` + `background-position` + Ken Burns 推拉。
- 自动播放与手动切换在 41 节之间循环。

### 39. 夜绘画室
- 顶栏工具面板打开；六套场景：雾中庄园、断桥夜水、旧书房、雨窗、夜林、黑潮。
- Canvas 1280×720 实时绘制天空、月亮、剪影、雾、雨、飞鸟、水面、书架等。
- 雨 / 雾 / 速度滑杆；重绘会更换随机种子与构图。
- 保存 PNG 用 `toDataURL` 导出当前帧。

### 40. 暗房
- 顶栏工具面板打开；图片来自画册 / 章节 / 线索 / 街区 / 内景。
- 六套显影预设：原片、黑白、旧相、血色、冷夜、幽影。
- 滑杆：曝光、对比、饱和、色温、颗粒、暗角、漏光。
- 原片对比、上下张、暂停、保存 PNG。

### 41. 影像长廊
- 顶栏工具面板打开；195 张可放映画面，每页 18 张。
- CSS 3D 圆廊：`rotateY + translateZ`，自动旋转、拖拽、前后分组。
- 点击卡片先关闭长廊，再打开画册查看器；支持缩放、拖动、翻页。
- 「暂停旋转」可停止自动转动，便于细看。

### 42. 画坊
- 顶栏工具面板打开；可重画 41 张章节画板 / 94 张线索卡。
- Canvas 直接绘制：渐变、月亮、场景剪影、雨、雾、颗粒、暗角。
- 种子控制构图；上一张 / 下一张 / 重画 / 保存 PNG。
- 新成就「造画师」，成就 69 → 70。

## 扩展指南

### 加一条线索
1. 在 `clues.js` 的 `CLUES` 里加 `{ t, g, d }`，`g ∈ book|real|old|synth`。
2. 在某个谜题 / 热点 / 问答 / 推演配方里引用它。
3. 运行 `node tools/validate.js`，确认没有"无来源"。

### 加一个场景
在 `scenes.js` 对应地图里加 `{ name, x, y, w, h, body, hot, questions }`，
坐标是百分比。热点 `id` 必须全局唯一，问答人物名也需唯一。

### 加一个谜题
在章节或热点上挂 `puzzle: { id, type, title, q, answer, hints, clue }`。
`id` 全局唯一；`order` 的 `answer` 必须恰好包含 `items` 的全部 id。

### 加一个结局
1. 在 `ENDINGS` 里加 `body(ctx)`，`ctx` 提供 `flag` / `hasClue` / `hasItem`。
2. 在 `resolveEnding` 或 `renderAccuse` 里决定触发条件。
3. 更新 `ENDINGS` 数量相关文案（图鉴、成就阈值会自动跟随）。

### 加一位可对话人物
1. 在 `dialogues.js` 里加一个以人物名为 key 的条目（`who` 必须与场景的 `person` 一致）。
2. 准备一张肖像放进 `assets/img/`，填到 `img`。
3. 话题的 `need` 可以组合章节、线索、旗标、证物与信任门槛。
4. 运行校验器，确认话题 id 唯一、引用的线索/证物存在。

### 加一幅插画
1. 在 `tools/art/generate_art.py` 里加一个 `scene_*` 函数，复用 `Base` 与 `painterly`。
2. 输出到 `assets/img/`，在 `ACTS[].art`、`MAPS[].art`、`CHAPTERS[].art` 或
   `GALLERY` 中引用。
3. `GALLERY` 的 `need` 决定解锁条件。

### 加一位搭档 / 一条留言
1. 在 `companions.js` 的 `COMPANIONS` 里加 `{ who, role, img, need, greet, observe, narrow, success, fail }`。
   `who` 必须存在于 `DIALOGUES`。
2. 在 `MESSAGES` 里加 `{ id, who, at, need, text }`，`need` 支持章节、线索、旗标。
3. 运行校验器，会检查立绘、条件与引用。

## 校验

```bash
node tools/validate.js
```

会检查：章节/场景结构、谜题 id 唯一性与答案合法性、房间边界与重叠、
线索来源与引用、证物来源、推演配方、章节门禁可达性、结局判定矩阵。

开发期另有 jsdom 端到端测试（432 项 UI 断言 + 31 项全收集通关断言），
不随发布包分发。

## 兼容性与已知限制

- 需要支持 `localStorage`、`Canvas 2D`、`Web Audio` 的现代浏览器（Edge/Chrome/Firefox/Safari）。
- `file://` 下浏览器仍允许本地存储；若使用了严格的隐私模式可能禁用，游戏会提示改用存档码。
- 音频需要一次用户交互后才能启动（浏览器自动播放策略）。
- 没有外部字体与音频文件，完全离线；字体回退到系统宋体。
- 存档与浏览器配置文件绑定，不写入游戏目录。

## 版权

本项目为独立同人性质创作，致敬《喜鹊谋杀案》（Magpie Murders）。
除明确标注的致敬关系外，全部文本、人物、谜题、代码版权归本项目作者所有。
请勿用于商业发行。
