export const port = Number(process.env.UTILITY404_E2E_PORT ?? 4173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid local test port')
export const origin = 'http://127.0.0.1:' + port
