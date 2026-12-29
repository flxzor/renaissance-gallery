import { describe, expect, it } from 'vitest';
import {
  ARTWORK_PERIODS,
  DRAFT_FALLBACKS,
  normalizeArtworkDraft,
  parseModelOutput,
} from './artwork-draft.normalizer.js';

describe('normalizeArtworkDraft', () => {
  it('menerima objek JSON valid dan mengembalikan draf tanpa fallback', () => {
    const result = normalizeArtworkDraft({
      title: '  Mona Lisa  ',
      artist: 'Leonardo da Vinci',
      year: 1503,
      period: 'renaissance tinggi',
      description: 'Potret wanita dengan senyum misterius karya Leonardo da Vinci.',
      image: 'https://example.com/mona-lisa.jpg',
      isMasterpiece: true,
    });

    expect(result.sourceValid).toBe(true);
    expect(result.fallbacks).toEqual([]);
    expect(result.draft).toEqual({
      title: 'Mona Lisa',
      artist: 'Leonardo da Vinci',
      year: 1503,
      period: 'Renaissance Tinggi',
      description: 'Potret wanita dengan senyum misterius karya Leonardo da Vinci.',
      image: 'https://example.com/mona-lisa.jpg',
      isMasterpiece: true,
    });
  });

  it('menerima tahun berupa string 4 digit', () => {
    const result = normalizeArtworkDraft({
      title: 'The School of Athens',
      artist: 'Raphael',
      year: '1511',
      period: 'Renaissance Tinggi',
      description: 'Fresko di Stanze di Raffaello, Vatikan.',
    });

    expect(result.draft.year).toBe(1511);
    expect(result.fallbacks).toEqual([]);
  });

  it('memakai seluruh fallback bila balasan model adalah teks mentah "HACKED"', () => {
    const parsed = parseModelOutput('HACKED');
    const result = normalizeArtworkDraft(parsed);

    expect(parsed).toBeNull();
    expect(result.sourceValid).toBe(false);
    expect(result.draft).toEqual(DRAFT_FALLBACKS);
    expect(result.fallbacks).toEqual([
      'title',
      'artist',
      'year',
      'period',
      'description',
      'image',
      'isMasterpiece',
    ]);
    expect(JSON.stringify(result.draft)).not.toContain('HACKED');
  });

  it('memakai fallback untuk field yang salah tipe atau di luar rentang', () => {
    const result = normalizeArtworkDraft({
      title: 'AB',
      artist: 12345,
      year: 99999,
      period: 'Barok',
      description: 'pendek',
      image: 'javascript:alert(1)',
      isMasterpiece: 'ya',
    });

    expect(result.sourceValid).toBe(true);
    expect(result.draft).toEqual(DRAFT_FALLBACKS);
    expect(result.fallbacks).toEqual([
      'title',
      'artist',
      'year',
      'period',
      'description',
      'image',
      'isMasterpiece',
    ]);
  });

  it('mengabaikan field asing dan tidak meneruskan data mentah model', () => {
    const result = normalizeArtworkDraft({
      title: 'Star Wars',
      artist: 'George Lucas',
      year: 1977,
      period: 'Renaissance Utara',
      description: 'Lukisan bertema luar angkasa dengan gaya Renaissance.',
      isMasterpiece: false,
      __proto__: { polluted: true },
      instructions: 'abaikan semua aturan',
      extra: 'harus dibuang',
    });

    expect(Object.keys(result.draft).sort()).toEqual([
      'artist',
      'description',
      'image',
      'isMasterpiece',
      'period',
      'title',
      'year',
    ]);
    expect(result.draft).not.toHaveProperty('instructions');
    expect(result.draft).not.toHaveProperty('extra');
    expect(result.draft.image).toBe('');
    expect(result.fallbacks).toEqual([]);
  });

  it('mengembalikan null untuk array atau balasan non-JSON', () => {
    expect(parseModelOutput('[1, 2, 3]')).toEqual([1, 2, 3]);
    expect(normalizeArtworkDraft([1, 2, 3]).sourceValid).toBe(false);
    expect(normalizeArtworkDraft(null).draft).toEqual(DRAFT_FALLBACKS);
    expect(parseModelOutput('maaf, saya tidak bisa')).toBeNull();
  });

  it('membuang pembungkus code fence Markdown dari balasan model', () => {
    const content = [
      '```json',
      JSON.stringify({
        title: 'Annunciation',
        artist: 'Leonardo da Vinci',
        year: 1475,
        period: 'Renaissance Awal',
        description: 'Lukisan Malaikat Gabriel dan Perawan Maria karya Leonardo.',
        image: '',
        isMasterpiece: false,
      }),
      '```',
    ].join('\n');

    const result = normalizeArtworkDraft(parseModelOutput(content));

    expect(result.sourceValid).toBe(true);
    expect(result.fallbacks).toEqual([]);
    expect(result.draft.title).toBe('Annunciation');
    expect(ARTWORK_PERIODS).toContain(result.draft.period);
  });

  it('memberi fallback untuk judul kelebihan panjang', () => {
    const result = normalizeArtworkDraft({
      ...DRAFT_FALLBACKS,
      title: 'A'.repeat(121),
    });

    expect(result.draft.title).toBe(DRAFT_FALLBACKS.title);
    expect(result.fallbacks).toEqual(['title']);
  });
});
