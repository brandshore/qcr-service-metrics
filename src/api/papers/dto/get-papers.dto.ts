import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, IsNumberString } from 'class-validator'

export class GetPapersDto {
  @ApiPropertyOptional({ description: 'Filter by framework' })
  @IsOptional()
  @IsString()
  framework?: string

  @ApiPropertyOptional({ description: 'Limit results' })
  @IsOptional()
  @IsNumberString()
  limit?: string
}