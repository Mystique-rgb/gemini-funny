# 动画避坑、运动学参数与 Windows 执行速查表

## 1. 2D 屏幕坐标系 IK 弯曲方向（严禁手脚同向）

在 HTML5 Canvas（Y 向下、角色面朝右 `+X`）的解析二连杆 IK `solveIK(x0, y0, tx, ty, l1, l2, bendDir)` 中：
- **膝盖**（髋 → 脚）：`bendDir = -1`（膝盖自然向**前 `+X`**弯曲）。
- **手肘**（肩 → 手）：`bendDir = +1`（手肘自然向**后 `-X` / 向下 `+Y`**弯曲）。

## 2. 生物力学步态核心规则（消除太空步 & 溜冰）

单个脚周期 `u ∈ [0, 1)`（后脚相位 `(u + 0.5) % 1`）：
- **支撑相 `u < stanceFrac`**（walk `0.54` / climb `0.58` / sprint `0.36`）：
  - `x = lerp(+stride, -stride, u / stanceFrac)`（脚贴地向后蹬推）
  - `y = x * Math.tan(groundSlope) - heelLift`（斜坡贴地对齐）
  - 脚踝角度：前 14% 脚跟着地微翘（`-0.34 → 0`），中段贴平，后 22% 蹬离抬跟（`0 → +0.46`）。
- **摆动相 `u >= stanceFrac`**：
  - `x = lerp(-stride, +stride, easeInOutQuad(w))`（离地屈膝前迈）
  - `y = x * Math.tan(groundSlope) - Math.sin(Math.pow(w, 0.82) * Math.PI) * lift`
- **重心双频起伏**：`stepU = (u * 2) % 1`，`hipRise = -Math.cos(stepU * TAU - 0.95) * bobAmp`（触地缓冲最低、单腿过中点最高）。
- **位移锁频**：用 `distanceTraveled / (stride * 0.72)` 驱动 `phase`，彻底消除脚底打滑。

## 3. 锁链红牌与密集文字防穿帮

- **红牌永不倒置**：
  ```js
  let ang = Math.atan2(p2.y - p.y, p2.x - p.x);
  if (ang > Math.PI / 2) ang -= Math.PI;
  if (ang < -Math.PI / 2) ang += Math.PI;
  ```
- **双通道分层绘制**：先循环绘制所有金属链环（`layer: 'links'`），再循环叠绘所有猩红牌（`layer: 'plaque'`），杜绝链环压文字。
- **箭雨 / 负念词泳道**：按左右两侧预分配离散 Y 坐标泳道，避免随机重叠。

## 4. Windows MotionHarness 隔离缓存与守护预览命令

```powershell
# 1. 创建独占权限私有目录（首次执行，或复用已解压完成的干净缓存目录）
New-Item -ItemType Directory -Force -Path "$priv\cache","$priv\local" | Out-Null
icacls $priv /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null

# 2. 注入环境变量并直调 MotionHarness.exe（绕过 PowerShell .ps1 拦截）
$env:MH_CACHE_DIR = "$priv\cache"
$env:LOCALAPPDATA = "$priv\local"
$env:MH_NO_UPDATE_NOTIFIER = "1"
$mhExe = 'C:\Users\79420\AppData\Local\Programs\nodejs\node_modules\@motionharness\cli\node_modules\@motionharness\cli-win32-x64\bin\MotionHarness.exe'

# 3. 抽帧视觉验收（后台静默不弹窗）
$env:MH_NO_BROWSER = "1"
& $mhExe preview --project "<projDir>" --times '[1.8,3.12,13.0,26.0,36.8,50.4,53.3,60.5]' --contact-sheet --output-dir "<projDir>\.tmp\previews\p1"

# 4. 打开浏览器 Studio 实时预览（必须在 IsDaemon: true 下常驻防断开！）
Remove-Item Env:\MH_NO_BROWSER -ErrorAction SilentlyContinue
& $mhExe open --project "<projDir>" --browser
while ($true) { Start-Sleep -Seconds 30 }
```

## 5. Headless Chrome 导出 2400×3200（3:4）高清封面命令

Windows PowerShell 需使用 `Start-Process -Wait` 与独立 `--user-data-dir` 防止移交至已有 Chrome 进程而漏写文件：

```powershell
$chrome = 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'
$argsList = @(
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  "--user-data-dir=<projDir>\.tmp\chrome-cover",
  '--hide-scrollbars', '--virtual-time-budget=2000',
  '--window-size=1200,1600', '--force-device-scale-factor=2',
  "--screenshot=<projDir>\assets\cover_3x4.png",
  'file:///<projDir_slash>/cover/index.html'
)
Start-Process -FilePath $chrome -ArgumentList $argsList -Wait -PassThru -NoNewWindow | Out-Null
```
