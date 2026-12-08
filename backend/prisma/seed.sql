-- Data awal koleksi Renaissance Gallery (enam karya dari versi Pekan 9).
-- Jalankan setelah migrasi:
--   docker exec -i renaissance-gallery-db psql -U postgres -d renaissance_gallery < prisma/seed.sql
-- Skrip ini idempoten: baris dengan id yang sama tidak diduplikasi.

INSERT INTO "Artwork" ("id", "title", "artist", "year", "period", "description", "image", "isMasterpiece", "createdAt", "updatedAt")
VALUES
  (
    'art-001',
    'Mona Lisa',
    'Leonardo da Vinci',
    1503,
    'Renaissance Tinggi',
    'Potret setengah badan yang diyakini menggambarkan Lisa Gherardini, istri seorang pedagang Florence. Teknik sfumato membuat peralihan cahaya dan bayangan tampak lembut. Kini tersimpan di Museum Louvre, Paris.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/960px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg',
    true,
    '2026-01-01 10:06:00',
    '2026-01-01 10:06:00'
  ),
  (
    'art-002',
    'The Birth of Venus',
    'Sandro Botticelli',
    1485,
    'Renaissance Awal',
    'Venus tiba di pantai di atas kerang, ditiup angin Zephyrus dan disambut salah satu Horae. Salah satu lukisan bertema mitologi klasik paling terkenal dari masa Renaissance, koleksi Galeri Uffizi, Florence.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg/960px-Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg',
    true,
    '2026-01-01 10:05:00',
    '2026-01-01 10:05:00'
  ),
  (
    'art-003',
    'The School of Athens',
    'Raphael',
    1511,
    'Renaissance Tinggi',
    'Fresko di Stanza della Segnatura, Vatikan, yang mengumpulkan para filsuf dan ilmuwan Yunani kuno dalam satu ruang arsitektural berperspektif. Plato dan Aristoteles berdiri di pusat komposisi.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg/960px-%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg',
    true,
    '2026-01-01 10:04:00',
    '2026-01-01 10:04:00'
  ),
  (
    'art-004',
    'The Creation of Adam',
    'Michelangelo',
    1512,
    'Renaissance Tinggi',
    'Panel fresko pada langit-langit Kapel Sistina, Vatikan, yang menampilkan Tuhan mengulurkan tangan kepada Adam. Celah sempit di antara kedua jari menjadi salah satu citra paling dikenal dalam seni Barat.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Michelangelo_-_Creation_of_Adam_%28cropped%29.jpg/960px-Michelangelo_-_Creation_of_Adam_%28cropped%29.jpg',
    true,
    '2026-01-01 10:03:00',
    '2026-01-01 10:03:00'
  ),
  (
    'art-005',
    'Primavera',
    'Sandro Botticelli',
    1480,
    'Renaissance Awal',
    'Alegori musim semi di taman jeruk dengan Venus di tengah, bersama Tiga Graces, Mercurius, dan Flora. Lukisan panel ini dikaitkan dengan lingkungan keluarga Medici dan kini berada di Galeri Uffizi, Florence.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Sandro_Botticelli_-_La_Primavera_-_Google_Art_Project.jpg/960px-Sandro_Botticelli_-_La_Primavera_-_Google_Art_Project.jpg',
    false,
    '2026-01-01 10:02:00',
    '2026-01-01 10:02:00'
  ),
  (
    'art-006',
    'The Last Supper',
    'Leonardo da Vinci',
    1498,
    'Renaissance Tinggi',
    'Mural di dinding refektori Santa Maria delle Grazie, Milan, yang menangkap saat Yesus mengumumkan bahwa salah satu muridnya akan mengkhianatinya. Perspektif linier mengarahkan pandangan ke sosok Kristus.',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/%C3%9Altima_Cena_-_Da_Vinci_5.jpg/960px-%C3%9Altima_Cena_-_Da_Vinci_5.jpg',
    true,
    '2026-01-01 10:01:00',
    '2026-01-01 10:01:00'
  )
ON CONFLICT ("id") DO NOTHING;
