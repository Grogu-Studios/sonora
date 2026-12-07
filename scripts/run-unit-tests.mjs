import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const esbuild = require('esbuild')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const ENTRY = path.join(PROJECT_ROOT, 'tests', 'unit', 'core.test.ts')
const OUT_FILE = path.join(os.tmpdir(), `sonora-unit-${process.pid}.cjs`)

try {
  esbuild.buildSync({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: OUT_FILE,
  })
  execFileSync(process.execPath, [OUT_FILE], {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
  })
} finally {
  fs.rmSync(OUT_FILE, { force: true })
}
