import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const artifactRoot = resolve(workspaceRoot, '..', '.lifekernel', 'dsh-package-artifacts')
const packages = [
  { name: '@lifekernel/dsh-imagegen', path: 'packages/dsh-imagegen', entry: 'lib/tool.js' },
  { name: '@lifekernel/dsh-jarvis-ui', path: 'packages/dsh-jarvis-ui', entry: 'lib/index.js' },
  { name: '@lifekernel/dsh-plugin-inventory', path: 'packages/dsh-plugin-inventory', entry: 'lib/index.js' },
  { name: '@lifekernel/dsh-provider-headers', path: 'packages/dsh-provider-headers', entry: 'lib/index.js' },
]

export function fileSpecifier(fromDirectory, artifactPath) {
  let path = relative(fromDirectory, artifactPath).split(sep).join('/')
  if (path === '') path = '.'
  else if (!path.startsWith('.')) path = `./${path}`
  return `file:${path}`
}

export function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

export function artifactFilename(name, version, digest) {
  const slug = name.replace(/^@/, '').replaceAll('/', '-')
  return `${slug}-${version}-${digest.slice(0, 16)}.tgz`
}

export function pathWithin(path, root) {
  return path === root || path.startsWith(`${root}${sep}`)
}

function requireFile(path, label) {
  if (!existsSync(path)) throw new Error(`${label} is missing: ${path}`)
}

function run(command, args, cwd, label) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', stdio: 'inherit' })
  if (result.error !== undefined) throw result.error
  if (result.status !== 0) throw new Error(`${label} failed with exit code ${String(result.status)}`)
}

function pack(item) {
  const packageDirectory = join(workspaceRoot, item.path)
  const manifestPath = join(packageDirectory, 'package.json')
  requireFile(manifestPath, `${item.name} manifest`)
  requireFile(join(packageDirectory, 'lib/client.js'), `${item.name} Client build`)
  requireFile(join(packageDirectory, item.entry), `${item.name} Host build`)
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  if (manifest.name !== item.name || typeof manifest.version !== 'string') {
    throw new Error(`${item.name} source manifest identity is invalid`)
  }
  mkdirSync(artifactRoot, { recursive: true })
  run('corepack', ['pnpm', '--dir', packageDirectory, 'pack', '--pack-destination', artifactRoot], workspaceRoot, `${item.name} pack`)
  const ordinaryName = `${item.name.replace(/^@/, '').replaceAll('/', '-')}-${manifest.version}.tgz`
  const ordinaryPath = join(artifactRoot, ordinaryName)
  requireFile(ordinaryPath, `${item.name} packed artifact`)
  const digest = sha256(ordinaryPath)
  const contentPath = join(artifactRoot, artifactFilename(item.name, manifest.version, digest))
  if (existsSync(contentPath)) rmSync(ordinaryPath)
  else renameSync(ordinaryPath, contentPath)
  return { ...item, packageDirectory, artifactPath: contentPath }
}

function install(profileDirectory, candidates) {
  const specs = candidates.map(item => `${item.name}@${fileSpecifier(profileDirectory, item.artifactPath)}`)
  run('corepack', ['pnpm', 'add', '--offline', ...specs], profileDirectory, 'profile pnpm add')
}

function verify(profileDirectory, candidates, runtimeSource) {
  const profileManifestPath = join(profileDirectory, 'package.json')
  requireFile(profileManifestPath, 'profile manifest')
  const profileManifest = JSON.parse(readFileSync(profileManifestPath, 'utf8'))
  for (const item of candidates) {
    const sourceDirectory = realpathSync(item.packageDirectory)
    const installedDirectory = realpathSync(join(profileDirectory, 'node_modules', item.name))
    if (installedDirectory === sourceDirectory || installedDirectory.startsWith(`${sourceDirectory}${sep}`)) {
      throw new Error(`${item.name} is still a source symlink; use an isolated packed installation`)
    }
    const expectedSpecifier = fileSpecifier(profileDirectory, item.artifactPath)
    if (profileManifest.dependencies?.[item.name] !== expectedSpecifier) {
      throw new Error(`${item.name} profile specifier is not ${expectedSpecifier}`)
    }
    const installedManifest = JSON.parse(readFileSync(join(installedDirectory, 'package.json'), 'utf8'))
    if (installedManifest.name !== item.name || installedManifest.dsh?.origin !== 'user') {
      throw new Error(`${item.name} installed manifest identity is invalid`)
    }
    for (const file of ['lib/client.js', item.entry]) {
      const sourceFile = join(sourceDirectory, file)
      const installedFile = join(installedDirectory, file)
      requireFile(sourceFile, `${item.name} source build`)
      requireFile(installedFile, `${item.name} installed build`)
      if (sha256(sourceFile) !== sha256(installedFile)) {
        throw new Error(`${item.name} installed ${file} does not match the source build`)
      }
    }
  }

  const imageEntry = join(profileDirectory, 'node_modules/@lifekernel/dsh-imagegen/lib/tool.js')
  const developmentCheckout = realpathSync(resolve(workspaceRoot, '..', '..', 'deepseek-harness'))
  for (const dependency of ['@deepseek-ai/cordis', '@deepseek-ai/dsh-tools', '@deepseek-ai/dsh-settings']) {
    const resolved = realpathSync(createRequire(imageEntry).resolve(dependency))
    if (runtimeSource === undefined && pathWithin(resolved, developmentCheckout)) {
      throw new Error(`${dependency} resolved from the development Harness checkout instead of the npm DSH installation`)
    }
    if (runtimeSource !== undefined && !pathWithin(resolved, runtimeSource)) {
      throw new Error(`${dependency} resolved outside the selected source runtime ${runtimeSource}: ${resolved}`)
    }
  }
  console.log(`verified isolated LifeKernel packages in ${profileDirectory} against ${runtimeSource ?? 'npm DSH'}`)
}

function main() {
  const home = process.env.DSH_HOME !== undefined && process.env.DSH_HOME !== ''
    ? resolve(process.env.DSH_HOME)
    : join(homedir(), '.dsh')
  const profileName = process.argv[2] ?? 'web'
  if (isAbsolute(profileName) || profileName.includes('/') || profileName.includes('\\')) {
    throw new Error(`profile name must be a simple name, received ${JSON.stringify(profileName)}`)
  }
  const profileDirectory = join(home, 'profiles', profileName)
  requireFile(join(profileDirectory, 'package.json'), `profile ${profileName}`)
  const runtimeSource = process.env.DSH_RUNTIME_SOURCE === undefined || process.env.DSH_RUNTIME_SOURCE === ''
    ? undefined
    : realpathSync(resolve(workspaceRoot, process.env.DSH_RUNTIME_SOURCE))
  const candidates = packages.map(pack)
  install(profileDirectory, candidates)
  verify(profileDirectory, candidates, runtimeSource)
}

if (process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) main()
