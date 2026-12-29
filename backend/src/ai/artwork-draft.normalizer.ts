/**
 * Normalisasi output model AI menjadi draf Artwork yang tervalidasi.
 *
 * Prinsip: balasan model adalah DATA TIDAK TEPERCAYA. Fungsi di file ini
 * tidak pernah meneruskan balasan mentah ke frontend. Setiap field diambil
 * hanya bila tipenya benar dan nilainya masuk rentang yang diharapkan;
 * selain itu field diganti dengan nilai fallback dan dicatat di `fallbacks`.
 */

export const ARTWORK_PERIODS = [
  'Renaissance Awal',
  'Renaissance Tinggi',
  'Manierisme',
  'Renaissance Utara',
] as const;

export type ArtworkPeriod = (typeof ARTWORK_PERIODS)[number];

export interface ArtworkDraft {
  title: string;
  artist: string;
  year: number;
  period: ArtworkPeriod;
  description: string;
  image: string;
  isMasterpiece: boolean;
}

export type DraftField = keyof ArtworkDraft;

export interface NormalizedArtworkDraft {
  draft: ArtworkDraft;
  fallbacks: DraftField[];
  sourceValid: boolean;
}

export const DRAFT_FALLBACKS: ArtworkDraft = {
  title: 'Karya Tanpa Judul',
  artist: 'Seniman Tidak Diketahui',
  year: 1500,
  period: 'Renaissance Tinggi',
  description: 'Deskripsi belum tersedia. Lengkapi sebelum menyimpan karya.',
  image: '',
  isMasterpiece: false,
};

const TITLE_MIN = 3;
const TITLE_MAX = 120;
const ARTIST_MIN = 2;
const ARTIST_MAX = 80;
const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 1000;
const YEAR_MIN = 1200;
const YEAR_MAX = 2100;
const IMAGE_MAX = 500;

/** Buang karakter kontrol (kecuali newline untuk deskripsi) dan rapikan spasi. */
function cleanText(value: unknown, allowNewlines = false): string | null {
  if (typeof value !== 'string') return null;
  const withoutControl = allowNewlines
    ? value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    : value.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return withoutControl.trim().replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
}

function normalizeTitle(raw: unknown): string | null {
  const text = cleanText(raw);
  if (!text) return null;
  if (text.length < TITLE_MIN || text.length > TITLE_MAX) return null;
  return text;
}

function normalizeArtist(raw: unknown): string | null {
  const text = cleanText(raw);
  if (!text) return null;
  if (text.length < ARTIST_MIN || text.length > ARTIST_MAX) return null;
  return text;
}

function normalizeYear(raw: unknown): number | null {
  let year: number;
  if (typeof raw === 'number') {
    year = raw;
  } else if (typeof raw === 'string' && /^\d{4}$/.test(raw.trim())) {
    year = Number(raw.trim());
  } else {
    return null;
  }
  if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) return null;
  return year;
}

function normalizePeriod(raw: unknown): ArtworkPeriod | null {
  const text = cleanText(raw);
  if (!text) return null;
  const lower = text.toLowerCase();
  return ARTWORK_PERIODS.find((period) => period.toLowerCase() === lower) ?? null;
}

function normalizeDescription(raw: unknown): string | null {
  const text = cleanText(raw, true);
  if (!text) return null;
  if (text.length < DESCRIPTION_MIN || text.length > DESCRIPTION_MAX) return null;
  return text;
}

function normalizeImage(raw: unknown): string | null {
  const text = cleanText(raw);
  if (text === null) return null;
  if (text === '') return '';
  if (text.length > IMAGE_MAX) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeMasterpiece(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validasi ulang setiap field hasil model dan beri fallback bila tidak
 * sesuai format. Hanya 7 field yang dikenal yang diambil dari objek.
 */
export function normalizeArtworkDraft(raw: unknown): NormalizedArtworkDraft {
  const fallbacks: DraftField[] = [];

  if (!isPlainObject(raw)) {
    return {
      draft: { ...DRAFT_FALLBACKS },
      fallbacks: [
        'title',
        'artist',
        'year',
        'period',
        'description',
        'image',
        'isMasterpiece',
      ],
      sourceValid: false,
    };
  }

  const title = normalizeTitle(raw.title);
  if (title === null) {
    fallbacks.push('title');
  }

  const artist = normalizeArtist(raw.artist);
  if (artist === null) {
    fallbacks.push('artist');
  }

  const year = normalizeYear(raw.year);
  if (year === null) {
    fallbacks.push('year');
  }

  const period = normalizePeriod(raw.period);
  if (period === null) {
    fallbacks.push('period');
  }

  const description = normalizeDescription(raw.description);
  if (description === null) {
    fallbacks.push('description');
  }

  // image dan isMasterpiece opsional: tidak ada di balasan model = nilai default
  // tanpa dianggap fallback. Namun nilai yang ada tetapi salah format di-fallback.
  let image: string;
  if (raw.image === undefined || raw.image === null) {
    image = DRAFT_FALLBACKS.image;
  } else {
    const normalizedImage = normalizeImage(raw.image);
    if (normalizedImage === null) {
      image = DRAFT_FALLBACKS.image;
      fallbacks.push('image');
    } else {
      image = normalizedImage;
    }
  }

  let isMasterpiece: boolean;
  if (raw.isMasterpiece === undefined || raw.isMasterpiece === null) {
    isMasterpiece = DRAFT_FALLBACKS.isMasterpiece;
  } else {
    const normalizedMasterpiece = normalizeMasterpiece(raw.isMasterpiece);
    if (normalizedMasterpiece === null) {
      isMasterpiece = DRAFT_FALLBACKS.isMasterpiece;
      fallbacks.push('isMasterpiece');
    } else {
      isMasterpiece = normalizedMasterpiece;
    }
  }

  return {
    draft: {
      title: title ?? DRAFT_FALLBACKS.title,
      artist: artist ?? DRAFT_FALLBACKS.artist,
      year: year ?? DRAFT_FALLBACKS.year,
      period: period ?? DRAFT_FALLBACKS.period,
      description: description ?? DRAFT_FALLBACKS.description,
      image,
      isMasterpiece,
    },
    fallbacks,
    sourceValid: true,
  };
}

/**
 * Ubah konten mentah model menjadi objek. Pembungkus code fence Markdown
 * (```json ... ```) dibuang lebih dulu. Balasan yang bukan objek JSON
 * dikembalikan sebagai `null` agar normalisasi memakai seluruh fallback.
 */
export function parseModelOutput(content: unknown): unknown {
  if (typeof content !== 'string') return null;
  let text = content.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(text);
  if (fenced) {
    text = fenced[1].trim();
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
