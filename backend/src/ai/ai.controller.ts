import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AiService } from './ai.service.js';
import { GenerateArtworkDraftDto } from './dto/generate-artwork-draft.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * POST /ai/artwork-draft — privat (Bearer token) dan dibatasi 10 permintaan
   * per menit per IP. Hanya mengembalikan DRAF; tidak menulis ke database.
   */
  @Post('artwork-draft')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  generateArtworkDraft(@Body() dto: GenerateArtworkDraftDto) {
    return this.aiService.generateArtworkDraft(dto.notes);
  }
}
