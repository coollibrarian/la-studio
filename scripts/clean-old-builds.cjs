const fs = require('fs')
const path = require('path')

const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))
const currentVersion = String(pkg.version || '').trim()

if (!fs.existsSync(distDir)) {
  process.exit(0)
}

const entries = fs.readdirSync(distDir)
let removed = 0

for (const name of entries) {
  const match = name.match(/^LA-Studio-(?:Setup|Portable)-(.+?)\.exe(?:\.blockmap)?$/i)
  if (!match) continue
  const fileVersion = match[1]
  if (fileVersion !== currentVersion) {
    fs.rmSync(path.join(distDir, name), { force: true })
    removed += 1
    console.log(`[clean-old-builds] Removed old artifact: ${name}`)
  }
}

if (removed === 0) {
  console.log(`[clean-old-builds] No old artifacts to remove (current: v${currentVersion}).`)
}
