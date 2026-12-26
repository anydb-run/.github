import { expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readdir, rm, symlink } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { layouts, prune } from '../tool/lib/layout.js'
import { badgePath } from '../tool/lib/svgMinify.js'

async function sandbox(run) {
  const root = await mkdtemp(join(tmpdir(), 'anydb-readme-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('unknown layouts fail before generating or pruning any output', () => {
  expect(() => layouts(['wide', 'missing'])).toThrow('Unknown layout missing')
})

test('pruning preserves non-slide files, sibling folders and future versions', () =>
  sandbox(async (dir) => {
    const keep = ['badge.8.svg', 'mobile.3.svg', 'mobile.4.svg', 'wide.1.svg', 'draft/mobile.1.svg']
    for (const file of [...keep, 'mobile.1.svg', 'mobile.2.svg']) await Bun.write(join(dir, file), 'fixture')
    await prune(dir, [{ name: 'mobile', ver: 3 }])
    expect((await readdir(dir)).sort()).toEqual([
      'badge.8.svg',
      'draft',
      'mobile.3.svg',
      'mobile.4.svg',
      'wide.1.svg'
    ])
    expect(await readdir(join(dir, 'draft'))).toEqual(['mobile.1.svg'])
  }))

test('badges exclude slide assets and paths outside the source tree', () => {
  expect(badgePath('src/badge.8.svg')).toBe('badge.8.svg')
  expect(badgePath('src/el/ic/db.svg')).toBeUndefined()
  expect(badgePath('../outside.svg')).toBeUndefined()
})

test('the hook uses only staged badge content and handles rename and deletion', () =>
  sandbox(async (cwd) => {
    const root = join(import.meta.dirname, '..')
    await mkdir(join(cwd, 'tool/lib'), { recursive: true })
    for (const path of ['tool/preCommit.js', 'tool/lib/svgMinify.js'])
      await cp(join(root, path), join(cwd, path))
    await symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir')
    const env = { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1' }
    const run = (...cmd) => {
      const result = Bun.spawnSync(cmd, { cwd, env })
      if (result.exitCode) throw Error(result.stderr.toString())
      return result.stdout.toString()
    }
    const git = (...args) => run('git', ...args)
    const hook = () => run(process.execPath, 'tool/preCommit.js')
    const badge = join(cwd, 'src/demo.svg')
    git('init', '-q')
    await Bun.write(badge, '<svg><text>staged</text></svg>')
    await Bun.write(join(cwd, 'out/unrelated.svg'), '<svg/>')
    git('add', 'src')
    await Bun.write(badge, '<svg><text>working</text></svg>')
    hook()
    expect(git('show', ':out/demo.svg')).toContain('staged')
    expect(git('ls-files', 'out')).toBe('out/demo.svg\n')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'fixture')
    git('mv', 'src/demo.svg', 'src/new.svg')
    git('add', 'src/new.svg')
    hook()
    hook()
    expect(git('ls-files', 'out')).toBe('out/new.svg\n')
    expect(git('show', ':out/new.svg')).toContain('working')
  }))

test('Rspack emits a standalone demo with both layouts in Chinese and English', () =>
  sandbox(async (path) => {
    const { rspack } = await import('@rspack/core')
    const { default: config } = await import('../rspack.config.js')
    const output = { ...config.output, path }
    await new Promise((resolve, reject) => {
      rspack({ ...config, output }, (error, stats) => {
        if (error) return reject(error)
        if (stats.hasErrors()) return reject(Error(stats.toString({ all: false, errors: true })))
        resolve()
      })
    })
    expect(await readdir(path)).toEqual(['index.html'])
    const html = await Bun.file(join(path, 'index.html')).text()
    expect(html.includes('<script>')).toBe(true)
    expect(html.includes('<style>')).toBe(true)
    expect(/<script[^>]+src=|<link[^>]+stylesheet|file:\/\//i.test(html)).toBe(false)
    const slides = [...html.matchAll(/data:application\/gzip;base64,([a-zA-Z0-9+/=]+)/g)].map(([, data]) =>
      gunzipSync(Buffer.from(data, 'base64')).toString()
    )
    expect(slides).toHaveLength(4)
    let total = 0
    for (const { file } of layouts()) {
      for (const lang of ['zh', 'en']) {
        const svg = await Bun.file(file(lang)).text()
        expect(slides.includes(svg)).toBe(true)
        total += Buffer.byteLength(svg)
      }
    }
    expect(Buffer.byteLength(html)).toBeLessThan(total / 2)
  }))
