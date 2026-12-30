import { useRef, useState } from 'react'
import { ImagePlus, Loader2, RefreshCw, ShieldCheck, Trash2, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { ACCEPT_ATTR, ImageError, prepareImage } from '../lib/image'
import type { UploadedImage } from '../types'

interface ImageDropzoneProps {
  image: UploadedImage | null
  onChange: (image: UploadedImage | null) => void
}

export function ImageDropzone({ image, onChange }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setBusy(true)
    try {
      onChange(await prepareImage(file))
    } catch (e) {
      setError(e instanceof ImageError ? e.message : 'The image could not be loaded.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT_ATTR}
      className="sr-only"
      aria-label="Upload a reference photo"
      data-testid="image-input"
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  )

  return (
    <div className="space-y-2">
      {input}
      {image ? (
        <div className="flex gap-3 rounded-lg border border-border bg-background p-2.5" data-testid="image-preview">
          <img src={image.dataUrl} alt="Uploaded reference photo preview" className="h-24 w-20 shrink-0 rounded-md object-cover" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-sm font-medium" title={image.name}>{image.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{image.width} × {image.height}px</p>
            <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-muted-foreground">
              <ShieldCheck className="mt-px size-3 shrink-0 text-success" /> Kept in this browser. Not analysed (demo).
            </p>
            <div className="mt-auto flex gap-1.5 pt-1.5">
              <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => inputRef.current?.click()}>
                <RefreshCw /> Replace
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground" onClick={() => onChange(null)} aria-label="Remove photo">
                <Trash2 /> Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          data-testid="dropzone"
          data-dragging={dragging || undefined}
          aria-label="Upload a reference photo: click or drop an image here"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            handleFile(e.dataTransfer.files[0])
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border bg-background px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary-subtle/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            dragging && 'border-primary bg-primary-subtle',
          )}
        >
          {busy ? <Loader2 className="size-6 text-primary motion-safe:animate-spin" /> : dragging ? <Upload className="size-6 text-primary" /> : <ImagePlus className="size-6 text-muted-foreground" />}
          <p className="text-sm font-medium">{dragging ? 'Drop the photo to upload' : 'Drag & drop a photo, or click to browse'}</p>
          <p className="text-[11px] text-muted-foreground">JPG, PNG, WebP, GIF or BMP · up to 10 MB</p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
