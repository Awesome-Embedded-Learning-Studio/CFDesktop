---
title: AELS 跨仓依赖登记
description: CFDesktop 消费的 AELS 组织独立仓（含拟新建）的跨仓依赖与接口契约
---

# AELS 跨仓依赖登记

> **创建日期**: 2026-06-29
> **用途**: 登记 CFDesktop 消费的 AELS 组织独立仓（含拟新建）的依赖关系与接口契约。
> 这些能力横跨多板可复用、解耦于桌面框架内部，按 QuarkWidgets / aex 范式独立成仓。
> **原则**: 桌面 shell 只持有薄接口，真实后端在独立仓；不在 shell 里耦合系统栈。

## 背景：AELS 组织已有可复用仓（不重造）

| 仓 | 作用 | CFDesktop 关系 |
|----|------|----------------|
| **QuarkWidgets** | 跨项目统一 Qt 组件基座（MD3 五层 pipeline） | 已通过 submodule `third_party/QuarkWidgets/` 消费（CMake 目标 `QuarkWidgets::quarkwidgets`） |
| **aex** | 轻量 C++ 扩展库 | 2026-12-05 起 vendor 进主仓 `third_party/aex/`（只读镜像），不再是 submodule。来源与约定见下方「四、aex vendor 记录」 |
| **miniwget** | 现代 C++ mini wget | aels-apprepo 下载层复用 |
| **imx-forge / rk-forge** | 板级 uboot/kernel/rootfs 补丁 | aels-ota 双 rootfs A/B 切换承载于此 |
| **lightroot** | 现代化 BuildRoot（根文件系统构建） | 与 OTA/部署同层 |
| **edgecv** | OpenCV 封装（desktop + embedded） | 相机/图像应用可选依赖 |
| **bareline** | 嵌入式+PC CLI 交互框架 | 终端 App 的 pty 层可借鉴 |
| **CF-Gallery** | 摄影静物壁纸静态资源包（CC BY-NC-ND 4.0，VitePress 收录站） | **非构建依赖**：运行时动态发现——资源包安装到 `<desktop_active_root>/Wallpapers/<pack>/`（默认 `~/desktop/Wallpapers/`），桌面在主图源（配置的 `source_path` 或 `Pictures/`）为空时回退到递归扫描这个目录。CFDesktop 零编译期耦合（**无 submodule、无 `#ifdef`、无 CMake option**）；图片绝不进二进制，「开关」=是否安装了该资源包。2026-12-05 起搬进主仓 `assets/`，站点由主仓 CI 一起发，见下方第五节 CFDeskit / CF-Gallery 搬入记录。 |
| **CFDeskit** | 桌面小应用集（calculator、noter、alarm_clock、calendar、system_state，各自独立可执行，Qt6 + QuarkWidgets，MIT） | 2026-12-05 起搬进主仓 `apps/`，随主仓一起构建（`CFDESKTOP_BUILD_APPS`，默认 ON），部署到 `<desktop_active_root>/apps/<id>/` 后由 `AppDiscoverer` 发现，见下方第五节 CFDeskit / CF-Gallery 搬入记录 |

---

## 一、拟新建仓清单（按优先级）

### 1. `aels-i18n`（最优先）

> **为什么独立**：CJK 字体子集化 + fontconfig fallback 是命脉级共用能力（Noto CJK 动辄 20MB+，超 i.MX6ULL 的 eMMC/RAM 预算），横切 CFDesktop + CCIMXDesktop + QuarkWidgets 三方。

**职责范围**:
- Qt i18n 流程：`tr()` 收词 → `lrelease` 生成 `.qm` → `QTranslator` 加载/语言切换 → 运行时切语言重刷
- locale 子系统：语言/区域/时区/数字日期格式（`QLocale` 接线）
- **CJK 字体子集化工具链**（`fonttools pyftsubset`）：按实际用字裁剪字体包
- fontconfig 精简配置 Profile + fallback 链

**接口契约（CFDesktop 消费侧）**:
- CFDesktop 只做设置 App 的「语言/字体」入口接线；引擎本体在本仓
- 桌面通过 MD3 typography token 的 fontFamily 查询消费字体（已在用）
- 消除 CCIMXDesktop ~45 处硬编码 CJK 字面量（迁移到 `tr()`）

