import { createServer } from 'node:http'
import { readFile, realpath } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
}
const securityHeaders = {
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}

export async function startStatic({ root, prefix = '', port = 0, host = '127.0.0.1' }) {
  if (prefix && !/^[\w-]+(?:\/[\w-]+)*$/.test(prefix))
    throw new Error('Use a relative subdirectory name for the URL prefix.')
  const directory = await realpath(root)
  const basePath = prefix ? `/${prefix}/` : '/'
  const server = createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { ...securityHeaders, Allow: 'GET, HEAD' }).end()
      return
    }
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
      if (!pathname.startsWith(basePath)) {
        response.writeHead(404, securityHeaders).end()
        return
      }
      const route = pathname.slice(basePath.length) || 'index.html'
      if (
        !/^[\w.-]+(?:\/[\w.-]+)*$/.test(route) ||
        route.split('/').some((segment) => segment.startsWith('.'))
      ) {
        response.writeHead(404, securityHeaders).end()
        return
      }
      const source = await realpath(resolve(directory, route))
      if (!source.startsWith(directory + sep)) {
        response.writeHead(404, securityHeaders).end()
        return
      }
      const body = await readFile(source)
      const cache =
        route.startsWith('assets/') && /-[\w-]{8}\.[\w]+$/.test(route)
          ? 'public, max-age=31536000, immutable'
          : 'no-cache'
      response
        .writeHead(200, {
          ...securityHeaders,
          'Content-Type': types[extname(route)] ?? 'application/octet-stream',
          'Content-Length': body.byteLength,
          'Cache-Control': cache,
        })
        .end(request.method === 'HEAD' ? undefined : body)
    } catch {
      response.writeHead(404, securityHeaders).end()
    }
  })
  await new Promise((accept, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      server.removeListener('error', reject)
      accept()
    })
  })
  return {
    url: `http://${host}:${server.address().port}${basePath}`,
    async close() {
      server.closeAllConnections()
      await new Promise((accept, reject) => server.close((error) => (error ? reject(error) : accept())))
    },
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({
    options: {
      root: { type: 'string', default: 'site' },
      prefix: { type: 'string', default: '' },
      port: { type: 'string', default: '8173' },
      host: { type: 'string', default: '127.0.0.1' },
    },
  })
  const server = await startStatic({ ...values, port: Number(values.port) })
  console.log(server.url)
}
