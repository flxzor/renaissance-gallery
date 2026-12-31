import './env.js';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL belum diatur. Salin backend/.env.example menjadi backend/.env lalu isi kredensial PostgreSQL Anda.',
  );
}

// DATABASE_URL dari .env.local Neon adalah koneksi pooled, cocok untuk runtime.
const adapter = new PrismaPg({ connectionString });

/**
 * Provider koneksi database. Satu instance PrismaClient dipakai bersama
 * oleh seluruh service melalui dependency injection NestJS.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Terhubung ke basis data PostgreSQL melalui Prisma');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
