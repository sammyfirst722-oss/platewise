import path from 'node:path'
import fs from 'node:fs'
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const corePath =
  'C:/Users/sammy/AppData/Local/npm-cache/_npx/881cef4662d2c421/node_modules/@bubblewrap/core/dist/index.js'
const webRoot = 'C:/Users/sammy/calorie-scanner'
const targetDir = 'C:/Users/sammy/platewise-twa'
const templateDir =
  'C:/Users/sammy/AppData/Local/npm-cache/_npx/881cef4662d2c421/node_modules/@bubblewrap/core/template_project'
const infoFile = path.join(webRoot, 'platewise-keystore-info.txt')

function readKeystoreInfo() {
  if (!fs.existsSync(infoFile)) {
    throw new Error(`Missing keystore metadata file: ${infoFile}`)
  }
  const map = {}
  for (const line of fs.readFileSync(infoFile, 'utf-8').split(/\r?\n/)) {
    const idx = line.indexOf('=')
    if (idx > 0) {
      map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
    }
  }
  if (!map.keystore || !map.alias || !map.password || !map.sha256) {
    throw new Error('platewise-keystore-info.txt is missing required fields')
  }
  return map
}

function startLocalServer(port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const parsedUrl = new URL(req.url, `http://localhost:${port}`)
      const filePath = path.join(webRoot, 'public', parsedUrl.pathname)
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath)
        const contentType =
          ext === '.webmanifest' || ext === '.json' ? 'application/json' : 'image/png'
        res.writeHead(200, { 'Content-Type': contentType })
        fs.createReadStream(filePath).pipe(res)
      } else {
        res.writeHead(404)
        res.end('Not found')
      }
    })
    server.listen(port, () => resolve(server))
  })
}

async function generateAssets(resDir) {
  const icon512Path = path.join(webRoot, 'public', 'platewise-512.png')
  const paperBg = { r: 246, g: 247, b: 241, alpha: 1 } // #f6f7f1

  const fullBleedSvg = Buffer.from(`<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    <rect width="512" height="512" fill="#204923"/>
    <g transform="translate(128, 128) scale(10.6667)" fill="none" stroke="#f6f7f1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/>
      <path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>
    </g>
  </svg>`)
  const adaptiveBase = await sharp(fullBleedSvg).png().toBuffer()

  const mipmapDensities = [
    { dir: 'mipmap-mdpi', size: 48 },
    { dir: 'mipmap-hdpi', size: 72 },
    { dir: 'mipmap-xhdpi', size: 96 },
    { dir: 'mipmap-xxhdpi', size: 144 },
    { dir: 'mipmap-xxxhdpi', size: 192 },
  ]

  for (const m of mipmapDensities) {
    const d = path.join(resDir, m.dir)
    fs.mkdirSync(d, { recursive: true })
    await sharp(icon512Path).resize(m.size, m.size).toFile(path.join(d, 'ic_launcher.png'))
    await sharp(adaptiveBase).resize(m.size, m.size).toFile(path.join(d, 'ic_maskable.png'))
  }

  const splashDensities = [
    { dir: 'drawable', w: 480, h: 800 },
    { dir: 'drawable-mdpi', w: 320, h: 480 },
    { dir: 'drawable-hdpi', w: 480, h: 800 },
    { dir: 'drawable-xhdpi', w: 720, h: 1280 },
    { dir: 'drawable-xxhdpi', w: 960, h: 1600 },
    { dir: 'drawable-xxxhdpi', w: 1280, h: 1920 },
  ]

  for (const s of splashDensities) {
    const d = path.join(resDir, s.dir)
    fs.mkdirSync(d, { recursive: true })
    const iconSize = Math.round(Math.min(s.w, s.h) * 0.34)
    const resizedIcon = await sharp(icon512Path).resize(iconSize, iconSize).toBuffer()
    await sharp({
      create: { width: s.w, height: s.h, channels: 4, background: paperBg },
    })
      .composite([{ input: resizedIcon, gravity: 'center' }])
      .png()
      .toFile(path.join(d, 'splash.png'))
  }

  await sharp(adaptiveBase).resize(512, 512).toFile(path.join(targetDir, 'store_icon.png'))

  const featureIcon = await sharp(icon512Path).resize(216, 216).toBuffer()
  const featureSvg = Buffer.from(`<svg width="1024" height="500" viewBox="0 0 1024 500" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f6f7f1"/>
        <stop offset="100%" stop-color="#e7efde"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="500" fill="url(#bg)"/>
    <circle cx="910" cy="95" r="210" fill="#204923" fill-opacity="0.06"/>
    <circle cx="155" cy="430" r="170" fill="#204923" fill-opacity="0.05"/>
    <rect x="64" y="64" width="896" height="372" rx="34" fill="#ffffff" fill-opacity="0.82" stroke="#d7dfd1" stroke-width="2"/>
    <text x="372" y="218" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="800" fill="#202a21" letter-spacing="-2">Platewise</text>
    <text x="374" y="276" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="600" fill="#204923">Snap your meal. Log nutrition in seconds.</text>
    <rect x="374" y="314" width="168" height="44" rx="22" fill="#e7efde"/>
    <text x="458" y="343" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700" fill="#204923">USDA Catalog</text>
    <rect x="558" y="314" width="176" height="44" rx="22" fill="#e7efde"/>
    <text x="646" y="343" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700" fill="#204923">Private on Device</text>
    <rect x="750" y="314" width="144" height="44" rx="22" fill="#e7efde"/>
    <text x="822" y="343" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700" fill="#204923">No Account</text>
  </svg>`)

  await sharp(featureSvg)
    .composite([{ input: featureIcon, left: 118, top: 142 }])
    .png()
    .toFile(path.join(targetDir, 'feature_graphic.png'))
}

