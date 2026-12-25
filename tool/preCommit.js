#!/usr/bin/env -S bun
import { resolve } from 'node:path'
import { SVG_EXT, svgMinifyList, svgMinifyLog } from './lib/svgMinify.js'

const ROOT = resolve(import.meta.dirname, '..'),
  gitOut = (arg_li) => {
    const proc = Bun.spawnSync(['git', ...arg_li], {
      cwd: ROOT,
      stdout: 'pipe',
      stderr: 'pipe'
    })
    return [proc.exitCode, proc.stdout.toString()]
  },
  gitRun = (arg_li) =>
    Bun.spawnSync(['git', ...arg_li], {
      cwd: ROOT,
      stdout: 'inherit',
      stderr: 'inherit'
    }).exitCode,
  svgStaged = () => {
    const [code, out] = gitOut([
      'diff',
      '--cached',
      '--name-only',
      '--no-renames',
      '-z',
      '--',
      'src'
    ])
    if (code !== 0) process.exit(code)
    return out.split('\0').filter((item) => item && item.endsWith(SVG_EXT))
  },
  main = async () => {
    const svg_li = svgStaged()
    if (!svg_li.length) return
    const res_li = await svgMinifyList(svg_li)
    svgMinifyLog(res_li)
    if (res_li.length) {
      const code = gitRun(['add', '-A', '--', 'out'])
      if (code !== 0) process.exit(code)
    }
  }

await main()
