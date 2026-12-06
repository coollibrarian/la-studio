const { execFileSync } = require('child_process')
const { existsSync, readdirSync } = require('fs')
const { join } = require('path')

function findCachedRcedit() {
  const localAppData = process.env.LOCALAPPDATA
  if (!localAppData) return null
  const cacheRoot = join(localAppData, 'electron-builder', 'Cache', 'winCodeSign')
  if (!existsSync(cacheRoot)) return null

  const entries = readdirSync(cacheRoot, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const candidate = join(cacheRoot, entry.name, 'rcedit-x64.exe')
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return null
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return

  const exePath = join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`)
  const iconPath = join(context.packager.projectDir, 'resources', 'icon.ico')
  if (!existsSync(exePath) || !existsSync(iconPath)) return

  const rceditPath = findCachedRcedit()
  if (!rceditPath) {
    console.warn('[afterPack] rcedit-x64.exe not found in electron-builder cache; skipping local icon patch.')
    return
  }

  console.log(`[afterPack] Embedding icon into ${exePath} using ${rceditPath}`)
  execFileSync(
    rceditPath,
    [
      exePath,
      '--set-icon',
      iconPath,
      '--set-version-string',
      'ProductName',
      context.packager.appInfo.productName,
      '--set-version-string',
      'FileDescription',
      'Library and Archives Studio'
    ],
    { stdio: 'inherit' }
  )
}
