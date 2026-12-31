# Dokumentasi Fungsi Backend - Renaissance Gallery

Dokumentasi ini merangkum seluruh fungsi, arsitektur, dan logika kerja backend yang dibangun menggunakan NestJS dengan struktur MVC untuk aplikasi Renaissance Gallery.

---

## 1. Arsitektur dan Komponen Utama

Backend ini mengimplementasikan pola arsitektur MVC (Model-View-Controller):
- **Model**: Direpresentasikan oleh model Prisma `Artwork` (`prisma/schema.prisma`), Entity `Artwork`, dan Data Transfer Object (`CreateArtworkDto` dan `UpdateArtworkDto`).
- **Controller**: `ArtworksController` yang menerima request HTTP, memetakan routing, dan mendelegasikan tugas ke Service melalui Dependency Injection. `ArtworksStatsController` menambahkan satu endpoint statistik.
- **Service**: `ArtworksService` yang mengelola logika bisnis, operasi CRUD ke PostgreSQL melalui `PrismaService`, dan validasi aturan domain (seperti duplikasi data dan keberadaan resource).
- **PrismaService**: Provider `@Global()` pada `src/prisma/prisma.service.ts` yang membungkus `PrismaClient` beserta lifecycle koneksi database.
- **Modul AI (Tugas 13)**: `src/ai/` - `AiController` (`POST /ai/artwork-draft`, privat dengan `JwtAuthGuard` + throttle 10/menit), `AiService` (memanggil Groq API memakai `GROQ_API_KEY` dari `.env`), dan `normalizeArtworkDraft()` (validasi tiap field + fallback).

---

## 2. Dokumentasi Fungsi Controller (`ArtworksController`)

Lokasi: `backend/src/artworks/artworks.controller.ts`

Controller ini menangani seluruh endpoint HTTP untuk resource `/artworks` dengan menyuntikkan `ArtworksService` melalui konstruktor:

### a. `create(@Body() createArtworkDto: CreateArtworkDto)`
- **HTTP Method**: `POST /artworks`
- **Fungsi**: Menerima request body yang telah divalidasi oleh `ValidationPipe`, lalu meneruskannya ke `ArtworksService.create()`.
- **Status Response**: `201 Created` jika berhasil, `400 Bad Request` jika validasi DTO gagal, `409 Conflict` jika judul sudah ada.
- **Hasil Return**: Objek `Artwork` baru yang berhasil disimpan.

### b. `findAll()`
- **HTTP Method**: `GET /artworks`
- **Fungsi**: Memanggil `ArtworksService.findAll()` untuk mengambil seluruh data karya seni yang tersimpan.
- **Status Response**: `200 OK`.
- **Hasil Return**: Array of `Artwork`.

### c. `findOne(@Param('id') id: string)`
- **HTTP Method**: `GET /artworks/:id`
- **Fungsi**: Menerima parameter route `id` dan memanggil `ArtworksService.findOne(id)` untuk mencari data spesifik.
- **Status Response**: `200 OK` jika ditemukan, `404 Not Found` jika tidak ditemukan.
- **Hasil Return**: Objek `Artwork` yang sesuai.

### d. `update(@Param('id') id: string, @Body() updateArtworkDto: UpdateArtworkDto)`
- **HTTP Method**: `PATCH /artworks/:id`
- **Fungsi**: Menerima parameter `id` serta data parsial perubahan, lalu memanggil `ArtworksService.update(id, updateArtworkDto)`.
- **Status Response**: `200 OK` jika berhasil, `404 Not Found` jika ID tidak ditemukan, `409 Conflict` jika pembaruan judul menimbulkan duplikasi.
- **Hasil Return**: Objek `Artwork` yang telah diperbarui.

### e. `remove(@Param('id') id: string)`
- **HTTP Method**: `DELETE /artworks/:id`
- **Fungsi**: Menerima parameter `id` dan memanggil `ArtworksService.remove(id)` untuk menghapus karya seni.
- **Status Response**: `200 OK` jika berhasil, `404 Not Found` jika ID tidak ditemukan.
- **Hasil Return**: Objek pesan konfirmasi dan salinan data yang dihapus (`{ message, deletedArtwork }`).

