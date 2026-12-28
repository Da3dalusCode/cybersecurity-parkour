// Bundle the real TypeScript sources for Node without a second tsconfig or runtime loader.
import {build} from 'esbuild'
import {spawnSync} from 'node:child_process'
import {mkdtemp, readdir, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, basename} from 'node:path'
const dir = await mkdtemp(join(tmpdir(),'office-tests-'))
try {
  const files = (await readdir('tests')).filter(name=>name.endsWith('.test.ts')).map(f=>join('tests',f))
  if(!files.length) throw new Error('No tests found')
  await build({entryPoints:files,bundle:true,platform:'node',format:'esm',target:'node18',outdir:dir,outExtension:{'.js':'.mjs'},sourcemap:'inline'})
  const test = spawnSync(process.execPath,['--enable-source-maps','--test',...files.map(name=>join(dir,basename(name,'.ts')+'.mjs'))],{stdio:'inherit'})
  if(test.error)throw test.error
  process.exitCode=test.status??1
} finally {await rm(dir,{recursive:true,force:true})}
