# apps/：随 CFDesktop 一起构建的桌面小应用

`apps/` 里是五个独立的桌面小应用，是我们用 Qt6 和 QuarkWidgets 写成的。你在 `apps/` 里看到的每个应用都是单独的可执行文件，是桌面（或者任何启动器）用 `QProcess` 拉起来的，其实并不链接进桌面 shell。所以某个应用崩了或者卡住，你眼前的桌面也不会跟着倒下。

`apps/` 的内容原来是独立仓 [CFDeskit](https://github.com/Awesome-Embedded-Learning-Studio/CFDeskit)。2026-12-05 我们用 `git subtree add` 把它搬进了主仓，历史也留了下来。搬入的来龙去脉记在 `document/todo/desktop/aels_cross_repo_deps.md`，第五节的标题是 CFDeskit / CF-Gallery 搬入记录。

## 应用一览

| 应用 | 说明 |
|------|------|
| `calculator` | 表达式计算器，递归下降 parser，基于 QString |
| `noter` | 纯文本记事本 |
| `alarm_clock` | 闹钟，闹铃列表可以编辑 |
| `calendar` | 日历，每个日期可以挂一条笔记 |
| `system_state` | CPU 和内存监视器，探针来自根构建的 cfbase，见下文 |

## 随主仓一起构建

`apps/` 是主仓 CMake 树的一部分。你打开根 `CMakeLists.txt` 能看到 `option(CFDESKTOP_BUILD_APPS "..." ON)`，默认是打开的，`add_subdirectory(apps)` 放在了 `test/` 之后。应用依赖的是 aex、QuarkWidgets 和 cfbase 三个库。aex 是主仓 `third_party/aex/` 里的 C++ 基础库，QuarkWidgets 走的是 submodule（`third_party/QuarkWidgets`，当前指向的提交是 `cc59c4d`），cfbase 是 `base/` 里的硬件探针库，只有 `system_state` 用它。三个库都直接用根里定义的 `aex::aex`、`QuarkWidgets::quarkwidgets` 和 `cfbase`。所以 `apps/` 里的五个应用，编的时候和桌面本体用的是同一份依赖。

构建命令和主仓的一样。`scripts/build_helpers/.gitignore` 忽略了 `build_develop_config.ini`，所以新 clone 里没有它，你第一次构建得从模板复制一份：

```bash
cp scripts/build_helpers/build_develop_config.ini.template scripts/build_helpers/build_develop_config.ini
```

然后我们在仓库根目录跑一次 configure，跑完了再用 fast build 脚本编译：

```bash
bash scripts/build_helpers/linux_configure.sh
bash scripts/build_helpers/linux_fast_develop_build.sh
```

`linux_fast_develop_build.sh` 的第一步就是调一次 `linux_configure.sh`，所以你熟悉流程以后只跑第二条就行。ini 里的 `build_dir` 决定构建树放在哪，默认的就是 `out/build_develop`。我们在下文用 `<build>` 指构建树目录。

你只想编桌面本体的时候，在 configure 跑完了以后对构建树再执行一次：

```bash
cmake -DCFDESKTOP_BUILD_APPS=OFF <build>
```

CMake 会把你传的 `CFDESKTOP_BUILD_APPS=OFF` 记进 `CMakeCache.txt`，之后 `linux_configure.sh` 每次重新 configure 都沿用缓存里的值。你关掉开关以后再 build，`apps/` 下五个应用和 `test/apps/` 下的测试都不会再编。

## 构建树里的位置

编完了以后，每个应用的可执行文件和它的 `app.json` 放在 `<build>/apps/<id>/`。例如 calculator 的可执行文件在 `<build>/apps/calculator/calculator`。`libquarkwidgets.so` 还在它原来的位置 `<build>/bin/`。应用靠 CMake 默认的 build rpath 找到它，所以你直接在构建树里运行应用时不需要另外设置 `LD_LIBRARY_PATH`。

## 部署到桌面目录

桌面运行的时候不读构建树，它扫的是桌面根目录下的 `apps/`。我们把应用装过去用 `cmake --install`：

```bash
cmake --install <build> --prefix ~/desktop
```

`--prefix` 要和构建时的 `CFDESKTOP_DEFAULT_ROOT` 一致。`CFDESKTOP_DEFAULT_ROOT` 的值由 `cmake/generate_desktop_settings.cmake` 决定。Linux 本机构建的默认值是 `$HOME/desktop`，交叉编译的默认值是 `/home/cfdesktop`。你如果要改，configure 的时候加 `-DCFDESKTOP_DEFAULT_ROOT=<path>`。你装到别的前缀，桌面启动时在它的 `apps/` 下找不到 `app.json`，其实日志里只会记一条 info 而已。另外 `cmake --install` 走的是整个项目的 install 规则，`apps/` 只是其中的一部分，前缀下还会多出 `bin/`、`lib/`、`include/` 之类的目录。

装好以后你看到的布局：

```
<prefix>/apps/<id>/<exe>
<prefix>/apps/<id>/app.json
<prefix>/apps/libquarkwidgets.so
<prefix>/apps/libcfbase.so
```

五个应用共用 `apps/` 下的一份 `libquarkwidgets.so`，`system_state` 另外用到同一位置的 `libcfbase.so`。每个应用的 `INSTALL_RPATH` 是 `$ORIGIN/..`，你用 `readelf -d` 看装好的可执行文件，看到的 RUNPATH 就是它。意思是启动时从自己所在的 `apps/<id>/` 往上一级找 `.so`，不去碰桌面 `bin/` 下的另一份。应用启动时还会调 `apps/abi_check.hpp` 里的 `check_quarkwidgets_abi()`。它把编译期记录的 QuarkWidgets ABI 版本号（ABI 是 `.so` 和可执行文件之间约好的二进制接口），和实际加载的 `.so` 报告的版本对一遍。对不上的话就 `qFatal` 退出。我们让它提前退出，是不想让它后面在某个 Qt 调用里莫名其妙地崩掉。

桌面启动的时候由 `AppDiscoverer` 扫 `<active_root>/apps/<id>/app.json`，`<active_root>` 就是上面说的桌面根目录。`app.json` 里的 `app_id`、`display_name`、`exec` 决定它在启动器里怎么显示、怎么拉起。没有 `app.json` 的子目录直接跳过，所以我们往 `apps/` 下放别的东西不会报错。

部署完以后你可以用下面的命令检查：

```bash
ls ~/desktop/apps
```

你应该看到 `alarm_clock`、`calculator`、`calendar`、`noter`、`system_state` 五个目录，加上 `libquarkwidgets.so` 和 `libcfbase.so` 两个文件。

## system_state 与 cfbase

`system_state` 显示的 CPU 和内存数字来自主仓 `base/` 里的 cfbase（硬件探针库，CMake 目标名 `cfbase`），跟桌面本体和 `test/system` 用的是同一个目标，所以探针的改进只有 `base/` 这一个出处。CFDeskit 原来带了一份 cfbase 探针的静态拷贝 `vendored-cfbase/`（来自 `0a5c8ada6`，2026-07-03），搬进来以后我们在提交 `f3f37dabd` 里把它删了。

cfbase 是动态库，所以部署的时候 `libcfbase.so` 跟 `libquarkwidgets.so` 一起装进 `<prefix>/apps/`，`system_state` 靠同样的 `$ORIGIN/..` 找到它，运行时不依赖桌面 `bin/` 下的那份。去重的来龙去脉记在 [aels_cross_repo_deps.md 的搬入记录](../document/todo/desktop/aels_cross_repo_deps.md)。

## 测试

我们在 `test/apps/calculator/` 放了应用的单元测试，和主仓的其他测试一个待遇，走的也是 `add_gtest_executable()`。测试 `apps_calculator_parser_test` 写了 15 个用例，覆盖的是四则运算、优先级、一元负号、函数、嵌套和错误输入。测试也受 `CFDESKTOP_BUILD_APPS` 的控制，关掉开关以后它就不会注册了。

你可以跟主仓其他测试一起跑：

```bash
bash scripts/build_helpers/linux_run_tests.sh
```

你只想跑 calculator parser 测试的话，ctest 加正则过滤是最直接的办法：

```bash
ctest --test-dir <build>/test -R apps_
```

你用 `linux_run_tests.sh` 的话，它读的也是同一份 ini，ctest 指的也是 `<build>/test`，所以两种方式跑的是同一棵测试树。

## 来源

- 来源仓库：[CFDeskit](https://github.com/Awesome-Embedded-Learning-Studio/CFDeskit)，MIT，同一作者。
- 搬入日期：2026-12-05，`git subtree add`，导入提交 `cd9125ef0`，上游 commit `d59604f364f2504a25e79979aee9574f2d9e6ac8`。
- 接线提交（把搬进来的 `apps/` 接进主仓构建的提交）：`4e182b770`。导入时 CFDeskit 自己的 `apps/` 落在了主仓 `apps/` 下面，路径成了 `apps/apps/calculator`。接线提交去掉了 `apps/apps/` 的嵌套，应用直接放 `apps/<app>/`。CFDeskit 自带的 `third_party/`（aex 拷贝和 QuarkWidgets gitlink）、`cmake/`、`.github/`、`.gitmodules`、`.gitignore`、`LICENSE` 在导入提交里跟着进来了，接线提交里把它们删掉了，aex 和 QuarkWidgets 用根里的。
- 去重提交：`f3f37dabd`，删掉 CFDeskit 带来的 `vendored-cfbase/` 探针拷贝，`system_state` 改为链接根构建的 cfbase。

完整记录我们记在 [aels_cross_repo_deps.md 的搬入记录](../document/todo/desktop/aels_cross_repo_deps.md)。
