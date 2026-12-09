import { useEffect, useState } from 'react'

const images = new Set(['image/png', 'image/jpeg', 'image/webp'])

export function FilePreview({ file }: { file?: File }) {
  const [url, setUrl] = useState<{ file: File; value: string }>()
  useEffect(() => {
    if (!file || !images.has(file.type)) return
    const value = URL.createObjectURL(file)
    setUrl({ file, value })
    return () => URL.revokeObjectURL(value)
  }, [file])
  if (!file || url?.file !== file) return null
  return <figure className="file-preview"><img src={url.value} alt={`Preview of ${file.name}`} loading="lazy" /><figcaption>{file.name}</figcaption></figure>
}
