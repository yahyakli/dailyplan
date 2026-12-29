import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import ts from 'typescript'

const locales = ['en', 'fr', 'ar']
const messages = Object.fromEntries(await Promise.all(locales.map(async locale =>
  [locale, JSON.parse(await readFile(`src/messages/${locale}.json`, 'utf8'))])))
const keys = (obj, prefix = '') => Object.entries(obj).flatMap(([key, value]) => {
  const full = prefix ? `${prefix}.${key}` : key
  return value && typeof value === 'object' ? keys(value, full) : [full]
})
const sets = Object.fromEntries(locales.map(locale => [locale, new Set(keys(messages[locale]))]))
const errors = new Set()
for (const key of new Set(locales.flatMap(locale => [...sets[locale]]))) {
  for (const locale of locales) if (!sets[locale].has(key)) errors.add(`${locale}: missing ${key}`)
}
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  return (await Promise.all(entries.map(entry => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? files(file) : /\.[jt]sx?$/.test(file) ? [file] : []
  }))).flat()
}
for (const file of await files('src')) {
  const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true)
  const translators = new Map()
  function findHooks(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer &&
      ts.isCallExpression(node.initializer) && node.initializer.expression.getText(source) === 'useTranslations') {
      const arg = node.initializer.arguments[0]
      if (!arg || ts.isStringLiteral(arg)) translators.set(node.name.text, arg?.text ?? '')
    }
    ts.forEachChild(node, findHooks)
  }
  function check(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && translators.has(node.expression.text) &&
      node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      const namespace = translators.get(node.expression.text)
      const key = [namespace, node.arguments[0].text].filter(Boolean).join('.')
      for (const locale of locales) if (!sets[locale].has(key)) errors.add(`${locale}: missing ${key} (${file})`)
    }
    ts.forEachChild(node, check)
  }
  findHooks(source)
  check(source)
}
if (errors.size) {
  console.error([...errors].sort().join('\n'))
  process.exitCode = 1
} else console.log('Translation keys match across locales and all literal calls resolve.')