### f. `getStatistics()` pada `ArtworksStatsController`
- **HTTP Method**: `GET /artworks/stats`
- **Fungsi**: Memanggil `ArtworksService.getStatistics()` untuk menghitung ringkasan koleksi dengan query lanjutan Prisma (`count`, `groupBy`, `aggregate`).
- **Status Response**: `200 OK`.
- **Hasil Return**: `{ totalArtworks, masterpieceCount, oldestYear, newestYear, perPeriod }`.
- **Catatan Routing**: Controller statistik didaftarkan sebelum `ArtworksController` pada `artworks.module.ts` agar rute statis tidak tertangkap oleh `/artworks/:id`.

---

## 3. Dokumentasi Fungsi Service (`ArtworksService`)

Lokasi: `backend/src/artworks/artworks.service.ts`

Service bertindak sebagai eksekutor logika bisnis dan satu-satunya lapisan yang berbicara ke basis data:

### a. Penyimpanan Basis Data (`PrismaService`)
- `ArtworksService` menerima `PrismaService` melalui konstruktor (`constructor(private readonly prisma: PrismaService) {}`).
- Seluruh data karya seni berada di tabel `"Artwork"` pada PostgreSQL; tidak ada lagi array in-memory, sehingga data bertahan setelah server di-restart.

### b. `create(createArtworkDto: CreateArtworkDto): Promise<Artwork>`
- **Alur Kerja**:
  1. `ensureTitleIsUnique()` memeriksa duplikasi judul dengan `prisma.artwork.findFirst({ where: { title: { equals, mode: 'insensitive' } } })`.
  2. Jika sudah ada, melemparkan `ConflictException`.
  3. Jika belum ada, memanggil `prisma.artwork.create()` dengan nilai default `image = ''` dan `isMasterpiece = false` bila tidak dikirim.
  4. Mengembalikan baris hasil `INSERT`.

### c. `findAll(): Promise<Artwork[]>`
- **Alur Kerja**:
  - `prisma.artwork.findMany({ orderBy: { createdAt: 'desc' } })`, sehingga karya terbaru tampil lebih dahulu (meniru perilaku `unshift()` sebelumnya).

### d. `findOne(id: string): Promise<Artwork>`
- **Alur Kerja**:
  1. `prisma.artwork.findUnique({ where: { id } })`.
  2. Jika `null`, melemparkan `NotFoundException` dengan pesan informasi ID terkait.
  3. Jika ditemukan, mengembalikan objek `Artwork`.

### e. `update(id: string, updateArtworkDto: UpdateArtworkDto): Promise<Artwork>`
- **Alur Kerja**:
  1. `findOne(id)` memastikan data ada; jika tidak, `NotFoundException`.
  2. Jika `title` dikirim, `ensureTitleIsUnique(title, id)` memastikan tidak bentrok dengan karya lain (case-insensitive).
  3. `prisma.artwork.update({ where: { id }, data })` menyimpan perubahan parsial.
  4. Error Prisma `P2025` (record hilang karena race condition) diterjemahkan menjadi `NotFoundException` oleh `rethrowIfNotFound()`.

### f. `remove(id: string): Promise<{ message: string; deletedArtwork: Artwork }>`
- **Alur Kerja**:
  1. `findOne(id)` memastikan data ada.
  2. `prisma.artwork.delete({ where: { id } })` menghapus baris dari tabel.
  3. Mengembalikan respons konfirmasi penghapusan beserta objek data yang dihapus.

### g. `getStatistics()`
- **Alur Kerja**:
  1. Menjalankan `count()` total, `count({ where: { isMasterpiece: true } })`, `groupBy({ by: ['period'] })`, dan `aggregate({ _min/_max: { year } })` secara paralel.
  2. Mengembalikan ringkasan `{ totalArtworks, masterpieceCount, oldestYear, newestYear, perPeriod }`.

---

## 4. Dokumentasi Struktur Data dan Validasi (Entity & DTO)

