import PptxGenJS from 'pptxgenjs';

const FONT_HEADING = 'Calibri';
const FONT_BODY = 'Calibri';

const COLOR_DARK = '0F172A';
const COLOR_TEXT = '1E293B';
const COLOR_MUTED = '475569';
const COLOR_ACCENT = '1D4ED8';
const COLOR_BG = 'F8FAFC';
const COLOR_WHITE = 'FFFFFF';
const COLOR_BORDER = 'CBD5E1';
const COLOR_SOFT_BLUE = 'EFF6FF';
const COLOR_TABLE_HEAD = 'F1F5F9';

function addSlideHeader(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  sectionLabel: string,
  title: string,
  slideNum: number
) {
  slide.background = { color: COLOR_BG };

  // Subtle top bar line
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 0.06,
    fill: { color: COLOR_ACCENT },
    line: { color: COLOR_ACCENT, width: 0 },
  });

  slide.addText(sectionLabel, {
    x: 0.65,
    y: 0.35,
    w: 7,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 11,
    bold: true,
    color: COLOR_ACCENT,
  });

  slide.addText(title, {
    x: 0.65,
    y: 0.62,
    w: 8.7,
    h: 0.5,
    fontFace: FONT_HEADING,
    fontSize: 24,
    bold: true,
    color: COLOR_DARK,
  });

  // Footer
  slide.addShape(pptx.ShapeType.line, {
    x: 0.65,
    y: 5.15,
    w: 8.7,
    h: 0,
    line: { color: COLOR_BORDER, width: 0.75 },
  });

  slide.addText('StenoLab — Aplikasi Steganografi Teks Multi-Media', {
    x: 0.65,
    y: 5.22,
    w: 6,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 9.5,
    color: COLOR_MUTED,
  });

  slide.addText(`${slideNum} / 9`, {
    x: 8.35,
    y: 5.22,
    w: 1,
    h: 0.25,
    align: 'right',
    fontFace: FONT_BODY,
    fontSize: 9.5,
    color: COLOR_MUTED,
  });
}

function addBulletCard(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  heading: string,
  items: string[]
) {
  slide.addShape(pptx.ShapeType.rect, {
    x,
    y,
    w,
    h,
    fill: { color: COLOR_WHITE },
    line: { color: COLOR_BORDER, width: 1 },
  });

  slide.addText(heading, {
    x: x + 0.28,
    y: y + 0.22,
    w: w - 0.56,
    h: 0.32,
    fontFace: FONT_HEADING,
    fontSize: 14,
    bold: true,
    color: COLOR_DARK,
  });

  const textItems: PptxGenJS.TextProps[] = items.map((item) => ({
    text: item,
    options: {
      bullet: true,
      breakLine: true,
      paraSpaceAfter: 8,
    },
  }));

  slide.addText(textItems, {
    x: x + 0.28,
    y: y + 0.62,
    w: w - 0.56,
    h: h - 0.82,
    fontFace: FONT_BODY,
    fontSize: 12.5,
    color: COLOR_TEXT,
    valign: 'top',
  });
}

