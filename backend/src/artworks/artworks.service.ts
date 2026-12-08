import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { CreateArtworkDto } from './dto/create-artwork.dto.js';
import { UpdateArtworkDto } from './dto/update-artwork.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma, type Artwork } from '../generated/prisma/client.js';

/**
 * Logika bisnis karya seni. Seluruh data kini disimpan permanen di
 * PostgreSQL melalui Prisma Client, menggantikan array in-memory Pekan 9.
 */
@Injectable()
export class ArtworksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createArtworkDto: CreateArtworkDto): Promise<Artwork> {
    await this.ensureTitleIsUnique(createArtworkDto.title);

    return this.prisma.artwork.create({
      data: {
        title: createArtworkDto.title,
        artist: createArtworkDto.artist,
        year: createArtworkDto.year,
        period: createArtworkDto.period,
        description: createArtworkDto.description,
        image: createArtworkDto.image ?? '',
        isMasterpiece: createArtworkDto.isMasterpiece ?? false,
      },
    });
  }

  findAll(): Promise<Artwork[]> {
    // Terbaru lebih dahulu, meniru perilaku unshift() pada penyimpanan array.
    return this.prisma.artwork.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string): Promise<Artwork> {
    const artwork = await this.prisma.artwork.findUnique({ where: { id } });
    if (!artwork) {
      throw new NotFoundException(
        `Karya seni dengan ID '${id}' tidak ditemukan`,
      );
    }
    return artwork;
  }

  async update(
    id: string,
    updateArtworkDto: UpdateArtworkDto,
  ): Promise<Artwork> {
    await this.findOne(id);

    if (updateArtworkDto.title) {
      await this.ensureTitleIsUnique(updateArtworkDto.title, id);
    }

    try {
      return await this.prisma.artwork.update({
        where: { id },
        data: updateArtworkDto,
      });
    } catch (error) {
      this.rethrowIfNotFound(error, id);
      throw error;
    }
  }

  async remove(
    id: string,
  ): Promise<{ message: string; deletedArtwork: Artwork }> {
    await this.findOne(id);

    try {
      const deletedArtwork = await this.prisma.artwork.delete({ where: { id } });
      return {
        message: `Karya seni '${deletedArtwork.title}' berhasil dihapus`,
        deletedArtwork,
      };
    } catch (error) {
      this.rethrowIfNotFound(error, id);
      throw error;
    }
  }

  /**
   * Statistik koleksi: jumlah karya, jumlah masterpiece, sebaran per periode,
   * serta rentang tahun pembuatan.
   */
  async getStatistics() {
    const [totalArtworks, masterpieceCount, perPeriod, yearRange] =
      await Promise.all([
        this.prisma.artwork.count(),
        this.prisma.artwork.count({ where: { isMasterpiece: true } }),
        this.prisma.artwork.groupBy({
          by: ['period'],
          _count: { _all: true },
          orderBy: { _count: { period: 'desc' } },
        }),
        this.prisma.artwork.aggregate({
          _min: { year: true },
          _max: { year: true },
        }),
      ]);

    return {
      totalArtworks,
      masterpieceCount,
      oldestYear: yearRange._min.year,
      newestYear: yearRange._max.year,
      perPeriod: perPeriod.map((group) => ({
        period: group.period,
        count: group._count._all,
      })),
    };
  }

  /** Cegah duplikasi judul tanpa membedakan huruf besar/kecil. */
  private async ensureTitleIsUnique(
    title: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate = await this.prisma.artwork.findFirst({
      where: {
        title: { equals: title.trim(), mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        `Karya seni dengan judul '${title}' sudah ada dalam koleksi`,
      );
    }
  }

  /** Terjemahkan error Prisma "record not found" menjadi HTTP 404. */
  private rethrowIfNotFound(error: unknown, id: string): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(
        `Karya seni dengan ID '${id}' tidak ditemukan`,
      );
    }
  }
}
