import type { NestExpressApplication } from '@nestjs/platform-express'
import { UploadsService } from './uploads.service'

/** Sajikan /uploads sebagai berkas statis saat UPLOAD_STORAGE=local (tanpa listing direktori, tanpa sniffing tipe). */
export function serveUploads(app: NestExpressApplication): void {
  const uploads = app.get(UploadsService)
  if (uploads.storage !== 'local') return
  app.useStaticAssets(uploads.dir, {
    prefix: '/uploads',
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
}