**6ULL 取舍**：字体必须子集化；优先点阵/嵌入式字体；locale 切换零成本。

---

### 2. `aels-power-thermal`

> **为什么独立**：电源/热管理横跨 i.MX6ULL / i.MX8 / RK3399 / PC 多板，内核是「读 sysfs → profile 推理 → 写 sysfs」，与具体桌面壳解耦。塞进 CFDesktop 会把框架与板级 sysfs 绑死。

**职责范围**:
- 统一接口：`IPowerManager` / `IThermalManager` / `IBrightness`
- 策略链：按 profile（suspend / dim / 降频 / AC-电池分档）决策
- sysfs 后端实现：`/sys/class/backlight/`、`/sys/class/power_supply/`、`/sys/class/thermal/`、cpufreq governor

**接口契约（CFDesktop 消费侧）**:
- 控制中心亮度滑条 → `IBrightness::set(value)`
- 设置 App display 面板 → 背光/缩放
- 锁屏息屏超时 → `IPowerManager` 联动
- 会话电源动作（注销/重启/关机）执行层 → 本仓（Linux/嵌入式走 `reboot(2)`/`poweroff(2)` syscall + sync，**不依赖 systemd**）

**移植来源**：CCIMXDesktop `builtin/core/backlight/` 全家（`BacklightController` + `BacklightControllerImpl` 抽象基类 + `ArmPlatformBacklightController` sysfs 实现 + `PesudoLightController` 桩 + Singleton），几乎零改动提升为通用框架（剥离 `desktop_settings.h`/`ARM_BUILD` 宏依赖）。

---

### 3. `aels-network`

> **为什么独立**：WiFi 扫描/连接/热点需 wpa_supplicant / NetworkManager / connman 桥接，与桌面三层框架内核无关且横跨两板。真后端不该塞 shell（违反框架纯净），又比 utils 重。

**职责范围**:
- 统一接口：扫描 / 连接 / 断开 / 热点 / 状态 / IP-DNS 配置
- 平台分 backend：PC 走 NetworkManager（D-Bus）、6ULL 走 `wpa_cli` 命令行、有线静态配置

**接口契约（CFDesktop 消费侧）**:
- 状态栏 WiFi 角标 → 连通性三态（online/local/disconnected）
- 控制中心 WiFi 瓦片 → 开关 + 扫描列表
- 设置 App 网络面板 → 连接管理 / IP 配置

**移植来源**：CCIMXDesktop `netability_scanner`（连通性三态监测，6ULL 已实战验证）重构进状态子模块；诊断工具 NetHelper 作 extern 策展应用。wpa_supplicant/nm 桥接后端需新写。

**6ULL 取舍**：多为有线/静态 IP 工业场景，WiFi 非刚需；若需 WiFi 用 USB 模块 + `wpa_cli`；热点 NAT 转发在单核 528MHz 偏吃力，建议 P2/defer。

---

### 4. `aels-imagedocs`

> **为什么独立**：看图/画板/PDF 三应用与宿主桌面零耦合（仅 link Qt Core/Widgets），独立成仓既服务 CFDesktop 也给未来 Qt 桌面复用。

**职责范围**:
- 看图器（缩放/旋转/格式）
- 画板（`QGraphicsScene`）
- **mupdf-Qt 适配层**（`mupdf_adapter`，最有价值资产）+ PDF 阅读器

**接口契约（CFDesktop 消费侧）**:
- launcher 注册 + 文件管理器 MIME「打开方式」调用
- HWTier 友好渲染降级（大图走 PXP、PDF 单页渲染、预渲染当前页±1）

**移植来源**：CCIMXDesktop `builtin/app/ImageWalker`（看图）+ `builtin/app/SimpleDrawer`（画板）+ `extern_app/pdfReader`（含 `mupdf_adapter`），剥离 CCIMX 顶层 CMake，补 `cf::` 命名/导出。

**6ULL 取舍**：看图/画板纯软件渲染可行；PDF 软解单核 A7 较慢但可行（mupdf 比 poppler 轻）；需交叉编译 mupdf，256~512MB DDR 下限制并发渲染页数。

---

### 5. `aels-apprepo` + `aels-ota`

> **为什么独立**：应用商店前端 + manifest + 校验/安装/回滚，横跨两桌面+多板。OTA 的 A/B 双 rootfs 切换属板级 BSP，**extend 进 imx-forge/rk-forge**（同层），不塞桌面仓。

