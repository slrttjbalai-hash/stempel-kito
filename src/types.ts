export interface SLRTRecord {
  id: string;
  namaFasilitator: string;
  kelurahan: string;
  kecamatan: string;
  hariTanggal: string; // Tanggal pendaftaran/input oleh Admin
  namaKlien: string;
  pekerjaanKrt: string;
  namaKuasa: string;
  alamatKlien: string;
  noTelpon: string;
  dokumen: string;
  status: string; // sangat miskin, miskin, rentan
  bantuanDiterima: string;
  statusRumah: string;
  jenisPenerangan: string;
  mck: string;
  pendapatanPerbulan: string;
  jenisPengaduan: string;
  jenisLayanan: string;
  isHighPriority?: boolean; // Label prioritas tinggi otomatis
  isDeleted?: boolean | string; // Flag to check if record is deleted
  
  // Multi-user & flow states
  statusKunjungan?: 'Belum Dikunjungi' | 'Sudah Dikunjungi' | 'Perlu Verifikasi Ulang' | 'Dihapus' | 'DELETED';
  tanggalPemeriksaan?: string; // Tanggal verifikasi lapangan oleh fasilitator
  dokumentasiBukti?: string; // Data URL atau string referensi bukti gambar kontrol kependudukan
  catatanPemeriksa?: string; // Catatan tambahan hasil verifikasi lapangan
  diinputOleh?: 'Admin' | 'Warga'; // Pelapor asal data
  namaPendata?: string; // Nama petugas pendata lapangan
  fotoKkKtp?: string; // Foto KK / KTP
  fotoDepanRumah?: string; // Foto Depan Rumah
  fotoOps?: string; // Foto Operasional Lapangan / Kontrol
  
  // Field Application Database Compatibility Fields
  foto_hunian_url?: string;
  foto_ktp_url?: string;
  catatan_pendata?: string;

  // New fields for multi-select
  indikatorSosialEkonomi?: string[];
  kelayakanHuni?: string[];
  bantuanDiterimaList?: string[];

  // Geotagging GPS coordinates
  latitude?: number;
  longitude?: number;

  // NIK Klien (16 Digit)
  nik?: string;

  // Status History Log
  statusHistory?: {
    status: string;
    timestamp: string;
    note?: string;
    updatedBy?: string;
  }[];

  // DTSEN Physical Verification Form (multi-step wizard)
  statusKeberadaan?: StatusKeberadaanKeluarga | '';
  status_keberadaan?: string;
  verificationForm?: DTSENVerificationData;
  fotoRuangTamu?: string;
  fotoKamarMandi?: string;
  fotoRekeningListrik?: string;
}

export type StatusKeberadaanKeluarga =
  | 'DITEMUKAN'
  | 'PINDAH'
  | 'TIDAK DITEMUKAN'
  | 'MENOLAK DIDATA';

export interface StatusKeberadaanMeta {
  value: StatusKeberadaanKeluarga;
  label: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  cardActiveClass: string;
  iconBgClass: string;
  notePlaceholder: string;
  templates: string[];
}

