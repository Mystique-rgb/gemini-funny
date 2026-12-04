---
name: stickman-vibe-workflow
description: >-
  End-to-end workspace workflow for producing epic dark-minimalist 16:9 stickman Vibe
  short films in MotionHarness (with biomechanical walk/climb/sprint IK, cinema VFX,
  dual-track procedural SFX, full-bleed subtitles, 3:4 vertical cover PNG, and Douyin
  publishing copy). Use when the user asks to create a stickman Vibe animation, dark
  motivational/philosophical stickman film, or similar MotionHarness stickman project
  in this workspace.
---

# 暗黑极简史诗火柴人 Vibe 短片工作流（本工作区专用）

将一段配音/音乐音频（或对标链接）转化为 **全画幅 16:9（1920×1080）高燃暗黑极简火柴人 MotionHarness 工程 + 浏览器实时预览 + 3:4 竖屏封面 + 抖音爆款文案** 的标准化实战流程。

> 完整代码避坑清单、IK/步态参数与 Windows 命令行模板见 [references/animation-pitfalls.md](./references/animation-pitfalls.md)。

---

## 阶段 1：对标拆解与音频测算

1. **参考画风速览**：若用户给出对标视频链接或抖音关键词（如 `火柴人动画vibe`），用 `ego-browser` 打开并抽取 5–8 张关键帧，提炼保留基因（如暖白发光火柴人、前后肢体明暗分层、暗黑虚空底、猩红标签锁链）与待超越痛点（如前 5 秒平淡、固定机位单调、缺情绪色温反转）。
2. **音频精测**：用 `ffprobe` 测精确时长，用 Python（`ffmpeg` + `numpy`）提取 RMS 能量包络与重音峰值，听写逐句台词起止秒数，确定分幕边界与重音卡点。

## 阶段 2：轻量创意对齐（3–5 问定案）

用 `ask_question` 逐一确认核心分叉（每题给推荐选项）：
1. **前 5 秒黄金钩子**（如破茧碎壳瞬爆 / 深渊悬线 / 巨碑反举）。
2. **全片叙事架构**（推荐：多幕跨空间电影调度 + 对比蒙太奇 + Impact Frame）。
3. **视觉进化与色温弧线**（推荐：保留暖白火柴人基因 + 物理流光围巾从残红燃至炽金 + `暗金 → 冰蓝孤夜 → 血红围攻 → 炽金破晓` 色温大反转）。
4. **字幕与空间文字交互**（推荐：全画幅无黑边 + 底部渐变轻托白宋体字幕 + 空间可交互大字/可震碎负念词箭雨）。
5. **双轨音效策略**（推荐：上传原音频 `0 dB` + 独立程序化电影音效轨 `-6 dB`）。

若用户触发 `/plan`，先产出完整分镜实施计划并获批再编码。

## 阶段 3：搭建 MotionHarness Standard 工程与双轨音效

1. **隔离缓存建工程（Windows 必守）**：使用当前用户独占权限私有目录（`icacls /inheritance:r`）注入 `MH_CACHE_DIR` 与 `LOCALAPPDATA`，直调 `MotionHarness.exe new <projDir>` 创建无构建依赖的 Standard 工程。
2. **配置全画幅 `mh.json`**：`1920×1080`、`30 fps`、`duration` 严格对齐音频总秒数；配置双轨 `audio`（主轨 `assets/narration_bgm.mp3` @ `0 dB`，辅轨 `assets/sfx_cinematic.wav` @ `-6 dB`）。
3. **合成程序化电影音效轨**：用 `scripts/gen_sfx.py`（`numpy` + `scipy.signal` 固定种子）按各幕重音时间点合成立体声 WAV（心跳、碎壳、断链、风雪、箭雨晶裂、Riser、低频 Bass Drop、破晓和弦），用 `ffprobe` 校验精确时长与双声道格式。

## 阶段 4：编写 6 幕确定性动画引擎（核心质量红线）

