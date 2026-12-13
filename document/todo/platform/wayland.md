# Wayland：由 CFDesktop 管理客户端窗口

- [回到平台与窗口系统](README.md)

我们要让独立应用连接到 CFDesktop 的合成器。这样我们就能安排窗口位置和输入焦点，并把各应用提交的画面合成到屏幕上。

- 旧版[环境检测函数](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/base/qt_backend.cpp#L25-L41) `DetectDisplayServerMode()` 在 `CFDESKTOP_DISPLAY_SERVER` 未设置或取值无效、且 `WAYLAND_DISPLAY` 非空时返回 `Client`。旧版启动流程没有调用这个函数。
- 旧版桌面通过 `native_display()` [注册显示后端工厂](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/CFDesktopEntity.cpp#L169-L174)。未启用嵌入式后端时，[Linux 平台工厂](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/linux_wsl/linux_wsl_platform.cpp#L29-L36)创建 `WSLDisplayServerBackend`，初始化时会[尝试连接 X11](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/linux_wsl/wsl_x11_display_server_backend.cpp#L58-L75)。
- 旧版[平台构建脚本](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/CMakeLists.txt#L22-L48)还没有接入 Wayland 合成器。

## 用嵌套原型比较候选方案

我们在开发电脑的现有桌面里开一个窗口作为原型的显示输出，再为里面的合成器单独分配一个连接地址。我们在设计 [cfwm](../cfwm/README.md) 接口时就做这项实验。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 比较候选库的接入条件 | 未开始 | 未验证 | 调查 Qt Wayland Compositor、wlroots 和 libweston 的可用版本、许可、Qt 事件循环接入方式、嵌套输出和独立显示支持。记录构建环境及不能采用的原因，区分文档说明与实际构建结果。 |
| 在独立连接地址运行嵌套原型 | 未开始 | 未验证 | 为可试用的方案创建专用 Wayland 套接字，只给测试程序指定该地址。对照两端日志与 `wayland-info` 输出，证明客户端连到了原型。地址被占用时保留已有会话，记录启动失败原因。 |
| 显示一个独立 Qt 应用并操作它 | 未开始 | 未验证 | 从[应用区](../apps/README.md)取一个独立程序，强制使用 Qt Wayland 插件。以计算器为例，用鼠标选中窗口，输入 `2+3*4` 并按回车，看到 `14` 后关闭。保存启动参数、客户端进程号、输入记录和画面，排除程序经 X11 或外层桌面显示的情况。 |
| 记录调整尺寸时的协议往返 | 未开始 | 未验证 | 用 `xdg-shell` 桌面窗口协议测试首次显示和连续缩放。关联 `configure` 序号、`ack_configure` 确认及之后提交的缓冲区。让测试客户端延迟确认或跳过中间尺寸，保存事件时序。合成器仍在显示旧画面时，不能仅凭这幅画面判定新尺寸已生效。 |
| 根据原型记录提出选型建议 | 未开始 | 未验证 | 对比可复做的构建与启动步骤、输入响应、协议记录和目标设备依赖，列明未试方案及待补证据。记录最终选择和理由后再接入正式后端，未确定时保持原型独立。 |

## 接入正式合成器和独立输出

我们让一个应用延迟提交画面，检查这时您能否在另一个窗口里正常输入。随后我们在独立会话的实际屏幕上重复这组操作。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 把顶层窗口及弹出菜单映射到 cfwm | 未开始 | 未验证 | 打开同一应用的两个顶层窗口和一个弹出菜单。核对窗口编号、父子关系及层叠顺序，菜单不单列为应用。销毁父窗口时记录子对象清理顺序，检查没有残留输入目标。 |
| 分发键盘、指针和触摸事件 | 未开始 | 未验证 | 在重叠区点选、拖动越界，再切换键盘焦点。保存输入设备、坐标变换和接收窗口记录。拖动时关闭客户端或拔掉输入设备，检查下一次操作能重新取得焦点。 |
| 合成多个窗口并释放画面缓冲区 | 未开始 | 未验证 | 让两个客户端以不同频率更新，遮挡后再露出，核对画面和帧回调。用延迟提交及突然断开的客户端复测，保存缓冲区占用、释放记录和另一窗口的响应时间。 |
| 在独立会话中接入实际显示设备 | 未开始 | 未验证 | 记录显示设备、输出模式、渲染器和输入来源，验证首次显示、模式切换及退出后资源释放。设备不可用或权限不足时返回具体错误。分别保留软件绘制和实际启用硬件加速的证据，不凭画面推断加速已生效。 |
| 在 RK3588 验证完整桌面的多应用操作 | 未开始 | 未验证 | 从 CFDesktop 启动两个独立应用，交替输入、调整大小、最大化并还原，关闭前台应用后继续操作另一窗口。保留板型、图形栈版本、启动日志和连续操作录像。若只跑了嵌套原型，另列尚未验证的板端行为。 |

## 交接

- 把请求、确认与画面提交的时序交给 [cfwm](../cfwm/README.md)，把 Qt 插件和客户端启动环境交给[应用区](../apps/README.md)。
- 给[板端交付](../delivery/boards.md)附上 RK3588 所需运行库、设备权限和独立会话启动方式。镜像验收由交付区记录，Cinux 上由 vesper 呈现独立应用的结果也要另记。
