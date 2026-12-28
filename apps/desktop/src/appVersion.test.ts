import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Every shipped version source must agree, or installers/About report different numbers.
const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

test('desktop version is identical across package.json, tauri.conf.json and Cargo.toml', () => {
  const pkg = JSON.parse(read('../package.json')).version as string
  const tauri = JSON.parse(read('../src-tauri/tauri.conf.json')).version as string
  const cargo = /^version = "([^"]+)"/m.exec(read('../src-tauri/Cargo.toml'))?.[1]
  assert.match(pkg, /^\d+\.\d+\.\d+$/)
  assert.equal(tauri, pkg)
  assert.equal(cargo, pkg)
})

test('desktop About and launch prompt read the injected package version', () => {
  assert.match(read('./appVersion.ts'), /__APP_VERSION__/)
  assert.doesNotMatch(read('./settings/SettingsAbout.tsx'), /'1\.0\.0'/)
  assert.doesNotMatch(read('./App.tsx'), /'1\.0\.0'|'0\.17\.3'/)
})
