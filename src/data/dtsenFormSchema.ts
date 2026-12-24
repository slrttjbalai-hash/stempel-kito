export type DTSENFieldType = 'text' | 'textarea' | 'radio' | 'searchable-radio' | 'file';

export interface DTSENQuestion {
  id: string;
  number: number;
  label: string;
  type: DTSENFieldType;
  required: boolean;
  sectionId: string;
  subGroup?: string;
  options?: string[];
  allowOther?: boolean;
  helperText?: string;
  placeholder?: string;
  photoSlot?: 'fotoDepanRumah' | 'fotoRuangTamu' | 'fotoKamarMandi' | 'fotoRekeningListrik';
}

export interface DTSENSection {
  id: string;
  shortTitle: string;
  title: string;
  description: string;
  rangeLabel: string;
}

export const DTSEN_FORM_TITLE = 'DTSEN DINAS SOSIAL';

export const DTSEN_SECTIONS: DTSENSection[] = [
  {
    id: 'identitas',
    shortTitle: 'Identitas',
    title: 'Identitas & Alamat Keluarga',
    description: 'Data Kepala Keluarga, alamat tempat tinggal saat ini, serta titik geotagging lokasi rumah.',
    rangeLabel: 'Pertanyaan 1–12'
  },
  {
    id: 'sosial-ekonomi',
    shortTitle: 'Sosial Ekonomi',
    title: 'Keterangan Sosial Ekonomi Keluarga',
    description: 'Kondisi bangunan tempat tinggal, sanitasi, sumber air, penerangan, pengeluaran, dan pendapatan keluarga.',
    rangeLabel: 'Pertanyaan 13–40'
  },
  {
    id: 'aset',
    shortTitle: 'Aset',
    title: 'Kepemilikan Aset Bergerak Keluarga',
    description: 'Catat jumlah unit dan perkiraan nilai aset yang dimiliki keluarga apabila tersedia.',
    rangeLabel: 'Pertanyaan 41–50'
  },
  {
    id: 'anggota',
    shortTitle: 'Anggota',
    title: 'Keterangan Anggota Keluarga',
    description: 'Data keberadaan, status keluarga, pendidikan, pekerjaan utama, disabilitas, dan kesehatan kronis.',
    rangeLabel: 'Pertanyaan 51–62'
  },
  {
    id: 'dokumentasi',
    shortTitle: 'Dokumentasi',
    title: 'Lampiran Dokumentasi & Verifikasi',
    description: 'Identitas fasilitator, dokumentasi wajib lapangan, geotagging GPS, dan catatan kualifikasi pemeriksaan fisik.',
    rangeLabel: 'Pertanyaan 63–67 + Berkas'
  }
];

export const KECAMATAN_OPTIONS: string[] = [
  'DATUK BANDAR',
  'DATUK BANDAR TIMUR',
  'TANJUNGBALAI SELATAN',
  'TANJUNGBALAI UTARA',
  'SEI TUALANG RASO',
  'TELUK NIBUNG'
];

export const KELURAHAN_OPTIONS: string[] = [
  'GADING',
  'PANTAI JOHOR',
  'SIRANTAU',
  'SIJAMBI',
  'PAHANG',
  'BUNGA TANJUNG',
  'PULAU SIMARDAN',
  'SELAT LANCANG',
  'SELAT TANJUNG MEDAN',
  'SEMULA JADI',
  'INDRA SAKTI',
  'KARYA',
  'PERWIRA',
  'PANTAI BURUNG',
  'TANJUNGBALAI KOTA I',
  'TANJUNGBALAI KOTA II',
  'MATAHALASAN',
  'KUALA SILO BESTARI',
  'SEJAHTERA',
  'TANJUNGBALAI KOTA III',
  'TANJUNGBALAI KOTA IV',
  'KERAMAT KUBAH',
  'PASAR BARU',
  'SEI RAJA',
  'MUARA SENTOSA',
  'SUMBER SARI',
  'BETING KUALA KAPIAS',
  'KAPIAS PULAU BUAYA',
  'SEI MERBAU',
  'PEMATANG PASIR',
  'PERJUANGAN'
];