export const STATUS_KEBERADAAN_OPTIONS: StatusKeberadaanMeta[] = [
  {
    value: 'DITEMUKAN',
    label: 'DITEMUKAN',
    description: 'Keluarga masih berada di alamat sesuai data yang diverifikasi.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
    cardActiveClass: 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20',
    iconBgClass: 'bg-emerald-100 text-emerald-700',
    notePlaceholder: 'Tuliskan ringkasan kondisi fisik rumah, kelayakan keluarga, serta temuan penting di lapangan...',
    templates: [
      'Kondisi rumah sesuai instrumen kualifikasi kemiskinan (lantai kayu, dinding papan lapuk).',
      'Klien lansia/rentan dan layak mendapat rujukan bantuan sosial.',
      'Validasi lokasi sesuai kunjungan langsung di rumah klien.'
    ]
  },
  {
    value: 'PINDAH',
    label: 'PINDAH',
    description: 'Keluarga sudah pindah dari alamat tersebut.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    cardActiveClass: 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20',
    iconBgClass: 'bg-amber-100 text-amber-700',
    notePlaceholder: 'Tuliskan informasi kepindahan keluarga (alamat baru bila diketahui, keterangan tetangga/RT, perkiraan waktu pindah)...',
    templates: [
      'Berdasarkan keterangan tetangga/RT, keluarga sudah pindah domisili dari alamat tersebut.',
      'Rumah sudah ditempati oleh penghuni baru; keluarga yang bersangkutan sudah pindah.',
      'Keluarga pindah ke luar kelurahan/kecamatan dan belum diketahui alamat barunya.'
    ]
  },
  {
    value: 'TIDAK DITEMUKAN',
    label: 'TIDAK DITEMUKAN',
    description: 'Keluarga tidak berhasil ditemukan pada saat kunjungan lapangan.',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    dotClass: 'bg-slate-500',
    cardActiveClass: 'border-slate-600 bg-slate-100/80 ring-2 ring-slate-500/20',
    iconBgClass: 'bg-slate-200 text-slate-700',
    notePlaceholder: 'Tuliskan kondisi dan hasil pencarian keluarga di alamat tersebut (rumah kosong/terkunci, keterangan warga/RT)...',
    templates: [
      'Alamat tidak ditemukan setelah dilakukan penelusuran bersama aparat lingkungan setempat.',
      'Rumah dalam keadaan kosong/terkunci saat kunjungan dan warga sekitar tidak mengetahui keberadaan keluarga.',
      'Nama yang tertera tidak dikenal oleh tetangga maupun kepala lingkungan di alamat tersebut.'
    ]
  },
  {
    value: 'MENOLAK DIDATA',
    label: 'MENOLAK DIDATA',
    description: 'Keluarga ditemukan tetapi menolak memberikan informasi atau dilakukan pendataan.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
    cardActiveClass: 'border-rose-600 bg-rose-50/70 ring-2 ring-rose-500/20',
    iconBgClass: 'bg-rose-100 text-rose-700',
    notePlaceholder: 'Tuliskan alasan atau kronologi penolakan keluarga untuk dilakukan pendataan...',
    templates: [
      'Keluarga ditemui di alamat namun menolak memberikan keterangan dan dokumentasi pendataan.',
      'Keluarga menyatakan tidak bersedia didata untuk program bantuan sosial saat kunjungan berlangsung.',
      'Petugas sudah menjelaskan tujuan verifikasi namun pihak keluarga tetap menolak didata.'
    ]
  }
];

export function getStatusKeberadaanMeta(status?: string | null): StatusKeberadaanMeta | null {
  if (!status) return null;
  const normalized = String(status).trim().toUpperCase();
  return STATUS_KEBERADAAN_OPTIONS.find(opt => opt.value === normalized) || null;
}

export interface DTSENFamilyMember {
  id: string;
  namaAnggota: string;
  answers: Record<string, string>; // keyed by 'q51'..'q62'
}

export interface DTSENVerificationData {
  visitId: string;
  formTitle: 'DTSEN DINAS SOSIAL';
  statusKeberadaan?: StatusKeberadaanKeluarga;
  verifierName: string;
  verifierRole?: string;
  verifiedAt: string;
  updatedAt: string;
  statusPengisian: 'Draf' | 'Selesai';
  answers: Record<string, string>; // keyed by question id ('q1'..'q63', 'q20_other')
  familyMembers?: DTSENFamilyMember[];
  fotoRuangTamu?: string;
  fotoKamarMandi?: string;
  fotoRekeningListrik?: string;
}

