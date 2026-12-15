import { Module } from '@nestjs/common';
import { ArtworksService } from './artworks.service.js';
import { ArtworksController } from './artworks.controller.js';
import { ArtworksStatsController } from './artworks-stats.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  // Controller statistik didaftarkan lebih dahulu agar rute statis
  // `/artworks/stats` tidak tertangkap oleh rute dinamis `/artworks/:id`.
  controllers: [ArtworksStatsController, ArtworksController],
  providers: [ArtworksService],
})
export class ArtworksModule {}
