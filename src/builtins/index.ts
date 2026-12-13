import { manifest, type ModuleSpec } from './contracts'
const source = import.meta.glob<ModuleSpec>('./*/manifest.json', { eager: true, import: 'default' })
export const modules = Object.entries(source).map(([path, s]) => {
  if (path !== './' + s.id + '/manifest.json') throw Error('Tool folder mismatch ' + path)
  return s
})
export const moduleTools = modules.map(manifest)
export const moduleNames = Object.fromEntries(modules.map((s) => [s.id, s.name[1]]))
export const moduleStrings = Object.assign(
  {},
  ...modules.map((s) => ({ [s.description[0]]: s.description[1], [s.limits[0]]: s.limits[1], ...s.labels })),
) as Record<string, string>
