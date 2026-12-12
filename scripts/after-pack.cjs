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

  const productFilename = context.packager.appInfo.productFilename
  const productName = context.packager.appInfo.productName
  const version = context.packager.appInfo.version || '2.1.0'
  const exePath = join(context.appOutDir, `${productFilename}.exe`)
  const iconPath = join(context.packager.projectDir, 'resources', 'icon.ico')

  if (!existsSync(exePath)) {
    throw new Error(`[afterPack] Executable not found: ${exePath}`)
  }
  if (!existsSync(iconPath)) {
    throw new Error(`[afterPack] Icon file not found: ${iconPath}`)
  }

  const rceditPath = findCachedRcedit()
  if (!rceditPath) {
    throw new Error(
      '[afterPack] rcedit-x64.exe not found in electron-builder cache; cannot embed LA Studio icon.'
    )
  }

  console.log(`[afterPack] Embedding icon & metadata (v${version}) into ${exePath}`)
  execFileSync(
    rceditPath,
    [
      exePath,
      '--set-icon',
      iconPath,
      '--set-file-version',
      version,
      '--set-product-version',
      version,
      '--set-version-string',
      'ProductName',
      productName,
      '--set-version-string',
      'FileDescription',
      'Library and Archives Studio',
      '--set-version-string',
      'CompanyName',
      'LA Studio',
      '--set-version-string',
      'InternalName',
      productFilename,
      '--set-version-string',
      'OriginalFilename',
      `${productFilename}.exe`
    ],
    { stdio: 'inherit' }
  )
}