### a. Entity: `Artwork` (`src/artworks/entities/artwork.entity.ts`)
Merepresentasikan skema data karya seni. Model Prisma `Artwork` menjadi sumber kebenaran struktur tabel di PostgreSQL, sedangkan kelas entitas dipakai sebagai tipe data di kode:
- `id` (`string`): Pengenal unik data karya seni (primary key, default `cuid()`).
- `title` (`string`): Judul lukisan.
- `artist` (`string`): Nama seniman pembuat.
- `year` (`number`): Tahun pembuatan (bertipe angka).
- `period` (`string`): Periode seni Renaissance.
- `description` (`string`): Ulasan atau deskripsi karya seni.
- `image` (`string`): Tautan URL gambar karya seni.
- `isMasterpiece` (`boolean`): Penanda karya utama/mahakarya.
- `createdAt` (`DateTime`): Waktu data dibuat (`@default(now())`).
- `updatedAt` (`DateTime`): Waktu data terakhir diubah (`@updatedAt`).

### b. DTO: `CreateArtworkDto` (`src/artworks/dto/create-artwork.dto.ts`)
Mengatur aturan validasi payload saat penambahan karya baru:
- `title`: `@IsString()`, `@IsNotEmpty()`, `@MinLength(3)`
- `artist`: `@IsString()`, `@IsNotEmpty()`, `@MinLength(2)`
- `year`: `@IsInt()`, `@Min(1200)`, `@Max(2100)`
- `period`: `@IsIn(['Renaissance Awal', 'Renaissance Tinggi', 'Manierisme', 'Renaissance Utara'])`
- `description`: `@IsString()`, `@IsNotEmpty()`, `@MinLength(10)`
- `image`: `@IsOptional()`, `@IsUrl()`
- `isMasterpiece`: `@IsOptional()`, `@IsBoolean()`

### c. DTO: `UpdateArtworkDto` (`src/artworks/dto/update-artwork.dto.ts`)
Mewarisi `PartialType(CreateArtworkDto)`, menjadikan seluruh aturan validasi pada `CreateArtworkDto` bersifat opsional sehingga client dapat memperbarui field tertentu saja secara fleksibel.

---

## 5. Dokumentasi Penanganan Exception

Backend menggunakan exception standar bawaan `@nestjs/common`:

1. **`NotFoundException`**
   - **Kondisi**: Terjadi saat memanggil `GET`, `PATCH`, atau `DELETE` dengan ID yang tidak ada di tabel `"Artwork"`.
   - **Status Code**: `404 Not Found`
   - **Pesan Contoh**: `Karya seni dengan ID 'art-999' tidak ditemukan`

2. **`ConflictException`**
   - **Kondisi**: Terjadi saat client mencoba membuat karya baru (`POST`) atau mengubah judul (`PATCH`) yang persis sama dengan judul lukisan yang sudah ada dalam galeri.
   - **Status Code**: `409 Conflict`
   - **Pesan Contoh**: `Karya seni dengan judul 'Mona Lisa' sudah ada dalam koleksi`

3. **`BadRequestException`**
   - **Kondisi**: Terjadi otomatis saat format input request body tidak memenuhi kriteria dekorator `class-validator` yang diproses oleh `ValidationPipe`.
   - **Status Code**: `400 Bad Request`
   - **Pesan Contoh**: Berisi array deskripsi error field yang tidak valid.

---

## 6. Dokumentasi Konfigurasi Global (`main.ts`)

Lokasi: `backend/src/main.ts`

- **`app.enableCors()`**: Mengizinkan resource sharing antar domain agar frontend yang berjalan di port terpisah (misalnya Vite di port 5173) dapat melakukan request API ke backend (port 3000) tanpa terblokir browser.
- **`app.useGlobalPipes(new ValidationPipe(...))`**: Mengaktifkan validasi global dengan konfigurasi:
  - `whitelist: true`: Menghapus properti di luar DTO.
  - `forbidNonWhitelisted: true`: Menolak request yang mengirimkan field yang tidak terdefinisi di DTO.
  - `transform: true`: Mengonversi tipe data payload secara otomatis sesuai tipe field pada DTO.