async function main() {
  const info = readKeystoreInfo()
  const imported = await import(pathToFileURL(corePath).href)
  const core = imported.default ?? imported
  fs.mkdirSync(targetDir, { recursive: true })
  const port = 8091
  const server = await startLocalServer(port)

  try {
    const twaManifestData = {
      packageId: info.package,
      host: 'platewise-sammy.vercel.app',
      name: 'Platewise',
      launcherName: 'Platewise',
      display: 'standalone',
      themeColor: '#f6f7f1',
      themeColorDark: '#204923',
      navigationColor: '#f6f7f1',
      navigationColorDark: '#204923',
      navigationDividerColor: '#d7dfd1',
      navigationDividerColorDark: '#204923',
      backgroundColor: '#f6f7f1',
      enableNotifications: false,
      startUrl: '/',
      iconUrl: 'https://platewise-sammy.vercel.app/platewise-512.png',
      maskableIconUrl: 'https://platewise-sammy.vercel.app/platewise-512.png',
      splashScreenFadeOutDuration: 250,
      signingKey: {
        path: info.keystore.replace(/\\/g, '/'),
        alias: info.alias,
      },
      appVersionCode: 1,
      appVersionName: '1.0.0',
      appVersion: '1.0.0',
      shortcuts: [],
      generatorApp: 'bubblewrap-cli',
      webManifestUrl: 'https://platewise-sammy.vercel.app/manifest.webmanifest',
      fallbackType: 'customtabs',
      features: {},
      alphaDependencies: { enabled: false },
      enableSiteSettingsShortcut: true,
      isChromeOSOnly: false,
      isMetaQuest: false,
      minSdkVersion: 24,
      orientation: 'portrait',
      fingerprints: [{ value: info.sha256 }],
      additionalTrustedOrigins: ['https://platewise-iota-roan.vercel.app'],
      retainedBundles: [],
    }

    const twaManifest = new core.TwaManifest(twaManifestData)
    fs.writeFileSync(
      path.join(targetDir, 'twa-manifest.json'),
      JSON.stringify(twaManifest.toJson(), null, 2),
      'utf-8'
    )

    const generator = new core.TwaGenerator()
    await generator.createTwaProject(targetDir, twaManifest, templateDir)

    const appBuildGradlePath = path.join(targetDir, 'app', 'build.gradle')
    let gradleContent = fs.readFileSync(appBuildGradlePath, 'utf-8')
    const signingBlock = `    signingConfigs {
        release {
            def ksProps = [:]
            def ksInfoFile = file("C:/Users/sammy/calorie-scanner/platewise-keystore-info.txt")
            if (ksInfoFile.exists()) {
                ksInfoFile.readLines('UTF-8').each { line ->
                    def idx = line.indexOf('=')
                    if (idx > 0) {
                        ksProps[line.substring(0, idx).trim()] = line.substring(idx + 1).trim()
                    }
                }
            }
            storeFile file(ksProps["keystore"] ?: "C:/Users/sammy/calorie-scanner/platewise.keystore")
            storePassword ksProps["password"] ?: ""
            keyAlias ksProps["alias"] ?: "platewise-key"
            keyPassword ksProps["password"] ?: ""
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
        }
    }`

    if (/buildTypes\s*\{\s*release\s*\{[\s\S]*?\}\s*\}/.test(gradleContent)) {
      gradleContent = gradleContent.replace(/buildTypes\s*\{\s*release\s*\{[\s\S]*?\}\s*\}/, signingBlock)
    } else {
      gradleContent = gradleContent.replace('android {', `android {\n${signingBlock}`)
    }
    gradleContent = gradleContent.replace(/compileSdkVersion\s+\d+/, 'compileSdkVersion 36')
    gradleContent = gradleContent.replace(/targetSdkVersion\s+\d+/, 'targetSdkVersion 36')
    gradleContent = gradleContent.replace(/minSdkVersion\s+\d+/, 'minSdkVersion 24')
    gradleContent = gradleContent.replace(/versionName\s+"[^"]*"/, 'versionName "1.0.0"')
    fs.writeFileSync(appBuildGradlePath, gradleContent, 'utf-8')

    fs.writeFileSync(
      path.join(targetDir, 'local.properties'),
      'sdk.dir=C\\:\\\\Users\\\\sammy\\\\AppData\\\\Local\\\\Android\\\\Sdk\n',
      'utf-8'
    )

    await generateAssets(path.join(targetDir, 'app', 'src', 'main', 'res'))
    console.log('Platewise TWA project generated cleanly in', targetDir)
  } finally {
    server.close()
  }
}

main().catch((err) => {
  console.error('Error generating Platewise TWA project:', err)
  process.exit(1)
})
