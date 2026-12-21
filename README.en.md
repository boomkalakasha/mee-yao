# Mee-Yao · Snowline Last Train

<img src="assets/brand/boomkalakasha/watermark-auto.svg" width="288" alt="BOOMKALAKASHA series wordmark">

[简体中文](README.md) · English · [Private rooms](#private-rooms) · [Saves and upgrades](#saves-and-upgrades) · [Install and download](#install-and-download)

The last snowy night cable car is leaving. Guide Goldie (festive scarf & bell), Bailey (red beanie & shades), and Boss (reindeer headphones) through **eight snowy night stations and two Boss fights** (**落雪候车台**, **暖灯检票夹层**, **双月台 · 雪夜末班车**, **冰桥高架**, **铁匣车库 · 蒸汽机甲 Boss**, **钟楼升降廊**, **寒星信号塔**, and **零点总站 · 霜岚除雪巨兽 Final Boss**) with one recording chip. v2.1.0 adds a WebGL2 3D astrolabe hero, co-op empty-AI seat takeover, a network-first PWA Service Worker, and lossless legacy 3-station save migration, alongside the 60-second **Snowy Gift Toss** side-mode and 5-dimension Honor Wall. Goldie’s swipe can knock a teammate off a ledge or launch a braced teammate across a broken bridge. Switch between all three cats in solo play, or split up with one or two friends to work the plates, levers, and Boss shields. The game interface is in Simplified Chinese.

**[Play online](https://boomkalakasha.fun/)** · [Download the complete game and play offline](https://github.com/boomkalakasha/mee-yao/releases/latest/download/Mee-Yao.html) · [Game file in this source revision](index.html)

![Three festive cats on a snowy night station platform: Goldie in a red scarf and bell, Bailey in a red beanie and sunglasses, and Boss in reindeer headphones](assets/cover.jpg)

## Cross your first bridge

1. Choose **Play online** above, or download the complete HTML and open it in desktop Chrome or Edge. The offline file includes the warm-up snow tutorial, all eight stations (with two Boss fights, moving platforms, periodic gusts, and mid-stage checkpoints), WebGL2 hero visuals, Christmas cat outfits, the Snowy Gift Toss mini-game, artwork, and winter music-box audio.
2. Click **开始行动** (start): first-time players enter **启程雪夜教学站** (a guided five-step tutorial that can be skipped anytime) and grab the glowing **圣诞通关猫条** (cat treat) at the exit; tap **提示** in any stage for step-by-step clear hints.
3. At the first station (**落雪候车台**), press **3** to switch to Boss, tap **K** to brace facing Goldie, press **1** to switch back to Goldie, then tap **J** to launch Boss onto the brass plate and lower the bridge. Bring all three cats and the chip to the exit and press **E** to claim the cat treat.

![Goldie launches Boss from the left ledge toward the bridge plate at the snowy platform](docs/game/station-relay.png)

| Action | Keyboard |
| --- | --- |
| Move, jump, dash | Arrow keys or A / D to move, Space to jump, Shift to dash |
| Switch cats in solo | 1 for Goldie, 2 for Bailey, 3 for Boss |
| Attack | J. Hold to charge Goldie’s swipe. Bailey slides and Boss sends a sound wave in both directions |
| Brace | Face a teammate, stand still and tap K. Tap again to release |
| Interact or rescue | E to use levers, toss or hand over the chip, or board. Hold E beside a fallen teammate to revive them |
| Solo orders and pause | Hold Tab to order a cat to follow, stay or brace. Esc pauses and opens hints |

Touch controls adapt to both portrait and landscape screens with a floating left virtual joystick, an ergonomic right thumb-arc button cluster, long-press context-menu protection during play (keeping input paste working), and automatic fullscreen with a top-right toggle on standalone mobile browsers. In solo play, tap a portrait to switch cats or hold it to give orders. If you miss the first car, you can catch the next one.

## Private rooms

Start the room service below and open its game page. Choose **好友房间** (friends), pick a starting checkpoint, create a room and send your friends **the same game URL and the seven-character invitation code**. Each guest takes a cat at a safe foothold. Two players share the journey with one AI partner, or three players each control one cat; you can also open a room solo and press **1–3** (or tap crew cards) to take over any unclaimed AI cat (control returns automatically when a friend joins). **Only the room host can give orders to an unclaimed AI cat.**

Choose **队伍 / 挑战** (team / challenge) to invite another human to a best-of-three duel across 4 arcade mini-games (**暗号猜拳** RPS, **九路五子棋** 9×9 Gomoku, **电台抢拍王** Beat Rush, and **重力四子棋** Connect-4). They have 20 seconds to accept or decline. The challenged player chooses the opening game, then the previous loser chooses the next, and draws replay the same game. Co-op clears also present humorous multi-category MVP award cards for all three cats.

![Goldie and Bailey’s first round of five-in-a-row, after six alternating placements on the nine-by-nine board](docs/game/duel-board.png)

After the match the winner has **120 seconds** of protection against the loser. A hit that would have taken a heart from the winner costs the loser one heart, at most once per strike. A successful relay or a hit during an existing invulnerability window does not trigger the penalty. The third cat and environmental damage follow the usual rules. A rematch replaces that pair’s protection. Time keeps passing across stations and disconnects. Cancelled or timed-out matches grant no reward.

Reloading the same tab lets you reconnect during a 45-second seat reservation. Each game choice or move allows 45 seconds. Disconnects can pause a duel for a total of 15 seconds. When the host leaves, an online teammate takes over.

## Saves and upgrades

| What you want to do | In the game |
| --- | --- |
| Start a room from solo progress | In **好友房间**, choose the current solo save under **建房起点**. The team begins at that station entrance with the earlier tickets |
| Continue a cooperative journey | Choose **最近联机** to create a new room from your most recent cooperative checkpoint. Your browser keeps the station entrance and completed tickets. Health, seats, duel rewards and room codes belong to the live room |
| Take a room checkpoint back to solo | When leaving a room or from the friends lobby, choose the checkpoint transfer and confirm. It opens a separate solo copy. Replacing an existing copy requires confirmation. Your original solo slot stays intact. You can also copy the ticket after finishing the campaign |
| Return to the original solo slot | Choose **切回单人原档** on the title screen. You can switch back to the cooperative copy later. JSON export and import in settings affect only the selected solo slot |

Before upgrading, export each solo slot you want to keep from **设置与存档**. Legacy 3-station v1 saves migrate losslessly into the 8-station structure (a completed 3-station save automatically unlocks Station 4 while preserving all prior tickets and preferences), while multiplayer duel/MVP honors stay isolated in the third storage slot (`mee-yao.online-stats.v1`). The online Service Worker now uses a network-first strategy so updates apply immediately while offline reloads continue working from cache. Import a backup after changing browser, device, downloaded file path or game URL. Live rooms run in process memory. Restarting the service ends active rooms and releases the old codes. Let everyone reach a new station entrance before upgrading or rolling back.

## Install and download

<!-- icarus-release-fact: dynamic -->
[Latest GitHub Release](https://github.com/boomkalakasha/mee-yao/releases/latest) · [Complete release history](https://github.com/boomkalakasha/mee-yao/releases)

| v2.1.0 artifact | What to do with it |
| --- | --- |
| [Source and prebuilt game ZIP](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/Mee-Yao-v2.1.0.zip) | Extract and open `index.html` for solo play, or start rooms with Node.js |
| [Linux amd64 room image tar](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/Mee-Yao-Rooms-v2.1.0-linux-amd64.tar) | Load the prebuilt multiplayer container |
| [SHA-256 checksums](https://github.com/boomkalakasha/mee-yao/releases/download/v2.1.0/SHA256SUMS.txt) | Compare a download with `sha256sum filename` or PowerShell’s `Get-FileHash filename` |

**Run with Node.js.** Use Node.js 20 or newer and run these commands from the extracted folder containing `package.json`.

```sh
npm ci --ignore-scripts
npm run build
npm run rooms
```

Open the [local room service](http://127.0.0.1:18982/) in two tabs to try creating and joining a room. For a solo-only web page, use `npm start` and open the [local solo station](http://127.0.0.1:18741/).

**Run with Docker.** On Linux amd64 or a compatible Docker installation, use:

```sh
docker load -i Mee-Yao-Rooms-v2.1.0-linux-amd64.tar
docker run --rm -p 127.0.0.1:18982:18742 -e GAME_ORIGIN=http://127.0.0.1:18982 mee-yao-rooms:2.1.0
```

To build that image locally, run `docker build -t mee-yao-rooms:2.1.0 .`. The container listens on port 18742, mapped to 18982 in this example. For multiple devices, share a reachable game URL and set `GAME_ORIGIN` to the exact browser origin (and optional space-separated `EXTRA_ORIGINS` for multi-origin LAN/tunnel access). When running behind reverse proxies, set `TRUST_PROXY_HOPS` (`0` by default, valid `0–5`) to keep per-client rate limits isolated. The game page and the `/rooms` WebSocket share the origin allowlist. HTTPS games use WSS. For TLS directly in the service, set both `TLS_CERT` and `TLS_KEY`. Serving only `index.html` and `sw.js` from the same static directory supports solo play. Multiplayer needs the room service.

## Development and feedback

Run `npm test` to check game logic, duel plugins, saves (including legacy 3-station migration) and room rules. Run `npm run test:rooms:campaign` to clear the opening three stations into Station 4 and verify Final Boss room sync with three independent clients. To exercise the browser interface, install Playwright and Chromium in your development copy:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
npm run test:browser:online
```

[Report a game issue](https://github.com/boomkalakasha/mee-yao/issues) · [Security reporting](SECURITY.md) · [Game artwork and attribution](docs/game/artwork.md) · [MIT License](LICENSE)
