import { algorithm, decryptFile, encryptFile, fileHash, hex, randomIndex, subtle } from '../engine/crypto'
import type { JobResult, Processor } from '../engine/types'
import { number, safeName } from '../engine/validation'

export const process: Processor = async (id, { files, options }, report): Promise<JobResult> => {
  const hash = algorithm(options.algorithm)
  switch (id) {
    case 'password-generator': {
      const length = number(options.length, 'a password length', 1, Number.MAX_SAFE_INTEGER)
      const choices = Object.entries({
        lower: 'abcdefghijklmnopqrstuvwxyz',
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        digits: '0123456789',
        symbols: '!@#$%^&*()-_=+[]{}:?,.',
      })
        .filter(([key]) => options[key] === 'true')
        .map(([, characters]) => characters)
        .join('')
      if (!choices) throw new Error('Select at least one character set.')
      return { text: Array.from({ length }, () => choices[randomIndex(choices.length)]).join('') }
    }
    case 'passphrase-generator': {
      const { words } = await import('./words')
      const count = number(options.count, 'a word count', 1, Number.MAX_SAFE_INTEGER)
      const choices = Array.from({ length: count }, () => words[randomIndex(words.length)])
      return {
        text: choices.join(options.separator ?? '-'),
        facts: [
          ['Words', String(count)],
          ['Randomness', `${count * 11} bits from word selection`],
        ],
      }
    }
    case 'file-checksum': {
      const text: string[] = []
      for (const [index, file] of files.entries()) {
        // GNU checksum lists refer to the original file, not the download name.
        const name = file.name.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll('\r', '\\r')
        text.push((name === file.name ? '' : '\\') + (await fileHash(file, hash)) + '  ' + name)
        report(index + 1, files.length)
      }
      return { text: text.join('\n') }
    }
    case 'file-integrity': {
      const expected = options.expected?.trim().toLowerCase()
      if (!expected || !/^[0-9a-f]+$/.test(expected) || expected.length !== (hash === 'SHA-512' ? 128 : 64))
        throw new Error(`Enter a valid ${hash} hexadecimal checksum.`)
      const actual = await fileHash(files[0], hash)
      return {
        facts: [
          ['Integrity', actual === expected ? 'Match' : 'Mismatch'],
          ['Algorithm', hash],
        ],
        text: actual,
      }
    }
    case 'hmac-generator': {
      if (!options.key) throw new Error('Enter a secret key.')
      const encoder = new TextEncoder()
      const key = await subtle().importKey(
        'raw',
        encoder.encode(options.key),
        { name: 'HMAC', hash },
        false,
        ['sign'],
      )
      return { text: hex(await subtle().sign('HMAC', key, encoder.encode(options.text ?? ''))) }
    }
    case 'file-encrypt':
    case 'file-decrypt': {
      const outputs: File[] = []
      for (const [index, file] of files.entries()) {
        const encrypted = id === 'file-encrypt'
        const body = encrypted
          ? await encryptFile(file, options.password)
          : await decryptFile(file, options.password)
        const name = encrypted ? file.name + '.u404' : file.name.replace(/\.u404$/i, '') || 'decrypted.bin'
        outputs.push(new File([body], safeName(name), { type: 'application/octet-stream' }))
        report(index + 1, files.length)
      }
      return { files: outputs }
    }
    default:
      throw new Error('Unknown security utility.')
  }
}
