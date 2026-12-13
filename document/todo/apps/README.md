# 应用：让同一份界面既能独立启动，也能在桌面里打开

- [返回重构索引](../index.md)

我们从两个入口分别打开同一块计算器面板。请您输入 `2+3*4` 后按回车或点等号。您两次都应该看到 `14`。

- 进程内入口：按[不带桌面的 cfwm 样例](../foundation/outline.md)直接加载 `CalculatorPanel`。输入算式后切到编辑窗口写一行字，再切回来求值。关闭计算器面板后，样例中的编辑窗口仍应接收输入。
- 独立入口：对照 [1.0.1 的计算器入口](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/calculator/main.cpp#L19-L30)，从命令行启动程序并计算同一算式。关闭最后一个窗口后，检查计算器进程是否退出。

## 构建和安装

如果您只想打包计算器，现有的构建开关还不够用。我们在[根构建](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/CMakeLists.txt#L81-L100)里关掉 `CFDESKTOP_BUILD_APPS` 只会排除应用集。如果启用了应用集，您按现有的[应用安装规则](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/CMakeLists.txt#L14-L38)会装入五个应用及共享库。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 分离计算器面板与两种入口 | 未开始 | 未验证 | 让独立程序创建 Qt 应用对象，让 cfwm 样例传入父控件并接收关闭请求。复用同一个面板目标和 `calculator_parser`。用键盘和按钮各算一次。面板收到 Esc 时会调用 `close()`，分别记录面板隐藏、对象销毁和进程退出情况，不能用面板消失推断进程已经退出。 |
| 支持只配置和构建一个独立应用 | 未开始 | 未验证 | 在新构建目录只选 `calculator`，另建目录构建全套桌面。比较两份目标依赖图，单应用构建不应配置桌面或其他应用。缺 Qt Widgets 时报告所缺组件，记录两套配置命令和首条错误。 |
| 按所选应用安装程序和运行库 | 未开始 | 未验证 | 对照旧布局 `apps/<id>/` 核对程序和 `app.json`。仅当清单的 `icon` 字段指定了图标时才核对图标文件。只装计算器时按实际依赖取库，另装系统状态应用时检查 `cfbase`。换工作目录并离开构建环境启动，附安装树和加载路径。 |
| 检查 QuarkWidgets 运行库与编译版本是否兼容 | 未开始 | 未验证 | 沿用[独立应用的版本检查](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/abi_check.hpp#L34-L42)，用匹配、缺失和版本不兼容的库分别启动测试副本。保存加载器错误或版本诊断。进程内入口应在加载面板前拒绝不兼容模块，不得从桌面进程调用会终止进程的检查。 |

## 发现、启动和退出

我们用 `app_id` 区分应用，再为每次新启动的实例分配标识。您可以从 [cfwm 窗口管理模块](../cfwm/README.md) 查询同一实例打开的多个窗口。

- 对照[计算器应用清单](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/calculator/app.json)准备 `app.json`。旧版要求 `app_id` 和程序名 `exec` 非空，`display_name` 是显示名称，`icon` 是可选的图标路径。
- 用 `launch_kind` 指定启动方式。`builtin` 打开进程内面板，`detached` 启动独立程序，`auto` 让桌面自动选择。
- 等桌面与 [LinuxFB](../platform/linuxfb.md) 接入后再测清单。旧版[只注册了关于面板](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/CFDesktopEntity.cpp#L428-L432)。新版注册计算器面板后，用 `launch_kind=builtin` 打开并关闭面板，检查桌面时钟仍在走。换回旧清单的 `launch_kind=detached`，在只支持进程内窗口的环境应提示入口不可用。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 校验并合并应用目录 | 未开始 | 未验证 | 用[应用发现代码](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/components/launcher/app_discoverer.cpp#L40-L99)读取测试目录，分别放入合法清单、损坏的 JSON、重复标识和不存在的程序。规定内置入口与同名独立程序如何合并，拒绝有歧义的重复项。核对有效列表与逐文件诊断，空目录允许启动。 |
| 按入口和平台能力选择启动方式 | 未开始 | 未验证 | 对只有面板、只有程序和两者都有的应用，逐一测试 `launch_kind` 的三个取值。排除平台不支持的方式后按设备偏好选。显式指定的入口不可用时返回原因，LinuxFB 不得另起争用屏幕的图形进程。保存选择表和启动日志。 |
| 跟踪实例从启动到最后一个窗口关闭的过程 | 未开始 | 未验证 | 连点同一图标，再让测试应用打开第二个窗口。按应用声明决定复用或新建实例，核对隐藏、恢复和关闭顺序。记录实例与窗口的对应关系，验证旧实例迟到的退出事件不会清掉新实例。 |
| 区分启动失败、迟迟不开窗与异常退出 | 未开始 | 未验证 | 旧[启动服务](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/components/launcher/app_launch_service.cpp#L60-L68)返回进程号后不再等待退出。为新版接入可观察的进程或退出通知。用无执行权限、启动即退出、延迟开窗和运行中崩溃的样例，保存错误、退出码和重试记录。超时后查询旧实例，避免重复启动。 |
| 清理进程内面板的资源 | 未开始 | 未验证 | 注入面板创建失败、关闭取消和销毁后才到达的异步结果。检查父控件、计时器及回调是否正确释放，再开面板时每次操作只响应一次。记录对象计数。进程内发生致命崩溃会影响桌面，要求故障隔离的应用只开放独立入口。 |

## 迁移其余应用

我们用同一组输入比较两个入口的行为。您可以重启应用来确认哪些数据只保留到会话结束。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 迁移记事本和日历的编辑操作 | 未开始 | 未验证 | 用 `noter` 打开、编辑并另存一份含中文的文件，取消保存或写入失败时保留编辑内容。用 `calendar` 给两个日期分别记事，切换后检查内容和删除结果。附文件差异与日期对照，不把内存笔记写成重启后可恢复。 |
| 迁移闹钟和系统状态的定时任务 | 未开始 | 未验证 | 给 `alarm_clock` 设置临近提醒，切换到后台再返回，检查是否只提醒一次。给 `system_state` 模拟探针失败，显示数据不可用并允许恢复。分别记录隐藏与关闭后计时器活动及重新打开后的采样次数。 |

## 交接

- 向[桌面与交互](../shell/README.md)提供应用目录、可用入口、实例事件和可重试的错误样例。
- 向 [Cinux 联合验收](../delivery/cinux.md) 提供单应用构建命令、安装清单和交互记录。镜像维护者可以试打包，不必等其他应用迁移完。
