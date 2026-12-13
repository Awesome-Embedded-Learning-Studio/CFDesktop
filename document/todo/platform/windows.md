# 原生 Windows：内部窗口与外部应用

- [回到平台与窗口系统](README.md)

我们保留原生 Windows 支持。您不必替换 Explorer 就能运行 CFDesktop。要调整外部程序的窗口，我们得通过 Win32 发出请求并查询实际结果。

## 从旧版接手

我们可以复用旧版[枚举窗口和监听事件的做法](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/windows/windows_window_backend.cpp#L91-L139)。您可以从下面的入口核对旧版能做哪些事。

- [显示后端](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/windows/windows_display_server_backend.cpp#L34-L47)把自己标作 `Compositor`，实际合成画面的是 Windows 的桌面窗口管理器 DWM。
- [内部窗口创建入口](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/windows/windows_window_backend.cpp#L145-L151)目前只返回空值，能枚举外部程序并不代表能在桌面内创建窗口。

## 让桌面和内部应用独立运行

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 构建原生 Windows 桌面并检查运行依赖 | 未开始 | 未验证 | 在未配置开发工具路径的 Windows 环境启动安装副本。记录编译器、Qt 版本、部署清单和实际加载的平台插件。用缺少 `qwindows` 的测试副本复查启动诊断，WSLg 结果另记。 |
| 切换窗口化与全屏显示 | 未开始 | 未验证 | 调整主窗口位置后进入全屏，再退出并核对原工作区和窗口矩形。全屏期间移除目标显示器，检查窗口能否回到可见区域，保存切换前后的屏幕布局和截图。 |
| 把内部视图接入 cfwm | 未开始 | 未验证 | 在桌面内打开两个测试视图，交替激活并关闭其中一个。对照窗口编号、父控件和输入记录，确认剩余视图获得焦点。创建失败时不留下空窗口。 |
| 处理跨屏缩放和工作区变化 | 未开始 | 未验证 | 在两种缩放比例之间移动桌面，记录 Qt 逻辑坐标、原生像素和实际点击位置。工作区缩小时复测最大化与还原，保存边缘控件命中结果。 |

## 接入外部窗口

我们用一个能同时开两个窗口的原生程序复查旧版的前台切换。您可以按下面的步骤确认桌面有没有发出激活请求。

1. 在[任务栏点击处理](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/CFDesktopEntity.cpp#L516-L545)处设断点，检查 `findWindowByPid` 是否找到了目标窗口。旧版 [WindowsWindow](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/windows/windows_window.h#L30-L99) 沿用 [默认返回 0 的 `pid()`](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/components/IWindow.h#L116-L121)。若进程号匹配失败，记录是否重新启动了程序，不能把这次点击记作激活请求。
2. 匹配成功后，点击正常状态窗口的图标使其最小化，再次点击以还原窗口。确认处理逻辑进入 `Minimized` 分支并对目标窗口调用 `raise()`。若旧版无法匹配，可另用测试程序直接调用 `WindowsWindow::raise()`，单独记录这个 Win32 测试的结果。
3. 旧版[前台切换实现](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/windows/windows_window.cpp#L71-L77)不保存 `SetForegroundWindow` 的返回值。用调试器或新增测试日志在 `BringWindowToTop` 调用前取到返回值。等两次调用都结束后，核对前台窗口和实际收到按键的窗口。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 合并初始枚举与后续窗口事件 | 未开始 | 未验证 | 启动前打开一个窗口，枚举期间再打开一个。对照 `EnumWindows` 和 WinEvent 事件，确认每个顶层窗口只登记一次，桌面自身、系统任务栏和临时工具窗不重复列入。保留事件序列与最终清单。 |
| 区分同进程窗口与重复使用的句柄 | 未开始 | 未验证 | 对同一进程的两个窗口分别改标题、关闭和重开。回放旧句柄的迟到通知，核对原生句柄 `HWND` 与内部编号的对应记录，确认旧通知不会移除新窗口。 |
| 回报前台切换和窗口状态的实际结果 | 未开始 | 未验证 | 依次请求激活、最小化、最大化和还原，按请求记录前台句柄与 `GetWindowPlacement` 读数。补测目标已消失的情况。让内部视图取得键盘焦点，再请求激活同时打开的外部窗口。系统拒绝激活请求后输入字符，对照实际按键接收者和 cfwm 的焦点记录。 |
| 区分关闭请求、取消关闭和停止追踪 | 未开始 | 未验证 | 让测试程序收到 `WM_CLOSE` 后弹出保存提示。取消时保留窗口，确认退出后再移除。退出 CFDesktop 时保持其他程序运行，保存消息顺序和退出前后的进程清单。 |
| 处理监听失败并释放回调 | 未开始 | 未验证 | 模拟 WinEvent 注册失败，检查内部应用仍可用且外部追踪明确显示不可用。连续启停后端，核对每次成功注册都有对应的注销记录，退出后不再处理旧回调。 |

## 交接

- 把内部视图和独立程序的启动方式交给[应用区](../apps/README.md)。
- 把系统拒绝激活请求、窗口句柄复用和用户取消关闭时的事件记录交给 [cfwm](../cfwm/README.md)。注明哪些情况靠测试替身触发，哪些来自原生 Windows 会话。