**`aels-apprepo` 职责**:
- 应用清单（manifest）协议与仓库元数据解析
- 下载（底层复用组织已有 **miniwget**）
- 校验/签名（sha256 / ed25519）
- 安装器（原子替换 / 依赖解析 / 回滚）
- 商店 UI（浏览/搜索/详情/进度，6ULL 列表+进度条，禁大图动效）

**`aels-ota` 职责**（调度层）:
- OTA 触发与回滚调度
- **双 rootfs A/B 切换 + bootloader 通信 → extend 进 imx-forge / rk-forge**（bootcount / upgrade_confirm），不重造板级基础设施

**接口契约（CFDesktop 消费侧）**:
- CFDesktop 只实现薄 `IAppRegistry` 接口对接（launcher 动态应用列表、安装事件）
- 包安装/OTA 完成事件 → 通知中心（走 IPC）

**6ULL 取舍**：应用商店可行（远程装/升级小工具是真实需求），走单 `.so`/包原子替换，不做 Flatpak 重栈；系统 OTA 走 U-Boot 双 rootfs（升级失败可回滚）；签名校验对工业设备可降级为受控局域源 + sha256。

---

## 二、跨域共享原语（非独立仓，归 CFDesktop core 或 aex）

| 原语 | 归属 | 消费方 |
|------|------|--------|
| `IHardware`（`ISensorReader` / `IBacklightController` / `IBatteryMonitor` / `IGpioPin` / `ISerialPort`） | **CFDesktop `base/`**（接口先行 + HWTier capability flag） | aels-power-thermal、aels-network 共享；shell 面向接口编程 |
| `ISecretStore`（加密键值存储，密钥派生 + 文件加密） | **utils/aex 或独立小库** | 锁屏凭证 / 未来密钥环 / 账户密码 / 网络密码档案——**别在锁屏域重造** |

> `IHardware` 接口在 CFDesktop core 定义，真实 sysfs/dev 实现可由 aels-power-thermal 等仓提供适配器。串口**工具本体**归 extern（见 [13_widget_apps.md](13_widget_apps.md) 补漏小节），`ISerialPort` 接口归 core。

---

## 三、依赖时序（推进顺序）

```
第 0 波（可见桌面骨架，不依赖任何新仓）
第 2 波 IPC 落地（见 06_infrastructure.md）
        ↓
第 5 波（嵌入式 pivot 前置）：
  aels-i18n（CJK 子集化）  ←─ 必须先于任何 CJK 文案应用移植
  aels-power-thermal       ←─ 接控制中心亮度/锁屏息屏/会话电源
  aels-network             ←─ 接状态栏 WiFi 角标/控制中心瓦片
        ↓
第 7 波（桌面本体稳定后）：
  aels-imagedocs（看图/画板/PDF）
  aels-apprepo + aels-ota（应用商店 + OTA A/B）
```

**铁律**：
- `aels-i18n` 的 CJK 字体子集化**必须先于**第 7 波的中文应用移植，否则字体一上就爆 i.MX6ULL 闪存。
- `IHardware` 接口要先于 aels-power-thermal / aels-network 设计，三者共享硬件能力模型。
- 所有新仓在 CFDesktop 侧只暴露薄接口，shell 不直接持有后端实现。

---

## 四、aex vendor 记录（2026-12-05）

| 项 | 值 |
|----|----|
| 来源仓库 | https://github.com/Awesome-Embedded-Learning-Studio/aex |
| 快照 commit | `11ea60a26c1aef3d1173f4b7f609746aa8b13042`，是 `v0.1.0` 之后一个提交，只多了一个 CI workflow 文件，头文件与 `v0.1.0` 相同 |
| tree hash | `9747e61f1f471492653558a480a727a770fb0b31`，校验命令 `git rev-parse HEAD:third_party/aex` |
| 搬入 commit | `abd7ee059`（`build: vendor aex instead of tracking it as a submodule`） |
| CMake 接入 | 根 `CMakeLists.txt` 里 `add_subdirectory(third_party/aex)`，`aex::aex` 仍由 aex 自带的 `CMakeLists.txt` 定义，不再走 `setup_third_party()` 的 FetchContent 兜底 |