export const TANJUNGBALAI_LOCATIONS: { [kecamatan: string]: string[] } = {
  'Tanjungbalai Selatan': [
    'Indra Sakti',
    'Karya',
    'Perwira',
    'Pantai Burung',
    'Tanjungbalai Kota I',
    'Tanjungbalai Kota II'
  ],
  'Tanjungbalai Utara': [
    'Matahalasan',
    'Sejahtera',
    'Kuala Silo Bestari',
    'Tanjungbalai Kota III',
    'Tanjungbalai Kota IV'
  ],
  'Sei Tualang Raso': [
    'Keramat Kubah',
    'Muara Sentosa',
    'Pasar Baru',
    'Sei Raja',
    'Sumber Sari'
  ],
  'Teluk Nibung': [
    'Beting Kuala Kapias',
    'Kapias Pulau Buaya',
    'Pematang Pasir',
    'Perjuangan',
    'Sei Merbau'
  ],
  'Datuk Bandar': [
    'Gading',
    'Pahang',
    'Sijambi',
    'Sirantau',
    'Pantai Johor'
  ],
  'Datuk Bandar Timur': [
    'Bunga Tanjung',
    'Pulau Simardan',
    'Selat Tanjung Medan',
    'Semula Jadi',
    'Selat Lancang'
  ]
};

