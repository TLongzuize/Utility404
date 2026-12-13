import type { Tool } from '../engine/types'
import { field, numeric, packTool, select, textInput } from './manifests'

const file = { min: 1, max: 1, empty: true }
const many = { min: 1, empty: true, batch: true }
const zip = { ...file, accept: '.zip,application/zip', empty: false }
const hash = select('algorithm', 'Hash algorithm', ['SHA-256', 'SHA-512'])
const password = field('password', 'Passphrase', '', 'password')
const tool = (details: Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>) => packTool('files', {
  category: 'files', icon: 'files', inputFormats: ['Any file'], outputFormats: ['File'], files: file, ...details,
})

export const vaultTools = [
  tool({ id: 'zip-create', workflowFiles: 'one', name: 'Create ZIP', description: 'Package files in a ZIP archive. Duplicate names stay distinct.', icon: 'archive', files: many, outputFormats: ['ZIP'], limitations: 'Writes a standard ZIP with stored entries. Empty files are supported.' }),
  tool({ id: 'zip-view', name: 'ZIP Contents', description: 'Inspect names, sizes and encryption flags without extracting.', icon: 'archive', files: zip, inputFormats: ['ZIP'], outputFormats: ['Text'] }),
  tool({ id: 'zip-extract', workflowFiles: 'variable', name: 'Extract ZIP', description: 'Validate and download the files in a ZIP archive.', icon: 'archive', files: zip, inputFormats: ['ZIP'], fields: [field('skipMac', 'Skip recognized macOS metadata', '', 'checkbox', 'Skip AppleDouble and Finder metadata with matching signatures. Other files are kept.'), field('allowExpansion', 'Allow high declared expansion', '', 'checkbox', 'Enable for trusted archives if the expansion review blocked extraction.')], limitations: 'Unencrypted ZIP only. Rejects unsafe paths and non-regular entries. Files are downloaded with safe, flat names.' }),
  tool({ id: 'file-compare', name: 'File Comparison', description: 'Compare bytes and find the first difference.', files: { min: 2, max: 2, empty: true }, outputFormats: ['Text'] }),
  tool({ id: 'file-rename', workflowFiles: 'per-input', name: 'Batch File Renamer', description: 'Apply a common base name and sequence to a group of files.', files: many, fields: [field('base', 'Base name', 'file'), numeric('start', 'Start at', 1, 0)], limitations: 'Preserves file bytes and extensions. Downloads are new files.' }),
  tool({ id: 'file-sizes', name: 'File Size Analyzer', description: 'Sort files by size and inspect individual and total bytes.', files: many, outputFormats: ['Text'] }),
  tool({ id: 'file-duplicates', name: 'Duplicate File Detector', description: 'Group matching files by size and SHA-256 digest.', files: { min: 2, empty: true }, outputFormats: ['Text'], browser: 'Secure-context Web Crypto in a module worker.' }),
  tool({ id: 'file-signature', name: 'File Signature Inspector', description: 'Inspect header bytes and identify recognizable file formats.', icon: 'binary', outputFormats: ['Text'], limitations: 'A recognized header suggests a format. It does not prove the whole file is valid or safe.' }),
  tool({ id: 'file-metadata', name: 'File Metadata Viewer', description: 'Read filename, declared type, size and browser modification time.', icon: 'info', outputFormats: ['Text'] }),
  tool({ id: 'file-base64', name: 'File to Base64', description: 'Export the exact bytes of a file as Base64 text.', icon: 'binary', outputFormats: ['Base64'], limitations: 'Preserves every source byte. Encoding is reversible and does not protect confidentiality.' }),
  tool({ id: 'base64-file', name: 'Base64 to File', description: 'Decode standard Base64 and download the resulting bytes.', icon: 'binary', inputFormats: ['Base64'], files: undefined, fields: [{ ...textInput, label: 'Base64 data' }, field('filename', 'Filename', 'decoded.bin')] }),
  tool({ id: 'file-split', name: 'Split File', description: 'Divide a file into numbered pieces of a byte size you choose.', fields: [numeric('bytes', 'Bytes per part', 1048576, 1)], files: { min: 1, max: 1 } }),
  tool({ id: 'file-join', name: 'Merge File Parts', description: 'Concatenate file parts in order to recover the original bytes.', files: { min: 2, empty: true }, fields: [field('filename', 'Output filename', 'joined.bin')], limitations: 'Check the displayed order before running. Compare the restored checksum with the source if available.' }),
  tool({ id: 'password-generator', name: 'Password Generator', description: 'Generate a password using browser cryptographic randomness.', icon: 'lock', category: 'security', sensitive: true, files: undefined, inputFormats: ['Options'], outputFormats: ['Text'], fields: [
    numeric('length', 'Length', 24, 1), field('lower', 'Lowercase', 'true', 'checkbox'), field('upper', 'Uppercase', 'true', 'checkbox'),
    field('digits', 'Digits', 'true', 'checkbox'), field('symbols', 'Symbols', 'true', 'checkbox'),
  ] }),
  tool({ id: 'passphrase-generator', name: 'Passphrase Generator', description: 'Choose independent words from a 2,048-word list using secure randomness.', icon: 'lock', category: 'security', sensitive: true, files: undefined, inputFormats: ['Options'], outputFormats: ['Text'], fields: [numeric('count', 'Number of words', 8, 1), select('separator', 'Separator', [['-', 'Hyphen'], [' ', 'Space'], ['.', 'Period']])] }),
  tool({ id: 'file-checksum', name: 'File Checksum', description: 'Calculate SHA-256 or SHA-512 for selected files.', icon: 'shield', category: 'security', files: many, outputFormats: ['Hex'], fields: [hash], browser: 'Secure-context Web Crypto in a module worker.' }),
  tool({ id: 'file-integrity', name: 'File Integrity Checker', description: 'Compare a file to an expected SHA-256 or SHA-512 checksum.', icon: 'shield', category: 'security', outputFormats: ['Text'], fields: [hash, field('expected', 'Expected checksum')], browser: 'Secure-context Web Crypto in a module worker.' }),
  tool({ id: 'hmac-generator', name: 'HMAC Generator', description: 'Authenticate text with a secret using HMAC-SHA-256 or SHA-512.', icon: 'shield', category: 'security', sensitive: true, files: undefined, inputFormats: ['UTF-8'], outputFormats: ['Hex'], fields: [textInput, field('key', 'UTF-8 secret', '', 'password'), hash], browser: 'Secure-context Web Crypto in a module worker.' }),
  tool({ id: 'file-encrypt', name: 'Encrypt File', description: 'Protect local files with a passphrase and authenticated AES-GCM.', icon: 'lock', category: 'security', sensitive: true, files: many, outputFormats: ['Utility404 AES envelope'], fields: [password], browser: 'Secure-context Web Crypto in a module worker.', limitations: 'Uses a non-streaming AES-256-GCM envelope with PBKDF2. Forgotten passphrases cannot be recovered. Filenames remain visible.' }),
  tool({ id: 'file-decrypt', name: 'Decrypt File', description: 'Recover original bytes from a Utility404 AES-GCM envelope.', icon: 'lock', category: 'security', sensitive: true, files: { ...many, accept: '.u404', empty: false }, inputFormats: ['Utility404 AES envelope'], fields: [password], browser: 'Secure-context Web Crypto in a module worker.', limitations: 'Authenticates data before exporting it. Only Utility404 AES envelopes are supported. Files are held in memory.' }),
]