**为什么不再跟上游**：上游 main 在 `0f26ae3`（`feat: migrate to next stage`）重写成 v0.2.0，`include/aex/` 从 20 个文件换成 9 个。本项目直接 include 的 16 个头文件（`expected`、`weak_ptr`、`policy_chain`、`singleton`、`scope_guard`、`span`、三个 `factory`、`lockfree/mpsc_queue`、`indexed_vector`、`helpers/once_init`、几个 `macro`）在上游全部删除，名为 `aex::patterns` 的兼容层是空的 INTERFACE 目标。上游还要求 CMake 3.28，本项目是 3.16。所以 submodule 指针没法再往前走，改为随仓携带一份快照。

**约定**：`third_party/aex/` 当只读镜像，不在主仓里改。要更新就从上游重新 `git archive` 导出整树替换，让 tree hash 保持可校验。aex 自带的 7 个单测在上游 main 也已删除，这份拷贝是它们唯一的家，用 `cmake -S third_party/aex -B <build>` 单独跑。

哪天确实需要本地改动，先定下面两件事之一，否则 QuarkWidgets standalone 和 CFDesktop 内的构建会看到两个不同的 aex：

- 回上游开一条 v0.1.x 维护线，改完再重新 vendor。
- 把 QuarkWidgets 也改成 vendor。它 standalone 构建时目前仍然 FetchContent 上游 `aex @ v0.1.0`（见 `third_party/QuarkWidgets/CMakeLists.txt`）。

---

## 五、CFDeskit / CF-Gallery 搬入记录（2026-12-05）

| 项 | CFDeskit → `apps/` | CF-Gallery → `assets/` |
|----|----|----|
| 来源仓库 | https://github.com/Awesome-Embedded-Learning-Studio/CFDeskit（桌面小应用集，MIT，同一作者） | https://github.com/Awesome-Embedded-Learning-Studio/CF-Gallery（摄影收录站 + 壁纸资源包，代码 MIT，图片 CC BY-NC-ND 4.0） |
| 上游 commit | `d59604f364f2504a25e79979aee9574f2d9e6ac8` | `f6d87581a2da0a022932af44736586caa5a01550` |
| 导入时 tree hash | `28f6434358541c09b9c54be5e4dd043166ee7042`，与上游根树一致。校验命令 `git rev-parse cd9125ef0:apps` | `aef62284ff4f11453c9a044df3ae7c51ded0835e`，与上游根树一致。校验命令 `git rev-parse 0a5dcc992:assets` |
| 导入提交（`git subtree add`） | `cd9125ef0` | `0a5dcc992` |
| 接线提交（把搬进来的目录接进主仓构建或站点发布的提交） | `4e182b770`（`build: wire the imported apps/ into the CFDesktop build`） | `8f3191cdf`（`ci,build: ship CFGallery (assets/) as part of the CFDesktop Pages site`） |
| 落在哪 | `apps/<app>/`，五个应用 calculator、noter、alarm_clock、calendar、system_state，加共享头 `apps/abi_check.hpp`。calculator parser 测试挪到 `test/apps/calculator/`（`apps_calculator_parser_test`，15 例） | `assets/`，VitePress 站点（`assets/site/`）、图片（`assets/site/.vitepress/public/images/`）、构建脚本和许可文件（`assets/LICENSE`、`assets/ASSETS_LICENSE.md`、`assets/CREDITS.md`） |
| 怎么接入 | 根 `CMakeLists.txt`：`option(CFDESKTOP_BUILD_APPS ... ON)` 声明在 `test/` 之前，`add_subdirectory(apps)` 放在 `test/` 之后。`aex::aex` 和 `QuarkWidgets::quarkwidgets` 用根里的目标，apps 和桌面编同一个 QuarkWidgets 版本（submodule 指在 QuarkWidgets 仓的 `cc59c4d`，是 v0.1.0 之后 14 个提交。CFDeskit 原来的 QuarkWidgets submodule 指在 `ce02a57`，是导出运行时 ABI 版本号的提交）。部署约定不变：`cmake --install <build> --prefix <prefix>` 装到 `<prefix>/apps/<id>/{exe, app.json}`，外加 `<prefix>/apps/libquarkwidgets.so` 和 `<prefix>/apps/libcfbase.so`，`INSTALL_RPATH=$ORIGIN/..`。`<prefix>` 就是上文的 `<desktop_active_root>`，Linux 默认 `~/desktop` | 不进 CMake，运行时发现。`.github/workflows/deploy.yml`、`docs-check.yml` 在 `assets/` 下 `npm ci && npm run build`，把 `assets/site/.vitepress/dist` 拷到主站产物的 `cfgallery/` 子目录，一个 Pages 站点一起发。站点 URL 从 `https://awesome-embedded-learning-studio.github.io/CF-Gallery/` 变成 `https://awesome-embedded-learning-studio.github.io/CFDesktop/cfgallery/`，段名用 `cfgallery` 而不是 `assets`，因为主站自己编译出的 JS/CSS 已经占着 `/CFDesktop/assets/`。`assets/.github/` 里原来的 workflow 删了（GitHub 只跑根目录的）。壁纸安装方式不变：`cd assets && bash scripts/install-to-cfdesktop.sh` 装到 `~/desktop/Wallpapers/cfgallery/` |

