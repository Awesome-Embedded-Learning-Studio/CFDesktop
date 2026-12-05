# CFGallery

风景静物摄影收录站, 这里是CFDesktop的一些静态扩展资源！基于 VitePress 搭建,风格对齐 [CFDesktop](https://github.com/Charliechen114514/CFDesktop) 站点。

## 协议(分轨授权)

| 内容 | 协议 |
|------|------|
| 源代码(VitePress 配置、构建脚本、页面) | [MIT](./LICENSE) |
| `site/.vitepress/public/images/` 下所有图片 | 各摄影师保留著作权,默认 **CC BY-NC-ND 4.0**,详见 [ASSETS_LICENSE.md](./ASSETS_LICENSE.md) |

**本仓库为非商业性摄影收录。未经摄影师书面授权,禁止将图片用于任何商业用途。如果您的确有需要，请联系如下几位摄影大佬！**

## 摄影师

- **HNHKHNH** — [@HNHKHNH](https://github.com/HNHKHNH)
- **BombaxCeiba**(0226)— [BombaxCeiba](https://github.com/BombaxCeiba)

逐图归属与说明见 [CREDITS.md](./CREDITS.md)。

## 本地开发

在 CFDesktop 仓库根目录执行,先进入 `assets/`:

```bash
cd assets
npm install
npm run dev      # 开发服务器
npm run build    # 构建到 site/.vitepress/dist
npm run preview  # 预览构建产物
```

## 作为 CFDesktop 壁纸资源包安装

本仓库的图片可作为 [CFDesktop](https://github.com/Charliechen114514/CFDesktop) 的壁纸资源包被**运行时动态发现**——CFDesktop 对本仓零编译期耦合(无 submodule、无 `#ifdef`、无 CMake option)。把展示图安装到 CFDesktop 的壁纸目录即可:

```bash
cd assets
npm run build                          # 先生成展示图(1600px)
bash scripts/install-to-cfdesktop.sh   # 装到 ~/desktop/Wallpapers/cfgallery/
```

- 默认装到 `~/desktop/Wallpapers/cfgallery/`(对应 CFDesktop 的 `desktop_active_root`,Linux 默认 `~/desktop`)。
- 自定义根目录:`CFDESKTOP_ROOT=/path bash scripts/install-to-cfdesktop.sh`(须与 CFDesktop 构建时的 `CFDESKTOP_DEFAULT_ROOT` 一致)。
- 只安装 full 展示图(1600px),自动跳过 `thumb/`;CFDesktop 在主图源(配置的 `source_path` 或 `Pictures/`)为空时回退到递归扫描 `Wallpapers/`,装进去的包在这时被发现,**无需重新编译 CFDesktop**,图片也不进任何二进制。
- 卸载:`rm -rf ~/desktop/Wallpapers/cfgallery`。

> 图片仍受 **CC BY-NC-ND 4.0** 约束(见上方「协议」);安装到 CFDesktop 不改变授权,仅作运行时静态资源消费。
