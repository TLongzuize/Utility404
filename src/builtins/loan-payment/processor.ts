import type { Processor } from '../../engine/types'
import { number } from '../../engine/validation'
export const process: Processor = (_, { options: o }) => {
  const amount = number(o.principal, 'Principal', 0, Number.MAX_SAFE_INTEGER, false)
  const months = number(o.months, 'Months', 1, Number.MAX_SAFE_INTEGER)
  const rate = number(o.rate, 'Annual rate (%)', 0, Number.MAX_SAFE_INTEGER, false) / 1200
  const monthly = rate === 0 ? amount / months : (amount * rate) / -Math.expm1(-months * Math.log1p(rate))
  return {
    text: JSON.stringify(
      { monthly, total: monthly * months, interest: rate ? monthly * months - amount : 0 },
      null,
      2,
    ),
  }
}
