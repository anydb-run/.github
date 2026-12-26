#!/usr/bin/env -S bun
import { badgePath, writeBadge } from './lib/svgMinify.js'

function git(...args) {
  const proc = Bun.spawnSync(['git', ...args], { cwd: import.meta.dirname + '/..', stderr: 'inherit' })
  if (proc.exitCode !== 0) process.exit(proc.exitCode)
  return proc.stdout.toString()
}

// Use the index even for partially staged badges. Never stage unrelated output.
const changes = git('diff', '--cached', '--name-status', '--no-renames', '-z', '--', 'src').split('\0')
for (let i = 0; i + 1 < changes.length; i += 2) {
  const path = changes[i + 1]
  const name = badgePath(path)
  if (!name) continue
  const out = 'out/' + name
  if (changes[i] === 'D') {
    git('--literal-pathspecs', 'rm', '--ignore-unmatch', '--', out)
  } else {
    await writeBadge(name, git('show', ':' + path))
    git('--literal-pathspecs', 'add', '--', out)
  }
}
