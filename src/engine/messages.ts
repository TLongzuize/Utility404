export type MessageValues = Readonly<Record<string, string | number | UserMessage>>
export type UserMessage = { key: string; values?: MessageValues }

export function renderMessage(
  message: UserMessage,
  translate: (key: string) => string = (key) => key,
  formatNumber: (value: number) => string = String,
): string {
  return translate(message.key).replace(/\{(\w+)\}/g, (slot, name: string) => {
    const value = message.values?.[name]
    if (typeof value === 'number') return formatNumber(value)
    if (value && typeof value === 'object') return renderMessage(value, translate, formatNumber)
    return value ?? slot
  })
}

export class UserError extends Error {
  constructor(
    readonly detail: UserMessage,
    options?: ErrorOptions,
  ) {
    super(renderMessage(detail), options)
  }
}

export function userError(key: string, values?: MessageValues) {
  return new UserError({ key, values })
}

export function messageDetail(error: unknown): UserMessage {
  if (error instanceof UserError) return error.detail
  return {
    key:
      error instanceof Error
        ? error.message
        : 'Processing failed. Check your input and available device memory.',
  }
}

// Browser parsers use different wording, sometimes including the user's
// input. Keep error keys stable and pass only useful location information.
export function processorError(id: string, error: unknown): UserMessage {
  if (error instanceof SyntaxError) {
    if (id === 'regex-test') return { key: 'Invalid regular expression. Check brackets, escapes and flags.' }
    if (id.startsWith('json-') || id === 'yaml-convert') {
      const point = /line (\d+) column (\d+)/i.exec(error.message)
      return point
        ? {
            key: 'Invalid JSON at line {line}, column {column}. Check quotes, commas and brackets.',
            values: { line: point[1], column: point[2] },
          }
        : { key: 'Invalid JSON. Check quotes, commas and brackets.' }
    }
  }
  if (id === 'time-zone' && error instanceof RangeError)
    return { key: 'Unknown time zone. Use an IANA name such as Asia/Ho_Chi_Minh.' }
  return messageDetail(error)
}