export const PROFESI_PEKERJAAN_OPTIONS: string[] = [
  'TIDAK BEKERJA',
  'AGEN TENAGA KERJA',
  'AHLI SEJARAH DAN CAGAR BUDAYA',
  'AKUNTAN',
  'ANALISIS KEUANGAN',
  'ANGGOTA DPD',
  'ANGGOTA DPR RI/MPR RI',
  'ANGGOTA DPRD PROVINSI/ANGGOTA DPRD KABUPATEN/KOTA',
  'APOTEKER',
  'ARSIPARIS',
  'ARSITEK',
  'ASISTEN APOTEKER',
  'ATASE',
  'ATLET/OLAHRAGAWAN',
  'AWAK KAPAL',
  'BHIKKU',
  'BIARAWAN',
  'BIDAN',
  'BROKER/PIALANG SAHAM',
  'BUPATI',
  'BURUH ANGKUT BARANG',
  'BURUH BANGUNAN',
  'BURUH INDUSTRI',
  'BURUH PERIKANAN',
  'BURUH PERTAMBANGAN',
  'BURUH PERTANIAN/KEHUTANAN',
  'BURUH PETERNAKAN',
  'CAMAT',
  'CHEF',
  'CHIEF EXECUTIVE OFFICER (CEO)',
  'DOKTER GIGI',
  'DOKTER HEWAN',
  'DOKTER SPESIALIS',
  'DOKTER UMUM',
  'DOSEN',
  'DUTA BESAR',
  'EMPU KERIS',
  'FOTOGRAFER',
  'GEMBALA',
  'GUBERNUR',
  'GURU',
  'HAKIM',
  'HAKIM AGUNG',
  'IMAM MASJID',
  'JAKSA',
  'JAKSA AGUNG',
  'JIOSHENG',
  'JURU GAMBAR TEKNIS/DRAFTER',
  'KAMERAMEN',
  'KAPTEN KAPAL',
  'KASIR',
  'KEPALA DESA',
  'KETUA ADAT',
  'KETUA ORGANISASI',
  'KONSULTAN',
  'KREATOR KONTEN',
  'KURATOR',
  'KURIR',
  'LURAH',
  'MAKELAR',
  'MANAJER',
  'MASINIS',
  'MEKANIK',
  'MENTERI/KEPALA BADAN (SETINGKAT MENTERI)/WAKIL MENTERI/WAKIL KEPALA BADAN',
  'NAKHODA',
  'NELAYAN',
  'NOTARIS',
  'OPERATOR LAYANAN PELANGGAN (CUSTOMER SERVICE)',
  'OPERATOR MESIN',
  'PANDITA',
  'PANITERA PENGADILAN',
  'PARAJI',
  'PARANORMAL',
  'PASTOR',
  'PEDAGANG',
  'PEDAGANG ASONGAN/KELILING MAKANAN',
  'PEDAGANG ASONGAN/KELILING NON MAKANAN',
  'PEDAGANG ONLINE',
  'PEGAWAI PEMERINTAH DENGAN PERJANJIAN KERJA (PPPK)',
  'PEKERJA GARMEN/KONVEKSI',
  'PEKERJA PERCETAKAN',
  'PEKERJA PROFESIONAL PENJUALAN (AGEN ASURANSI, SALES PENJUALAN, DLL)',
  'PEKERJA SOSIAL',
  'PELAKU EKOSISTEM MUSIK',
  'PELAKU EKOSISTEM PERFILMAN',
  'PELAKU EKOSISTEM SENI PERTUNJUKAN',
  'PELAKU EKOSISTEM SENI RUPA DAN KRIYA',
  'PELATIH/INSTRUKTUR KELUARGA',
  'PELAYAN TOKO',
  'PEMBANTU/ASISTEN RUMAH TANGGA',
  'PEMBERI PINJAMAN',
  'PEMBUAT MAKANAN/JURU MASAK',
  'PEMBUAT MINUMAN (BARISTA, BARTENDER, DLL)',
  'PEMBUAT ROKOK/CERUTU /TEMBAKAU GULUNG',
  'PEMBUAT SEPATU DAN TAS',
  'PEMBUDI DAYA IKAN DAN BIOTA AIR LAINNYA',
  'PEMULUNG',
  'PENAGIH HUTANG (DEBT COLLECTOR)',
  'PENASIHAT SPIRITUAL',
  'PENATA BUSANA',
  'PENATA RAMBUT',
  'PENATA RIAS',
  'PENATA SUARA',
  'PENDETA',
  'PENERJEMAH',
  'PENGACARA',
  'PENGASUH ANAK (BABY SITTER)',
  'PENGELOLA GEDUNG / PROPERTI',
  'PENGEMUDI OJEK ONLINE',
  'PENGEMUDI OJEK PANGKALAN',
  'PENGEPUL',
  'PENJAGA KEAMANAN/SATPAM',
  'PENJAHIT',
  'PENYELENGGARA ACARA (EVENT ORGANIZER/EO)',
  'PENYIAR RADIO',
  'PENYIAR TELEVISI',
  'PERAJIN BATU',
  'PERAJIN KAYU, BAMBU DAN ANYAMAN',
  'PERAJIN KULIT DAN TEKSTIL',
  'PERAJIN LOGAM',
  'PERAJIN PERHIASAN',
  'PERAJIN TEMBIKAR/KERAMIK',
  'PERAMAL',
  'PERANCANG BUSANA/DESAINER',
  'PERANGKAT DESA',
  'PERAWAT',
  'PETANI/PEKEBUN/PETANI HUTAN',
  'PETERNAK',
  'PETUGAS PEMADAM KEBAKARAN',
  'PETUGAS STASIUN PENGISIAN BAHAN BAKAR',
  'PILOT',
  'PINDANDITA',
  'PNS FUNGSIONAL TERTENTU',
  'PNS FUNGSIONAL UMUM',
  'PNS STRUKTURAL',
  'POLISI',
  'PRAMUGARA/I',
  'PRAMUSAJI',
  'PRESIDEN',
  'PROGRAMER',
  'PSIKIATER',
  'PSIKOLOG',
  'PUSTAKAWAN',
  'RESEPSIONIS',
  'SEKRETARIS',
  'SENIMAN/ARTIS',
  'SOPIR',
  'SUPERVISOR/MANDOR',
  'TABIB',
  'TEKNISI',
  'TELLER BANK',
  'TENAGA CUCI',
  'TENAGA HUMAS',
  'TENAGA KEBERSIHAN',
  'TENAGA TATA USAHA',
  'TENTARA NASIONAL INDONESIA (TNI)',
  'TUKANG BANGUNAN',
  'TUKANG CAT',
  'TUKANG FOTOCOPI',
  'TUKANG GIGI',
  'TUKANG KACA',
  'TUKANG KAYU',
  'TUKANG KUNCI',
  'TUKANG LAS/PANDAI BESI',
  'TUKANG LISTRIK',
  'TUKANG PIJAT',
  'TUKANG PIPA',
  'TUKANG SABLON',
  'TUKANG SOL SEPATU',
  'TUKANG TAMBAL BAN',
  'TUKANG TEBANG KAYU',
  'USKUP',
  'USTAZ/MUBALIG',
  'WAKIL BUPATI',
  'WAKIL GUBERNUR',
  'WAKIL PRESIDEN',
  'WAKIL WALIKOTA',
  'WALIKOTA',
  'WARTAWAN',
  'WENSHI',
  'XUESHI',
  'LAINNYA'
];

