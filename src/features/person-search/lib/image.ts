import type { UploadedImage } from '../types'

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']
export const ACCEPT_ATTR = ACCEPTED.join(',')
const MAX_EDGE = 320

export class ImageError extends Error {}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new ImageError('This file could not be read as an image.'))
    }
    img.src = url
  })
}

/**
 * Validate the photo and make a small preview copy. The image never leaves
 * this browser and is not analysed (demo).
 */
export async function prepareImage(file: File): Promise<UploadedImage> {
  if (!ACCEPTED.includes(file.type)) throw new ImageError('Please choose a JPG, PNG, WebP, GIF or BMP image.')
  if (file.size > MAX_IMAGE_BYTES) throw new ImageError('The image is larger than 10 MB.')
  const img = await loadImage(file)
  const ratio = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight))
  const width = Math.max(1, Math.round(img.naturalWidth * ratio))
  const height = Math.max(1, Math.round(img.naturalHeight * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('Image preview is not supported in this browser.')
  ctx.drawImage(img, 0, 0, width, height)
  return { name: file.name, dataUrl: canvas.toDataURL('image/jpeg', 0.82), width: img.naturalWidth, height: img.naturalHeight }
}
