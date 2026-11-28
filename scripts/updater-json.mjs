import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const conf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8'))
const v = conf.version
const repo = 'https://github.com/hayatisaliman/Hayati-Log/releases/download'
const out = path.join(root, 'release')
const platforms = {}

const macTar = path.join(root, 'src-tauri/target/release/bundle/macos/Hayati Log.app.tar.gz')
if (fs.existsSync(macTar) && fs.existsSync(`${macTar}.sig`)) {
  const name = `Hayati.Log_${v}_aarch64.app.tar.gz`
  fs.copyFileSync(macTar, path.join(out, name))
  platforms['darwin-aarch64'] = { signature: fs.readFileSync(`${macTar}.sig`, 'utf8').trim(), url: `${repo}/v${v}/${name}` }
}

const winSig = path.join(out, `Hayati Log_${v}_x64-setup.exe.sig`)
if (fs.existsSync(winSig)) {
  platforms['windows-x86_64'] = { signature: fs.readFileSync(winSig, 'utf8').trim(), url: `${repo}/v${v}/Hayati.Log_${v}_x64-setup.exe` }
}

if (!Object.keys(platforms).length) {
  console.error('No signed builds found. Run npm run tauri:build first (with the signing key set).')
  process.exit(1)
}

fs.writeFileSync(path.join(out, 'latest.json'), JSON.stringify({ version: v, notes: `Hayati Log ${v}`, pub_date: new Date().toISOString(), platforms }, null, 2) + '\n')
console.log(`release/latest.json for ${v}: ${Object.keys(platforms).join(', ')}`)