export async function downloadStenoLabPptx(): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'StenoLab';
  pptx.title = 'StenoLab — Aplikasi Steganografi Teks Multi-Media';
  pptx.subject = 'Penjelasan Program Steganografi Teks ke Gambar, Audio, dan Teks';

  // SLIDE 1 — COVER
  {
    const slide = pptx.addSlide();
    slide.background = { color: COLOR_DARK };

    slide.addShape(pptx.ShapeType.rect, {
      x: 0.75,
      y: 1.15,
      w: 0.75,
      h: 0.08,
      fill: { color: COLOR_ACCENT },
      line: { color: COLOR_ACCENT, width: 0 },
    });

    slide.addText('StenoLab', {
      x: 0.75,
      y: 1.4,
      w: 8.5,
      h: 0.85,
      fontFace: FONT_HEADING,
      fontSize: 44,
      bold: true,
      color: COLOR_WHITE,
    });

    slide.addText('Aplikasi Steganografi Teks Multi-Media', {
      x: 0.75,
      y: 2.25,
      w: 8.5,
      h: 0.5,
      fontFace: FONT_HEADING,
      fontSize: 22,
      color: 'CBD5E1',
    });

    slide.addText(
      'Menyisipkan dan mengekstrak pesan teks rahasia ke dalam Gambar (PNG), Audio (WAV), dan Teks biasa secara aman langsung di browser.',
      {
        x: 0.75,
        y: 2.95,
        w: 7.8,
        h: 0.8,
        fontFace: FONT_BODY,
        fontSize: 14,
        color: '94A3B8',
      }
    );

    const tags = ['Gambar (LSB RGB)', 'Audio (PCM 16-bit)', 'Teks (Zero-Width)', 'Enkripsi AES-256'];
    tags.forEach((tag, idx) => {
      const boxX = 0.75 + idx * 2.15;
      slide.addShape(pptx.ShapeType.rect, {
        x: boxX,
        y: 4.15,
        w: 2.0,
        h: 0.45,
        fill: { color: '1E293B' },
        line: { color: '334155', width: 1 },
      });
      slide.addText(tag, {
        x: boxX,
        y: 4.15,
        w: 2.0,
        h: 0.45,
        align: 'center',
        valign: 'middle',
        fontFace: FONT_BODY,
        fontSize: 11,
        bold: true,
        color: 'E2E8F0',
      });
    });

    slide.addNotes(
      'Slide pembuka: perkenalkan StenoLab sebagai aplikasi web untuk menyisipkan dan mengekstrak pesan teks rahasia ke media gambar, audio, dan teks secara lokal di browser.'
    );
  }

  // SLIDE 2 — LATAR BELAKANG
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '01 · Latar Belakang', 'Mengapa Steganografi Dibutuhkan?', 2);

    addBulletCard(pptx, slide, 0.65, 1.35, 4.2, 3.45, 'Keterbatasan Kriptografi Tunggal', [
      'Pesan terenkripsi berbentuk karakter acak yang langsung terlihat mencurigakan.',
      'Pihak ketiga mudah menyadari bahwa ada informasi rahasia yang sedang dikirim.',
      'Terkadang penyembunyian keberadaan pesan sama pentingnya dengan isi pesan itu sendiri.',
    ]);

    addBulletCard(pptx, slide, 5.15, 1.35, 4.2, 3.45, 'Solusi Gabungan di StenoLab', [
      'Steganografi menyamarkan pesan di dalam foto, audio, atau kalimat biasa yang tampak wajar.',
      'Ditambah enkripsi kata sandi AES-256-GCM sehingga isi pesan tetap terkunci meski file diperiksa.',
      'Seluruh proses berjalan 100% lokal di browser tanpa mengirim berkas ke server.',
    ]);

    slide.addNotes(
      'Jelaskan perbedaan kriptografi (mengacak isi pesan) dan steganografi (menyembunyikan keberadaan pesan), serta keunggulan menggabungkan keduanya.'
    );
  }

  // SLIDE 3 — PENGENALAN STENOLAB
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '02 · Ringkasan Program', 'Fitur Utama StenoLab', 3);

    const cards = [
      {
        title: '3 Media Pembawa',
        body: 'Mendukung penyisipan pesan teks ke dalam Gambar (PNG), Audio (WAV), dan Teks biasa (Zero-Width Unicode).',
      },
      {
        title: 'Dua Mode Kerja Jelas',
        body: 'Mode Sisipkan Pesan (encode) dan Ekstrak Pesan (decode) dengan tombol Uji Ekstrak untuk verifikasi langsung.',
      },
      {
        title: 'Privasi Lokal di Browser',
        body: 'Tidak ada unggahan ke server. Semua manipulasi piksel, audio PCM, dan kriptografi berjalan di perangkat pengguna.',
      },
      {
        title: 'Media Contoh Bawaan',
        body: 'Tersedia foto contoh resolusi tinggi, generator audio WAV 3,6 detik, dan contoh kalimat pembawa untuk uji cepat.',
      },
    ];

    cards.forEach((card, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.65 + col * 4.5;
      const y = 1.35 + row * 1.8;

      slide.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 4.2,
        h: 1.58,
        fill: { color: COLOR_WHITE },
        line: { color: COLOR_BORDER, width: 1 },
      });

      slide.addText(card.title, {
        x: x + 0.25,
        y: y + 0.2,
        w: 3.7,
        h: 0.3,
        fontFace: FONT_HEADING,
        fontSize: 14,
        bold: true,
        color: COLOR_DARK,
      });

      slide.addText(card.body, {
        x: x + 0.25,
        y: y + 0.56,
        w: 3.7,
        h: 0.85,
        fontFace: FONT_BODY,
        fontSize: 12,
        color: COLOR_TEXT,
        valign: 'top',
      });
    });

    slide.addNotes(
      'Rangkum fitur utama aplikasi agar audiens langsung memahami cakupan program StenoLab.'
    );
  }

  // SLIDE 4 — ARSITEKTUR PAKET & ENKRIPSI
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '03 · Arsitektur Data', 'Format Paket Biner (STN1) & Enkripsi', 4);

    const tableRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Bagian Paket', options: { bold: true, fill: { color: COLOR_TABLE_HEAD }, color: COLOR_DARK } },
        { text: 'Ukuran', options: { bold: true, fill: { color: COLOR_TABLE_HEAD }, color: COLOR_DARK } },
        { text: 'Fungsi', options: { bold: true, fill: { color: COLOR_TABLE_HEAD }, color: COLOR_DARK } },
      ],
      [
        { text: 'Magic Signature ("STN1")' },
        { text: '4 byte' },
        { text: 'Memvalidasi apakah media benar-benar memuat data StenoLab' },
      ],
      [
        { text: 'Flag Enkripsi' },
        { text: '1 byte' },
        { text: '0x00 = teks UTF-8 biasa · 0x01 = terenkripsi kata sandi' },
      ],
      [
        { text: 'Panjang Payload' },
        { text: '4 byte' },
        { text: 'Bilangan 32-bit (big-endian) penentu jumlah byte yang dibaca' },
      ],
      [
        { text: 'Payload Data' },
        { text: 'N byte' },
        { text: 'Teks UTF-8 polos, atau [16B Salt + 12B IV + Ciphertext AES-GCM]' },
      ],
    ];

    slide.addTable(tableRows, {
      x: 0.65,
      y: 1.35,
      w: 8.7,
      colW: [2.4, 1.3, 5.0],
      border: { type: 'solid', pt: 0.75, color: COLOR_BORDER },
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: COLOR_TEXT,
      margin: [0.08, 0.12, 0.08, 0.12],
    });

    slide.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 3.7,
      w: 8.7,
      h: 1.15,
      fill: { color: COLOR_SOFT_BLUE },
      line: { color: 'BFDBFE', width: 1 },
    });

    slide.addText('Perlindungan Kata Sandi (Opsional via Web Crypto API)', {
      x: 0.9,
      y: 3.82,
      w: 8.2,
      h: 0.28,
      fontFace: FONT_HEADING,
      fontSize: 13,
      bold: true,
      color: COLOR_ACCENT,
    });

    slide.addText(
      'Kata sandi diturunkan menjadi kunci 256-bit menggunakan PBKDF2 (SHA-256, 100.000 iterasi, salt acak 16 byte), lalu pesan dienkripsi dengan AES-256-GCM sebelum disisipkan ke media.',
      {
        x: 0.9,
        y: 4.14,
        w: 8.2,
        h: 0.6,
        fontFace: FONT_BODY,
        fontSize: 12,
        color: COLOR_TEXT,
      }
    );

    slide.addNotes(
      'Jelaskan struktur header 9 byte STN1 yang memastikan proses ekstraksi akurat dan langsung mendeteksi jika file tidak berisi pesan atau kata sandinya salah.'
    );
  }

  // SLIDE 5 — MEDIA GAMBAR
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '04 · Media 1 — Gambar', 'Steganografi Gambar dengan Metode LSB RGB', 5);

    addBulletCard(pptx, slide, 0.65, 1.35, 5.1, 3.45, 'Mekanisme Penyisipan Piksel', [
      'Setiap piksel memiliki saluran warna Merah (R), Hijau (G), dan Biru (B) bernilai 0–255.',
      '1 bit paling akhir (Least Significant Bit) pada setiap saluran diganti dengan bit pesan (3 bit per piksel).',
      'Perubahan nilai warna maksimal ±1 sehingga foto hasil tampak identik bagi mata manusia.',
      'Alpha dikunci penuh (255) di atas latar solid dan diekspor sebagai PNG lossless agar bit tetap utuh.',
    ]);

    addBulletCard(pptx, slide, 6.0, 1.35, 3.35, 3.45, 'Fitur Pendukung', [
      'Kalkulator kapasitas byte otomatis sesuai resolusi gambar.',
      'Mendukung input PNG, JPG, dan WebP.',
      'Pratinjau Peta Bit LSB untuk melihat lapisan bit ke-0 piksel.',
      'Perbandingan gambar asli vs hasil.',
    ]);

    slide.addNotes(
      'Tekankan mengapa output gambar selalu PNG lossless: format JPEG melakukan kompresi lossy yang akan merusak bit paling akhir.'
    );
  }

  // SLIDE 6 — MEDIA AUDIO
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '05 · Media 2 — Audio', 'Steganografi Audio pada Sampel PCM 16-bit', 6);

    addBulletCard(pptx, slide, 0.65, 1.35, 5.1, 3.45, 'Mekanisme Sampel Audio WAV', [
      'Gelombang suara digital direpresentasikan sebagai deretan sampel integer 16-bit (-32768 s.d. 32767).',
      'Bit paling akhir tiap sampel digantikan oleh bit paket pesan (1 bit per sampel).',
      'Perubahan amplitudo 1 tingkat berada jauh di bawah ambang pendengaran manusia.',
      'Header RIFF/WAVE ditulis ulang secara presisi agar file dapat diputar langsung di perangkat apa pun.',
    ]);

    addBulletCard(pptx, slide, 6.0, 1.35, 3.35, 3.45, 'Dukungan Format & Contoh', [
      'Input penyisipan menerima WAV, MP3, OGG, dan M4A via Web Audio API.',
      'Keluaran selalu berupa WAV PCM 16-bit tanpa kompresi.',
      'Tersedia generator audio contoh 3,6 detik (44.100 Hz) untuk uji instan.',
    ]);

    slide.addNotes(
      'Jelaskan bahwa berkas MP3/M4A yang diunggah otomatis dikonversi ke WAV 16-bit saat encode agar bit pesan tidak hilang.'
    );
  }

  // SLIDE 7 — MEDIA TEKS
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '06 · Media 3 — Teks', 'Steganografi Teks dengan Zero-Width Unicode', 7);

    addBulletCard(pptx, slide, 0.65, 1.35, 5.1, 3.45, 'Cara Kerja Karakter Tak Terlihat', [
      'Setiap byte paket pesan dipecah menjadi 4 pasang 2-bit.',
      'Dikodekan ke 4 karakter Unicode tak terlihat: U+200B, U+200C, U+200D, dan U+FEFF.',
      'Rangkaian kode diapit pembatas Word Joiner (U+2060) lalu diselipkan di antara kata kalimat biasa.',
      'Panjang visual kalimat di layar tetap terlihat normal dan wajar saat dibaca.',
    ]);

    addBulletCard(pptx, slide, 6.0, 1.35, 3.35, 3.45, 'Kelebihan & Penggunaan', [
      'Tidak membutuhkan lampiran file gambar atau audio.',
      'Dapat disalin dan ditempel langsung ke email, catatan, atau pesan teks.',
      'Deteksi otomatis pola karakter tersembunyi saat mode Ekstrak.',
    ]);

    slide.addNotes(
      'Jelaskan bahwa teknik ini memanfaatkan karakter Unicode zero-width yang tidak mengambil lebar piksel di layar.'
    );
  }

  // SLIDE 8 — ALUR LINTAS PERANGKAT
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '07 · Alur Penggunaan', 'Mengirim & Membuka Pesan di Laptop Lain', 8);

    const steps = [
      {
        num: 'Langkah 1 · Laptop Pengirim',
        desc: 'Unggah foto/audio/teks, ketik pesan rahasia & kata sandi, klik Sisipkan, lalu unduh berkas (*-steno.png atau *-steno.wav).',
      },
      {
        num: 'Langkah 2 · Kirim Tanpa Kompresi',
        desc: 'Kirim file via flashdisk, email, Google Drive, atau chat dengan mode Dokumen / File. Hindari mengirim sebagai foto biasa di WhatsApp.',
      },
      {
        num: 'Langkah 3 · Laptop Penerima',
        desc: 'Buka StenoLab, masuk ke tab Ekstrak Pesan, unggah file hasil, lalu masukkan kata sandi yang sama untuk membaca pesan rahasia.',
      },
    ];

    steps.forEach((step, idx) => {
      const x = 0.65 + idx * 3.0;
      slide.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.45,
        w: 2.75,
        h: 3.15,
        fill: { color: COLOR_WHITE },
        line: { color: COLOR_BORDER, width: 1 },
      });

      slide.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.45,
        w: 2.75,
        h: 0.48,
        fill: { color: idx === 1 ? COLOR_ACCENT : COLOR_DARK },
        line: { color: idx === 1 ? COLOR_ACCENT : COLOR_DARK, width: 0 },
      });

      slide.addText(step.num, {
        x: x + 0.15,
        y: 1.45,
        w: 2.45,
        h: 0.48,
        fontFace: FONT_HEADING,
        fontSize: 12,
        bold: true,
        color: COLOR_WHITE,
        valign: 'middle',
      });

      slide.addText(step.desc, {
        x: x + 0.2,
        y: 2.15,
        w: 2.35,
        h: 2.25,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: COLOR_TEXT,
        valign: 'top',
      });
    });

    slide.addNotes(
      'Ini poin penting untuk demo: pastikan saat mengirim file antar laptop, aplikasi chat tidak mengompresi gambar PNG menjadi JPEG.'
    );
  }

  // SLIDE 9 — TEKNOLOGI & PENUTUP
  {
    const slide = pptx.addSlide();
    addSlideHeader(pptx, slide, '08 · Teknologi & Penutup', 'Stack Teknologi & Kesimpulan', 9);

    addBulletCard(pptx, slide, 0.65, 1.35, 4.2, 3.45, 'Stack Teknologi', [
      'Frontend: React 19, TypeScript, Vite, Tailwind CSS.',
      'Grafis & Piksel: HTML5 Canvas 2D API.',
      'Audio: Web Audio API & Parser RIFF/WAVE PCM.',
      'Kriptografi: Web Crypto API (PBKDF2 + AES-256-GCM).',
    ]);

    addBulletCard(pptx, slide, 5.15, 1.35, 4.2, 3.45, 'Kesimpulan', [
      'Menyatukan steganografi dan kriptografi modern dalam satu antarmuka yang ringkas.',
      'Aman dan privat karena seluruh pengolahan data berjalan lokal di perangkat pengguna.',
      'Fleksibel digunakan untuk gambar, audio, maupun teks biasa lintas perangkat.',
    ]);

    slide.addNotes(
      'Tutup presentasi dengan merangkum arsitektur client-side StenoLab yang aman, cepat, dan mudah digunakan.'
    );
  }

  await pptx.writeFile({ fileName: 'Presentasi-StenoLab.pptx' });
}
