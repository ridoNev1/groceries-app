import { ImageOff } from 'lucide-react'

/** Thumbnail produk; placeholder bila tidak ada foto. */
export function Foto({ src, alt, size = 40 }: { src: string | null | undefined; alt: string; size?: number }) {
  return src ? (
    <img className="g-foto" src={src} alt={alt} width={size} height={size} loading="lazy" />
  ) : (
    <span className="g-foto g-foto--kosong" style={{ width: size, height: size }} aria-label={alt}>
      <ImageOff size={16} strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}
