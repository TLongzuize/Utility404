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
