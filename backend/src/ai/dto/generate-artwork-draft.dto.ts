import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** Input pengguna untuk endpoint POST /ai/artwork-draft. */
export class GenerateArtworkDraftDto {
  @IsString({ message: 'Catatan karya harus berupa teks' })
  @IsNotEmpty({ message: 'Catatan karya wajib diisi' })
  @MinLength(10, { message: 'Catatan karya minimal 10 karakter' })
  @MaxLength(1500, { message: 'Catatan karya maksimal 1500 karakter' })
  notes: string;
}
