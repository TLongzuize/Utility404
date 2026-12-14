import { define } from '../tools/manifests'
import { runTool } from './runner'
import type { Report } from './types'

const packOutputs = define({
  id: 'package-outputs',
  version: '1.0.0', // Internal ZIP job, outside the public tool registry.
  name: 'Package outputs',
  description: '',
  icon: 'archive',
  engine: 'files',
  category: 'files',
  files: { min: 1, empty: true },
})

export async function bundleFiles(files: File[], signal: AbortSignal, report: Report = () => {}) {
  const result = await runTool(packOutputs, { files, options: {} }, signal, report)
  if (!result.files?.[0]) throw new Error('The ZIP engine did not return an archive.')
  return result.files[0]
}
