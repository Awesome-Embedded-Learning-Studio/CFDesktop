# LinuxFB：在一个进程里管理窗口

- [回到平台与窗口系统](README.md)

我们只让一个 Qt 进程通过 `linuxfb` 插件向帧缓冲区绘图。我们在 i.MX6ULL 上优先验证全屏切换。

## 从旧版接手

我们分别核对旧版的后端能力、窗口创建结果和应用清单。启动前还要确认我们能否在当前进程内打开应用视图。

- [嵌入式后端](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/embedded/embedded_display_server_backend.cpp#L21-L45)声明无法管理外部窗口，[NullWindowBackend](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/platform/embedded/null_window_backend.cpp#L20-L39) 创建内部窗口时也只返回空值。
- [应用加载逻辑](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/CFDesktopEntity.cpp#L91-L111)在找不到内置实现时，会把 `launch_kind=auto`（自动选择）的应用设为独立进程模式。[计算器应用清单](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/calculator/app.json#L1-L6)则直接指定了 `launch_kind=detached`（独立进程）。

## 确认显示设备与应用入口

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 单独构建 LinuxFB 后端 | 未开始 | 未验证 | 用不含 X11 和 Wayland 开发库的目标环境构建，保存工具链、Qt 配置、链接依赖和平台插件清单。缺少 `linuxfb` 时核对诊断能指向所缺组件。 |
| 选择帧缓冲设备并核对画面格式 | 未开始 | 未验证 | 指定测试设备启动，记录设备路径、分辨率、像素格式和每行字节数。显示带边框的色块图，核对四角、行尾与颜色。对无权限和不存在的设备分别保留错误输出，不改用其他设备。 |
| 将进程内视图挂到同一桌面窗口 | 未开始 | 未验证 | 从[应用区](../apps/README.md)取两个可嵌入视图，记录父控件、窗口编号和进程号。切换后关闭其中一个，核对另一视图内容仍在。视图创建失败时清除临时控件并返回桌面。 |
| 在启动前拒绝无法嵌入的图形应用 | 未开始 | 未验证 | 分别加载指定 `launch_kind=detached` 的应用，以及指定 `launch_kind=auto` 但没有内置实现的应用。检查启动器提示与进程列表，确认没有额外图形进程争用显示设备。保存两份测试清单及启动记录。 |

## 验证输入和软件绘制

我们用上层窗口遮住底层正在变化的计数器。您移开窗口时应该看到最新的值。返回首页时也可以对照旧版[页面切换代码](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/ui/components/home_page/page_stack_widget.cpp#L266-L290)复查隐藏页面的快照是否留下残影。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 按 cfwm 给出的工作区摆放窗口 | 未开始 | 未验证 | 全屏切换两个应用，再用测试布局让两窗局部重叠。记录目标矩形和控件实际位置。工作区缩小时核对标题栏与返回入口仍可操作，越界部分不得接收点击。 |
| 把触摸和按键送给正确的窗口 | 未开始 | 未验证 | 点击重叠区，按住拖到另一窗口上再松开，随后输入字符。记录触点坐标、接收窗口和键盘焦点。拖动中关闭目标或取消触摸，下一次按下应能重新选择目标。 |
| 重绘窗口移动、关闭后露出的区域 | 未开始 | 未验证 | 对比局部刷新和整屏重画同一帧的图像，检查计数值、透明边缘及原窗口位置。保存重绘区域和差异图。缓存尺寸失效时重新绘制，不显示旧快照。 |
| 测量连续切换时的软件绘制开销 | 未开始 | 未验证 | 固定屏幕尺寸和操作次数，分别记录开启动画与关闭动画时的绘制耗时、常驻内存和输入到重绘的间隔。若有停顿或内存持续增长，附原始采样和触发步骤，区分开发电脑与开发板数据。 |

## 交接

- 把不能嵌入时的返回结果交给[应用区](../apps/README.md)，把触摸取消和窗口销毁的顺序交给 [cfwm](../cfwm/README.md)。
- 给[板端交付](../delivery/boards.md)附上插件、设备权限、输入配置和色块图复查步骤。离屏绘制结果不能替代 i.MX6ULL 屏幕和触摸记录。
