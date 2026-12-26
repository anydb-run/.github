import { blueprint } from './blueprint.js'
import { model } from './model.js'
export const icon = Object.fromEntries(
  Object.entries(model).map(([id, draw]) => [id, `<g id="ic-${id}" class="gem">${blueprint(id, draw())}</g>`])
)
