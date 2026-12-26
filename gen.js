#!/usr/bin/env -S bun
import { gzipSync } from 'node:zlib'
import { existsSync } from 'node:fs'
import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import write from '@3-/write'
import { exportIcons } from './tool/project/icon.js'
import { loadElements } from './src/lib/el.js'
import { renderPpt } from './src/lib/ppt.js'
import { svgOptimize } from './tool/lib/svgMinify.js'

const ROOT = import.meta.dirname,
  EL_DIR = join(ROOT, 'src/el'),
  PPT_DIR = join(ROOT, 'src/ppt'),
  OUT_PPT_DIR = join(ROOT, 'out/ppt'),
  main = async () => {
    await exportIcons()
    const filter = new Set(process.argv.slice(2).filter(Boolean)),
      el = await loadElements(EL_DIR),
      dir_li = (await readdir(PPT_DIR, { withFileTypes: true }))
        .filter((e) => e.isDirectory() && (filter.size === 0 || filter.has(e.name)))
        .sort((a, b) => a.name.localeCompare(b.name))

    for (const dir of dir_li) {
      const name = dir.name,
        conf_path = join(PPT_DIR, name, 'conf.js')
      if (!existsSync(conf_path)) continue

      const mod = await import(pathToFileURL(conf_path).href),
        conf = mod.default ?? mod
      if (conf.ver === undefined || conf.ver === null || !conf.copy) {
        throw new Error('Invalid conf in src/ppt/' + name + '/conf.js')
      }

      const ver = String(conf.ver),
        out_name_dir = join(OUT_PPT_DIR, name)
      const langs = conf.langs || Object.keys(conf.copy)
      for (const lang of langs) {
        const t = conf.copy[lang]
        if (!t) throw new Error('Missing copy.' + lang + ' in src/ppt/' + name + '/conf.js')
        const raw = conf.render ? conf.render(lang, el, conf) : renderPpt(lang, t, el, conf.layout),
          out_path = join(out_name_dir, ver, lang + '.svg'),
          { data } = svgOptimize(raw, out_path),
          final_svg = data.endsWith('\n') ? data : data + '\n'
        write(out_path, final_svg)
        const bytes = Buffer.byteLength(final_svg)
        const gzip = gzipSync(final_svg, { level: 9 }).length
        console.log(`gen out/ppt/${name}/${ver}/${lang}.svg (${bytes} B, gzip ${gzip} B)`)
      }

      if (existsSync(out_name_dir)) {
        const old_li = await readdir(out_name_dir, { withFileTypes: true })
        for (const old of old_li) {
          if (old.name !== ver) {
            await rm(join(out_name_dir, old.name), { recursive: true, force: true })
          }
        }
      }
    }
  }

await main()
