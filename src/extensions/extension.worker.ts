import { inspect, transform } from '../../sdk'
// Only this trusted module interprets the closed list of text operations.
self.onmessage = async (event: MessageEvent<{ raw: string; input: string }>) => {
  try {
    const verified = await inspect(event.data.raw)
    self.postMessage({ text: transform(verified.definition, event.data.input) })
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : 'plugin.invalid' })
  }
}
