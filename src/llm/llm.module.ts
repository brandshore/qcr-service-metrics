import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { LLMService } from './llm.service'
import { PrismaService } from '../shared/prisma.service'

@Module({
  imports: [ConfigModule],
  providers: [LLMService, PrismaService],
  exports: [LLMService]
})
export class LLMModule {}