export const INITIAL_RECORDS: SLRTRecord[] = [
  {
    id: "SLRT-2026-0001",
    namaFasilitator: "Halimah",
    kelurahan: "Pahang",
    kecamatan: "Datuk Bandar",
    hariTanggal: "12 Juni 2026",
    namaKlien: "Ahmad Suhendra",
    nik: "1274011203740001",
    pekerjaanKrt: "Buruh Harian Lepas",
    namaKuasa: "Sumarni (Istri)",
    alamatKlien: "Jl. Jenderal Sudirman Gg. Setia No. 12, Kel. Pahang",
    noTelpon: "085277443321",
    dokumen: "Lengkap (KTP, KK, SKTM)",
    status: "Sangat Miskin",
    bantuanDiterima: "Belum Pernah Menerima Bantuan",
    statusRumah: "Sewa Bulanan",
    jenisPenerangan: "PLN Bersubsidi 450W",
    mck: "Menumpang Tetangga",
    pendapatanPerbulan: "850.000",
    jenisPengaduan: "Permohonan Jaminan Kesehatan Daerah (Jamkesda) / KIS PBI karena sakit paru kronis.",
    jenisLayanan: "Program Jaminan Kesehatan (PBI BPJS)",
    isHighPriority: true,
    statusKunjungan: "Belum Dikunjungi",
    diinputOleh: "Admin",
    bantuanDiterimaList: [],
    indikatorSosialEkonomi: ["Pendapatan di bawah UMR / tidak menentu", "Kepala Keluarga janda / lansia / disabilitas", "Tidak memiliki jaminan kesehatan mandiri"],
    kelayakanHuni: ["Dinding berbahan papan lapuk / seng / bambu", "Atap rumah bocor parah / seng keropos", "MCK menumpang / umum / tidak layak"],
    latitude: 2.9565,
    longitude: 99.7895,
    statusHistory: [
      {
        status: "Belum Dikunjungi",
        timestamp: "12 Juni 2026 14:30",
        note: "Data pendaftaran baru berhasil divalidasi oleh Admin Dinsos.",
        updatedBy: "Admin Dinsos"
      }
    ]
  },
  {
    id: "SLRT-2026-0002",
    namaFasilitator: "Budi Santoso",
    kelurahan: "Karya",
    kecamatan: "Tanjungbalai Selatan",
    hariTanggal: "13 Juni 2026",
    namaKlien: "Mariani",
    nik: "1274024505670002",
    pekerjaanKrt: "Penjual Pisang Goreng Keliling",
    namaKuasa: "Mariani (Diri Sendiri)",
    alamatKlien: "Jl. Veteran Lingkungan III, Kel. Karya",
    noTelpon: "081366554433",
    dokumen: "Ada (KTP, KK)",
    status: "Miskin",
    bantuanDiterima: "Hanya KIS PBI",
    statusRumah: "Menumpang Keluarga",
    jenisPenerangan: "PLN Bersubsidi 450W",
    mck: "Sendiri Kurang Layak",
    pendapatanPerbulan: "1.200.000",
    jenisPengaduan: "Permohonan Program Keluarga Harapan (PKH) untuk menyokong biaya sekolah 3 anak yatim.",
    jenisLayanan: "Program Keluarga Harapan (PKH)",
    isHighPriority: false,
    statusKunjungan: "Belum Dikunjungi",
    diinputOleh: "Admin",
    bantuanDiterimaList: ["KIS PBI APBD Kota / BPJS PBI"],
    indikatorSosialEkonomi: ["Pendapatan di bawah UMR / tidak menentu", "Tanggungan anak sekolah aktif > 2 orang", "Tidak memiliki tabungan / aset berharga"],
    kelayakanHuni: ["Atap rumah bocor parah / seng keropos", "Lantai bermaterial tanah atau semen retak kasar"],
    latitude: 2.9612,
    longitude: 99.8015,
    statusHistory: [
      {
        status: "Belum Dikunjungi",
        timestamp: "13 Juni 2026 09:12",
        note: "Laporan rujukan masuk antrean pendaftaran faskes.",
        updatedBy: "Admin Dinsos"
      }
    ]
  },
  {
    id: "SLRT-2026-0003",
    namaFasilitator: "Siti Rahma",
    kelurahan: "Pasar Baru",
    kecamatan: "Sei Tualang Raso",
    hariTanggal: "14 Juni 2026",
    namaKlien: "Zulkifli Sitorus",
    nik: "1274032104620003",
    pekerjaanKrt: "Nelayan Tradisional",
    namaKuasa: "Zulkifli (Diri Sendiri)",
    alamatKlien: "Jl. Pelabuhan Ujung No. 89, Kel. Pasar Baru",
    noTelpon: "082165438890",
    dokumen: "Lengkap (KTP, KK, SKTM, Kartu Nelayan)",
    status: "Miskin",
    bantuanDiterima: "Belum Pernah Menerima Bantuan",
    statusRumah: "Milik Sendiri",
    jenisPenerangan: "PLN Bersubsidi 450W",
    mck: "Sendiri Layak",
    pendapatanPerbulan: "1.100.000",
    jenisPengaduan: "Permohonan bantuan modal usaha kecil perikanan/alat jaring nelayan serta bantuan sembako rutin (BPNT).",
    jenisLayanan: "Sembako / BPNT (Bantuan Pangan Non Tunai)",
    isHighPriority: false,
    statusKunjungan: "Belum Dikunjungi",
    diinputOleh: "Warga",
    bantuanDiterimaList: [],
    indikatorSosialEkonomi: ["Pendapatan di bawah UMR / tidak menentu", "Pengeluaran didominasi untuk pangan pokok"],
    kelayakanHuni: ["Dinding berbahan papan lapuk / seng / bambu"],
    latitude: 2.9815,
    longitude: 99.8015,
    statusHistory: [
      {
        status: "Belum Dikunjungi",
        timestamp: "14 Juni 2026 11:20",
        note: "Aduan mandiri diajukan oleh masyarakat via portal lapor.",
        updatedBy: "Warga Mandiri"
      }
    ]
  },
  {
    id: "SLRT-2026-0004",
    namaFasilitator: "Halimah",
    kelurahan: "Sirantau",
    kecamatan: "Datuk Bandar",
    hariTanggal: "10 Juni 2026",
    namaKlien: "Nursiah",
    nik: "1274015609550004",
    pekerjaanKrt: "Tidak Bekerja (Lansia Mandiri)",
    namaKuasa: "Hasan (Anak Kandung)",
    alamatKlien: "Jl. DI Panjaitan Gg. Mulia No. 4, Kel. Sirantau",
    noTelpon: "087755331122",
    dokumen: "Lengkap (KTP, KK, SKTM)",
    status: "Sangat Miskin",
    bantuanDiterima: "Pernah BLT Lansia (Tahun Lalu)",
    statusRumah: "Menumpang Keluarga",
    jenisPenerangan: "PLN Bersubsidi 450W",
    mck: "Menumpang Tetangga",
    pendapatanPerbulan: "400.000",
    jenisPengaduan: "Permohonan jaminan kesehatan kesehatan gratis untuk lansia stroke dan bantuan pangan sembako.",
    jenisLayanan: "Sembako / BPNT (Bantuan Pangan Non Tunai)",
    isHighPriority: true,
    statusKunjungan: "Sudah Dikunjungi",
    tanggalPemeriksaan: "14 Juni 2026",
    catatanPemeriksa: "Klien nursiah saat dikunjungi dalam keadaan berbaring sakit stroke menahun. Sangat layak diprioritaskan mendapat PKH Lansia dan KIS PBI APBD Kota.",
    diinputOleh: "Admin",
    namaPendata: "Halimah",
    bantuanDiterimaList: ["BLT (Bantuan Direct Tunai)"],
    indikatorSosialEkonomi: ["Pendapatan di bawah UMR / tidak menentu", "Kepala Keluarga janda / lansia / disabilitas", "Tidak memiliki jaminan kesehatan mandiri"],
    kelayakanHuni: ["Status tinggal menyewa / sewa bulanan / menumpang keluarga", "MCK menumpang / umum / tidak layak"],
    latitude: 2.9495,
    longitude: 99.7925,
    statusHistory: [
      {
        status: "Belum Dikunjungi",
        timestamp: "10 Juni 2026 10:00",
        note: "Data aduan masuk divalidasi.",
        updatedBy: "Admin Dinsos"
      },
      {
        status: "Sudah Dikunjungi",
        timestamp: "14 Juni 2026 15:45",
        note: "Selesai ditinjau lansung di lapangan oleh fasilitator Halimah.",
        updatedBy: "Fasilitator Halimah"
      }
    ]
  }
];

