const types = {
  '.html': ['text/html'],
  '.js': ['text/javascript', 'application/javascript'],
  '.mjs': ['text/javascript', 'application/javascript'],
  '.css': ['text/css'],
  '.json': ['application/json'],
  '.webmanifest': ['application/manifest+json', 'application/json'],
  '.wasm': ['application/wasm'],
}
const headers = {
  'content-security-policy': "frame-ancestors 'none'",
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}

export function responseIssues(response, path) {
  const issues = []
  if (response.status !== 200) issues.push('HTTP ' + response.status)
  for (const [name, value] of Object.entries(headers)) {
    if (response.headers.get(name) !== value) issues.push(name)
  }
  const accepted = types[path.slice(path.lastIndexOf('.'))]
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (accepted && !accepted.includes(mime)) issues.push('unexpected MIME type ' + mime)
  if (['index.html', 'sw.js'].includes(path)) {
    const cache = (response.headers.get('cache-control') ?? '')
      .toLowerCase()
      .split(',')
      .map((v) => v.trim())
    if (cache.includes('immutable') || !cache.some((v) => ['no-store', 'no-cache', 'max-age=0'].includes(v)))
      issues.push('expected revalidation, got ' + cache.join(', '))
  }
  return issues
}
