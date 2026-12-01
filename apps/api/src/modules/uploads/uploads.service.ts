import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { Injectable, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { randomBytes } from 'node:crypto'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { AppException } from '../../common/app-exception'
import type { Env } from '../../config/env.validation'
import { detectImageExt, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from './image-type'

const VALID_FILENAME = /^[0-9a-f]{32}\.(jpg|png|webp)$/

@Injectable()
export class UploadsService implements OnModuleInit {
  readonly storage: 'local' | 's3'
  readonly dir: string
  private readonly s3?: S3Client
  private readonly s3Bucket?: string
  private readonly s3KeyPrefix: string = ''
  private readonly s3PublicBaseUrl: string = ''

  constructor(config: ConfigService<Env, true>) {
    this.storage = config.get('UPLOAD_STORAGE')
    this.dir = resolve(config.get('UPLOAD_DIR'))

    if (this.storage === 's3') {
      const bucket = config.get('S3_BUCKET')!
      const region = config.get('S3_REGION')!
      const accessKeyId = config.get('S3_ACCESS_KEY_ID')?.trim()
      const secretAccessKey = config.get('S3_SECRET_ACCESS_KEY')?.trim()
      const endpoint = config.get('S3_ENDPOINT')?.trim()
      const publicUrl = config.get('S3_PUBLIC_URL')?.trim()
      const prefix = config.get('S3_KEY_PREFIX') ?? 'uploads'

      this.s3Bucket = bucket
      this.s3KeyPrefix = prefix.replace(/^\/+|\/+$/g, '')
      this.s3PublicBaseUrl = (
        publicUrl ||
        (endpoint
          ? `${endpoint.replace(/\/+$/, '')}/${bucket}`
          : `https://${bucket}.s3.${region}.amazonaws.com`)
      ).replace(/\/+$/, '')

      this.s3 = new S3Client({
        region,
        ...(endpoint ? { endpoint } : {}),
        forcePathStyle: Boolean(config.get('S3_FORCE_PATH_STYLE')),
        ...(accessKeyId && secretAccessKey
          ? { credentials: { accessKeyId, secretAccessKey } }
          : {}),
      })
    }
  }

  onModuleInit() {
    if (this.storage === 'local') {
      return mkdir(this.dir, { recursive: true })
    }
  }

  private objectKey(name: string): string {
    return this.s3KeyPrefix ? `${this.s3KeyPrefix}/${name}` : name
  }

  private s3UrlPrefix(): string {
    return this.s3KeyPrefix
      ? `${this.s3PublicBaseUrl}/${this.s3KeyPrefix}/`
      : `${this.s3PublicBaseUrl}/`
  }

  /** Apakah URL (`/uploads/<nama>` atau URL S3 yang dikonfigurasi) menunjuk berkas yang ada. */
  async exists(url: string): Promise<boolean> {
    if (this.storage === 's3') {
      const prefix = this.s3UrlPrefix()
      if (!url.startsWith(prefix)) return false
      const name = url.slice(prefix.length)
      if (!VALID_FILENAME.test(name)) return false
      try {
        await this.s3!.send(
          new HeadObjectCommand({ Bucket: this.s3Bucket!, Key: this.objectKey(name) }),
        )
        return true
      } catch {
        return false
      }
    }

    const name = url.replace(/^\/uploads\//, '')
    if (name === url || name.includes('/') || name.includes('..')) return false
    return access(join(this.dir, name)).then(
      () => true,
      () => false,
    )
  }

  /**
   * Simpan gambar ke direktori lokal atau AWS S3 dan kembalikan URL publik.
   * Tipe ditentukan dari isi berkas, ukuran maks 5 MB, dan nama ditentukan server (acak).
   */
  async saveImage(file: { buffer: Buffer } | undefined): Promise<string> {
    if (!file || file.buffer.length === 0) {
      throw new AppException(400, 'VALIDATION_FAILED', 'An image file is required')
    }
    if (file.buffer.length > MAX_IMAGE_BYTES) {
      throw new AppException(413, 'PAYLOAD_TOO_LARGE', 'Image must be at most 5 MB')
    }
    const ext = detectImageExt(file.buffer)
    if (!ext) {
      throw new AppException(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only JPG, PNG, or WebP are allowed')
    }
    const name = `${randomBytes(16).toString('hex')}.${ext}`

    if (this.storage === 's3') {
      const key = this.objectKey(name)
      await this.s3!.send(
        new PutObjectCommand({
          Bucket: this.s3Bucket!,
          Key: key,
          Body: file.buffer,
          ContentType: IMAGE_MIME_TYPES[ext],
        }),
      )
      return `${this.s3PublicBaseUrl}/${key}`
    }

    await writeFile(join(this.dir, name), file.buffer, { flag: 'wx' })
    return `/uploads/${name}`
  }
}
