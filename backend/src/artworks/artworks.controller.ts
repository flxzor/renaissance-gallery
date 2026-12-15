import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ArtworksService } from './artworks.service.js';
import { CreateArtworkDto } from './dto/create-artwork.dto.js';
import { UpdateArtworkDto } from './dto/update-artwork.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('artworks')
export class ArtworksController {
  constructor(private readonly artworksService: ArtworksService) {}

  /** POST /artworks — privat: butuh Bearer token. */
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() createArtworkDto: CreateArtworkDto) {
    return this.artworksService.create(createArtworkDto);
  }

  /** GET /artworks — publik. */
  @Get()
  findAll() {
    return this.artworksService.findAll();
  }

  /** GET /artworks/:id — publik. */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.artworksService.findOne(id);
  }

  /** PATCH /artworks/:id — privat: butuh Bearer token. */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id') id: string, @Body() updateArtworkDto: UpdateArtworkDto) {
    return this.artworksService.update(id, updateArtworkDto);
  }

  /** DELETE /artworks/:id — privat: butuh Bearer token. */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.artworksService.remove(id);
  }
}
