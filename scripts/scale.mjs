// Only this developer command constructs synthetic tools. The app imports none of it.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, open: false },
  optimizeDeps: { noDiscovery: true },
})
const browser = await chromium.launch()
try {
  await server.listen()
  const profiles = []
  for (const [device, cpu, width] of [
    ['desktop', 1, 1440],
    ['mobile-emulation', 4, 390],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } })
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await page.goto(server.resolvedUrls.local[0] + 'app.webmanifest')
    const results = await page.evaluate(async () => {
      const { tools, findTools } = await import('/src/tools/registry.ts')
      const root = document.createElement('main')
      document.body.replaceChildren(root)
      const rows = []
      for (const n of [121, 300, 500, 1000]) {
        const catalog = Array.from({ length: n }, (_, i) => ({
          ...tools[i % tools.length],
          id: tools[i % tools.length].id + '-' + i,
        }))
        const timing = (fn, rounds = 30) => {
          const times = []
          for (let run = 0; run < rounds; run++) {
            const start = performance.now()
            fn()
            times.push(performance.now() - start)
          }
          return times.sort((a, b) => a - b)[Math.floor(rounds / 2)]
        }
        const init = timing(() => {
          const registry = new Map()
          for (const tool of catalog) {
            if (!tool.name || !tool.category || registry.has(tool.id)) throw Error('invalid catalog')
            registry.set(tool.id, tool)
          }
        })
        let i = 0
        const terms = ['PDF', 'image', 'json', 'csv', 'word', 'zip']
        const start = performance.now()
        findTools('example', undefined, {}, catalog)
        const firstSearch = performance.now() - start
        const search = timing(() => findTools(terms[i++ % terms.length], undefined, {}, catalog))
        const filter = timing(() => findTools('', 'image', {}, catalog))
        const render = timing(() => {
          root.replaceChildren(
            ...catalog.map((t) => {
              const link = document.createElement('a')
              link.href = '#/tool/' + t.id
              link.textContent = t.name
              link.style.display = 'block'
              return link
            }),
          )
          return root.offsetHeight
        }, 5)
        const focus = timing(() => {
          root.children[(i++ * 47) % n].focus()
          return document.activeElement.offsetTop
        })
        rows.push({
          n,
          init,
          firstSearch,
          search,
          filter,
          render,
          focus,
          heapBytes: performance.memory?.usedJSHeapSize,
          manifestBytes: new Blob([JSON.stringify(catalog)]).size,
        })
      }
      return rows
    })
    profiles.push({ device, cpu, width, results })
    await page.close()
  }
  const output = {
    browser: browser.version(),
    units:
      'ms, medians except firstSearch. Map plus id validation, real findTools, plain link layout and focus. Heap samples include previous allocations.',
    profiles,
  }
  await mkdir('release', { recursive: true })
  await writeFile('release/scale.json', JSON.stringify(output, null, 2) + '\n')
  console.log(JSON.stringify(output))
} finally {
  await browser.close()
  await server.close()
}
