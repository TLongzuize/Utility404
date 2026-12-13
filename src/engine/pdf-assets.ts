const root = import.meta.env.DEV
  ? new URL('/pdf-assets/', self.location.origin)
  : new URL(/* @vite-ignore */ '../pdf-assets/', import.meta.url)
export const pdfAsset = (path: string) => new URL(path, root).href
