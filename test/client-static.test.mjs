import assert from 'node:assert/strict'
import fs from 'node:fs'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')

function objectBlock(name) {
  const start = source.indexOf(`var ${name} = {`)
  assert.ok(start >= 0, `missing ${name} dictionary`)
  const end = source.indexOf('\n  };', start)
  assert.ok(end >= 0, `unterminated ${name} dictionary`)
  return source.slice(start + `var ${name} = `.length, end + '\n  };'.length - 1)
}

const zh = Function('return ' + objectBlock('zh'))()
const en = Function('return ' + objectBlock('en'))()
const zhKeys = Object.keys(zh).sort()
const enKeys = Object.keys(en).sort()
assert.deepEqual(zhKeys, enKeys, 'zh and en dictionaries must share keys')

const used = new Set()
const re = /\bt\('([^']+)'(?:\s*,\s*\{[^}]*\})?\)/g
let match
while ((match = re.exec(source))) used.add(match[1])
const missingZh = [...used].filter(key => !(key in zh))
const missingEn = [...used].filter(key => !(key in en))
assert.deepEqual(missingZh, [], 'used keys missing from zh')
assert.deepEqual(missingEn, [], 'used keys missing from en')

// every text key used in the footer or static UI should be exercised; show unused keys for awareness
const unused = zhKeys.filter(key => !used.has(key))
console.log('client dictionary keys:', zhKeys.length, 'used:', used.size, 'unused:', unused.join(', ') || '(none)')

// UI stylesheet must not hard-code colors.
const cssStart = source.indexOf('var CSS = [')
const cssEnd = source.indexOf('].join(\'\');', cssStart)
assert.ok(cssStart >= 0 && cssEnd > cssStart)
const css = source.slice(cssStart, cssEnd)
const literalColors = css.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g) || []
assert.deepEqual(literalColors, [], 'UI CSS must only use theme tokens, not literal colors')

// required client contract
assert.ok(source.includes("ctx.slots.inject('main'"))
assert.ok(source.includes("ctx.slots.inject('sidebar.panellist'"))
assert.ok(source.includes("ctx.locale.register(NS"))
assert.ok(source.includes("require('react')"))
console.log('permission-whitelist client static tests passed')
