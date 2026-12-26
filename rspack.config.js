import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { rspack } from '@rspack/core'
import { layouts } from './tool/lib/layout.js'

const root = import.meta.dirname
const alias = {}
for (const { name, copy, file } of await layouts()) {
  for (const lang of Object.keys(copy)) alias[`@slides/${name}/${lang}.svg`] = file(lang)
}

// Keep the demo portable, including when opened directly via file://.
function standalone(compiler) {
  const name = 'StandaloneDemo'
  const template = join(root, 'demo/index.html')
  compiler.hooks.thisCompilation.tap(name, (compilation) => {
    compilation.fileDependencies.add(template)
    compilation.hooks.processAssets.tap(
      { name, stage: rspack.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE },
      () => {
        if (compilation.errors.length) return
        const source = (file) => compilation.getAsset(file).source.source().toString()
        const css = source('main.css')
        const js = source('main.js').replace(/<\/script/gi, '<\\/script')
        const html = readFileSync(template, 'utf8')
          .replace('</head>', () => `<style>${css}</style></head>`)
          .replace('</body>', () => `<script>${js}</script></body>`)
        compilation.emitAsset('index.html', new rspack.sources.RawSource(html))
        compilation.deleteAsset('main.css')
        compilation.deleteAsset('main.js')
      }
    )
  })
}

export default {
  context: root,
  mode: 'production',
  devtool: false,
  entry: './demo/main.js',
  output: {
    path: join(root, 'dist'),
    filename: 'main.js',
    cssFilename: 'main.css',
    module: false,
    publicPath: ''
  },
  resolve: { alias },
  experiments: { css: true },
  module: {
    rules: [
      { test: /\.css$/, type: 'css' },
      {
        test: /\.svg$/,
        type: 'asset/inline',
        generator: {
          dataUrl: (data) => 'data:application/gzip;base64,' + gzipSync(data, { level: 9 }).toString('base64')
        }
      }
    ]
  },
  plugins: [standalone],
  performance: { hints: false }
}
