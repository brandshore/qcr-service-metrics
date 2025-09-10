import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsEnum } from 'class-validator'

export class ReanalyzeDto {
  @ApiPropertyOptional({ 
    description: 'Analysis mode',
    enum: ['all', 'other', 'unanalyzed'],
    default: 'other'
  })
  @IsOptional()
  @IsEnum(['all', 'other', 'unanalyzed'])
  mode?: 'all' | 'other' | 'unanalyzed' = 'other'
}