export function startStatic(options: {
  root: string
  prefix?: string
  port?: number
  host?: string
}): Promise<{ url: string; close(): Promise<void> }>
