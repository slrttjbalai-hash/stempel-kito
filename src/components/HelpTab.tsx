import React, { useState } from 'react';
import { HelpCircle, Info, BookOpen, Database, Code, FileSpreadsheet, Copy, Check, Terminal, ExternalLink } from 'lucide-react';

export default function HelpTab() {
  const [activeSubTab, setActiveSubTab] = useState<'parameters' | 'appscript'>('parameters');
  const [copied, setCopied] = useState(false);

  const appScriptCode = `/**
 * STEMPEL KITO Kota Tanjungbalai - Google Sheets Integration Script (OPTIMIZED DUAL-SHEET VERSION)
 * 
 * Panduan Pengoperasian:
 * 1. Di Google Sheets, buka menu "Ekstensi" (Extensions) -> klik "Apps Script".
 * 2. Hapus seluruh kode bawaan yang ada di editor gs tersebut.
 * 3. Tempelkan seluruh kode di bawah ini ke editor.
 * 4. Klik ikon Simpan (disket) lalu jalankan fungsi 'setupSheet' pertama kali untuk inisiasi otomatis.
 * 5. Untuk mengaktifkan Webhook Integrasi: Klik "Terapkan" (Deploy) -> "Penerapan Baru" (New deployment).
 *    - Pilih Jenis: Aplikasi Web (Web app)
 *    - Jalankan Sebagai (Execute as): Saya (Me / Email Anda)
 *    - Siapa yang memiliki akses (Who has access): Siapa saja (Anyone)
 *    - Klik Deploy, setujui izin akses akun Anda, dan salin URL Webapp yang diberikan!
 */

const SHEET_RECORDS = "Laporan SLRT KITO";
const SHEET_ARCHIVE = "Arsip Kunjungan";
const SHEET_FACILITATORS = "Daftar Fasilitator";

// Initial facilitators to pre-fill if the sheet is empty
const INITIAL_FACILITATORS = [
  {
    id: "fac-1",
    name: "Ahmad Fauzi",
    nik: "1274011202890001",
    regionKecamatan: "Datuk Bandar",
    regionKelurahan: "Pahang",
    phone: "081234567891",
    email: "ahmad@slrt.id",
    password: "fauzi123",
    status: "APPROVED",
    perangkat: "Sistem Utama",
    createdAt: "Senin, 01 Juni 2026"
  },
  {
    id: "fac-2",
    name: "Siti Rahma",
    nik: "1274011505920003",
    regionKecamatan: "Teluk Nibung",
    regionKelurahan: "Sei Merbau",
    phone: "081234567892",
    email: "siti@slrt.id",
    password: "rahma123",
    status: "APPROVED",
    perangkat: "Sistem Utama",
    createdAt: "Selasa, 02 Juni 2026"
  },
  {
    id: "fac-3",
    name: "Budi Hartono",
    nik: "1274012408900002",
    regionKecamatan: "Sei Tualang Raso",
    regionKelurahan: "Pasar Baru",
    phone: "081234567893",
    email: "budi@slrt.id",
    password: "hartono123",
    status: "APPROVED",
    perangkat: "Sistem Utama",
    createdAt: "Kamis, 04 Juni 2026"
  }
];

// Inisialisasi & Format Google Sheet otomatis untuk Laporan & Fasilitator
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  
  let hasData = false;
  let sheetRec = ss.getSheetByName(SHEET_RECORDS);
  let sheetArch = ss.getSheetByName(SHEET_ARCHIVE);
  let sheetFac = ss.getSheetByName(SHEET_FACILITATORS);
  
  if ((sheetRec && sheetRec.getLastRow() > 1) || 
      (sheetArch && sheetArch.getLastRow() > 1) || 
      (sheetFac && sheetFac.getLastRow() > 1)) {
    hasData = true;
  }
  
  let clearData = false;
  if (hasData) {
    const response = ui.alert(
      "⚠️ Konfirmasi Format Tabel",
      "Sistem mendeteksi ada data aktif di Google Sheets Anda.\\n\\n" +
      "- Pilih 'YES' (YA) untuk melakukan FORMAT ULANG BERSIH (HAPUS semua data laporan & petugas).\\n" +
      "- Pilih 'NO' (TIDAK) untuk MERAPIKAN TAMPILAN, warna, & struktur kolom TANPA menghapus data Anda.",
      ui.ButtonSet.YES_NO
    );
    if (response === ui.Button.YES) {
      clearData = true;
    }
  } else {
    clearData = true; // No data exists, so safe to initialize fully
  }

  const headersRec = [
    "ID Record",
    "Kecamatan",
    "Kelurahan",
    "Hari/Tanggal Input",
    "Nama Klien",
    "Pekerjaan Kepala RT",
    "Nama Kuasa (Wakil)",
    "Alamat Lengkap",
    "No HP / WhatsApp",
    "Kebutuhan Berkas",
    "Skenario Kerentanan",
    "Bantuan Sosial Aktif",
    "Status Kepemilikan Rumah",
    "Sumber Penerangan Utama",
    "Kondisi Fasilitas Sanitasi MCK",
    "Penghasilan Bulanan",
    "Deskripsi Pengaduan",
    "Jenis Usulan Layanan",
    "Status Verifikasi Kunjungan",
    "Tanggal Verifikasi",
    "Catatan Petugas Lapangan",
    "Petugas Penginput",
    "Petugas Pendata (Verifier)",
    "Foto KK/KTP (URL/Base64)",
    "Foto Depan Rumah (URL/Base64)",
    "Foto Kontrol Kunjungan (URL/Base64)",
    "Foto Ruang Tamu (URL/Base64)",
    "Foto Kamar Mandi (URL/Base64)",
    "Foto Rekening Listrik (URL/Base64)",
    "Status Keberadaan Keluarga"
  ];

  // 1. Setup Laporan Sheet (Aktif / Belum Dikunjungi)
  if (!sheetRec) {
    sheetRec = ss.insertSheet(SHEET_RECORDS);
  }
  if (clearData) {
    sheetRec.clear();
    sheetRec.getRange(1, 1, 1, headersRec.length).setValues([headersRec]);
  } else {
    sheetRec.getRange(1, 1, 1, headersRec.length).setValues([headersRec]);
  }
  
  const headerRecRange = sheetRec.getRange(1, 1, 1, headersRec.length);
  headerRecRange.setBackground("#0f766e") // Teal-700
                .setFontColor("#ffffff")
                .setFontWeight("bold")
                .setFontFamily("Inter")
                .setFontSize(10)
                .setHorizontalAlignment("center")
                .setVerticalAlignment("middle");
  sheetRec.setRowHeight(1, 30);
  sheetRec.setFrozenRows(1);
  sheetRec.getRange(1, 1, 1000, headersRec.length).setFontFamily("Inter").setFontSize(9);
  
  for (let i = 1; i <= headersRec.length; i++) {
    sheetRec.autoResizeColumn(i);
    const width = sheetRec.getColumnWidth(i);
    if (width < 130) {
      sheetRec.setColumnWidth(i, 130);
    }
  }

  // 1b. Setup Archive Sheet (Sudah Dikunjungi)
  if (!sheetArch) {
    sheetArch = ss.insertSheet(SHEET_ARCHIVE);
  }
  if (clearData) {
    sheetArch.clear();
    sheetArch.getRange(1, 1, 1, headersRec.length).setValues([headersRec]);
  } else {
    sheetArch.getRange(1, 1, 1, headersRec.length).setValues([headersRec]);
  }
  const headerArchRange = sheetArch.getRange(1, 1, 1, headersRec.length);
  headerArchRange.setBackground("#0284c7") // Sky-600 (Biru untuk Arsip Laporan Selesai)
                .setFontColor("#ffffff")
                .setFontWeight("bold")
                .setFontFamily("Inter")
                .setFontSize(10)
                .setHorizontalAlignment("center")
                .setVerticalAlignment("middle");
  sheetArch.setRowHeight(1, 30);
  sheetArch.setFrozenRows(1);
  sheetArch.getRange(1, 1, 1000, headersRec.length).setFontFamily("Inter").setFontSize(9);

  for (let i = 1; i <= headersRec.length; i++) {
    sheetArch.autoResizeColumn(i);
    const width = sheetArch.getColumnWidth(i);
    if (width < 130) {
      sheetArch.setColumnWidth(i, 130);
    }
  }

  // 2. Setup Facilitators Sheet
  setupFacilitatorSheet(clearData);

  if (clearData) {
    SpreadsheetApp.getUi().alert("✅ Sukses memformat bersih seluruh tabel Laporan, Arsip Kunjungan & Daftar Petugas!");
  } else {
    SpreadsheetApp.getUi().alert("✅ Sukses merapikan tampilan & struktur tabel! Data lama Anda tetap AMAN dan terjaga.");
  }
}

function setupFacilitatorSheet(clearData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetFac = ss.getSheetByName(SHEET_FACILITATORS);
  if (!sheetFac) {
    sheetFac = ss.insertSheet(SHEET_FACILITATORS);
  }
  
  const headersFac = [
    "ID Fasilitator",
    "Nama Lengkap",
    "NIK",
    "Kecamatan Tugas",
    "Kelurahan Tugas",
    "No HP",
    "Email",
    "Password",
    "Status Akun",
    "Perangkat Terakhir",
    "Tanggal Pendaftaran"
  ];

  if (clearData) {
    sheetFac.clear();
    sheetFac.getRange(1, 1, 1, headersFac.length).setValues([headersFac]);
    
    // Pre-fill default facilitators if completely empty/cleared
    for (let i = 0; i < INITIAL_FACILITATORS.length; i++) {
      const f = INITIAL_FACILITATORS[i];
      sheetFac.appendRow([
        f.id,
        f.name,
        "'" + f.nik,
        f.regionKecamatan,
        f.regionKelurahan,
        "'" + f.phone,
        f.email,
        f.password,
        f.status,
        f.perangkat,
        f.createdAt
      ]);
    }
  } else {
    sheetFac.getRange(1, 1, 1, headersFac.length).setValues([headersFac]);
  }
  
  const headerFacRange = sheetFac.getRange(1, 1, 1, headersFac.length);
  headerFacRange.setBackground("#1e3a8a") // Navy/Blue-900
                .setFontColor("#ffffff")
                .setFontWeight("bold")
                .setFontFamily("Inter")
                .setFontSize(10)
                .setHorizontalAlignment("center")
                .setVerticalAlignment("middle");
                 
  sheetFac.setRowHeight(1, 30);
  sheetFac.setFrozenRows(1);
  sheetFac.getRange(1, 1, 1000, headersFac.length).setFontFamily("Inter").setFontSize(9);

  for (let i = 1; i <= headersFac.length; i++) {
    sheetFac.autoResizeColumn(i);
    const width = sheetFac.getColumnWidth(i);
    if (width < 120) {
      sheetFac.setColumnWidth(i, 120);
    }
  }
}

// Membuat Menu Pintasan Kustom di Google Sheets
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("🟢 Menu STEMPEL KITO")
    .addItem("Inisialisasi & Format Ulang Tabel", "setupSheet")
    .addSeparator()
    .addItem("🧹 Pindahkan Data Sudah Dikunjungi ke Arsip", "moveVisitedToArchive")
    .addItem("Saring & Ekspor Laporan Terpadu", "filterAndExportIntegrated")
    .addItem("Rapikan Baris & Format Status", "autofitAndStyleRows")
    .addToUi();
}

// Fungsi Memindahkan data 'Sudah Dikunjungi' ke sheet Arsip secara massal
function moveVisitedToArchive() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetRec = ss.getSheetByName(SHEET_RECORDS);
  let sheetArch = ss.getSheetByName(SHEET_ARCHIVE);
  
  if (!sheetRec) {
    SpreadsheetApp.getUi().alert("❌ Sheet Laporan SLRT KITO tidak ditemukan.");
    return;
  }
  if (!sheetArch) {
    sheetArch = ss.insertSheet(SHEET_ARCHIVE);
    // Setup Headers
    const headersRec = [
      "ID Record", "Kecamatan", "Kelurahan", "Hari/Tanggal Input", "Nama Klien",
      "Pekerjaan Kepala RT", "Nama Kuasa (Wakil)", "Alamat Lengkap", "No HP / WhatsApp",
      "Kebutuhan Berkas", "Skenario Kerentanan", "Bantuan Sosial Aktif", "Status Kepemilikan Rumah",
      "Sumber Penerangan Utama", "Kondisi Fasilitas Sanitasi MCK", "Penghasilan Bulanan",
      "Deskripsi Pengaduan", "Jenis Usulan Layanan", "Status Verifikasi Kunjungan",
      "Tanggal Verifikasi", "Catatan Petugas Lapangan", "Petugas Penginput", "Petugas Pendata (Verifier)",
      "Foto KK/KTP (URL/Base64)", "Foto Depan Rumah (URL/Base64)", "Foto Kontrol Kunjungan (URL/Base64)",
      "Foto Ruang Tamu (URL/Base64)", "Foto Kamar Mandi (URL/Base64)", "Foto Rekening Listrik (URL/Base64)",
      "Status Keberadaan Keluarga"
    ];
    sheetArch.getRange(1, 1, 1, headersRec.length).setValues([headersRec]);
    sheetArch.getRange(1, 1, 1, headersRec.length).setBackground("#0284c7").setFontColor("#ffffff").setFontWeight("bold");
    sheetArch.setFrozenRows(1);
  }
  
  const lastRow = sheetRec.getLastRow();
  if (lastRow <= 1) {
    SpreadsheetApp.getUi().alert("ℹ️ Tidak ada data untuk dipindahkan di sheet utama.");
    return;
  }
  
  ensurePhotoHeaders(sheetRec);
  ensurePhotoHeaders(sheetArch);
  const archCols = Math.min(30, Math.max(26, sheetRec.getLastColumn()));
  const values = sheetRec.getRange(2, 1, lastRow - 1, archCols).getValues();
  let movedCount = 0;
  
  // Memproses dari baris paling bawah agar tidak merusak urutan index saat baris dihapus
  for (let i = values.length - 1; i >= 0; i--) {
    const row = values[i];
    const statusKunjungan = String(row[18]).trim();
    
    if (statusKunjungan === "Sudah Dikunjungi" || statusKunjungan === "Terverifikasi") {
      const targetId = row[0];
      let archFoundRow = -1;
      const lastRowArch = sheetArch.getLastRow();
      
      if (lastRowArch > 1) {
        const archIds = sheetArch.getRange(2, 1, lastRowArch - 1, 1).getValues();
        for (let j = 0; j < archIds.length; j++) {
          if (String(archIds[j][0]).trim() === String(targetId).trim()) {
            archFoundRow = j + 2;
            break;
          }
        }
      }
      
      // Simpan/perbarui ke sheet arsip
      if (archFoundRow !== -1) {
        sheetArch.getRange(archFoundRow, 1, 1, row.length).setValues([row]);
      } else {
        sheetArch.appendRow(row);
      }
      
      // Hapus dari sheet utama (aktif)
      sheetRec.deleteRow(i + 2);
      movedCount++;
    }
  }
  
  autofitAndStyleRows();
  
  SpreadsheetApp.getUi().alert("✅ Sukses! Berhasil mengarsipkan " + movedCount + " data 'Sudah Dikunjungi' ke sheet '" + SHEET_ARCHIVE + "'. Kini pengiriman data Anda akan kembali kencang dan responsif!");
}

// Fungsi Saring & Ekspor Terpadu (Fasilitator AND/OR Pendata)
function filterAndExportIntegrated() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_RECORDS);
  if (!sheet) {
    SpreadsheetApp.getUi().alert("❌ Error: Tabel Laporan SLRT KITO tidak ditemukan. Silakan lakukan inisialisasi terlebih dahulu!");
    return;
  }
  
  const ui = SpreadsheetApp.getUi();
  
  const responseFas = ui.prompt(
    "1/2: Saringan Fasilitator Lapangan",
    "Masukkan nama Fasilitator Lapangan (Penginput) yang ingin disaring.\\nKetik 'Semua' untuk mengabaikan saringan ini:",
    ui.ButtonSet.OK_CANCEL
  );
  
  if (responseFas.getSelectedButton() !== ui.Button.OK) return;
  let targetFas = responseFas.getResponseText().trim();
  if (!targetFas) targetFas = "Semua";
  
  const responsePen = ui.prompt(
    "2/2: Saringan Petugas Pendata (Verifier)",
    "Masukkan nama Petugas Pendata (Verifier) yang ingin disaring.\\nKetik 'Semua' untuk mengabaikan saringan ini:",
    ui.ButtonSet.OK_CANCEL
  );
  
  if (responsePen.getSelectedButton() !== ui.Button.OK) return;
  let targetPen = responsePen.getResponseText().trim();
  if (!targetPen) targetPen = "Semua";
  
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    ui.alert("⚠️ Tidak ada data untuk disaring.");
    return;
  }
  
  const dataRange = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn());
  const values = dataRange.getValues();
  const filteredValues = [];
  
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const fasVal = String(row[21]).trim();
    const penVal = String(row[22]).trim();
    
    let matchFas = true;
    if (targetFas.toLowerCase() !== "semua" && targetFas !== "") {
      matchFas = (fasVal.toLowerCase() === targetFas.toLowerCase());
    }
    
    let matchPen = true;
    if (targetPen.toLowerCase() !== "semua" && targetPen !== "") {
      matchPen = (penVal.toLowerCase() === targetPen.toLowerCase());
    }
    
    if (matchFas && matchPen) {
      filteredValues.push(row);
    }
  }
  
  if (filteredValues.length === 0) {
    ui.alert("⚠️ Data tidak ditemukan untuk kombinasi petugas tersebut:\\nFasilitator: " + targetFas + "\\nPendata: " + targetPen);
    return;
  }
  
  const timestamp = Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd_HHmmss");
  const newSheetName = "Laporan_Terpadu_" + timestamp;
  const newSheet = ss.insertSheet(newSheetName);
  
  const headers = [
    "ID Record", "Kecamatan", "Kelurahan", "Hari/Tanggal Input", "Nama Klien",
    "Pekerjaan Kepala RT", "Nama Kuasa (Wakil)", "Alamat Lengkap", "No HP / WhatsApp",
    "Kebutuhan Berkas", "Skenario Kerentanan", "Bantuan Sosial Aktif", "Status Kepemilikan Rumah",
    "Sumber Penerangan Utama", "Kondisi Fasilitas Sanitasi MCK", "Penghasilan Bulanan",
    "Deskripsi Pengaduan", "Jenis Usulan Layanan", "Status Verifikasi Kunjungan",
    "Tanggal Verifikasi", "Catatan Petugas Lapangan", "Petugas Penginput", "Petugas Pendata (Verifier)"
  ];
  
  newSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  newSheet.getRange(1, 1, 1, headers.length)
          .setBackground("#0384c7") // Sky-600
          .setFontColor("#ffffff")
          .setFontWeight("bold")
          .setFontFamily("Inter")
          .setFontSize(10)
          .setHorizontalAlignment("center");
           
  newSheet.getRange(2, 1, filteredValues.length, headers.length).setValues(filteredValues);
  newSheet.getRange(1, 1, filteredValues.length + 1, headers.length).setFontFamily("Inter").setFontSize(9);
  
  for (let col = 1; col <= headers.length; col++) {
    newSheet.autoResizeColumn(col);
    if (newSheet.getColumnWidth(col) < 120) {
      newSheet.setColumnWidth(col, 120);
    }
  }
  
  newSheet.setFrozenRows(1);
  ui.alert("✅ Sukses!\\nBerhasil menyusun " + filteredValues.length + " data ke dalam sheet baru bernama '" + newSheetName + "'!");
}

// Fungsi Format untuk Satu Baris (Sangat Cepat - untuk Operasi Sinkronisasi)
function styleSingleRow(sheet, rowNum, lastCol) {
  if (rowNum <= 1) return;
  const range = sheet.getRange(rowNum, 1, 1, lastCol);
  range.setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  range.setVerticalAlignment("middle");
  sheet.setRowHeight(rowNum, 24);
  
  const zebraBg = (rowNum % 2 === 0) ? "#f8fafc" : "#ffffff";
  range.setBackground(zebraBg);
  
  const statusCell = sheet.getRange(rowNum, 19);
  const statusVal = statusCell.getValue();
  if (statusVal === "Sudah Dikunjungi" || statusVal === "Terverifikasi") {
    statusCell.setBackground("#d1fae5").setFontColor("#065f46").setFontWeight("bold");
  } else {
    statusCell.setBackground("#fef3c7").setFontColor("#92400e").setFontWeight("bold");
  }
}

// Fungsi Otomatisasi Layout Data Laporan (OPTIMAL BULK VERSION - Ribuan Baris Hanya 1 Detik!)
function autofitAndStyleRows() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetsToFormat = [SHEET_RECORDS, SHEET_ARCHIVE];
  
  sheetsToFormat.forEach(sheetName => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow <= 1) return;
    
    // 1. Set border dan vertical alignment secara massal
    const range = sheet.getRange(2, 1, lastRow - 1, lastCol);
    range.setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
    range.setVerticalAlignment("middle");
    
    // 2. Set tinggi baris secara massal
    sheet.setRowHeights(2, lastRow - 1, 24);
    
    // 3. Ambil data status secara massal (Hanya 1 panggilan API)
    const statusValues = sheet.getRange(2, 19, lastRow - 1, 1).getValues();
    
    // 4. Siapkan array warna latar & font massal
    const backgrounds = [];
    const statusBackgrounds = [];
    const statusFontColors = [];
    const statusFontWeights = [];
    
    for (let i = 0; i < statusValues.length; i++) {
      const r = i + 2;
      const zebraBg = (r % 2 === 0) ? "#f8fafc" : "#ffffff";
      
      const rowBg = [];
      for (let c = 0; c < lastCol; c++) {
        rowBg.push(zebraBg);
      }
      backgrounds.push(rowBg);
      
      const statusVal = String(statusValues[i][0]);
      if (statusVal === "Sudah Dikunjungi" || statusVal === "Terverifikasi") {
        statusBackgrounds.push(["#d1fae5"]);
        statusFontColors.push(["#065f46"]);
        statusFontWeights.push(["bold"]);
      } else {
        statusBackgrounds.push(["#fef3c7"]);
        statusFontColors.push(["#92400e"]);
        statusFontWeights.push(["bold"]);
      }
    }
    
    // 5. Terapkan warna latar belang-belang (zebra) secara massal
    range.setBackgrounds(backgrounds);
    
    // 6. Terapkan warna khusus untuk kolom status secara massal
    const statusRange = sheet.getRange(2, 19, lastRow - 1, 1);
    statusRange.setBackgrounds(statusBackgrounds);
    statusRange.setFontColors(statusFontColors);
    statusRange.setFontWeights(statusFontWeights);
  });
}

// Webhook GET API untuk menerima query data inisiasi awal
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = params.action;
  if (action === "getInitialData") {
    return ContentService.createTextOutput(JSON.stringify(getInitialData(params)))
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (action === "getRecordPhotos") {
    return ContentService.createTextOutput(JSON.stringify(getRecordPhotos(params.id)))
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (action === "getFacilitators") {
    return ContentService.createTextOutput(JSON.stringify(getFacilitatorsOnly()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Aksi tidak dikenal" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Mengambil 6 foto spesifik milik 1 klien saat diklik (On-Demand Loading < 0.5 detik)
function getRecordPhotos(targetId) {
  if (!targetId) return { status: "error", message: "ID kosong" };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = [ss.getSheetByName(SHEET_ARCHIVE), ss.getSheetByName(SHEET_RECORDS)];
  const cleanId = String(targetId).trim();

  for (let s = 0; s < sheets.length; s++) {
    const sheet = sheets[s];
    if (!sheet) continue;
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) continue;

    // Baca kolom A (ID) saja terlebih dahulu agar sangat cepat
    const idValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0]).trim() === cleanId) {
        const numPhotoCols = Math.min(6, Math.max(3, sheet.getLastColumn() - 23));
        const photoRow = sheet.getRange(i + 2, 24, 1, numPhotoCols).getValues()[0];
        return {
          status: "success",
          id: cleanId,
          fotoKkKtp: photoRow[0] ? String(photoRow[0]) : "",
          fotoDepanRumah: photoRow[1] ? String(photoRow[1]) : "",
          dokumentasiBukti: photoRow[2] ? String(photoRow[2]) : "",
          fotoRuangTamu: photoRow[3] ? String(photoRow[3]) : "",
          fotoKamarMandi: photoRow[4] ? String(photoRow[4]) : "",
          fotoRekeningListrik: photoRow[5] ? String(photoRow[5]) : ""
        };
      }
    }
  }
  return {
    status: "not_found",
    id: cleanId,
    fotoKkKtp: "",
    fotoDepanRumah: "",
    dokumentasiBukti: "",
    fotoRuangTamu: "",
    fotoKamarMandi: "",
    fotoRekeningListrik: ""
  };
}

// Mengambil daftar akun fasilitator saja (Login/Registrasi instan < 0.5 detik)
function getFacilitatorsOnly() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetFac = ss.getSheetByName(SHEET_FACILITATORS);
  const facilitators = [];
  if (sheetFac) {
    const lastRow = sheetFac.getLastRow();
    if (lastRow > 1) {
      const values = sheetFac.getRange(2, 1, lastRow - 1, 11).getValues();
      for (let i = 0; i < values.length; i++) {
        const row = values[i];
        facilitators.push({
          id: String(row[0]),
          name: String(row[1]),
          nik: String(row[2]),
          regionKecamatan: String(row[3]),
          regionKelurahan: String(row[4]),
          phone: String(row[5]),
          email: String(row[6]),
          password: String(row[7]),
          status: String(row[8]) || "PENDING_APPROVAL",
          perangkat: String(row[9]) || "-",
          createdAt: String(row[10])
        });
      }
    }
  }
  const finalFacs = facilitators.length > 0 ? facilitators : INITIAL_FACILITATORS;
  return { facilitators: finalFacs };
}

// Mengambil seluruh data laporan dan petugas (Menggabungkan Sheet Aktif + Arsip secara Ringan ~750 KB)
// Catatan: Kolom 24-29 (6 Foto URL/Base64) TIDAK dibaca saat pemuatan daftar massal agar tidak melebihi batas 50MB Google Apps Script.
// Foto dimuat secara instan per klien melalui getRecordPhotos(id) saat nama warga diklik (plus 15 kunjungan terbaru di Arsip langsung ikut dimuat).
function getInitialData(params) {
  params = params || {};
  const includeAllPhotos = String(params.includePhotos || "") === "1";
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const records = [];
  
  // 1. Ambil dari Sheet Utama (Aktif / Belum Dikunjungi) - Baca 23 kolom teks utama
  let sheetRec = ss.getSheetByName(SHEET_RECORDS);
  if (sheetRec) {
    const lastRow = sheetRec.getLastRow();
    if (lastRow > 1) {
      const maxColsRec = Math.min(30, Math.max(23, sheetRec.getLastColumn()));
      const numCols = includeAllPhotos ? maxColsRec : 23;
      const values = sheetRec.getRange(2, 1, lastRow - 1, numCols).getValues();
      const statusKeberadaanRec = (!includeAllPhotos && sheetRec.getLastColumn() >= 30)
        ? sheetRec.getRange(2, 30, lastRow - 1, 1).getValues()
        : null;
      for (let i = 0; i < values.length; i++) {
        const row = values[i];
        const skVal = includeAllPhotos
          ? (row[29] ? String(row[29]) : "")
          : (statusKeberadaanRec && statusKeberadaanRec[i][0] ? String(statusKeberadaanRec[i][0]) : "");
        records.push({
          id: String(row[0]),
          kecamatan: String(row[1]),
          kelurahan: String(row[2]),
          hariTanggal: String(row[3]),
          namaKlien: String(row[4]),
          pekerjaanKrt: String(row[5]),
          namaKuasa: String(row[6]),
          alamatKlien: String(row[7]),
          noTelpon: String(row[8]),
          dokumen: String(row[9]),
          status: String(row[10]),
          bantuanDiterima: String(row[11]),
          statusRumah: String(row[12]),
          jenisPenerangan: String(row[13]),
          mck: String(row[14]),
          pendapatanPerbulan: String(row[15]),
          jenisPengaduan: String(row[16]),
          jenisLayanan: String(row[17]),
          statusKunjungan: row[18] ? String(row[18]) : "Belum Dikunjungi",
          tanggalPemeriksaan: String(row[19]) || "-",
          catatanPemeriksa: String(row[20]) || "-",
          diinputOleh: row[21] ? String(row[21]) : "Admin",
          namaPendata: row[22] ? String(row[22]) : "",
          fotoKkKtp: includeAllPhotos && row[23] ? String(row[23]) : "",
          fotoDepanRumah: includeAllPhotos && row[24] ? String(row[24]) : "",
          dokumentasiBukti: includeAllPhotos && row[25] ? String(row[25]) : "",
          fotoRuangTamu: includeAllPhotos && row[26] ? String(row[26]) : "",
          fotoKamarMandi: includeAllPhotos && row[27] ? String(row[27]) : "",
          fotoRekeningListrik: includeAllPhotos && row[28] ? String(row[28]) : "",
          statusKeberadaan: skVal
        });
      }
    }
  }

  // 2. Ambil dari Sheet Arsip (Sudah Dikunjungi) - Baca 23 kolom teks utama agar ringan (< 2 detik)
  let sheetArch = ss.getSheetByName(SHEET_ARCHIVE);
  if (sheetArch) {
    const lastRowArch = sheetArch.getLastRow();
    if (lastRowArch > 1) {
      const maxColsArch = Math.min(30, Math.max(23, sheetArch.getLastColumn()));
      const numColsArch = includeAllPhotos ? maxColsArch : 23;
      const valuesArch = sheetArch.getRange(2, 1, lastRowArch - 1, numColsArch).getValues();
      const statusKeberadaanArch = (!includeAllPhotos && sheetArch.getLastColumn() >= 30)
        ? sheetArch.getRange(2, 30, lastRowArch - 1, 1).getValues()
        : null;
      // Ambil ke-6 foto untuk 15 kunjungan paling baru di bagian bawah Sheet Arsip agar langsung tampil
      const recentPhotoRowsCount = Math.min(15, lastRowArch - 1);
      const recentPhotoStartRow = Math.max(2, lastRowArch - recentPhotoRowsCount + 1);
      const recentPhotosMap = {};
      if (!includeAllPhotos && recentPhotoRowsCount > 0) {
        const numRecentPhotoCols = Math.min(6, Math.max(3, sheetArch.getLastColumn() - 23));
        const recentIds = sheetArch.getRange(recentPhotoStartRow, 1, recentPhotoRowsCount, 1).getValues();
        const recentPhotos = sheetArch.getRange(recentPhotoStartRow, 24, recentPhotoRowsCount, numRecentPhotoCols).getValues();
        for (let r = 0; r < recentIds.length; r++) {
          const rId = String(recentIds[r][0]).trim();
          recentPhotosMap[rId] = [
            recentPhotos[r][0] ? String(recentPhotos[r][0]) : "",
            recentPhotos[r][1] ? String(recentPhotos[r][1]) : "",
            recentPhotos[r][2] ? String(recentPhotos[r][2]) : "",
            recentPhotos[r][3] ? String(recentPhotos[r][3]) : "",
            recentPhotos[r][4] ? String(recentPhotos[r][4]) : "",
            recentPhotos[r][5] ? String(recentPhotos[r][5]) : ""
          ];
        }
      }

      for (let i = 0; i < valuesArch.length; i++) {
        const row = valuesArch[i];
        const recId = String(row[0]).trim();
        const pendataRow = row[22] ? String(row[22]) : "";
        const recentP = recentPhotosMap[recId];
        const skValArch = includeAllPhotos
          ? (row[29] ? String(row[29]) : "")
          : (statusKeberadaanArch && statusKeberadaanArch[i][0] ? String(statusKeberadaanArch[i][0]) : "");

        records.push({
          id: recId,
          kecamatan: String(row[1]),
          kelurahan: String(row[2]),
          hariTanggal: String(row[3]),
          namaKlien: String(row[4]),
          pekerjaanKrt: String(row[5]),
          namaKuasa: String(row[6]),
          alamatKlien: String(row[7]),
          noTelpon: String(row[8]),
          dokumen: String(row[9]),
          status: String(row[10]),
          bantuanDiterima: String(row[11]),
          statusRumah: String(row[12]),
          jenisPenerangan: String(row[13]),
          mck: String(row[14]),
          pendapatanPerbulan: String(row[15]),
          jenisPengaduan: String(row[16]),
          jenisLayanan: String(row[17]),
          statusKunjungan: row[18] ? String(row[18]) : "Sudah Dikunjungi",
          tanggalPemeriksaan: String(row[19]) || "-",
          catatanPemeriksa: String(row[20]) || "-",
          diinputOleh: row[21] ? String(row[21]) : "Admin",
          namaPendata: pendataRow,
          fotoKkKtp: includeAllPhotos ? (row[23] ? String(row[23]) : "") : (recentP ? recentP[0] : ""),
          fotoDepanRumah: includeAllPhotos ? (row[24] ? String(row[24]) : "") : (recentP ? recentP[1] : ""),
          dokumentasiBukti: includeAllPhotos ? (row[25] ? String(row[25]) : "") : (recentP ? recentP[2] : ""),
          fotoRuangTamu: includeAllPhotos ? (row[26] ? String(row[26]) : "") : (recentP ? recentP[3] : ""),
          fotoKamarMandi: includeAllPhotos ? (row[27] ? String(row[27]) : "") : (recentP ? recentP[4] : ""),
          fotoRekeningListrik: includeAllPhotos ? (row[28] ? String(row[28]) : "") : (recentP ? recentP[5] : ""),
          statusKeberadaan: skValArch
        });
      }
    }
  }
  
  // 3. Data Petugas / Fasilitator
  let sheetFac = ss.getSheetByName(SHEET_FACILITATORS);
  const facilitators = [];
  if (sheetFac) {
    const lastRow = sheetFac.getLastRow();
    if (lastRow > 1) {
      const values = sheetFac.getRange(2, 1, lastRow - 1, 11).getValues();
      for (let i = 0; i < values.length; i++) {
        const row = values[i];
        facilitators.push({
          id: String(row[0]),
          name: String(row[1]),
          nik: String(row[2]),
          regionKecamatan: String(row[3]),
          regionKelurahan: String(row[4]),
          phone: String(row[5]),
          email: String(row[6]),
          password: String(row[7]),
          status: String(row[8]) || "PENDING_APPROVAL",
          perangkat: String(row[9]) || "-",
          createdAt: String(row[10])
        });
      }
    }
  }
  
  const finalFacs = facilitators.length > 0 ? facilitators : INITIAL_FACILITATORS;
  return { records: records, facilitators: finalFacs };
}

// Menangani permintaan pengiriman/edit data (POST) dari aplikasi web
function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    
    if (action === "registerFacilitator") {
      return ContentService.createTextOutput(JSON.stringify(registerFacilitator(payload.data)))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "updateFacilitatorStatus") {
      return ContentService.createTextOutput(JSON.stringify(updateFacilitatorStatus(payload.id, payload.status)))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "deleteFacilitator") {
      return ContentService.createTextOutput(JSON.stringify(deleteFacilitator(payload.id)))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "deleteRecord") {
      return ContentService.createTextOutput(JSON.stringify(deleteRecord(payload.id)))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "syncRecord") {
      return ContentService.createTextOutput(JSON.stringify(syncRecord(payload.data)))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify(syncRecord(payload)))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: err.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Registrasi Fasilitator Baru ke Google Sheet
function registerFacilitator(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_FACILITATORS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_FACILITATORS);
    setupFacilitatorSheet();
  }
  
  const rowData = [
    data.id,
    data.name,
    "'" + data.nik,
    data.regionKecamatan,
    data.regionKelurahan,
    "'" + data.phone,
    data.email,
    data.password,
    data.status || "PENDING_APPROVAL",
    data.perangkat || "-",
    data.createdAt
  ];
  sheet.appendRow(rowData);
  return { status: "success", message: "Petugas berhasil didaftarkan ke sheet!" };
}

// Mengubah status akun fasilitator (APPROVED / REJECTED)
function updateFacilitatorStatus(id, status) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_FACILITATORS);
  if (!sheet) return { status: "error", message: "Sheet petugas tidak ditemukan" };
  
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { status: "error", message: "Data petugas kosong" };
  
  const range = sheet.getRange(2, 1, lastRow - 1, 1);
  const values = range.getValues();
  
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(id).trim()) {
      const rowNum = i + 2;
      sheet.getRange(rowNum, 9).setValue(status);
      return { status: "success", message: "Status petugas " + id + " berhasil diubah ke " + status };
    }
  }
  return { status: "error", message: "Petugas ID " + id + " tidak ditemukan" };
}

// Menghapus akun petugas
function deleteFacilitator(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_FACILITATORS);
  if (!sheet) return { status: "error", message: "Sheet petugas tidak ditemukan" };
  
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { status: "error", message: "Data petugas kosong" };
  
  const range = sheet.getRange(2, 1, lastRow - 1, 1);
  const values = range.getValues();
  
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(id).trim()) {
      const rowNum = i + 2;
      sheet.deleteRow(rowNum);
      return { status: "success", message: "Petugas " + id + " berhasil dihapus dari sheet" };
    }
  }
  return { status: "error", message: "Petugas ID " + id + " tidak ditemukan" };
}

// Menghapus laporan rujukan secara permanen dari Sheet (mencari di kedua Sheet Laporan Aktif & Arsip)
function deleteRecord(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = [ss.getSheetByName(SHEET_RECORDS), ss.getSheetByName(SHEET_ARCHIVE)];
  let deleted = false;
  
  for (let s = 0; s < sheets.length; s++) {
    const sheet = sheets[s];
    if (!sheet) continue;
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) continue;
    
    const range = sheet.getRange(2, 1, lastRow - 1, 1);
    const values = range.getValues();
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][0]).trim() === String(id).trim()) {
        sheet.deleteRow(i + 2);
        deleted = true;
        break;
      }
    }
  }
  
  if (deleted) {
    return { status: "success", message: "Laporan " + id + " berhasil dihapus secara global" };
  }
  return { status: "error", message: "Laporan ID " + id + " tidak ditemukan" };
}

// Helper untuk mengunggah dan menyimpan foto base64 ke folder Google Drive & fallback otomatis ke sel Sheet jika Drive belum diotorisasi
function saveBase64ToDrive(base64Data, filenamePrefix, clientId) {
  if (!base64Data || typeof base64Data !== 'string') return "";
  var trimmed = base64Data.trim();
  if (trimmed.indexOf("http://") === 0 || trimmed.indexOf("https://") === 0) {
    return trimmed; // Sudah berupa URL gambar online
  }
  if (trimmed.indexOf("data:image") === -1 && trimmed.indexOf("base64,") === -1 && trimmed.length < 200) {
    return trimmed;
  }
  try {
    var folderName = "DOKUMENTASI_KUNJUNGAN_SLRT";
    var folders = DriveApp.getFoldersByName(folderName);
    var folder;
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(folderName);
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    
    var contentType = "image/jpeg";
    var base64Content = trimmed;
    if (trimmed.indexOf("data:") === 0) {
      var parts = trimmed.split(";base64,");
      contentType = parts[0].replace("data:", "");
      base64Content = parts[1];
    }
    var decoded = Utilities.base64Decode(base64Content);
    var blob = Utilities.newBlob(decoded, contentType, filenamePrefix + "_" + clientId + "_" + new Date().getTime() + ".jpg");
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return "https://lh3.googleusercontent.com/d/" + file.getId();
  } catch (err) {
    Logger.log("Fallback ke penyimpanan sel Spreadsheet karena DriveApp belum diotorisasi: " + err);
    // PENTING: Jangan kembalikan string kosong! Simpan langsung kode base64 terkompresi (< 49.500 karakter) ke sel Spreadsheet
    return trimmed.length <= 49500 ? trimmed : "";
  }
}

// Memastikan header kolom 27-30 untuk 3 foto tambahan DTSEN & Status Keberadaan Keluarga tersedia tanpa menghapus data lama
function ensurePhotoHeaders(sheet) {
  if (!sheet) return;
  const extraHeaders = [
    "Foto Ruang Tamu (URL/Base64)",
    "Foto Kamar Mandi (URL/Base64)",
    "Foto Rekening Listrik (URL/Base64)",
    "Status Keberadaan Keluarga"
  ];
  const currentHeader = sheet.getRange(1, 27, 1, 4).getValues()[0];
  let needsUpdate = false;
  for (let i = 0; i < 4; i++) {
    if (!String(currentHeader[i] || "").trim()) {
      needsUpdate = true;
      break;
    }
  }
  if (needsUpdate) {
    const headerRange = sheet.getRange(1, 27, 1, 4);
    headerRange.setValues([extraHeaders]);
    const baseBg = sheet.getRange(1, 24).getBackground() || "#0f766e";
    headerRange.setBackground(baseBg)
               .setFontColor("#ffffff")
               .setFontWeight("bold")
               .setFontFamily("Inter")
               .setFontSize(10)
               .setHorizontalAlignment("center")
               .setVerticalAlignment("middle");
  }
}

// Sinkronisasi Catatan Laporan Pengaduan secara dinamis (Aktif vs Arsip) - Mendukung 6 Foto Dokumentasi
function syncRecord(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheetRec = ss.getSheetByName(SHEET_RECORDS);
  let sheetArch = ss.getSheetByName(SHEET_ARCHIVE);
  
  if (!sheetRec) {
    sheetRec = ss.insertSheet(SHEET_RECORDS);
    setupSheet();
  }
  if (!sheetArch) {
    sheetArch = ss.insertSheet(SHEET_ARCHIVE);
  }
  
  const targetId = data.id || data.clientId || data.client_id || "rec-" + new Date().getTime();
  const statusKunjungan = data.statusKunjungan || "Belum Dikunjungi";
  const isVisited = (statusKunjungan === "Sudah Dikunjungi" || statusKunjungan === "Terverifikasi");
  
  // Tentukan lembar target penyimpanan dan lembar pembersihan
  const targetSheet = isVisited ? sheetArch : sheetRec;
  const cleanupSheet = isVisited ? sheetRec : sheetArch;
  ensurePhotoHeaders(targetSheet);
  
  // 1. Cari & Simpan pada Lembar Target
  const lastRowTarget = targetSheet.getLastRow();
  let foundRowTarget = -1;
  let existingRowData = null;
  if (lastRowTarget > 1) {
    const valuesTarget = targetSheet.getRange(2, 1, lastRowTarget - 1, 1).getValues();
    const readCols = Math.min(30, Math.max(26, targetSheet.getLastColumn()));
    for (let i = 0; i < valuesTarget.length; i++) {
      if (String(valuesTarget[i][0]).trim() === String(targetId).trim()) {
        foundRowTarget = i + 2;
        existingRowData = targetSheet.getRange(foundRowTarget, 1, 1, readCols).getValues()[0];
        break;
      }
    }
  }
  
  let fotoKk = saveBase64ToDrive(data.fotoKkKtp || data.foto_ktp_url || "", "KK_KTP", targetId);
  let fotoHunian = saveBase64ToDrive(data.fotoDepanRumah || data.foto_hunian_url || "", "RUMAH", targetId);
  let fotoBukti = saveBase64ToDrive(data.dokumentasiBukti || data.fotoOps || "", "KONTROL", targetId);
  let fotoRuangTamu = saveBase64ToDrive(data.fotoRuangTamu || data.foto_ruang_tamu || data.foto_ruang_tamu_url || "", "RUANG_TAMU", targetId);
  let fotoKamarMandi = saveBase64ToDrive(data.fotoKamarMandi || data.foto_kamar_mandi || data.foto_kamar_mandi_url || "", "KAMAR_MANDI", targetId);
  let fotoRekeningListrik = saveBase64ToDrive(data.fotoRekeningListrik || data.foto_rekening_listrik || data.foto_rekening_listrik_url || "", "REKENING_LISTRIK", targetId);
  let statusKeberadaan = String(data.statusKeberadaan || data.status_keberadaan || (data.verificationForm && data.verificationForm.statusKeberadaan) || "").trim();
  
  // Pertahankan foto & status keberadaan yang sudah tersimpan di Sheet apabila kiriman baru tidak menyertakannya
  if (existingRowData) {
    if (!fotoKk && existingRowData[23]) fotoKk = String(existingRowData[23]);
    if (!fotoHunian && existingRowData[24]) fotoHunian = String(existingRowData[24]);
    if (!fotoBukti && existingRowData[25]) fotoBukti = String(existingRowData[25]);
    if (!fotoRuangTamu && existingRowData[26]) fotoRuangTamu = String(existingRowData[26]);
    if (!fotoKamarMandi && existingRowData[27]) fotoKamarMandi = String(existingRowData[27]);
    if (!fotoRekeningListrik && existingRowData[28]) fotoRekeningListrik = String(existingRowData[28]);
    if (!statusKeberadaan && existingRowData[29]) statusKeberadaan = String(existingRowData[29]);
  }
  const catatan = data.catatanPemeriksa || data.catatan_pendata || "-";
  
  const rowData = [
    targetId,
    data.kecamatan || "",
    data.kelurahan || "",
    data.hariTanggal || new Date().toLocaleDateString("id-ID"),
    data.namaKlien || "",
    data.pekerjaanKrt || "",
    data.namaKuasa || "-",
    data.alamatKlien || "",
    "'" + (data.noTelpon || data.nomorHp || ""),
    data.dokumen || "",
    data.status || "",
    data.bantuanDiterima || "",
    data.statusRumah || "",
    data.jenisPenerangan || "",
    data.mck || "",
    data.pendapatanPerbulan || "",
    data.jenisPengaduan || "",
    data.jenisLayanan || "",
    statusKunjungan,
    data.tanggalPemeriksaan || "-",
    catatan,
    data.diinputOleh || "Admin",
    data.namaPendata || data.namaFasilitator || "",
    fotoKk,
    fotoHunian,
    fotoBukti,
    fotoRuangTamu,
    fotoKamarMandi,
    fotoRekeningListrik,
    statusKeberadaan
  ];
  
  if (foundRowTarget !== -1) {
    targetSheet.getRange(foundRowTarget, 1, 1, rowData.length).setValues([rowData]);
  } else {
    targetSheet.appendRow(rowData);
  }
  
  // 2. Bersihkan/Hapus dari Lembar Lainnya (Menghindari Duplikasi Data)
  const lastRowCleanup = cleanupSheet.getLastRow();
  if (lastRowCleanup > 1) {
    const valuesCleanup = cleanupSheet.getRange(2, 1, lastRowCleanup - 1, 1).getValues();
    for (let i = 0; i < valuesCleanup.length; i++) {
      if (String(valuesCleanup[i][0]).trim() === String(targetId).trim()) {
        cleanupSheet.deleteRow(i + 2);
        break;
      }
    }
  }
  
  const rowToStyle = (foundRowTarget !== -1) ? foundRowTarget : targetSheet.getLastRow();
  styleSingleRow(targetSheet, rowToStyle, rowData.length);
  return {
    status: "success",
    message: "Laporan beserta 6 foto dokumentasi berhasil disinkronisasi!",
    photos: {
      fotoKkKtp: fotoKk,
      fotoDepanRumah: fotoHunian,
      dokumentasiBukti: fotoBukti,
      fotoRuangTamu: fotoRuangTamu,
      fotoKamarMandi: fotoKamarMandi,
      fotoRekeningListrik: fotoRekeningListrik
    }
  };
}
`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(appScriptCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-700" />
            Dokumentasi &amp; Integrasi Google Sheets
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Panduan 18 parameter lapangan Dinas Sosial Kota Tanjungbalai dan skrip otomatisasi Google Apps Script.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shrink-0 self-start md:self-center">
          <button
            type="button"
            onClick={() => setActiveSubTab('parameters')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors text-xs font-semibold cursor-pointer ${
              activeSubTab === 'parameters'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            Kamus 18 Parameter
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('appscript')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors text-xs font-semibold cursor-pointer ${
              activeSubTab === 'appscript'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code className="w-3.5 h-3.5 text-teal-700" />
            Google Apps Script
          </button>
        </div>
      </div>

      {activeSubTab === 'parameters' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col gap-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-xs">
              <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px]">A</span>
              1–5: Identitas Kunjungan
            </h4>
            <ul className="space-y-2 text-slate-600 leading-relaxed">
              <li><strong className="text-slate-900">1. Nama Fasilitator:</strong> Petugas SLRT Dinas Sosial yang bertugas di lapangan (contoh: <em>Ahmad Fauzi</em>).</li>
              <li><strong className="text-slate-900">2. Kelurahan:</strong> Kelurahan domisili pemohon di Kota Tanjungbalai (contoh: <em>Pahang</em>).</li>
              <li><strong className="text-slate-900">3. Kecamatan:</strong> Kecamatan pemohon di Kota Tanjungbalai (contoh: <em>Datuk Bandar</em>).</li>
              <li><strong className="text-slate-900">4. Hari/Tanggal:</strong> Hari pelaksanaan kunjungan langsung (contoh: <em>Senin, 01 Juni 2026</em>).</li>
              <li><strong className="text-slate-900">5. Nama Klien:</strong> Nama kepala keluarga atau penerima manfaat utama (contoh: <em>Ibu Mariam</em>).</li>
            </ul>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col gap-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-xs">
              <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px]">B</span>
              6–10: Profil &amp; Legalitas
            </h4>
            <ul className="space-y-2 text-slate-600 leading-relaxed">
              <li><strong className="text-slate-900">6. Pekerjaan KRT:</strong> Pekerjaan aktif Kepala Rumah Tangga (Nelayan, Buruh Cuci, Supir Becak, Pedagang).</li>
              <li><strong className="text-slate-900">7. Nama Kuasa:</strong> Diisi nama kerabat jika klien tidak dapat hadir langsung. Isi &lsquo;-&rsquo; jika tidak diwakili.</li>
              <li><strong className="text-slate-900">8. Alamat Klien:</strong> Alamat detail agar tim mudah mendatangi ulang lokasi (Jl., Gg., Lingkungan, RT/RW).</li>
              <li><strong className="text-slate-900">9. No Telpon/HP:</strong> Kontak telepon aktif pemohon yang tersambung WhatsApp untuk koordinasi bantuan.</li>
              <li><strong className="text-slate-900">10. Dokumen:</strong> Jenis berkas fotokopi penunjang (KK, KTP-el, SKTM dari kelurahan setempat).</li>
            </ul>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col gap-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-xs">
              <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px]">C</span>
              11–15: Sosio-Ekonomi &amp; Hunian
            </h4>
            <ul className="space-y-2 text-slate-600 leading-relaxed">
              <li><strong className="text-slate-900">11. Status Klien:</strong> Klasifikasi kerentanan ekonomi (Sangat Miskin, Miskin, Rentan Miskin, Desil 1).</li>
              <li><strong className="text-slate-900">12. Bantuan Sudah Diperoleh:</strong> Bantuan aktif saat ini (BPNT, PKH, KIS PBI APBD, atau belum ada).</li>
              <li><strong className="text-slate-900">13. Status Rumah:</strong> Kepemilikan hunian (Milik Sendiri, Sewa, Menumpang, Rumah Komunal).</li>
              <li><strong className="text-slate-900">14. Jenis Penerangan:</strong> Kapasitas daya listrik (PLN Bersubsidi 450W, Non-Subsidi, Numpang Tetangga).</li>
              <li><strong className="text-slate-900">15. MCK:</strong> Kondisi sanitasi rumah tangga (Sendiri Layak, Sendiri Kurang Layak, MCK Umum).</li>
            </ul>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col gap-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-2 text-xs">
              <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px]">D</span>
              16–18: Pengaduan &amp; Rujukan
            </h4>
            <ul className="space-y-2 text-slate-600 leading-relaxed">
              <li><strong className="text-slate-900">16. Pendapatan Perbulan:</strong> Penghasilan rata-rata KRT per bulan (contoh: <em>Rp 650.000 / Bulan</em>).</li>
              <li><strong className="text-slate-900">17. Jenis Pengaduan:</strong> Penjelasan rinci kondisi klien (sakit kronis, rawan putus sekolah, lansia tunggal).</li>
              <li><strong className="text-slate-900">18. Jenis Layanan:</strong> Usulan bantuan rujukan (Reaktivasi KIS PBI, Usulan DTKS, Beasiswa KIP, RTLH).</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="bg-teal-50 border border-teal-200 p-4 rounded-xl flex gap-3 text-xs leading-relaxed text-teal-950">
            <FileSpreadsheet className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-teal-950">Inisialisasi Tabel, 6 Foto &amp; Status Keberadaan Keluarga</p>
              <p className="mt-1 text-teal-900">
                Skrip Google Apps Script di bawah ini sudah mendukung pengiriman dan pemuatan seluruh <strong>6 foto dokumentasi</strong> (<em>KK/KTP, Depan Rumah, Kontrol Kunjungan, Ruang Tamu, Kamar Mandi, dan Rekening Listrik</em> — kolom 24–29) serta <strong>Status Keberadaan Keluarga</strong> (<em>DITEMUKAN, PINDAH, TIDAK DITEMUKAN, MENOLAK DIDATA</em> — kolom 30). Data lama tetap aman tanpa perlu dihapus.
              </p>
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-slate-800 overflow-hidden bg-slate-900">
            <div className="bg-slate-800 px-4 py-2.5 flex items-center justify-between text-xs text-slate-300 font-mono border-b border-slate-700">
              <span className="flex items-center gap-2"><Terminal className="w-3.5 h-3.5 text-teal-400" /> STEMPEL_Kito_Integration.gs</span>
              <button
                type="button"
                onClick={copyToClipboard}
                className="bg-slate-700 hover:bg-slate-600 text-white rounded-md px-3 py-1 flex items-center gap-1.5 transition-colors cursor-pointer font-sans font-semibold text-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Salin Kode
                  </>
                )}
              </button>
            </div>

            <pre className="p-4 overflow-x-auto text-[11px] font-mono text-slate-200 leading-relaxed max-h-[340px] select-all">
              {appScriptCode}
            </pre>
          </div>

          <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 flex flex-col gap-2.5">
            <h4 className="text-xs font-bold text-slate-900">
              Langkah Penerapan / Pembaruan di Google Sheets
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5 pl-1 leading-relaxed">
              <li>Buka Google Sheets Anda melalui <a href="https://sheets.google.com" target="_blank" rel="noopener noreferrer" className="text-teal-700 font-semibold hover:underline inline-flex items-center gap-0.5">Google Sheets <ExternalLink className="w-3 h-3" /></a>.</li>
              <li>Klik menu <strong>Ekstensi</strong> pada toolbar atas, lalu pilih <strong>Apps Script</strong>.</li>
              <li>Hapus kode lama, tempelkan seluruh skrip terbaru di atas, lalu klik <strong>Simpan</strong>.</li>
              <li><strong>Jika sudah pernah deploy sebelumnya:</strong> klik <strong>Terapkan (Deploy)</strong> &gt; <strong>Kelola penerapan (Manage deployments)</strong> &gt; ikon pensil (Edit) &gt; pilih <strong>Versi baru (New version)</strong> &gt; <strong>Terapkan</strong> agar tautan URL aktif langsung memakai versi 6 foto. <em>(Untuk pemasangan pertama: pilih Penerapan Baru dengan akses Siapa saja / Anyone.)</em></li>
              <li>Muat ulang Google Sheets Anda; header kolom 27–30 (<em>Ruang Tamu, Kamar Mandi, Rekening Listrik, Status Keberadaan Keluarga</em>) akan dibuat otomatis saat sinkronisasi berjalan atau saat Anda memilih <strong>Menu STEMPEL KITO &gt; Inisialisasi &amp; Format Ulang Tabel</strong> (pilih <strong>NO</strong> agar data lama tidak terhapus).</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
