#!/usr/bin/env -S bun
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')

if (!existsSync(join(ROOT, '.git'))) process.exit(0)

const proc = Bun.spawnSync(['git', 'config', 'core.hooksPath', '.githooks'], {
  cwd: ROOT,
  stdout: 'inherit',
  stderr: 'inherit'
})

if (proc.exitCode !== 0) process.exit(proc.exitCode)
