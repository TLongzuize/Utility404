import { useEffect, useState } from 'react'
import { checkedRasterType } from '../engine/raster'
import { useLanguage } from '../app/LanguageProvider'

const images = new Set(['image/png', 'image/jpeg', 'image/webp'])
const videos = new Set(['video/mp4', 'video/webm', 'video/quicktime'])
const audio = new Set([
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'audio/flac',
  'audio/aac',
])
export const hasFilePreview = (file: File) =>
  images.has(file.type) || videos.has(file.type) || audio.has(file.type)

export function FilePreview({ file }: { file?: File }) {
  const { t } = useLanguage()
  const [url, setUrl] = useState<{ file: File; value: string }>()
  const [incompatible, setIncompatible] = useState<File>()
  useEffect(() => {
    setUrl(undefined)
    setIncompatible(undefined)
    if (!file || !hasFilePreview(file)) return
    let active = true
    let value: string | undefined
    const prepare = async () => {
      const source = images.has(file.type) ? file.slice(0, file.size, await checkedRasterType(file)) : file
      if (!active) return
      value = URL.createObjectURL(source)
      setUrl({ file, value })
    }
    void prepare().catch(() => {})
    return () => {
      active = false
      if (value) URL.revokeObjectURL(value)
    }
  }, [file])
  if (!file || url?.file !== file || incompatible === file) return null
  const label = t('Preview of {file}', { file: file.name })
  const onError = () => setIncompatible(file)
  return (
    <figure className="file-preview">
      {images.has(file.type) ? (
        <img src={url.value} alt={label} loading="lazy" onError={onError} />
      ) : videos.has(file.type) ? (
        <video src={url.value} aria-label={label} controls playsInline preload="metadata" onError={onError} />
      ) : (
        <audio src={url.value} aria-label={label} controls preload="metadata" onError={onError} />
      )}
      <figcaption>{file.name}</figcaption>
    </figure>
  )
}
