import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const wasmDir = path.join(toolsDir, '..', 'client', 'src', 'lib', 'wasm')

fs.rmSync(wasmDir, { recursive: true, force: true })
