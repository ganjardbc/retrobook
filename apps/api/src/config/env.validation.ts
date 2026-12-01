import { plainToInstance, Transform } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator'

export class Env {
  @IsString() @MinLength(1) DATABASE_URL!: string
  // Panjang minimal agar `change-me` dari .env.example ditolak di luar dev.
  @IsString() @MinLength(8) JWT_SECRET!: string
  @Matches(/^\d+[smhd]$/) JWT_ACCESS_TTL: string = '15m'
  @Matches(/^\d+[smhd]$/) JWT_REFRESH_TTL: string = '30d'
  @IsString() CORS_ORIGINS: string = 'http://localhost:5173,http://localhost:5174'
  // Alamat user app untuk tautan di email (reset password).
  @IsString() APP_URL: string = 'http://localhost:5173'
  @IsInt() @Min(1) @Max(65535) API_PORT: number = 3030
  // Penyimpanan unggahan: 'local' (direktori server) atau 's3' (AWS S3 / S3-compatible).
  @IsIn(['local', 's3']) UPLOAD_STORAGE: 'local' | 's3' = 'local'
  // Folder unggahan lokal, relatif terhadap direktori kerja API.
  @IsString() @MinLength(1) UPLOAD_DIR: string = 'uploads'

  // Konfigurasi AWS S3 opsional (wajib S3_BUCKET & S3_REGION bila UPLOAD_STORAGE=s3).
  @IsOptional() @IsString() S3_BUCKET?: string
  @IsOptional() @IsString() S3_REGION?: string
  @IsOptional() @IsString() S3_ACCESS_KEY_ID?: string
  @IsOptional() @IsString() S3_SECRET_ACCESS_KEY?: string
  @IsOptional() @IsString() S3_ENDPOINT?: string
  @IsOptional() @IsString() S3_PUBLIC_URL?: string
  @IsOptional() @IsString() S3_KEY_PREFIX: string = 'uploads'
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  S3_FORCE_PATH_STYLE: boolean = false
}

/** Validasi konfigurasi S3 saat UPLOAD_STORAGE=s3 serta aturan production (T-61). */
function customIssues(env: Env): never[] {
  const problems: string[] = []
  if (env.UPLOAD_STORAGE === 's3') {
    if (!env.S3_BUCKET?.trim()) problems.push('S3_BUCKET is required when UPLOAD_STORAGE=s3')
    if (!env.S3_REGION?.trim()) problems.push('S3_REGION is required when UPLOAD_STORAGE=s3')
    const hasKey = Boolean(env.S3_ACCESS_KEY_ID?.trim())
    const hasSecret = Boolean(env.S3_SECRET_ACCESS_KEY?.trim())
    if (hasKey !== hasSecret) {
      problems.push('S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY must both be set or both omitted')
    }
  }
  if (process.env.NODE_ENV === 'production') {
    if (env.JWT_SECRET.length < 32 || /change-?me|secret|password/i.test(env.JWT_SECRET)) {
      problems.push('JWT_SECRET must be random and at least 32 characters in production')
    }
    if (env.CORS_ORIGINS.split(',').some((o) => o.trim() === '*')) {
      problems.push('CORS_ORIGINS must not be "*" in production')
    }
  }
  if (problems.length) throw new Error(`Invalid .env configuration: ${problems.join('; ')}`)
  return []
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true })
  const errors = validateSync(env, { skipMissingProperties: false })
  if (errors.length === 0) errors.push(...customIssues(env))
  if (errors.length > 0) {
    const detail = errors.flatMap((e) => Object.values(e.constraints ?? {})).join('; ')
    throw new Error(`Invalid .env configuration: ${detail}`)
  }
  return env
}
