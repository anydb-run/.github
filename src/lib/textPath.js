import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'font2svg.py')

export const renderTextPaths = (specs) => {
  try {
    const res = Bun.spawnSync(['python3', SCRIPT], {
      stdin: Buffer.from(JSON.stringify(specs)),
      stdout: 'pipe',
      stderr: 'pipe'
    })
    if (res.exitCode !== 0) {
      const err = res.stderr.toString().trim()
      console.warn('font2svg fallback:', err || `exit ${res.exitCode}`)
      return {}
    }
    return JSON.parse(res.stdout.toString())
  } catch (err) {
    console.warn('font2svg fallback:', err?.message || err)
    return {}
  }
}
