import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AiService } from './ai.service.js';
import { GenerateArtworkDraftDto } from './dto/generate-artwork-draft.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard.js';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * POST /ai/artwork-draft — privat (Bearer token) dan dibatasi 10 permintaan
   * per menit per IP. Hanya mengembalikan DRAF; tidak menulis ke database.
   */
  @Post('artwork-draft')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ limit: 10, ttl: 60_000 })
  generateArtworkDraft(@Body() dto: GenerateArtworkDraftDto) {
    return this.aiService.generateArtworkDraft(dto.notes);
  }
}