tree hash 只在导入提交处有意义。之后我们在两个目录里都改过东西，你拿 `HEAD:apps`、`HEAD:assets` 去对表里的值，对不上是正常的。

**为什么搬**：我们想减少仓库数量，一起维护。搬进来以后，apps 直接用主仓的 `aex::aex` 和 `QuarkWidgets::quarkwidgets`，和桌面本体编同一个 QuarkWidgets 版本。CFDeskit 自己带的 `third_party/`（aex 拷贝 + QuarkWidgets gitlink）、`cmake/`、`.github/`、`.gitmodules`、`.gitignore`、`LICENSE` 因此用不着了，我们在接线提交里把它们一起删掉。calculator parser 的测试也由我们挪到 `test/apps/`，`linux_run_tests.sh` 能跑到它。

**约定**：`apps/` 和 `assets/` 是活的源码，后续改动直接在主仓提交，你可以直接改，不像 `third_party/aex/` 那样只读镜像。展示图由 `assets/scripts/gen-images.mjs` 从原片生成，原片不进仓。图片按 CC BY-NC-ND 4.0 发布，著作权归摄影师 HNHKHNH（56 张）和 BombaxCeiba（12 张），ND 条款禁止衍生，所以我们不在主仓里再改动或裁剪 `assets/site/.vitepress/public/images/` 下的展示图。我们让 `assets/ASSETS_LICENSE.md`、`assets/CREDITS.md`、`assets/LICENSE` 原地保留，并在根 `LICENSE` 里加了范围说明。

**去重**：CFDeskit 原来带了一份 cfbase 探针的静态拷贝 `apps/system_state/vendored-cfbase/`（来自 `0a5c8ada6`，54 个文件），我们已在提交 `f3f37dabd` 里删掉，`system_state` 改为直接链接根构建的 `cfbase`（跟桌面本体和 `test/system` 同一个目标）。cfbase 是动态库，所以部署时 `libcfbase.so` 跟 `libquarkwidgets.so` 一起装进 `<prefix>/apps/`。

**待办**：旧的 CFDeskit 和 CF-Gallery 两个 GitHub 仓我们还没归档，要由我们在 GitHub 上操作。

QuarkWidgets 不搬，继续当独立组件库走 submodule。我们顺手把它 FetchContent 兜底的 `GIT_TAG` 从 `v0.1.0` 改成 submodule 指针 `cc59c4d5cc372e00fb7b4e7c61bc44bd7ef326fa`（提交 `2ac8f6154`），因为 `v0.1.0` 没有 `Application::setAnimationFrameRate`，忘了带 `--recursive` 的 clone 会在 `ui/CFDesktopEntity.cpp` 编不过。

---

## 六、相关文档

- 总体规划：[summary.md](summary.md)
- 基础设施（IPC）：[06_infrastructure.md](06_infrastructure.md)
- 主题/设置/锁屏（消费 power/i18n）：[12_theme_settings_lockscreen.md](12_theme_settings_lockscreen.md)
- 通知/控制中心（消费 power/network）：[11_notification_control.md](11_notification_control.md)
- Widget/应用（消费 imagedocs/network）：[13_widget_apps.md](13_widget_apps.md)
- 四层性质分类法：[index.md](index.md)

---

*创建: 2026-06-29*