export const DTSEN_QUESTIONS: DTSENQuestion[] = [
  // SECTION 1: IDENTITAS & ALAMAT KELUARGA (1–12)
  {
    id: 'q1',
    number: 1,
    label: 'Siapa nama Kepala Keluarga di Kartu Keluarga (KK) Anda?',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Identitas Kartu Keluarga',
    placeholder: 'Nama lengkap sesuai KK'
  },
  {
    id: 'q2',
    number: 2,
    label: 'Berapa Nomor Induk Keluarga (NIK) Kepala Keluarga Anda?',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Identitas Kartu Keluarga',
    placeholder: '16 digit NIK Kepala Keluarga'
  },
  {
    id: 'q3',
    number: 3,
    label: 'Berapa Nomor Kartu Keluarga (KK) Anda?',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Identitas Kartu Keluarga',
    placeholder: '16 digit Nomor Kartu Keluarga'
  },
  {
    id: 'q4',
    number: 4,
    label: 'Kecamatan tempat tinggal keluarga saat ini',
    type: 'radio',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    options: KECAMATAN_OPTIONS
  },
  {
    id: 'q5',
    number: 5,
    label: 'Kelurahan tempat tinggal keluarga saat ini',
    type: 'searchable-radio',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    options: KELURAHAN_OPTIONS,
    placeholder: 'Cari nama kelurahan...'
  },
  {
    id: 'q6',
    number: 6,
    label: 'Kode Pos tempat tinggal saat ini',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Contoh: 21311'
  },
  {
    id: 'q7',
    number: 7,
    label: 'Satuan Lingkungan Setempat (RT/RW/Dusun dll)',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Contoh: Lingkungan III / RT 02 RW 01'
  },
  {
    id: 'q8',
    number: 8,
    label: 'Alamat Lengkap Rumah/Tempat Tinggal Anda?',
    type: 'textarea',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Tuliskan alamat lengkap rumah/tempat tinggal saat ini'
  },
  {
    id: 'q9',
    number: 9,
    label: 'Nama Jalan Rumah/Tempat Tinggal Anda?',
    type: 'text',
    required: true,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Contoh: Jl. Jenderal Sudirman Gg. Setia'
  },
  {
    id: 'q10',
    number: 10,
    label: 'Nomor Rumah/Tempat Tinggal Anda?',
    type: 'text',
    required: true,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Contoh: No. 12 (atau isi "Tidak Ada" jika tanpa nomor)'
  },
  {
    id: 'q11',
    number: 11,
    label: 'Apakah alamat tempat tinggal saat ini sesuai dengan Kartu Keluarga?',
    type: 'radio',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    options: ['YA', 'TIDAK']
  },
  {
    id: 'q12',
    number: 12,
    label: 'Titik lokasi (geotagging) tempat tinggal saat ini',
    type: 'text',
    required: false,
    sectionId: 'identitas',
    subGroup: 'Wilayah & Alamat Tempat Tinggal',
    placeholder: 'Contoh: 2.964500, 99.800500'
  },

  // SECTION 2: KETERANGAN SOSIAL EKONOMI KELUARGA (13–40)
  {
    id: 'q13',
    number: 13,
    label: 'Apa jenis bangunan tempat tinggal yang Anda tempati?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    options: ['RUMAH TUNGGAL', 'APARTEMEN', 'RUMAH SUSUN', 'RUMAH DERET', 'LAINNYA']
  },
  {
    id: 'q14',
    number: 14,
    label: 'Selain keluarga anda, apakah ada keluarga lain yang tinggal di rumah/tempat tinggal ini?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    options: ['YA', 'TIDAK']
  },
  {
    id: 'q15',
    number: 15,
    label: 'Berapa orang yang tinggal dalam 1 rumah/tempat tinggal Anda?',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    placeholder: 'Jumlah orang'
  },
  {
    id: 'q16',
    number: 16,
    label: 'Apa status kepemilikan bangunan tempat tinggal yang Anda tempati?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    options: ['MILIK SENDIRI', 'KONTRAK/SEWA', 'BEBAS SEWA', 'DINAS', 'LAINNYA']
  },
  {
    id: 'q17',
    number: 17,
    label: 'Apa bukti kepemilikan tanah bangunan tempat tinggal yang Anda tempati?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    options: [
      'SHM',
      'SERTIFIKAT SELAIN SHM (SHGB, SHSRS)',
      'SURAT BUKTI LAINNYA (GIRIK, LETTER C, DLL)',
      'TIDAK PUNYA'
    ]
  },
  {
    id: 'q18',
    number: 18,
    label: 'Berapa perkiraan harga sewa bangunan tempat tinggal Anda selama sebulan?',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    placeholder: 'Contoh: Rp 500.000'
  },
  {
    id: 'q19',
    number: 19,
    label: 'Berapa luas lantai bangunan tempat tinggal Anda?',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Kondisi Bangunan & Kepemilikan',
    placeholder: 'Contoh: 36 m²'
  },
  {
    id: 'q20',
    number: 20,
    label: 'Jenis Lantai terluar',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: [
      'Marmer/granit',
      'Keramik',
      'Parket/vinil/permadani',
      'Ubin/tegel/teraso',
      'Kayu/papan',
      'Semen/bata merah',
      'Bambu',
      'Tanah'
    ],
    allowOther: true
  },
  {
    id: 'q21',
    number: 21,
    label: 'Bagaimana kondisi lantai terluas di tempat tinggal Anda?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: ['BAIK', 'RUSAK RINGAN', 'RUSAK SEDANG', 'RUSAK BERAT']
  },
  {
    id: 'q22',
    number: 22,
    label: 'Apa jenis dinding terluas di tempat tinggal Anda?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: [
      'TEMBOK',
      'PLESTERAN ANYAMAN BAMBU/KAWAT',
      'KAYU/PAPAN/GYPSUM/GRC/CALCIBOARD',
      'ANYAMAN BAMBU',
      'BATANG KAYU',
      'LAINNYA'
    ]
  },
  {
    id: 'q23',
    number: 23,
    label: 'Bagaimana kondisi dinding di tempat tinggal',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: ['BAIK', 'RUSAK RINGAN', 'RUSAK SEDANG', 'RUSAK BERAT']
  },
  {
    id: 'q24',
    number: 24,
    label: 'Apa jenis atap terluas di tempat tinggal',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: ['BETON', 'GENTENG', 'SENG', 'ASBES', 'KAYU/SIRAP', 'LAINNYA']
  },
  {
    id: 'q25',
    number: 25,
    label: 'Bagaimana kondisi atap di tempat tinggal',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Fisik Lantai, Dinding & Atap',
    options: ['BAIK', 'RUSAK RINGAN', 'RUSAK SEDANG', 'RUSAK BERAT']
  },
  {
    id: 'q26',
    number: 26,
    label: 'Di tempat tinggal Anda, apakah memiliki fasilitas tempat buang air besar (BAB) dan siapa saja yang menggunakan?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    options: [
      'ADA, DIGUNAKAN OLEH ANGGOTA KELUARGA DALAM SATU RUMAH',
      'ADA, DI MCK KOMUNAL',
      'ADA, DI MCK UMUM/SIAPAPUN MENGGUNAKAN',
      'ADA, ANGGOTA KELUARGA TIDAK MENGGUNAKAN',
      'LAINNYA'
    ]
  },
  {
    id: 'q27',
    number: 27,
    label: 'Apa jenis kloset yang digunakan di tempat tinggal',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    options: [
      'LEHER ANGSA',
      'PLENGSENGAN DENGAN TUTUP',
      'PLENGSENGAN TANPA TUTUP',
      'CEMPLUNG/CUBLUK'
    ]
  },
  {
    id: 'q28',
    number: 28,
    label: 'Apa tempat pembuangan akhir tinja di tempat tinggal Anda?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    options: [
      'TANGKI SEPTIK',
      'IPAL',
      'LUBANG TANAH',
      'KOLAM/SAWAH/SUNGAI/DANAU/LAUT',
      'PANTAI/TANAH LAPANG/KEBUN',
      'LAINNYA'
    ]
  },
  {
    id: 'q29',
    number: 29,
    label: 'Apa sumber air minum utama di tempat tinggal Anda?',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    options: [
      'AIR KEMASAN BERMERK',
      'AIR ISI ULANG',
      'LEDING',
      'SUMUR BOR/POMPA',
      'SUMUR TERLINDUNG',
      'LAINNYA'
    ]
  },
  {
    id: 'q30',
    number: 30,
    label: 'Apa sumber penerangan utama di tempat tinggal',
    type: 'radio',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    options: [
      'LISTRIK PLN DENGAN METERAN',
      'LISTRIK PLN TANPA METERAN',
      'LISTRIK NON - PLN',
      'BUKAN LISTRIK'
    ]
  },
  {
    id: 'q31',
    number: 31,
    label: 'Berapa jumlah meteran listrik yang terpasang di rumah Anda?',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Sanitasi, Air Minum & Penerangan',
    placeholder: 'Contoh: 1 unit'
  },
  {
    id: 'q32',
    number: 32,
    label: 'Berapa rata-rata pengeluaran listrik selama sebulan',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 100.000'
  },
  {
    id: 'q33',
    number: 33,
    label: 'Berapa rata-rata pengeluaran pulsa untuk seluruh anggota keluarga selama sebulan',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 50.000'
  },
  {
    id: 'q34',
    number: 34,
    label: 'Berapa rata-rata pengeluaran internet untuk seluruh anggota keluarga selama sebulan',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 100.000'
  },
  {
    id: 'q35',
    number: 35,
    label: 'Berapa rata-rata pengeluaran makanan keluarga selama seminggu',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 250.000'
  },
  {
    id: 'q36',
    number: 36,
    label: 'Berapa rata-rata pengeluaran bukan makanan rutin keluarga selama sebulan',
    type: 'text',
    required: true,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 300.000 (isi "0" jika tidak ada)'
  },
  {
    id: 'q37',
    number: 37,
    label: 'Berapa rata-rata pengeluaran bukan makanan rutin keluarga selama setahun',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 1.500.000'
  },
  {
    id: 'q38',
    number: 38,
    label: 'Total pendapatan seluruh anggota keluarga dari pekerjaan baik berupa uang maupun barang/jasa ( Gaji, tunjangan, uang makan, honor, lembur, dll)',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 1.200.000'
  },
  {
    id: 'q39',
    number: 39,
    label: 'Total pendapatan seluruh anggota keluarga dari usaha, baik offline maupun online ( Offline seperti warung, kosan, rentenir, dll. Online seperti affiliate, online shop, endorse, youtuber, dll)',
    type: 'text',
    required: false,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 500.000'
  },
  {
    id: 'q40',
    number: 40,
    label: 'Total pendapatan seluruh anggota keluarga dari penerimaan lain ( Misalnya transfer, pemberian, passive income, pensiunan, kupon SBN, Obligasi, dll)',
    type: 'text',
    required: true,
    sectionId: 'sosial-ekonomi',
    subGroup: 'Pengeluaran & Pendapatan Keluarga',
    placeholder: 'Contoh: Rp 0 jika tidak ada'
  },

  // SECTION 3: KEPEMILIKAN ASET BERGERAK KELUARGA (41–50)
  {
    id: 'q41',
    number: 41,
    label: 'Tabung Gas 3 KG (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 1 unit / Tidak ada'
  },
  {
    id: 'q42',
    number: 42,
    label: 'Tabung Gas 5,5 KG atau Lebih (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 0 / Tidak ada'
  },
  {
    id: 'q43',
    number: 43,
    label: 'Lemari Es/Kulkas (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 1 unit / Tidak ada'
  },
  {
    id: 'q44',
    number: 44,
    label: 'AC (Air Conditioner) (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 0 / Tidak ada'
  },
  {
    id: 'q45',
    number: 45,
    label: 'Emas/Perhiasan (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: Tidak ada / jumlah unit'
  },
  {
    id: 'q46',
    number: 46,
    label: 'Komputer/Laptop/Tablet (JIKA ADA TULISKAN BERAPA UNIT)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 0 / Tidak ada'
  },
  {
    id: 'q47',
    number: 47,
    label: 'Sepeda Motor (Jika Ya Tulikan Berapa Jumlahnya dan Nilaian Harganya)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: 1 unit, sekitar Rp 6.000.000'
  },
  {
    id: 'q48',
    number: 48,
    label: 'MOBIL (Jika Ya Tulikan Berapa Jumlahnya dan Nilaian Harganya)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: Tidak ada / jumlah & taksiran harga'
  },
  {
    id: 'q49',
    number: 49,
    label: 'Rumah/Bangunan (selain yang ditempati) (Jika Ya Tulikan Berapa Jumlahnya dan Nilaian Harganya)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: Tidak ada / jumlah & taksiran harga'
  },
  {
    id: 'q50',
    number: 50,
    label: 'Lahan Lainnya (Jika Ya Tulikan Berapa Jumlahnya dan Nilaian Harganya)',
    type: 'text',
    required: false,
    sectionId: 'aset',
    placeholder: 'Contoh: Tidak ada / jumlah & taksiran harga'
  },

  // SECTION 4: KETERANGAN ANGGOTA KELUARGA (51–62)
  {
    id: 'q51',
    number: 51,
    label: 'DIMANA KEBERADAAN',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Data Dasar Anggota',
    options: [
      'TINGGAL BERSAMA KELUARGA',
      'MENINGGAL',
      'PINDAH DAERAH LAIN DIINDONESIA',
      'SUDAH PISAH KARTU KELUARGA',
      'TIDAK DITEMUKAN ATAU TIDAK DIKENAL'
    ]
  },
  {
    id: 'q52',
    number: 52,
    label: 'JENIS KELAMIN',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Data Dasar Anggota',
    options: ['LAKI - LAKI', 'PEREMPUAN']
  },
  {
    id: 'q53',
    number: 53,
    label: 'TANGGAL LAHIR',
    type: 'text',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Data Dasar Anggota',
    helperText: 'Contoh: 7 Januari 2019',
    placeholder: 'Contoh: 7 Januari 2019'
  },
  {
    id: 'q54',
    number: 54,
    label: 'STATUS KELUARGA',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Data Dasar Anggota',
    options: [
      'KEPALA KELUARGA',
      'ISTRI/SUAMI',
      'ANAK',
      'MENANTU',
      'CUCU',
      'ORANG TUA',
      'MERTUA',
      'FAMILI',
      'LAINNYA'
    ]
  },
  {
    id: 'q55',
    number: 55,
    label: 'STATUS PERKAWINAN',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Data Dasar Anggota',
    options: ['BELUM KAWIN', 'KAWIN/NIKAH', 'CERAI HIDUP', 'CERAI MATI']
  },
  {
    id: 'q56',
    number: 56,
    label: 'STATUS PENDIDIKAN',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Pendidikan & Pekerjaan',
    options: ['TIDAK/BELUM PERNAH SEKOLAH', 'MASIH SEKOLAH', 'TIDAK BERSEKOLAH LAGI']
  },
  {
    id: 'q57',
    number: 57,
    label: 'APA IJAZAH/STTB TERTINGGI',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Pendidikan & Pekerjaan',
    options: [
      'TIDAK PUNYA IJAZAH SD',
      'SD/SEDERAJAT',
      'SMP/SEDERAJAT',
      'SMA/SEDERAJAT',
      'DIPLOMA (D1/D2/D3)',
      'SARJANA/SARJANA TERAPAN (D4/S1/PROFESI)',
      'PASCA SARJA (D4/S1/S2)'
    ]
  },
  {
    id: 'q58',
    number: 58,
    label: 'APA PROFESI PEKERJAAN UTAMA',
    type: 'searchable-radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Pendidikan & Pekerjaan',
    options: PROFESI_PEKERJAAN_OPTIONS,
    placeholder: 'Cari profesi pekerjaan (182 pilihan)...'
  },
  {
    id: 'q59',
    number: 59,
    label: 'APA STATUS KEDUDUKAN DALAM PEKERJAAN UTAMA',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Pendidikan & Pekerjaan',
    options: [
      'BERUSAHA SENDIRI',
      'BERUSAHA DIBANTU BURUH',
      'BURUH/KARYAWAN/PEGAWAI SWASTA',
      'ASN/TNI/POLRI/BUMN/BUMD/PEJABAT/NEGARA/KADES',
      'PEKERJA BEBAS',
      'PEKERJA KELUARGA/TIDAK DIBAYAR',
      'TIDAK BEKERJA'
    ]
  },
  {
    id: 'q60',
    number: 60,
    label: 'APAKAH MEMILIKI REKENING DIGITAL AKTIF ATAU DOMPET DIGITAL',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Keuangan, Disabilitas & Kesehatan',
    options: [
      'YA UNTUK USAHA',
      'YA UNTUK PRIBADI',
      'YA UNTUK USAHA DAN PRIBADI',
      'TIDAK ADA',
      'TIDAK TAHU'
    ]
  },
  {
    id: 'q61',
    number: 61,
    label: 'APAKAH PENYANDANG DISABILITAS',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Keuangan, Disabilitas & Kesehatan',
    options: [
      'PENYANDANG DISABILITAS FISIK',
      'PENYANDANG DISABILITAS MENTAL',
      'PENYANDANG DISABILITAS INTELEKTUAL',
      'PENYANDANG DISABILITAS NETRA',
      'PENYANDANG DISABILITAS SENSORIK RUNGU',
      'PENYANDANG DISABILITAS SENSORIK WICARA',
      'TIDAK DISABILITAS'
    ]
  },
  {
    id: 'q62',
    number: 62,
    label: 'APAKAH MEMILIKI KELUHAN KESEHATAN KRONIS/MENAHUN',
    type: 'radio',
    required: false,
    sectionId: 'anggota',
    subGroup: 'Keuangan, Disabilitas & Kesehatan',
    options: [
      'HIPERTENSI (TEKANAN DARAH TINGGI)',
      'REMATIK',
      'ASMA',
      'MASALAH JANTUNG',
      'DIABETES (KENCING MANIS)',
      'STROKE',
      'KANKER ATAU TUMOR GANAS',
      'GAGAL GINJAL',
      'HAEMOPHILIA',
      'HIV/AIDS',
      'KOLESTEROL',
      'SIROSIS HATI',
      'THALASEMIA',
      'LEUKIMIA',
      'ALZHEIMER',
      'LAINNYA'
    ]
  },

  // SECTION 5: LAMPIRAN DOKUMENTASI (63–67)
  {
    id: 'q63',
    number: 63,
    label: 'NAMA FASILITATOR',
    type: 'text',
    required: true,
    sectionId: 'dokumentasi',
    placeholder: 'Nama lengkap fasilitator lapangan'
  },
  {
    id: 'q64',
    number: 64,
    label: 'FOTO RUMAH TAMPAK DEPAN',
    type: 'file',
    required: true,
    sectionId: 'dokumentasi',
    photoSlot: 'fotoDepanRumah'
  },
  {
    id: 'q65',
    number: 65,
    label: 'FOTO RUANG TAMU',
    type: 'file',
    required: true,
    sectionId: 'dokumentasi',
    photoSlot: 'fotoRuangTamu'
  },
  {
    id: 'q66',
    number: 66,
    label: 'FOTO KAMAR MANDI',
    type: 'file',
    required: true,
    sectionId: 'dokumentasi',
    photoSlot: 'fotoKamarMandi'
  },
  {
    id: 'q67',
    number: 67,
    label: 'FOTO REKENING LISTRIK',
    type: 'file',
    required: true,
    sectionId: 'dokumentasi',
    photoSlot: 'fotoRekeningListrik'
  }
];
