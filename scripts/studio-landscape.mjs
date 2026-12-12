// Original pixel illustration. Optional maintainer command, requires ImageMagick.
// Only the two indexed PNGs ship. No drawing, randomness or animation at runtime.
import { execFileSync } from 'node:child_process'

const w = 416,
  h = 152
for (const night of [false, true]) {
  let seed = 404
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dice = (n) => Math.floor(random() * n)
  const pixels = Buffer.alloc(w * h * 3)
  const color = (pair) => parseInt(pair.split('/')[night ? 1 : 0] ?? pair, 16)
  function box(x, y, width, height, c) {
    const rgb = color(c)
    for (let j = Math.max(0, Math.round(y)); j < Math.min(h, Math.round(y) + height); j++)
      for (let i = Math.max(0, Math.round(x)); i < Math.min(w, Math.round(x) + width); i++)
        pixels.writeUIntBE(rgb, (i + j * w) * 3, 3)
  }
  function line(x, y, a, b, c, thick = 1) {
    const n = Math.max(1, Math.abs(x - a), Math.abs(y - b))
    for (let i = 0; i <= n; i++) box(x + ((a - x) * i) / n, y + ((b - y) * i) / n, 1, thick, c)
  }
  function oval(x, y, rx, ry, c) {
    for (let i = -ry; i <= ry; i++) {
      const d = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2))
      box(x - d, y + i, d * 2 + 1, 1, c)
    }
  }
  const sky = 'ace5fa/172840',
    cloud = 'fffef1/466089',
    shade = 'd8f2ed/304668'
  box(0, 0, w, h, sky)
  ;['bcecfb/1d3250', 'c9f1fa/243c5c', 'd6f5f5/2b4766', 'e5f9f1/365576', 'fffde5/57678c'].forEach((c, i) =>
    box(0, 14 + i * 12, w, h, c),
  )
  if (night) {
    for (let i = 0; i < 110; i++) {
      const x = dice(w),
        y = dice(70)
      box(x, y, 1, 1, 'a7cdee')
      if (i % 13 === 0) {
        box(x - 1, y, 3, 1, 'baf4fd')
        box(x, y - 2, 1, 5, 'fffde2')
      }
    }
    oval(252, 26, 13, 13, 'fff6cc')
    oval(258, 22, 11, 11, '1d3250')
  } else oval(252, 28, 15, 15, 'fff5b9')
  function clouds(x, y, size) {
    const parts = [
      [-37, 0, 14],
      [-24, -5, 11],
      [-13, -8, 12],
      [0, -14, 17],
      [11, -8, 14],
      [22, -4, 9],
      [31, 0, 10],
    ]
    for (const [a, b, r] of parts)
      oval(x + a * size, y + b * size, Math.ceil(r * size), Math.ceil(r * size * 0.84), cloud)
    for (const [a, b, r] of parts)
      oval(x + a * size, y + (b + 6) * size, Math.ceil(r * size), Math.ceil(r * size * 0.66), shade)
    box(x - 55 * size, y + 1, Math.round(size * 111), Math.ceil(size * 11), cloud)
    for (let i = 0; i < 16; i++)
      box(x + dice(120 * size) - 60 * size, y + 10 * size + dice(9), dice(23) + 4, 1 + dice(2), cloud)
  }
  clouds(380, 32, 1.32)
  clouds(315, 34, 0.38)
  clouds(197, 43, 0.92)
  clouds(279, 50, 0.6)
  clouds(80, 26, 1)
  function ridge(points, base, lit, noise, trees = 0) {
    let drift = 0
    for (let k = 1; k < points.length; k++) {
      const [x, y] = points[k - 1],
        [end, to] = points[k]
      for (let i = x; i < end; i++) {
        drift = drift * 0.75 + (random() - 0.5) * noise
        const j = Math.round(y + ((to - y) * (i - x)) / (end - x) + drift)
        box(i, j, 1, h, base)
        if (trees && dice(3) === 0) {
          const height = dice(trees)
          box(i, j - height, 1, height + 2, base)
          box(i - 1, j - height * 0.55, 3, Math.round(height * 0.55) + 3, base)
        }
        if (to < y) box(i, j, 1, Math.round((i - x) * 0.35) + dice(6), lit)
        if (dice(5) === 0) line(i, j + 2, i - 6, j + 9, lit)
      }
    }
  }
  ridge(
    [
      [0, 70],
      [210, 70],
      [244, 46],
      [253, 53],
      [278, 30],
      [285, 39],
      [289, 37],
      [316, 60],
      [355, 46],
      [388, 26],
      [420, 49],
    ],
    '8dbeca/465d86',
    'acd7d8/61759d',
    2,
  )
  for (const [x, y, l] of [
    [278, 30, 16],
    [289, 37, 6],
    [388, 26, 13],
  ]) {
    for (let i = 0; i < l; i++) {
      box(x - i, y + i, 1, l - i - dice(5), 'f4fffa/94accc')
      box(x + i, y + i, 1, Math.round(l * 0.7) - i - dice(4), 'd0eef3/738ab7')
    }
  }
  ridge(
    [
      [0, 80],
      [140, 48],
      [170, 59],
      [219, 40],
      [256, 72],
      [294, 56],
      [340, 69],
      [408, 30],
      [420, 40],
    ],
    '78b9b8/324c76',
    '91ccbb/495f87',
    1.5,
    4,
  )
  ridge(
    [
      [0, 65],
      [169, 59],
      [234, 81],
      [276, 68],
      [302, 73],
      [360, 47],
      [419, 69],
    ],
    '54a5a2/293e60',
    '74bdac/354e73',
    1,
    6,
  )
  ridge(
    [
      [0, 76],
      [169, 69],
      [217, 87],
      [292, 81],
      [352, 62],
      [420, 75],
    ],
    '41938b/243756',
    '599f86/2e4867',
    1,
    7,
  )
  box(0, 86, w, 50, '86d6da/44678a')
  for (let i = 0; i < 235; i++)
    box(150 + dice(170), 86 + dice(29), 1 + dice(13), 1, i % 2 ? 'cdf2e0/668da2' : '59bcc6/385577')
  for (let i = 0; i < 12; i++) box(244 + dice(11), 86 + dice(18), dice(17), 1, cloud)
  const ink = '173c37/0f182c',
    fir = '266354/142b42',
    leaf = '338262/1e3f51',
    light = '55a75c/2a5563'
  function pine(x, y, n, shadow, fill, edge) {
    box(x - 1, y - n, 2, n, shadow)
    for (let j = 1; j < 8; j++) {
      const start = y - n + Math.round(n * j * 0.103),
        r = Math.round(n * (0.032 + j * 0.015))
      for (let i = -r; i <= r; i++) {
        const fall = Math.round(Math.abs(i) * 1.52) + dice(3)
        box(x + i, start + fall, 1, Math.max(1, Math.floor(r * 1.8) - fall + dice(3)), shadow)
        box(x + i, start + fall - 2, 1, 1 + dice(3), fill)
        if (i <= 0 && dice(3)) box(x + i, start + fall - 2, 1, dice(3), edge)
      }
    }
  }
  for (let i = 0; i < 39; i++) {
    const x = 277 + dice(160)
    pine(x, 99, 10 + dice(32), '245850/13263f', '367963/19344c', '559771/244257')
  }
  pine(367, 99, 79, ink, fir, leaf)
  pine(381, 100, 59, fir, leaf, light)
  pine(401, 113, 115, ink, fir, leaf)
  pine(416, 116, 99, ink, fir, leaf)
  pine(279, 103, 43, ink, leaf, light)
  pine(264, 105, 26, fir, leaf, light)
  function grass(points, base, top, glints) {
    for (let k = 1; k < points.length; k++) {
      const [x, y] = points[k - 1],
        [end, to] = points[k]
      for (let i = x; i < end; i++) {
        const j = Math.round(y + ((to - y) * (i - x)) / (end - x) + random())
        box(i, j, 1, h, base)
        box(i, j - dice(3), 1, 3 + dice(5), top)
        for (let n = 0; n < 5; n++) box(i, j + dice(32), 1 + dice(4), 1, glints[dice(glints.length)])
      }
    }
  }
  grass(
    [
      [0, 86],
      [160, 85],
      [194, 99],
      [269, 113],
      [292, 120],
      [420, 133],
    ],
    '90bf57/225050',
    'bbe36e/316263',
    ['6eb559/163e4e', 'bcdb65/356268'],
  )
  grass(
    [
      [0, 142],
      [166, 136],
      [242, 119],
      [307, 96],
      [415, 100],
    ],
    '81bf4e/255351',
    'c8de58/3b6860',
    ['65ae4d/173f45', 'a6d754/366362', 'cade5c/487973'],
  )
  const gold = 'ffdf8e/ffd375',
    wood = '804728/482a30',
    timber = 'a65c32/703c33',
    cream = 'ffecbd/cf8050'
  // Timber workshop, tiled roof, gable facing the lake.
  oval(333, 104, 59, 6, '4b934d/153542')
  box(296, 71, 62, 33, ink)
  box(299, 73, 54, 27, timber)
  for (let i = 0; i < 10; i++) box(299, 74 + i * 3, 55, 1, wood)
  for (let y = 50; y < 77; y++) box(313 - (y - 50) * 0.75, y, Math.ceil(1.5 * (y - 50)), 1, cream)
  box(297, 73, 33, 29, cream)
  box(298, 91, 31, 10, timber)
  for (let i = 0; i < 4; i++) box(297 + i * 10, 73, 2, 28, wood)
  box(295, 73, 36, 3, wood)
  box(296, 89, 35, 2, wood)
  function windowAt(x, y, s) {
    box(x - 1, y - 1, s + 2, s + 3, ink)
    box(x, y, s, s, '81c4c4/ffad38')
    box(x, y, s, 2, '4f8187/e87328')
    box(x + 1, y + 2, s - 3, s - 4, 'c9efda/ffe785')
    box(x + Math.floor(s / 2), y, 1, s, wood)
    box(x, y + Math.ceil(s / 2), s, 1, wood)
    box(x - 2, y + s + 1, s + 4, 1, timber)
  }
  windowAt(301, 79, 6)
  windowAt(319, 79, 6)
  windowAt(310, 63, 6)
  box(309, 79, 9, 23, wood)
  box(310, 80, 6, 21, '224e50/342333')
  box(310, 80, 6, 8, '68a4a3/ffb64d')
  box(314, 93, 1, 2, gold)
  for (const x of [333, 345]) windowAt(x, 81, 8)
  box(331, 95, 26, 2, ink)
  for (let i = 0; i < 6; i++) box(331 + 5 * i, 96, 1, 7, ink)
  box(290, 101, 45, 3, wood)
  box(290, 101, 45, 1, gold)
  for (let i = 0; i < 3; i++) {
    box(307 - i * 2, 103 + i * 2, 14 + 4 * i, 2, wood)
    box(307 - i * 2, 103 + i * 2, 14 + 4 * i, 1, cream)
  }
  for (let j = 0; j < 30; j++) {
    const x = 312 + Math.round(j * 0.75)
    box(x, 46 + j, 33, 1, j % 5 === 4 ? 'b33827/752c35' : 'e4512e/ae3b34')
    for (let i = 0; i < 7; i++) box(x + 4 * i + 1, j + 46, dice(3), 1, 'ff8340/d45536')
  }
  box(332, 75, 36, 3, ink)
  box(331, 74, 37, 1, timber)
  line(312, 46, 346, 46, 'ff9f4f/e9763b', 2)
  for (let j = 0; j < 32; j++) {
    const d = Math.round(j * 0.76)
    for (const x of [312 - d, 312 + d]) {
      box(x - 2, j + 46, 6, 1, ink)
      box(x - 1, j + 45, 4, 1, 'c94324/863139')
      box(x, j + 45, 1, 1, 'ff9651/ea6837')
    }
  }
  box(334, 41, 7, 17, wood)
  box(334, 41, 4, 15, timber)
  box(332, 39, 11, 4, ink)
  box(332, 39, 10, 1, cream)
  for (let j = 0; j < 6; j++) oval(337 - j * j * 0.65, 36 - j * 4, j + 1, (j * 0.5 + 1) | 0, 'fffef1/7286a0')
  line(290, 55, 290, 102, ink)
  box(289, 54, 3, 2, wood)
  box(291, 57, 10, 6, 'f5572c/ce4541')
  box(299, 59, 6, 5, 'bf3620/8d3136')
  for (const [x, y] of [
    [207, 25],
    [225, 18],
    [236, 34],
    [252, 53],
    [263, 49],
  ]) {
    line(x - 4, y - 2, x, y + 1, '264445/bad4ed')
    line(x, y + 1, x + 3, y - 2, '264445/bad4ed')
  }
  // Footpath, rails and flowering shrubs.
  for (let i = 0; i < 45; i++) {
    const x = 311 - Math.round(i * 0.3 + Math.sin(i * 0.18) * 14),
      r = 4 + Math.round(i * 0.38)
    box(x - r, i + 108, r * 2, 1, 'e4ae63/7c6154')
    box(x - r + 2, i + 108, 2 * r - 4, 1, 'ffdb8d/b08a66')
    for (let k = 0; k < 3; k++) box(x - r + dice(r * 2), i + 108, dice(4) + 1, 1, 'edc079/806254')
  }
  function fence(x, y, count) {
    for (let i = 0; i < 2; i++) {
      line(x, y + 5 * i, x + 15 * count, y - 4 * count + 5 * i, wood, 3)
      line(x, y + 5 * i, x + 15 * count, y - 4 * count + 5 * i, cream)
    }
    for (let j = 0; j <= count; j++) {
      box(x + 15 * j - 2, y - 4 * j - 3, 5, 15, ink)
      box(x + 15 * j - 2, y - 4 * j - 3, 3, 14, wood)
      box(x + 15 * j - 2, y - 4 * j - 3, 5, 2, gold)
    }
  }
  fence(208, 125, 5)
  fence(351, 119, 4)
  function bush(x, y, s) {
    for (let i = 0; i < 30; i++) {
      const dx = dice(s * 2) - s,
        dy = dice(s * 0.65) - s * 0.35 + ((dx * dx) / s) * 0.7
      oval(x + dx, y + dy, 4, 4, i % 2 ? fir : leaf)
      box(x + dx - 2, y + dy - 4, 4, 2, i % 2 ? light : leaf)
      if (!dice(4)) box(x + dx - 2, y + dy - 5, 2, 1, 'a4cf4a/569083')
    }
  }
  bush(275, 105, 9)
  bush(366, 101, 13)
  bush(390, 104, 11)
  grass(
    [
      [336, 153],
      [356, 130],
      [393, 114],
      [416, 116],
    ],
    '57a944/164047',
    'b6df52/376055',
    ['87c843/2c6562', '319243/19514c'],
  )
  grass(
    [
      [0, 123],
      [184, 119],
      [288, 140],
      [309, 154],
    ],
    '77bf41/24504e',
    'b0df47/366260',
    ['4caa45/1a4546', 'a5d640/34716c'],
  )
  for (let i = 0; i < 470; i++) {
    const x = dice(416),
      y = 110 + dice(47)
    if (x > 289 && x < 337) continue
    box(x, y, 1, 3, leaf)
    box(x + 1, y - 1, 1, 2, light)
    if (i % 3 === 0) box(x, y - 1, 2, 2, ['fff4cb/a4b7d2', 'ffab23/fb8e43', 'fff45c/fcdf66'][dice(3)])
  }
  for (const [x, y, s] of [
    [189, 126, 15],
    [235, 152, 19],
    [410, 117, 24],
    [385, 141, 16],
    [410, 142, 24],
    [362, 154, 14],
  ])
    bush(x, y, s)
  if (night) for (let i = 0; i < 30; i++) box(196 + dice(220), 89 + dice(54), 1, 1, 'ffee64')
  execFileSync(
    'convert',
    [
      '-size',
      w + 'x' + h,
      '-depth',
      '8',
      'rgb:-',
      '-strip',
      'PNG8:public/assets/studio-' + (night ? 'night' : 'day') + '.png',
    ],
    { input: pixels },
  )
}
