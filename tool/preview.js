import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { rspack } from '@rspack/core'
import config from '../rspack.config.js'

rspack(config, (error, stats) => {
  if (error || stats.hasErrors()) {
    console.error(error ?? stats.toString({ all: false, errors: true }))
    process.exitCode = 1
    return
  }
  const file = join(config.output.path, 'index.html')
  const out = resolve(process.argv[2] || file)
  if (out !== file) {
    mkdirSync(dirname(out), { recursive: true })
    copyFileSync(file, out)
  }
  console.log(out)
})