export interface FacilitatorUser {
  id: string;
  name: string;
  nik: string;
  regionKecamatan: string;
  regionKelurahan: string;
  phone: string;
  email: string;
  password?: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export const INITIAL_FACILITATORS: FacilitatorUser[] = [
  {
    id: "FAS-001",
    name: "Halimah",
    nik: "1274012204910002",
    regionKecamatan: "Datuk Bandar",
    regionKelurahan: "Pahang",
    phone: "081234567890",
    email: "halimah@example.com",
    password: "facilitator123",
    status: "APPROVED",
    createdAt: "2026-06-01T08:00:00Z"
  },
  {
    id: "FAS-002",
    name: "Budi Santoso",
    nik: "1274021508880003",
    regionKecamatan: "Tanjungbalai Selatan",
    regionKelurahan: "Karya",
    phone: "081298765432",
    email: "budi@example.com",
    password: "facilitator123",
    status: "APPROVED",
    createdAt: "2026-06-01T08:30:00Z"
  },
  {
    id: "FAS-003",
    name: "Siti Rahma",
    nik: "1274031110930004",
    regionKecamatan: "Sei Tualang Raso",
    regionKelurahan: "Pasar Baru",
    phone: "081345678120",
    email: "siti@example.com",
    password: "facilitator123",
    status: "APPROVED",
    createdAt: "2026-06-02T09:00:00Z"
  }
];

export const getSafeBase64Url = (srcUrl: string | undefined): string => {
  if (!srcUrl) return '';
  const trimmed = srcUrl.trim();
  if (!trimmed) return '';

  // Detect and resolve Google Drive shared URLs into direct embed image sources
  if (trimmed.includes('drive.google.com')) {
    const matchD = trimmed.match(/\/d\/([a-zA-Z0-9_-]{25,})/);
    if (matchD && matchD[1]) {
      return `https://drive.google.com/thumbnail?id=${matchD[1]}&sz=w1200`;
    }
    const matchId = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{25,})/);
    if (matchId && matchId[1]) {
      return `https://drive.google.com/thumbnail?id=${matchId[1]}&sz=w1200`;
    }
  }

  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('.')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('iVBORw0KGgo')) {
    return `data:image/png;base64,${trimmed}`;
  }
  if (trimmed.startsWith('/9j/')) {
    return `data:image/jpeg;base64,${trimmed}`;
  }
  if (trimmed.length > 50 && /^[A-Za-z0-9+/=]+$/.test(trimmed.slice(0, 50))) {
    return `data:image/jpeg;base64,${trimmed}`;
  }
  return trimmed;
};

