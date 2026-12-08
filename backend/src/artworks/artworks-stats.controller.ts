import { Controller, Get } from '@nestjs/common';
import { ArtworksService } from './artworks.service.js';

/**
 * Endpoint query lanjutan (nilai tambah): statistik koleksi memakai
 * count(), groupBy(), dan aggregate() dari Prisma Client.
 */
@Controller('artworks')
export class ArtworksStatsController {
  constructor(private readonly artworksService: ArtworksService) {}

  @Get('stats')
  getStatistics() {
    return this.artworksService.getStatistics();
  }
}
