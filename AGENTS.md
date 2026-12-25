# 组织主页与徽章维护规范

本仓库用于维护 AtomGit（`anydb/readme`）与 GitHub（`anydb-run/.github`）的组织首页介绍与动态徽章。

## 每次修改必须改名

- 每次修改 `src/` 中的徽章或图片资源，必须递增版本号改名（例如 `badge.8.svg` 改为 `badge.9.svg`），严禁复用原文件名。
- `src/ppt/<N>.js` 生成的宽屏 PPT 产物位于 `out/ppt/<N>/zh.svg` 与 `out/ppt/<N>/en.svg`；修改 PPT 画面或文案后必须递增目录版本号（例如 `ppt/10` 改为 `ppt/11`）并删除旧目录产物。
- 改名后必须删除被替代的旧版本源文件与压缩产物，仅保留需要继续保留的独立资源（如 `badge.8.svg`）。
- 原因：GitHub（camo 图片代理）与 AtomGit CDN 会对同名图片做强缓存，原地覆盖会导致线上组织页长期显示旧图。

## 独立元素与生成脚本

- 可复用矢量元素拆分在 `src/el/`（如 `rotor.svg`、`wordmark.svg`、`blackhole.svg`、`chevron.svg` 以及 `src/el/ic/*.svg` 六个独立 3D 动态图标），只作为源码被脚本读取，不会输出到 `out/el/`。
- 中英文共享的加载、文字转路径与排版渲染逻辑统一放在 `src/lib/`（如 `el.js`、`font2svg.py`、`textPath.js`、`ppt.js`）。
- 能力标签与按钮文案在构建时经 `textPath.js` 调用 `font2svg.py` 转为矢量 `<path>`（中文用 `PingFang SC`，英文用 `SF Pro Rounded`），能力标签与按钮文字保持扁平单层矢量风格，`AnyDB` 字标保留双层 3D 立体质感。
- 组合脚本 `src/ppt/<N>.js` 只负责页面文案与配置；运行 `./gen.js`（或 `bun run gen`）自动读取 `src/el/` 与 `src/lib/` 组合、内置 `svgo` 压缩并直接输出到 `out/ppt/<N>/zh.svg` 与 `out/ppt/<N>/en.svg`。

## 压缩与引用

- 所有修改均在 `src/` 中的源文件或 `src/ppt/<N>.js` 进行，不得直接手改 `out/` 下的压缩产物。
- 独立 SVG 运行 `bun run minify`（提交时 `.githooks/pre-commit` 钩子也会自动执行），PPT 组合页运行 `./gen.js`。
- `README.md` 与 `profile/README.md` 必须同步改为引用 `out/` 下的新压缩文件名（如 `./out/ppt/10/zh.svg` 与 `../out/ppt/10/en.svg`）。

## 校验与双端推送

- 提交前确认 `src/` 与 `out/` 仅保留最新版本文件，并用 `xmllint --noout` 校验源文件和压缩产物 XML 语法完整。
- 推送 `origin`（AtomGit `anydb/readme`）后，如需立即在 GitHub 生效，指定有写权限的 `gh` 账号（如 `3tieto`）通过临时令牌手动推送到 `anydb-run/.github`（避免本机多账号/环境变量误用无权限账号）：

```sh
GH_TOKEN="$(gh auth token --user 3tieto)" bash -c 'git -c credential.helper= -c credential.https://github.com.helper= push "https://x-access-token:${GH_TOKEN}@github.com/anydb-run/.github.git" main:main'
```
