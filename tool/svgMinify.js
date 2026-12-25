#!/usr/bin/env -S bun
import { svgMinifyList, svgMinifyLog } from './lib/svgMinify.js'

const svgMinify = async (arg_li = []) => {
  const res_li = await svgMinifyList(arg_li)
  svgMinifyLog(res_li)
  return res_li
}

export default svgMinify

if (import.meta.main) {
  await svgMinify(process.argv.slice(2))
}
