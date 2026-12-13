# 2027 年底：在 Cinux 的 vesper 桌面上运行一个独立 Qt 应用

- [返回验证与发布](README.md)

我们按 [Cinux 联合规划](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cinux)验收命令行和图形。您可以按系统启动顺序核对各仓交付的组件。

1. 按 [bootflint 的引导规划](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/bootflint)，引导程序 bootflint 装载独立的 Cinux 内核并交出控制权。
2. Cinux 挂载由 [lightroot](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/lightroot) 组装的根文件系统，进入 [CFBox](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cfbox) 提供的交互式命令行。
3. [vesper](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/vesper) 借助 visor 提供的界面框架显示桌面，从桌面打开 CFDesktop 提供的一个独立 Qt 应用。用键鼠操作应用，核对结果并关闭窗口。

## 验收范围

- 命令行和图形验收都要在同一台 x86-64 QEMU 虚拟机内通过。vesper 和应用进程都必须在 Cinux 内运行。
- 截止时间为 2027 年公历年底。12 月 8 日的 bootflint 独立验收与 i.MX6ULL 的 U-Boot 启动路线另计。
- 交付范围限一个独立应用及所需组件。不要求移植整个 CFDesktop 或整套 Qt，也不承诺其他程序的二进制兼容。
- Linux 演示与开发电脑上的测试仅作对照。远程运行、SSH 转发窗口或远程桌面均不计入验收。

## 选应用并查清运行条件

您可以试用 [CFDesktop 年度规划](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cfdesktop)建议的计算器，但我们还没有定下最终应用。

- [计算器构建目标](https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop/blob/9fb06de77200107ba4b60a25e7f38001a1675f8a/apps/calculator/CMakeLists.txt#L8-L34)中，解析库使用 Qt Core，界面还需要 Qt Widgets 和 QuarkWidgets。
- Cinux 能用哪种 Qt 平台插件，需与 vesper 一起做开窗试验。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 选定独立应用和固定输入 | 未开始 | 未验证 | 从[应用分区](../apps/README.md)取得可独立构建的候选程序。若选计算器，用鼠标点 `2`、`+`，用键盘输入 `3*4` 并回车，预期显示 `14`。若换应用，同步替换输入、预期结果与关闭方式，记录选择依据。 |
| 核对 Cinux 目标程序的构建条件 | 未开始 | 未验证 | 以 Cinux 工具链和目标系统库构建候选程序。检查程序架构、装载方式、库依赖和所需系统接口。将无法编译、链接或启动的最小样例分别交给对应组件维护者，附命令和第一处错误。 |
| 与 vesper 验证显示和输入 | 未开始 | 未验证 | 让最小 Qt 窗口在 Cinux 内显示文字并响应键鼠，记录实际加载的插件、字体和显示协议。分辨插件加载失败、无窗口、无输入及缺字，附插件诊断和事件记录。不得由 Linux 上已支持的协议推定 Cinux 也支持。 |
| 向 lightroot 提交应用安装清单 | 未开始 | 未验证 | 列出程序、必要运行库、插件、字体、资源及各自版本、目标路径与权限。提供 vesper 的启动入口和参数。由 lightroot 按 Cinux 配置组装镜像，核对镜像内清单及缺库时的诊断。 |

## 复做联合验收

我们把命令行记录和图形记录放在同一份版本清单下。如果您为修复图形问题换过内核或重建了镜像，就要用更新后的组合重新验两项。

| 条目 | 状态 | 验证到哪一层 | 备注 |
|---|---|---|---|
| 确定同一套可复建的环境 | 未开始 | 未验证 | 汇总 bootflint、独立 Cinux 内核、lightroot、CFBox、visor、vesper、应用及依赖的版本或提交号。附工具链与 QEMU 版本、构建选项、镜像配置、校验值及完整启动参数。发现版本差异时停止合并记录。 |
| 接收内核装载和根文件系统挂载记录 | 未开始 | 未验证 | 核对 bootflint 的内核交接日志与 Cinux 的挂载日志，确认进入指定镜像。未进入命令行时标明最后成功步骤，把启动参数及串口输出交给引导、内核或镜像维护者。 |
| 核对 CFBox 命令行的验收输出 | 未开始 | 未验证 | 在 CFBox 交互式命令行中列目录，在可写目录创建文件并读回内容，列进程，再启动自写程序并比对输出。保留命令和终端记录，发现缺失操作时退回对应步骤复验。 |
| 从 vesper 启动并操作所选应用 | 未开始 | 未验证 | 在同一台虚拟机启动 vesper 桌面。从桌面打开应用，执行已定输入并关闭。保存窗口出现、结果和关闭画面，附 Cinux 内启动前、运行中、关闭后的进程列表。 |
| 复查异常并交付同版记录 | 未开始 | 未验证 | 对打不开、输入无响应、结果错误或关闭后进程残留的情况记录复现步骤和修复版本。两项都通过后才提交联合验收记录，向 [Cinux-Book](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cinux-book) 交付与 Cinux 正式发布版匹配的命令、日志和交互样例。 |
