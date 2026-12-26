#!/usr/bin/env -S bun
import { minify } from './lib/svgMinify.js'

await minify(process.argv.slice(2))
