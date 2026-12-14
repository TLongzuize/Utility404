import { expect, test } from 'vitest'
import { freshPresentation } from '../../src/tools/video'

test('EVO-006 a compositor tick straddling seek start needs an exact, new frame', () => {
  for (const position of [0.5, 1, 1.5]) {
    const sample = {
      presentationTime: 4872.66,
      expectedDisplayTime: 4889.34,
      mediaTime: position,
      presentedFrames: 2,
    }
    const fresh = (fields: Partial<typeof sample>) =>
      freshPresentation({ ...sample, ...fields }, 1, 4873, position)
    expect(fresh({})).toBe(true)
    expect(fresh({ mediaTime: position - 0.5 })).toBe(false)
    expect(fresh({ presentedFrames: 1 })).toBe(false)
    expect(fresh({ expectedDisplayTime: 4872.9 })).toBe(false)
    expect(fresh({ mediaTime: NaN })).toBe(false)
    expect(fresh({ presentationTime: NaN })).toBe(false)
    expect(fresh({ expectedDisplayTime: Infinity })).toBe(false)
    expect(fresh({ presentationTime: 4874, mediaTime: position - 0.5 })).toBe(true)
  }
})
