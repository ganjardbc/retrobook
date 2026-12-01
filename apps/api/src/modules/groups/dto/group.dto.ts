import { GroupPrivacy } from '@prisma/client'
import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator'
import { UPLOAD_URL } from '../../posts/dto/post.dto'

export class CreateGroupDto {
  @IsString()
  @MaxLength(80)
  name!: string

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string

  @IsOptional()
  @IsEnum(GroupPrivacy)
  privacy?: GroupPrivacy
}

export class UpdateGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string

  @IsOptional()
  @IsEnum(GroupPrivacy)
  privacy?: GroupPrivacy
}

export class CreateGroupPostDto {
  @IsString()
  @MaxLength(5000)
  content!: string

  @IsOptional()
  @Matches(UPLOAD_URL, { message: 'imageUrl must come from an upload' })
  imageUrl?: string | null
}