export const KRITERIA_SOSIAL_EKONOMI = [
  "Pendapatan di bawah UMR / tidak menentu",
  "Pengeluaran didominasi untuk pangan pokok",
  "Pekerjaan Kepala Keluarga serabutan / non-formal",
  "Kepala Keluarga janda / lansia / disabilitas",
  "Tanggungan anak sekolah aktif > 2 orang",
  "Tidak memiliki tabungan / aset berharga",
  "Pernah menahan lapar karena kendala ekonomi Berkelanjutan",
  "Tidak memiliki jaminan kesehatan mandiri"
];

export const KRITERIA_KELAYAKAN_HUNI = [
  "Kepadatan hunian tinggi (< 8m² per orang)",
  "Dinding berbahan papan lapuk / seng / bambu",
  "Atap rumah bocor parah / seng keropos",
  "Lantai bermaterial tanah atau semen retak kasar",
  "Akses air bersih bersumber dari air hujan / sumur keruh",
  "MCK menumpang / umum / tidak layak",
  "Penerangan meminjam tetangga / PLN subsidi numpang",
  "Status tinggal menyewa / sewa bulanan / menumpang keluarga"
];

export const KRITERIA_BANTUAN_SOSIAL = [
  "PKH (Program Keluarga Harapan)",
  "BPNT / Sembako",
  "KIS PBI APBD Kota / BPJS PBI",
  "KIP / Beasiswa PIP",
  "BLT (Bantuan Langsung Tunai / Dana Desa)"
];

export const KELURAHAN_COORDS: Record<string, { lat: number; lng: number }> = {
  // Tanjungbalai Selatan
  'Indra Sakti': { lat: 2.9642, lng: 99.8001 },
  'Karya': { lat: 2.9612, lng: 99.8015 },
  'Perwira': { lat: 2.9658, lng: 99.8032 },
  'Pantai Burung': { lat: 2.9585, lng: 99.8012 },
  'Tanjungbalai Kota I': { lat: 2.9631, lng: 99.7995 },
  'Tanjungbalai Kota II': { lat: 2.9655, lng: 99.7978 },

  // Tanjungbalai Utara
  'Matahalasan': { lat: 2.9735, lng: 99.8055 },
  'Sejahtera': { lat: 2.9721, lng: 99.8082 },
  'Kuala Silo Bestari': { lat: 2.9785, lng: 99.8095 },
  'Kuala Silau Bestari': { lat: 2.9785, lng: 99.8095 },
  'Tanjungbalai Kota III': { lat: 2.9695, lng: 99.8012 },
  'Tanjungbalai Kota IV': { lat: 2.9712, lng: 99.7995 },

  // Sei Tualang Raso
  'Keramat Kubah': { lat: 2.9855, lng: 99.8032 },
  'Muara Sentosa': { lat: 2.9922, lng: 99.7995 },
  'Pasar Baru': { lat: 2.9815, lng: 99.8015 },
  'Sei Raja': { lat: 2.9882, lng: 99.8075 },
  'Sumber Sari': { lat: 2.9792, lng: 99.8035 },

  // Teluk Nibung
  'Beting Kuala Kapias': { lat: 2.9895, lng: 99.8255 },
  'Kapias Pulau Buaya': { lat: 2.9995, lng: 99.8212 },
  'Pematang Pasir': { lat: 2.9799, lng: 99.8285 },
  'Perjuangan': { lat: 2.9862, lng: 99.8212 },
  'Sei Merbau': { lat: 2.9912, lng: 99.8155 },

  // Datuk Bandar
  'Gading': { lat: 2.9465, lng: 99.7825 },
  'Pahang': { lat: 2.9565, lng: 99.7895 },
  'Sijambi': { lat: 2.9412, lng: 99.7752 },
  'Sirantau': { lat: 2.9495, lng: 99.7925 },
  'Pantai Johor': { lat: 2.9515, lng: 99.7992 },

  // Datuk Bandar Timur
  'Bunga Tanjung': { lat: 2.9585, lng: 99.8145 },
  'Pulau Simardan': { lat: 2.9642, lng: 99.8185 },
  'Selat Tanjung Medan': { lat: 2.9492, lng: 99.8315 },
  'Semula Jadi': { lat: 2.9535, lng: 99.8215 },
  'Selat Lancang': { lat: 2.9415, lng: 99.8122 }
};


