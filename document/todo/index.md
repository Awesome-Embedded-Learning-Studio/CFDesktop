---
title: CFDesktop 重构待办
description: CFDesktop 桌面重构、独立应用与年度联合验收的分区入口。
---

# CFDesktop 重构待办

## 终点

我们按[年度规划](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cfdesktop)在 2027 年底前交付一个独立 Qt 应用，让您能在 Cinux 上原生运行它并在 vesper 里操作。我们同时在 Windows 和 Linux 上推进嵌入式桌面重构。

## 验收证据

- 在同一台 x86-64 QEMU 虚拟机内，从 Cinux 的 vesper 桌面打开应用，记录键鼠输入、可见输出和关闭结果，附组件版本与镜像复做步骤。
- 单独记录新版桌面的运行环境。用同一组操作演示打开两个窗口、切换焦点和关闭窗口，注明哪些结果来自电脑，哪些来自开发板。

## 现在的位置

我们用 1.0.1 作重构对照，您可以在[项目状态](../status/current.md)查到已有的独立计算器。我们拟定的[总体开发顺序](foundation/outline.md)还在等评审（2026-12）。

## 分区

| 分区 | 文件 | 状态 |
|---|---|---|
| 工程基础 | [构建与迁移](foundation/README.md) | 待复跑旧版并划分构建目标 |
| 窗口管理 | [独立窗口管理模块 cfwm](cfwm/README.md) | 待用桌面以外的程序验证复用方式 |
| 平台 | [窗口系统与后端](platform/README.md) | Windows、LinuxFB、X11 和 Wayland 的新版适配待做 |
| 应用 | [应用运行方式](apps/README.md) | 已有独立程序，待验证进程内运行 |
| 桌面 | [桌面界面与交互](shell/README.md) | 待接入新版窗口事件 |
| 交付 | [开发板与 Cinux 验收](delivery/README.md) | 待确认板端运行记录和联合验收应用 |

## 不做什么

- 不把整个 CFDesktop 桌面或整套 Qt 移植到 Cinux，不用远程显示替代本机运行。
- 不要求 imx-forge 的基础系统等待 i.MX6ULL 可选桌面版，也不把 RK3588 桌面列为 Cinux 的验收条件。

## 维护约定

- 只在任务所属页面更新状态，选用未开始、进行中、完成、挂起。
- 验证到哪一层就填哪一层，没验证就填未验证。在备注里写明验证方法，完成后附上证据并保留条目。
- 分区进展变化时更新上表。年度目标变化时同步[CFDesktop 年度规划](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/plans/cfdesktop)。如果影响联合交付，还要更新总站[路线与进行中](https://awesome-embedded-learning-studio.github.io/Awesome-Embedded/todo/)里的“Cinux 独立内核与图形用户态联合交付”条目。

您可以从[基础库说明](base/index.md)、[桌面清单](desktop/index.md)和[已完成阶段归档](done/SUMMARY.md)查阅旧版计划。
