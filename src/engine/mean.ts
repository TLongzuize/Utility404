export function mean(values: readonly number[]) {
  // Every finite binary64 value is an integer multiple of 2⁻¹⁰⁷⁴.
  const bits = new DataView(new ArrayBuffer(8))
  const hiddenBit = 1n << 52n
  let sum = 0n
  for (const value of values) {
    bits.setFloat64(0, value)
    const binary = bits.getBigUint64(0)
    const exponent = (binary >> 52n) & 0x7ffn
    const fraction = binary & (hiddenBit - 1n)
    const units = exponent === 0n ? fraction : (hiddenBit | fraction) << (exponent - 1n)
    sum += value < 0 ? -units : units
  }
  if (sum === 0n) return 0
  const magnitude = sum < 0n ? -sum : sum
  const count = BigInt(values.length)
  const shift = Math.max(0, (magnitude / count).toString(2).length - 53)
  const divisor = count << BigInt(shift)
  let rounded = magnitude / divisor
  const twiceRemainder = 2n * (magnitude % divisor)
  if (twiceRemainder > divisor || (twiceRemainder === divisor && rounded % 2n === 1n)) rounded++
  if (!rounded)
    throw new Error('The result is too close to zero to represent. Scale the inputs and try again.')
  return (sum < 0n ? -1 : 1) * Number(rounded) * 2 ** (shift - 1074)
}
