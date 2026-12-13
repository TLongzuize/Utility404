const encoder = new TextEncoder()
const magic = encoder.encode('U404AES1')
const saltLength = 16
const ivLength = 12
const headerLength = magic.length + saltLength + ivLength

export function subtle() {
  if (!crypto.subtle) throw new Error('This operation requires Web Crypto on HTTPS or localhost.')
  return crypto.subtle
}

export function algorithm(value: string | undefined) {
  return value === 'SHA-512' ? 'SHA-512' : 'SHA-256'
}

export function hex(data: ArrayBuffer | Uint8Array) {
  return Array.from(data instanceof Uint8Array ? data : new Uint8Array(data), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

export async function fileHash(file: File, hash: string) {
  return hex(await subtle().digest(hash, await file.arrayBuffer()))
}

export function randomIndex(size: number) {
  const bound = Math.floor(2 ** 32 / size) * size
  const value = new Uint32Array(1)
  do {
    crypto.getRandomValues(value)
  } while (value[0] >= bound)
  return value[0] % size
}

async function derive(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  if (!passphrase.trim()) throw new Error('Enter a passphrase.')
  const engine = subtle()
  const base = await engine.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return engine.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptFile(file: File, passphrase: string) {
  const header = new Uint8Array(headerLength)
  header.set(magic)
  header.set(crypto.getRandomValues(new Uint8Array(saltLength + ivLength)), magic.length)
  const salt = header.slice(magic.length, magic.length + saltLength)
  const iv = header.slice(magic.length + saltLength)
  const key = await derive(passphrase, salt)
  const body = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: header, tagLength: 128 },
    key,
    await file.arrayBuffer(),
  )
  return new Blob([header, body], { type: 'application/octet-stream' })
}

export async function decryptFile(file: File, passphrase: string) {
  if (file.size < headerLength + 16)
    throw new Error('This file is not a complete Utility404 encrypted envelope.')
  const header = new Uint8Array(await file.slice(0, headerLength).arrayBuffer())
  if (!magic.every((value, index) => header[index] === value))
    throw new Error('This file uses an unsupported encryption format.')
  const salt = header.slice(magic.length, magic.length + saltLength)
  const iv = header.slice(magic.length + saltLength)
  const key = await derive(passphrase, salt)
  try {
    return await subtle().decrypt(
      { name: 'AES-GCM', iv, additionalData: header, tagLength: 128 },
      key,
      await file.slice(headerLength).arrayBuffer(),
    )
  } catch (error) {
    throw new Error('Decryption could not authenticate this file. Check the passphrase and file integrity.', {
      cause: error,
    })
  }
}
