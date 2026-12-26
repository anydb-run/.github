# 组织主页与徽章维护规范

本仓库用于维护 AtomGit（`anydb/readme`）与 GitHub（`anydb-run/.github`）的组织首页介绍与动态徽章。

## 每次修改必须改名

- 每次修改 `src/` 中的徽章或图片资源，必须递增版本号改名（例如 `badge.8.svg` 改为 `badge.9.svg`），严禁复用原文件名。
- 每个版式文件 `src/ppt/<布局>.js` 通过 `ver` 控制输出版本号，产物位于 `out/<语言>/<布局>.<版本>.svg`。
- 修改画面或文案后，必须递增受影响版式的 `ver`。运行 `./gen.js` 会自动删除各语言下被替代的旧版本图片。
- 改名后必须删除被替代的旧版本独立源文件与压缩产物，仅保留需要继续保留的独立资源（如 `badge.8.svg`）。
- 原因：GitHub（camo 图片代理）与 AtomGit CDN 会对同名图片做强缓存，原地覆盖会导致线上组织页长期显示旧图。

## 独立元素与生成脚本

- 可复用矢量元素拆分在 `src/el/`（如 `rotor.svg`、`wordmark.svg`、`blackhole.svg`、`chevron.svg` 以及 `src/el/ic/*.svg` 六个独立 3D 动态图标），只作为源码被脚本读取，不会输出到 `out/el/`。
- 多语言共享的加载、文字转路径与参数化排版逻辑统一放在 `src/lib/`。
- `src/lib/type/textPath.js` 调用 `font2svg.py` 将文字转为矢量路径，使用官网字体及 Noto Sans。能力标签与按钮文字保持扁平单层矢量风格，`AnyDB` 字标保留双层 3D 立体质感。
- 在 `i18n/zh/anydb.nt` 维护中文，运行 `i18n-site` 翻译，核对各语言的宣传语与官网一致。`./gen.js` 生成全部版式和语言，`./gen.js mobile` 仅生成各语言竖版。

## 压缩与引用

- 修改 `src/` 中的源文件或 `i18n/` 中的文案，不得直接手改 `out/` 下的压缩产物。
- 独立 SVG 运行 `bun run minify`（提交时 `.githooks/pre-commit` 钩子也会自动执行），多版式组合页运行 `./gen.js`。
- `README.md` 引用 `./out/zh/`，`profile/README.md` 引用 `../out/en/`。两处均保留横竖版、减少动态效果的 `#still` 引用和居中布局。

## 校验与双端推送

- 提交前确认 `src/` 与 `out/` 仅保留最新版本文件，并用 `xmllint --noout` 校验源文件和压缩产物 XML 语法完整。
- 推送 `origin`（AtomGit `anydb/readme`）后，如需立即在 GitHub 生效，指定有写权限的 `gh` 账号（如 `3tieto`）通过临时令牌手动推送到 `anydb-run/.github`（避免本机多账号/环境变量误用无权限账号）：

```sh
GH_TOKEN="$(gh auth token --user 3tieto)" bash -c 'git -c credential.helper= -c credential.https://github.com.helper= push "https://x-access-token:${GH_TOKEN}@github.com/anydb-run/.github.git" main:main'
```
