# 咪咦嗷 · 雪夜末班车（Mee-Yao · Snowline Last Train）

<img src="assets/brand/boomkalakasha/watermark-auto.svg" width="288" alt="BOOMKALAKASHA 系列字标">

简体中文 · [English](README.en.md) · [好友房间](#好友房间) · [存档与升级](#存档与升级) · [安装与制品](#安装与制品)

雪夜末班缆车就要开了。Goldie（金项圈铃铛）、Bailey（圣诞帽墨镜）和 Boss（驯鹿耳机）要带着一枚录音芯片穿过**八座雪夜站台与两场 Boss 战**（落雪候车台、暖灯检票夹层、双月台 · 雪夜末班车、冰桥高架、**铁匣车库 · 蒸汽机甲 Boss**、钟楼升降廊、寒星信号塔、**零点总站 · 霜岚除雪巨兽终极 Boss**）。v2.1.0 同时带来首屏 WebGL2 3D 星盘特效、联机空位 AI 即时接管、网络优先 PWA 离线更新与旧版 3 站存档无损迁移，并保留**雪夜礼物投递屋**和 5 维荣誉墙。Goldie 一爪能把队友打下站台，也能把准备好接招的 Boss 送过断桥。你可以独自切换三只猫，也可以和一两位朋友分头踩踏板、拉闸、破盾赶车。

**[在线开玩](https://boomkalakasha.fun/)** · [下载完整游戏，离线开玩](https://github.com/boomkalakasha/mee-yao/releases/latest/download/Mee-Yao.html) · [当前源码中的游戏文件](index.html)

![雪夜站台上的圣诞三猫，Goldie 戴着红围巾铃铛，Bailey 戴着毛线帽与墨镜，Boss 戴着驯鹿耳机](assets/cover.jpg)

## 第一次过桥

1. 点上方「在线开玩」，或下载完整 HTML 后用桌面 Chrome 或 Edge 打开。离线文件包含启程雪夜教学站、八座雪夜站台（含双 Boss 战、移动平台、周期阵风与中继检查桩）、WebGL2 首屏星盘、圣诞三猫装扮、雪夜礼物投递屋、画面和冬日音乐盒音效。
2. 点击「开始行动」，首次会进入「启程雪夜教学站」按五步完成热身并领取出口的**圣诞通关猫条**（可随时跳过教学）；每关随时可点「提示」查看分步通关指引。
3. 第一站（落雪候车台）按 **3** 切到戴鹿角耳机的 Boss，它开场面向 Goldie，按 **K** 站稳接招；按 **1** 切回 Goldie，轻按 **J** 送它落上黄铜踏板放下断桥。接下来带齐三只猫与芯片抵达出口按 **E** 领取圣诞通关猫条。

![Goldie 从左岸出爪，Boss 腾空跃向落雪候车台右岸的放桥踏板](docs/game/station-relay.png)

| 操作 | 键盘 |
| --- | --- |
| 移动、跳跃、短扑 | 左右方向键或 A / D，空格跳跃，Shift 短扑 |
| 单人换猫 | 1 选 Goldie，2 选 Bailey，3 选 Boss |
| 出招 | J。Goldie 可蓄力横扫，Bailey 滑铲，Boss 发出双向声浪 |
| 接招 | 站定面朝伙伴，按 K。再按一次解除 |
| 互动或救援 | E 拉闸、交接或轻抛芯片、登车。靠近倒地伙伴，按住 E 救援 |
| 单人指挥、暂停 | 按住 Tab 安排跟随、留守或接招，Esc 暂停并查看提示 |

触屏同时适配竖屏与横屏，提供左侧悬浮虚拟摇杆、右侧拇指弧形动作按键、防长按菜单干扰（保留输入框粘贴）及独立入口自动全屏与右上角全屏切换。单人游戏中轻点头像换猫，长按头像布置指令。错过首班车还可以等下一班。通关或从主菜单也可进入支线**雪夜礼物投递屋**体验 60 秒斜抛送礼挑战，并在「车票夹 / 荣誉墙」查看竞速、连击接力、失误、三猫个人与支线战绩 5 维榜单。

## 好友房间

先按下文启动房间服务，再打开它提供的游戏网页。点「好友房间」，选择建房起点，创建房间，把**同一个游戏网址和七位邀请码**发给朋友。对方输入邀请码后，在安全落脚点接过一只猫。两人带一只 AI，三人各控一只；单人也可开房，并可按 **1–3** 或点下方猫卡随时接管空位 AI（真实好友入房后自动归还控制权）。**只有房主可以给空闲 AI 下指令。**

打开「队伍 / 挑战」邀请一位真人队友，在 4 款 1v1 游乐项目中展开三局两胜对决（暗号猜拳、九路五子棋、电台抢拍王、重力四子棋）。对方有 20 秒接受或拒绝；接受后由被挑战者选首局项目，上一局的败者选下一项，平局重打，先赢两局结束整场。两只参赛猫及随身芯片留在站台，第三位队友仍可行动或旁观；对决开始后需双方同意才会提前取消且无赛后权益；联机通关后还会为三只猫颁发热烈有趣的多维 MVP 颁奖卡。

![Goldie 对 Bailey 的第一局九路五子棋，双方已交替落下六枚棋子](docs/game/duel-board.png)

胜者返回原房后有 **120 秒**保护。败方原本会打掉胜方一心的一击，改为败方自己失去一心，同一击最多反扣一次。正确接招和已有无敌帧都不会触发反扣。第三只猫与环境伤害沿用普通规则。复赛会更新这一对猫的胜负关系，过关和掉线期间照常计时。取消或超时不会发奖。

刷新原标签页后可在 45 秒保留期内重连。对决选项目或出手限时 45 秒，每场累计可因掉线暂停 15 秒。房主离开后由在线队友接任。

## 存档与升级

| 想继续哪段行程 | 怎么做 |
| --- | --- |
| 从单人进度建房 | 在「好友房间」的「建房起点」选当前单人档，再创建房间。队伍从该站入口和此前取得的车票开始 |
| 继续此前的合作进度 | 选「最近联机」建新房。浏览器单独保留最近的联机检查点，包含站台入口和已完成车票。血量、席位、对决保护和房码属于原房间 |
| 联机进度带回单人 | 在离房或好友大厅选择将联机检查点转入单人，确认后进入独立副本。已有副本会在确认后替换，单人原档始终保留。通关后可复制车票 |
| 切回原来的单人档 | 主菜单选择「切回单人原档」。还可切回联机副本。设置中的 JSON 导出和导入只作用于当前选择的槽位 |

升级前在「设置与存档」导出需要保留的单人槽。旧版 3 站 v1 单人档会自动无损迁移至 8 站结构（已通关第 3 站的老存档自动解锁第 4 站，原车票与设置完整保留）；换浏览器、设备、下载文件路径或游戏网址后，可在新位置导入备份。联机荣誉统计独立保存于第三存储槽，不污染单人原档与副本。在线版 Service Worker 采用网络优先策略，有网更新即时生效，断网仍可离线游玩。活动房间存在服务内存中；重启会结束房间并释放原码，先让队友走到下个站台入口，再停服升级或切回旧制品。

## 安装与制品

<!-- icarus-release-fact: dynamic -->
[最新 GitHub Release](https://github.com/boomkalakasha/mee-yao/releases/latest) · [全部版本](https://github.com/boomkalakasha/mee-yao/releases)

| v2.1.0 制品 | 适用场景 |
| --- | --- |
| [完整源码与预构建游戏 ZIP](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/Mee-Yao-v2.1.0.zip) | 解压后打开 `index.html` 单玩，或用 Node.js 启动房间 |
| [Linux amd64 房间镜像 tar](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/Mee-Yao-Rooms-v2.1.0-linux-amd64.tar) | 导入已构建镜像，运行多人版 |
| [SHA-256 校验清单](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/SHA256SUMS.txt) | 下载后用 `sha256sum 文件名` 或 PowerShell 的 `Get-FileHash 文件名` 对照 |

**用 Node.js 运行。** 准备 Node.js 20 或更新版本，在解压后含 `package.json` 的目录执行：

```sh
npm ci --ignore-scripts
npm run build
npm run rooms
```

打开 [本机房间服务](http://127.0.0.1:18982/)，用两个标签页走一遍建房和入房。若只想在本机网页测试单人游戏，另可用 `npm start` 打开 [本机单人站台](http://127.0.0.1:18741/)。

**用 Docker 运行。** 在 Linux amd64 或兼容的 Docker 环境中执行：

```sh
docker load -i Mee-Yao-Rooms-v2.1.0-linux-amd64.tar
docker run --rm -p 127.0.0.1:18982:18742 -e GAME_ORIGIN=http://127.0.0.1:18982 mee-yao-rooms:2.1.0
```

从源码构建同一入口使用 `docker build -t mee-yao-rooms:2.1.0 .`。容器内监听 18742，本机示例映射到 18982。邀请其他设备时，给玩家同一个可达的游戏网址，并设置 `GAME_ORIGIN` 为准确的游戏 origin；若需要同时允许局域网或内网穿透的多 origin 访问，可通过 `EXTRA_ORIGINS`（空格分隔的完整 origin）放行。页面与 `/rooms` 共用允许列表。位于反向代理之后时可按可信代理层数设置 `TRUST_PROXY_HOPS`（默认 `0`，范围 `0–5`）以隔离不同真实访客限流。HTTPS 游戏通过 WSS 连接；直接启用 TLS 时同时提供 `TLS_CERT` 和 `TLS_KEY`。只部署 `index.html` 和同目录 `sw.js` 可提供单人静态游戏，多人模式需要运行房间服务。

## 开发与反馈

`npm test` 复验逻辑、对决插件、存档（含旧版 3 站迁移）和房间规则。运行 `npm run test:rooms:campaign` 可让三个独立客户端协作打通前三站进入第四站并验证终局 Boss 房同步。浏览器验收需先运行以下命令：

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
npm run test:browser:online
```

[问题反馈](https://github.com/boomkalakasha/mee-yao/issues) · [安全报告](SECURITY.md) · [游戏与美术来源](docs/game/artwork.md) · [MIT 许可证](LICENSE)
