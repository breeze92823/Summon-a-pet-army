// Copies src/shared (rules, numbers, places) into the server project, which runs the same files.
import { cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const from = fileURLToPath(new URL('../src/shared', import.meta.url))
const to = fileURLToPath(new URL('../../Summon-a-pet-army-backend/src/shared', import.meta.url))
cpSync(from, to, { recursive: true })
console.log(`copied ${from} -> ${to}`)
