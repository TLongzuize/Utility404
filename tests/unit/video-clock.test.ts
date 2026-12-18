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

test('MEDIA-02 a reduced timer cannot veto distinct exact frames on the same compositor clock', () => {
  // Firefox 159, R2 sheet, reduced clock resolution of 50 ms.
  const previous = {
    presentationTime: 45804.7,
    expectedDisplayTime: 45804.7,
    mediaTime: 0.625,
    presentedFrames: 4,
  }
  const point = {
    presentationTime: 45846.84,
    expectedDisplayTime: 45846.84,
    mediaTime: 0.875,
    presentedFrames: 5,
  }
  const valid = (fields: Partial<typeof point>) =>
    freshPresentation({ ...point, ...fields }, previous, 45850, 0.875, point.presentationTime)
  expect(valid({})).toBe(true)
  expect(valid({ presentedFrames: 4 })).toBe(false)
  expect(valid({ mediaTime: 0.625 })).toBe(false)
  expect(valid({ mediaTime: 0.975 })).toBe(false)
  expect(valid({ presentationTime: 45804.7, expectedDisplayTime: 45804.7 })).toBe(false)
  expect(valid({ presentationTime: 45800, expectedDisplayTime: 45800 })).toBe(false)
  expect(valid({ expectedDisplayTime: 45846 })).toBe(false)
  expect(freshPresentation(point, previous, 45850, 0.875)).toBe(false)
  expect(freshPresentation(point, previous, 45850, 0.875, 45855)).toBe(false)
  expect(
    freshPresentation(point, { ...previous, presentationTime: 45847 }, 45850, 0.875, point.presentationTime),
  ).toBe(false)
  expect(
    freshPresentation(point, { ...previous, mediaTime: 0.875 }, 45850, 0.875, point.presentationTime),
  ).toBe(false)
  expect(freshPresentation(point, { ...previous, mediaTime: 1 }, 45850, 0.875, point.presentationTime)).toBe(
    false,
  )
  expect(freshPresentation(point, 4, 45850, 0.875, point.presentationTime)).toBe(false)
})