模块化组织 `src/`：`core/math.js`、`core/timeline.js`、`entities/stickman.js`、`vfx/effects.js`、`acts/act1..N.js`、`scene.js`。开发时必须遵守以下 5 条实测红线（细节见 [animation-pitfalls.md](./references/animation-pitfalls.md)）：

1. **人体工学 IK 方向**：在 2D 屏幕坐标（Y 向下、朝右 +X）中，膝盖向前弯（`bendDir = -1`），**肘部必须向后/向下弯（`bendDir = +1`）**，严禁手肘反折。
2. **生物力学步态（零太空步 / 零滑步）**：
   - **支撑相**（脚贴地匀速从 `+stride` 推至 `-stride`）+ **摆动相**（离地屈膝从 `-stride` 弧线迈至 `+stride`）；
   - **重心波**：触地缓冲最低、单腿过中点最高；
   - **脚踝滚转**：脚跟着地微翘 → 贴平 → 蹬离抬跟；
   - **步频锁位移 + 斜坡贴地**：步态相位由实际移动像素换算，爬坡必须传 `groundSlope` 使双脚贴合斜坡面。
3. **全画幅无黑边 + 安全字幕**：
   - 不画上下遮幅黑条；聚光灯顶端点（`topY: -120`）、落雷起点与山坡底边均延伸至画框外缘；
   - 底部仅用柔和透明渐变遮罩托底居中白宋体字幕（关键词暖金高亮）。
4. **电影级质感特效标配**：
   - 主角暖白前肢叠加白色高光内芯 + 暗灰后肢分层 + 胸口星芒光核 + 围巾尾端流光火星；
   - 高潮拍点标配 **2–3 帧黑白反色 Impact Frame**、**变形宽银幕横向眩光（Anamorphic Flare）**、**火花喷射**、**体积地雾**、**1.8x 前景散景**，融合 `code-animation-prompts` 的 `O75` 聚光、`O96` 火球光环与 `A5` 文字粒子散聚。
5. **穿帮预防**：锁链红牌角度归一化至 `[-π/2, π/2]` 防倒置，先绘全量链环再统一绘红牌防压字；密集弹幕/箭雨按纵向泳道分层防重叠；`prepareFrame(time)` 严禁等待 `requestAnimationFrame`，只用同步 `void root.offsetHeight;`。

## 阶段 5：抽帧实图验收与浏览器守护预览

1. **必做视觉巡检**：调用 `MotionHarness.exe preview --times '[...]' --contact-sheet --output-dir .tmp/previews/p1`，用 `read_file` 逐张核查全景帧 + 连续步态帧；重点检查双臂方向、步态贴地、红牌正反与压字、高缩放倍率下大字安全边距，发现缺陷当场精修并复检。
2. **常驻守护打开 Studio（默认先不导出）**：
   - 必须用 **`IsDaemon: true`** 的 PowerShell 命令运行 `MotionHarness.exe open --project <projDir> --browser; while ($true) { Start-Sleep -Seconds 30 }`，防止退出回收端口导致 `ERR_CONNECTION_REFUSED`。
   - 后续修改 `src/` 自动热重载；仅在用户明确要求导出时再执行 `mh render`。

## 阶段 6：配套 3:4 竖屏封面与抖音爆款文案

1. **3:4 高清封面（`2400×3200`）**：创建自包含 `cover/index.html`（复用正片画风：上部安全区主副标题 + 中部日出光环与英雄主体 + 下部裂崖与断链红牌），用 headless Chrome（`Start-Process -Wait` + 独立 `--user-data-dir` + `--force-device-scale-factor=2`）输出 `assets/cover_3x4.png`，并用 `read_file` 实图验收入库。
2. **抖音发布文案包**：在项目根目录输出 `douyin_copy.md`，提供 3 套差异化文案（情绪共鸣 / 短句炸裂 / 哲理留存）+ 精准流量标签 + 评论区置顶神评钩子。
