import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit, 
  Clipboard, 
  Check, 
  FileSpreadsheet, 
  FileText, 
  Download, 
  Upload, 
  Printer, 
  Search, 
  Filter, 
  Wand2, 
  Building2, 
  MapPin, 
  RotateCcw, 
  Sparkles, 
  Info, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  Users, 
  MessageSquare,
  ChevronDown,
  Eye,
  Settings,
  Lock,
  Shield,
  Activity,
  Map,
  Clock,
  Camera,
  UserCheck,
  RefreshCw,
  LogOut,
  BookOpen,
  EyeOff,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  SlidersHorizontal,
  Home,
  ArrowRight,
  X,
  Database,
  Send,
  Menu,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
  ArrowLeft,
  Image as ImageIcon,
  ChevronUp
} from 'lucide-react';

import { motion } from 'motion/react';

import { SLRTRecord, DTSENVerificationData, StatusKeberadaanKeluarga, STATUS_KEBERADAAN_OPTIONS, getStatusKeberadaanMeta, TANJUNGBALAI_LOCATIONS, INITIAL_RECORDS, FacilitatorUser, INITIAL_FACILITATORS, getSafeBase64Url, KRITERIA_SOSIAL_EKONOMI, KRITERIA_KELAYAKAN_HUNI, KRITERIA_BANTUAN_SOSIAL, KELURAHAN_COORDS } from './types';
import { DTSEN_QUESTIONS } from './data/dtsenFormSchema';
import BentoRecordDetails from './components/BentoRecordDetails';
import VerificationWizard from './components/VerificationWizard';
import NikValidationOverlay from './components/NikValidationOverlay';
import { SidebarListSkeleton, BentoDetailsSkeleton } from './components/SkeletonLoader';

const SmartParserTab = lazy(() => import('./components/SmartParserTab'));
const HelpTab = lazy(() => import('./components/HelpTab'));
const DashboardSummary = lazy(() => import('./components/DashboardSummary'));
import { 
  photosArchiveCache, 
  loadPhotosToCache, 
  saveToArchive, 
  cleanUpArchive, 
  migrateLocalStorageToIndexedDB,
  saveRecordsCache,
  loadRecordsCache,
  clearRecordsCache
} from './photoStorage';

function parseMonthAndYear(dateStr: string) {
  if (!dateStr) return null;
  const lower = dateStr.toLowerCase().trim();
  
  // Try standard YYYY-MM-DD pattern
  const matchYMD = lower.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (matchYMD) {
    const year = parseInt(matchYMD[1], 10);
    const month = parseInt(matchYMD[2], 10);
    return { month, year, value: year * 12 + month };
  }

  // Try standard DD-MM-YYYY pattern
  const matchDMY = lower.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/);
  if (matchDMY) {
    const year = parseInt(matchDMY[3], 10);
    const month = parseInt(matchDMY[2], 10);
    return { month, year, value: year * 12 + month };
  }

  // Extract year which is 4 digits
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;
  
  let month = null;
  if (lower.includes('januari') || lower.includes('jan')) month = 1;
  else if (lower.includes('februari') || lower.includes('feb')) month = 2;
  else if (lower.includes('maret') || lower.includes('mar')) month = 3;
  else if (lower.includes('april') || lower.includes('apr')) month = 4;
  else if (lower.includes('mei') || lower.includes('may')) month = 5;
  else if (lower.includes('juni') || lower.includes('jun')) month = 6;
  else if (lower.includes('juli') || lower.includes('jul')) month = 7;
  else if (lower.includes('agustus') || lower.includes('agu') || lower.includes('aug')) month = 8;
  else if (lower.includes('september') || lower.includes('sep')) month = 9;
  else if (lower.includes('oktober') || lower.includes('okt') || lower.includes('oct')) month = 10;
  else if (lower.includes('november') || lower.includes('nov')) month = 11;
  else if (lower.includes('desember') || lower.includes('des') || lower.includes('dec')) month = 12;
  
  if (month && year) {
    return { month, year, value: year * 12 + month };
  }
  return null;
}

function parseVerificationDate(dateStr: string | undefined): Date | null {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();
  if (!cleanStr) return null;

  // Try standard Date parsing
  const d = new Date(cleanStr);
  if (!isNaN(d.getTime())) return d;

  // Indonesian month mapping
  const monthsIndo: { [key: string]: number } = {
    'januari': 0, 'jan': 0,
    'februari': 1, 'feb': 1,
    'maret': 2, 'mar': 2,
    'april': 3, 'apr': 3,
    'mei': 4,
    'juni': 5, 'jun': 5,
    'juli': 6, 'jul': 6,
    'agustus': 7, 'agt': 7, 'agu': 7,
    'september': 8, 'sep': 8,
    'oktober': 9, 'okt': 9,
    'november': 10, 'nov': 10,
    'desember': 11, 'des': 11
  };

  let normalized = cleanStr.toLowerCase();
  normalized = normalized.replace(/senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu/g, '');
  normalized = normalized.replace(/[,.-]/g, ' ');
  const parts = normalized.split(/\s+/).filter(Boolean);
  
  if (parts.length >= 3) {
    let day = 1;
    let month = 0;
    let year = new Date().getFullYear();
    let foundMonth = false;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (monthsIndo[part] !== undefined) {
        month = monthsIndo[part];
        foundMonth = true;
        if (i > 0) {
          const prev = parseInt(parts[i - 1], 10);
          if (!isNaN(prev) && prev >= 1 && prev <= 31) {
            day = prev;
          }
        }
        if (i < parts.length - 1) {
          const next = parseInt(parts[i + 1], 10);
          if (!isNaN(next) && next > 2000) {
            year = next;
          }
        }
        break;
      }
    }

    if (foundMonth) {
      return new Date(year, month, day);
    }

    const num1 = parseInt(parts[0], 10);
    const num2 = parseInt(parts[1], 10);
    const num3 = parseInt(parts[2], 10);
    if (!isNaN(num1) && !isNaN(num2) && !isNaN(num3)) {
      if (num1 > 1000) {
        return new Date(num1, num2 - 1, num3);
      } else if (num3 > 1000) {
        return new Date(num3, num2 - 1, num1);
      }
    }
  }

  return null;
}

// Helper to strip heavy base64 image strings from record properties to keep LocalStorage size under 5MB quota
function stripPhotosFromRecord(rec: any): any {
  if (!rec) return rec;
  const stripped = { ...rec };
  const keysToClean = [
    'fotoKkKtp', 'foto_ktp_url', 'foto_kk_ktp', 'fotokkktp', 'fotoKk', 'fotoKtp',
    'fotoDepanRumah', 'foto_hunian_url', 'foto_depan_rumah', 'fotodepanrumah', 'fotoRumah',
    'fotoRuangTamu', 'foto_ruang_tamu', 'foto_ruang_tamu_url',
    'fotoKamarMandi', 'foto_kamar_mandi', 'foto_kamar_mandi_url',
    'fotoRekeningListrik', 'foto_rekening_listrik', 'foto_rekening_listrik_url',
    'dokumentasiBukti', 'dokumentasibukti', 'dokumentasi_bukti', 'dokumentasi', 'fotoOps', 'foto_ops', 'foto_ops_url'
  ];
  keysToClean.forEach(key => {
    const val = stripped[key];
    if (val && typeof val === 'string') {
      // Keep valid HTTP/HTTPS URLs (like Google Drive links or Cloud URLs)
      if (val.startsWith('http://') || val.startsWith('https://')) {
        return;
      }
      // Only strip raw base64 / large data URLs to save localStorage quota
      if (val.startsWith('data:image') || val.length > 250) {
        stripped[key] = '';
      }
    }
  });
  if (stripped.verificationForm && typeof stripped.verificationForm === 'object') {
    const vf = { ...stripped.verificationForm };
    ['fotoRuangTamu', 'fotoKamarMandi', 'fotoRekeningListrik'].forEach(k => {
      const val = vf[k];
      if (val && typeof val === 'string' && !val.startsWith('http://') && !val.startsWith('https://') && (val.startsWith('data:image') || val.length > 250)) {
        vf[k] = '';
      }
    });
    stripped.verificationForm = vf;
  }
  return stripped;
}

// Helper to strip heavy base64 image strings from a list of records
function stripPhotosFromRecordList(list: any[]): any[] {
  if (!list) return [];
  return list.map(stripPhotosFromRecord);
}

// Helper to build a lean, complete 6-photo payload for Google Sheets / Drive sync without duplicating base64 inside verificationForm
function buildPhotoSyncPayload(rec: any, archivePhotos?: {
  fotoKkKtp?: string;
  fotoDepanRumah?: string;
  dokumentasiBukti?: string;
  fotoRuangTamu?: string;
  fotoKamarMandi?: string;
  fotoRekeningListrik?: string;
} | null) {
  const fotoKk = rec.fotoKkKtp || rec.foto_ktp_url || archivePhotos?.fotoKkKtp || '';
  const fotoRumah = rec.fotoDepanRumah || rec.foto_hunian_url || archivePhotos?.fotoDepanRumah || '';
  const fotoBukti = rec.dokumentasiBukti || rec.fotoOps || archivePhotos?.dokumentasiBukti || '';
  const fotoRuangTamu = rec.fotoRuangTamu || rec.foto_ruang_tamu || rec.foto_ruang_tamu_url || rec.verificationForm?.fotoRuangTamu || archivePhotos?.fotoRuangTamu || '';
  const fotoKamarMandi = rec.fotoKamarMandi || rec.foto_kamar_mandi || rec.foto_kamar_mandi_url || rec.verificationForm?.fotoKamarMandi || archivePhotos?.fotoKamarMandi || '';
  const fotoRekeningListrik = rec.fotoRekeningListrik || rec.foto_rekening_listrik || rec.foto_rekening_listrik_url || rec.verificationForm?.fotoRekeningListrik || archivePhotos?.fotoRekeningListrik || '';
  const cleanVerificationForm = rec.verificationForm && typeof rec.verificationForm === 'object'
    ? {
        ...rec.verificationForm,
        fotoRuangTamu: '',
        fotoKamarMandi: '',
        fotoRekeningListrik: ''
      }
    : undefined;

  return {
    fotoKkKtp: fotoKk,
    foto_ktp_url: fotoKk,
    fotoDepanRumah: fotoRumah,
    foto_hunian_url: fotoRumah,
    dokumentasiBukti: fotoBukti,
    fotoOps: fotoBukti,
    fotoRuangTamu,
    foto_ruang_tamu: fotoRuangTamu,
    fotoKamarMandi,
    foto_kamar_mandi: fotoKamarMandi,
    fotoRekeningListrik,
    foto_rekening_listrik: fotoRekeningListrik,
    ...(cleanVerificationForm ? { verificationForm: cleanVerificationForm } : {})
  };
}

// Helper to safely write to localStorage, catching QuotaExceededError and freeing legacy keys before triggering warning
export function safeLocalStorageSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e: any) {
    const isQuotaExceeded = 
      e.name === 'QuotaExceededError' ||
      e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      e.code === 22 ||
      e.code === 1014 ||
      (e.message && (
        e.message.toLowerCase().includes('quota') ||
        e.message.toLowerCase().includes('exceeded') ||
        e.message.toLowerCase().includes('full') ||
        e.message.toLowerCase().includes('limit')
      ));

    if (isQuotaExceeded) {
      // Coba bebaskan kunci berat warisan (slrt_records & arsip foto lama) yang kini sudah pindah ke IndexedDB
      try {
        localStorage.removeItem('slrt_records');
        localStorage.removeItem('slrt_local_photos_archive');
        localStorage.setItem(key, value);
        return true;
      } catch (retryErr) {
        console.error(`Gagal menyimpan ke localStorage [Key: ${key}] setelah pembersihan:`, retryErr);
        window.dispatchEvent(new CustomEvent('slrt_storage_full', { detail: { key } }));
      }
    } else {
      console.error(`Gagal menyimpan ke localStorage [Key: ${key}]:`, e);
    }
    return false;
  }
}

// Helper to save a record to local overrides
function saveRecordOverride(rec: SLRTRecord) {
  try {
    const saved = localStorage.getItem('slrt_record_overrides') || '{}';
    const overrides = JSON.parse(saved);
    overrides[rec.id] = stripPhotosFromRecord(rec);
    safeLocalStorageSetItem('slrt_record_overrides', JSON.stringify(overrides));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('slrt_overrides_updated'));
    }
  } catch (e) {
    console.error("Gagal menyimpan override rekaman lokal:", e);
  }
}

// Helper to remove a record from local overrides
function deleteRecordOverride(id: string) {
  try {
    const saved = localStorage.getItem('slrt_record_overrides') || '{}';
    const overrides = JSON.parse(saved);
    if (overrides[id]) {
      delete overrides[id];
    }
    // Clean up any remaining legacy entries as well to recover storage space
    const cleaned: any = {};
    Object.keys(overrides).forEach(key => {
      cleaned[key] = stripPhotosFromRecord(overrides[key]);
    });
    safeLocalStorageSetItem('slrt_record_overrides', JSON.stringify(cleaned));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('slrt_overrides_updated'));
    }
  } catch (e) {
    console.error("Gagal menghapus override rekaman lokal:", e);
  }
}

// Helper to merge cloud records with local overrides
function mergeRecordsWithOverrides(cloudRecords: SLRTRecord[]): SLRTRecord[] {
  try {
    const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
    let deletedIds: string[] = [];
    try { deletedIds = JSON.parse(deletedIdsString); } catch(e) {}

    // Exclude any deleted, deleted-flagged, or deleted-status records from the main cloud list
    const filteredCloud = cloudRecords.filter(rec => {
      if (!rec) return false;
      if (deletedIds.includes(rec.id)) return false;
      if (rec.isDeleted === true || rec.isDeleted === 'true') return false;
      if (rec.statusKunjungan === 'Dihapus' || rec.statusKunjungan === 'DELETED') return false;
      return true;
    });

    const savedOver = localStorage.getItem('slrt_record_overrides');
    if (!savedOver) {
      // Deduplicate filteredCloud by id even if there are no overrides
      const uniqueRecords: SLRTRecord[] = [];
      const seenIds = new Set<string>();
      filteredCloud.forEach(rec => {
        if (!seenIds.has(rec.id)) {
          seenIds.add(rec.id);
          uniqueRecords.push(rec);
        }
      });
      return uniqueRecords;
    }
    const overrides = JSON.parse(savedOver);
    
    const mergedList = [...filteredCloud];

    Object.keys(overrides).forEach(id => {
      // Do not include deleted overrides
      if (deletedIds.includes(id)) {
        return;
      }
      
      const localRec = overrides[id];
      if (localRec && (localRec.isDeleted === true || localRec.isDeleted === 'true' || localRec.statusKunjungan === 'Dihapus' || localRec.statusKunjungan === 'DELETED')) {
        return;
      }

      const existingIndex = mergedList.findIndex(r => r.id === id);
      if (existingIndex !== -1) {
        const cloudRec = mergedList[existingIndex];
        
        // Cloud is source of truth for ground-truth verification!
        // If the cloud is marked as inspected/visited ('Sudah Dikunjungi'),
        // we must NOT downgrade it to 'Belum Dikunjungi' via a stale local override.
        const cloudIsVisited = cloudRec.statusKunjungan === 'Sudah Dikunjungi';
        const localIsVisited = localRec?.statusKunjungan === 'Sudah Dikunjungi';

        const mergedRecord = {
          ...cloudRec,
          ...localRec
        };

        if (cloudIsVisited && !localIsVisited) {
          // Retain ground-truth verification data
          mergedRecord.statusKunjungan = 'Sudah Dikunjungi';
          mergedRecord.statusKeberadaan = cloudRec.statusKeberadaan || localRec.statusKeberadaan || '';
          mergedRecord.tanggalPemeriksaan = cloudRec.tanggalPemeriksaan || localRec.tanggalPemeriksaan;
          mergedRecord.catatanPemeriksa = cloudRec.catatanPemeriksa || localRec.catatanPemeriksa;
          mergedRecord.dokumentasiBukti = cloudRec.dokumentasiBukti || localRec.dokumentasiBukti;
          mergedRecord.namaPendata = cloudRec.namaPendata || localRec.namaPendata;
          mergedRecord.fotoKkKtp = cloudRec.fotoKkKtp || localRec.fotoKkKtp;
          mergedRecord.fotoDepanRumah = cloudRec.fotoDepanRumah || localRec.fotoDepanRumah;
          mergedRecord.fotoRuangTamu = cloudRec.fotoRuangTamu || localRec.fotoRuangTamu;
          mergedRecord.fotoKamarMandi = cloudRec.fotoKamarMandi || localRec.fotoKamarMandi;
          mergedRecord.fotoRekeningListrik = cloudRec.fotoRekeningListrik || localRec.fotoRekeningListrik;
          mergedRecord.foto_hunian_url = cloudRec.foto_hunian_url || localRec.foto_hunian_url;
          mergedRecord.foto_ktp_url = cloudRec.foto_ktp_url || localRec.foto_ktp_url;
          mergedRecord.catatan_pendata = cloudRec.catatan_pendata || localRec.catatan_pendata;
        }

        // Keep cloud photo URLs / base64 strings if local doesn't have them
        if (cloudIsVisited && localIsVisited) {
          if (!mergedRecord.statusKeberadaan && cloudRec.statusKeberadaan) mergedRecord.statusKeberadaan = cloudRec.statusKeberadaan;
          if (!mergedRecord.fotoKkKtp) mergedRecord.fotoKkKtp = cloudRec.fotoKkKtp;
          if (!mergedRecord.fotoDepanRumah) mergedRecord.fotoDepanRumah = cloudRec.fotoDepanRumah;
          if (!mergedRecord.dokumentasiBukti) mergedRecord.dokumentasiBukti = cloudRec.dokumentasiBukti;
          if (!mergedRecord.fotoRuangTamu) mergedRecord.fotoRuangTamu = cloudRec.fotoRuangTamu;
          if (!mergedRecord.fotoKamarMandi) mergedRecord.fotoKamarMandi = cloudRec.fotoKamarMandi;
          if (!mergedRecord.fotoRekeningListrik) mergedRecord.fotoRekeningListrik = cloudRec.fotoRekeningListrik;
          if (!mergedRecord.foto_hunian_url) mergedRecord.foto_hunian_url = cloudRec.foto_hunian_url;
          if (!mergedRecord.foto_ktp_url) mergedRecord.foto_ktp_url = cloudRec.foto_ktp_url;
        }

        mergedList[existingIndex] = normalizeRecord(mergedRecord);
      } else {
        // Completely local record
        if (localRec) {
          mergedList.unshift(normalizeRecord(localRec));
        }
      }
    });

    // Final deduplication to guarantee no duplicate keys/ids in the output list!
    const finalUniqueRecords: SLRTRecord[] = [];
    const finalSeenIds = new Set<string>();
    mergedList.forEach(rec => {
      if (rec && rec.id) {
        if (!finalSeenIds.has(rec.id)) {
          finalSeenIds.add(rec.id);
          finalUniqueRecords.push(rec);
        } else {
          // If we see it again, prefer the one that is visited ('Sudah Dikunjungi')
          const existingIdx = finalUniqueRecords.findIndex(r => r.id === rec.id);
          if (existingIdx !== -1) {
            const existingRec = finalUniqueRecords[existingIdx];
            if (rec.statusKunjungan === 'Sudah Dikunjungi' && existingRec.statusKunjungan !== 'Sudah Dikunjungi') {
              finalUniqueRecords[existingIdx] = rec;
            }
          }
        }
      }
    });

    return finalUniqueRecords;
  } catch (e) {
    console.error("Gagal melakukan merge data lokal dengan awan:", e);
    // Fallback: make sure we still filter the input list in the catch block if possible
    try {
      const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
      const deletedIds = JSON.parse(deletedIdsString);
      const filtered = cloudRecords.filter(r => r && !deletedIds.includes(r.id) && r.statusKunjungan !== 'Dihapus' && r.statusKunjungan !== 'DELETED');
      
      const fallbackUnique: SLRTRecord[] = [];
      const fallbackSeen = new Set<string>();
      filtered.forEach(rec => {
        if (rec && rec.id && !fallbackSeen.has(rec.id)) {
          fallbackSeen.add(rec.id);
          fallbackUnique.push(rec);
        }
      });
      return fallbackUnique;
    } catch (_) {}
    return cloudRecords;
  }
}

// Helper to normalize record properties from various possible client/cloud variations
function normalizeRecord(rec: any): SLRTRecord {
  if (!rec) return rec;
  const id = rec.id || '';

  let fotoKkKtp = rec.fotoKkKtp || rec.foto_ktp_url || rec.foto_kk_ktp || rec.fotokkktp || rec.fotoKk || rec.fotoKtp || '';
  let fotoDepanRumah = rec.fotoDepanRumah || rec.foto_hunian_url || rec.foto_depan_rumah || rec.fotodepanrumah || rec.fotoRumah || '';
  let dokumentasiBukti = rec.dokumentasiBukti || rec.dokumentasibukti || rec.dokumentasi_bukti || rec.dokumentasi || rec.fotoOps || rec.foto_ops || rec.foto_ops_url || '';
  let fotoRuangTamu = rec.fotoRuangTamu || rec.foto_ruang_tamu || rec.foto_ruang_tamu_url || rec.verificationForm?.fotoRuangTamu || '';
  let fotoKamarMandi = rec.fotoKamarMandi || rec.foto_kamar_mandi || rec.foto_kamar_mandi_url || rec.verificationForm?.fotoKamarMandi || '';
  let fotoRekeningListrik = rec.fotoRekeningListrik || rec.foto_rekening_listrik || rec.foto_rekening_listrik_url || rec.verificationForm?.fotoRekeningListrik || '';

  if (id) {
    try {
      let needsSave = false;
      const updatePayload: any = {};
      const cacheVal = photosArchiveCache[id];

      if (fotoKkKtp && (!cacheVal || cacheVal.fotoKkKtp !== fotoKkKtp)) {
        updatePayload.fotoKkKtp = fotoKkKtp;
        needsSave = true;
      }
      if (fotoDepanRumah && (!cacheVal || cacheVal.fotoDepanRumah !== fotoDepanRumah)) {
        updatePayload.fotoDepanRumah = fotoDepanRumah;
        needsSave = true;
      }
      if (dokumentasiBukti && (!cacheVal || cacheVal.dokumentasiBukti !== dokumentasiBukti)) {
        updatePayload.dokumentasiBukti = dokumentasiBukti;
        needsSave = true;
      }
      if (fotoRuangTamu && (!cacheVal || cacheVal.fotoRuangTamu !== fotoRuangTamu)) {
        updatePayload.fotoRuangTamu = fotoRuangTamu;
        needsSave = true;
      }
      if (fotoKamarMandi && (!cacheVal || cacheVal.fotoKamarMandi !== fotoKamarMandi)) {
        updatePayload.fotoKamarMandi = fotoKamarMandi;
        needsSave = true;
      }
      if (fotoRekeningListrik && (!cacheVal || cacheVal.fotoRekeningListrik !== fotoRekeningListrik)) {
        updatePayload.fotoRekeningListrik = fotoRekeningListrik;
        needsSave = true;
      }

      if (needsSave) {
        saveToArchive(id, updatePayload);
      }

      // Restore if empty in current record but available in local photos vault archive cache
      if (cacheVal) {
        if (!fotoKkKtp && cacheVal.fotoKkKtp) {
          fotoKkKtp = cacheVal.fotoKkKtp;
        }
        if (!fotoDepanRumah && cacheVal.fotoDepanRumah) {
          fotoDepanRumah = cacheVal.fotoDepanRumah;
        }
        if (!dokumentasiBukti && cacheVal.dokumentasiBukti) {
          dokumentasiBukti = cacheVal.dokumentasiBukti;
        }
        if (!fotoRuangTamu && cacheVal.fotoRuangTamu) {
          fotoRuangTamu = cacheVal.fotoRuangTamu;
        }
        if (!fotoKamarMandi && cacheVal.fotoKamarMandi) {
          fotoKamarMandi = cacheVal.fotoKamarMandi;
        }
        if (!fotoRekeningListrik && cacheVal.fotoRekeningListrik) {
          fotoRekeningListrik = cacheVal.fotoRekeningListrik;
        }
      }
    } catch (e) {
      console.error("Gagal sinkronisasi arsip foto lokal (IndexedDB Cache):", e);
    }
  }

  const statusKunjungan = rec.statusKunjungan || rec.status_kunjungan || rec.statuskunjungan || 'Belum Dikunjungi';
  const statusKeberadaan = (rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '') as StatusKeberadaanKeluarga | '';
  const tanggalPemeriksaan = rec.tanggalPemeriksaan || rec.tanggal_pemeriksaan || rec.tanggalpemeriksaan || '';
  const catatanPemeriksa = rec.catatanPemeriksa || rec.catatan_pendata || rec.catatan_pemeriksa || rec.catatanpemeriksa || '';
  const namaPendata = rec.namaPendata || rec.nama_pendata || rec.namapendata || rec.namaFasilitator || '';

  // Parse or default Indikator Sosial Ekonomi
  let indikatorSosialEkonomi = rec.indikatorSosialEkonomi || [];
  if (typeof indikatorSosialEkonomi === 'string') {
    try {
      const trimmed = (indikatorSosialEkonomi as string).trim();
      if (trimmed.startsWith('[')) {
        indikatorSosialEkonomi = JSON.parse(trimmed);
      } else {
        indikatorSosialEkonomi = trimmed.split(';').map((s: string) => s.trim()).filter(Boolean);
      }
    } catch (e) {
      indikatorSosialEkonomi = [];
    }
  }
  if (!Array.isArray(indikatorSosialEkonomi)) {
    indikatorSosialEkonomi = [];
  }
  if (indikatorSosialEkonomi.length === 0) {
    if (rec.status?.toLowerCase().includes('sangat')) {
      indikatorSosialEkonomi = [
        "Pendapatan di bawah UMR / tidak menentu",
        "Pekerjaan Kepala Keluarga serabutan / non-formal",
        "Tidak memiliki jaminan kesehatan mandiri"
      ];
    } else if (rec.status?.toLowerCase().includes('miskin')) {
      indikatorSosialEkonomi = [
        "Pendapatan di bawah UMR / tidak menentu",
        "Pekerjaan Kepala Keluarga serabutan / non-formal"
      ];
    } else if (rec.status?.toLowerCase().includes('rentan')) {
      indikatorSosialEkonomi = [
        "Pendapatan di bawah UMR / tidak menentu"
      ];
    }
  }

  // Parse or default Kelayakan Huni
  let kelayakanHuni = rec.kelayakanHuni || [];
  if (typeof kelayakanHuni === 'string') {
    try {
      const trimmed = (kelayakanHuni as string).trim();
      if (trimmed.startsWith('[')) {
        kelayakanHuni = JSON.parse(trimmed);
      } else {
        kelayakanHuni = trimmed.split(';').map((s: string) => s.trim()).filter(Boolean);
      }
    } catch (e) {
      kelayakanHuni = [];
    }
  }
  if (!Array.isArray(kelayakanHuni)) {
    kelayakanHuni = [];
  }
  if (kelayakanHuni.length === 0) {
    if (rec.statusRumah?.toLowerCase().includes('sewa') || rec.statusRumah?.toLowerCase().includes('kontrak')) {
      kelayakanHuni.push("Status tinggal menyewa / sewa bulanan / menumpang keluarga");
    } else if (rec.statusRumah?.toLowerCase().includes('numpang') || rec.statusRumah?.toLowerCase().includes('menumpang')) {
      kelayakanHuni.push("Status tinggal menyewa / sewa bulanan / menumpang keluarga");
    }

    if (rec.jenisPenerangan?.toLowerCase().includes('numpang') || rec.jenisPenerangan?.toLowerCase().includes('tetangga')) {
      kelayakanHuni.push("Penerangan meminjam tetangga / PLN subsidi numpang");
    }

    if (rec.mck?.toLowerCase().includes('tidak layak') || rec.mck?.toLowerCase().includes('umum') || rec.mck?.toLowerCase().includes('kurang')) {
      kelayakanHuni.push("MCK menumpang / umum / tidak layak");
    }
    
    if (id === 'rec-2') {
      kelayakanHuni.push("Atap rumah bocor parah / seng keropos");
    }
  }

  // Parse or default Bantuan Diterima List
  let bantuanDiterimaList = rec.bantuanDiterimaList || [];
  if (typeof bantuanDiterimaList === 'string') {
    try {
      const trimmed = (bantuanDiterimaList as string).trim();
      if (trimmed.startsWith('[')) {
        bantuanDiterimaList = JSON.parse(trimmed);
      } else {
        bantuanDiterimaList = trimmed.split(';').map((s: string) => s.trim()).filter(Boolean);
      }
    } catch (e) {
      bantuanDiterimaList = [];
    }
  }
  if (!Array.isArray(bantuanDiterimaList)) {
    bantuanDiterimaList = [];
  }
  if (bantuanDiterimaList.length === 0 && rec.bantuanDiterima) {
    const rawVal = rec.bantuanDiterima;
    if (rawVal && rawVal !== 'Belum Ada' && rawVal !== 'Belum Terdaftar') {
      bantuanDiterimaList = rawVal.split(',').map((s: string) => s.trim()).filter((s: string) => s && s.toLowerCase() !== 'belum ada');
    }
  }

  // Generate fallback Status History
  let statusHistory = rec.statusHistory || [];
  if (typeof statusHistory === 'string') {
    try {
      const trimmed = (statusHistory as string).trim();
      if (trimmed.startsWith('[')) {
        statusHistory = JSON.parse(trimmed);
      } else {
        statusHistory = [];
      }
    } catch (e) {
      statusHistory = [];
    }
  }
  if (!Array.isArray(statusHistory)) {
    statusHistory = [];
  }
  if (statusHistory.length === 0) {
    statusHistory = [
      {
        status: 'Dibuat',
        timestamp: rec.hariTanggal || 'Senin, 01 Juni 2026',
        note: rec.diinputOleh === 'Warga' ? 'Aduan dilaporkan mandiri oleh warga melalui web portal.' : 'Aduan diregistrasi secara resmi oleh Petugas Admin Dinas Sosial Kota Tanjungbalai.',
        updatedBy: rec.diinputOleh === 'Warga' ? rec.namaKlien : 'Admin Dinsos'
      }
    ];

    if (rec.namaFasilitator && rec.namaFasilitator !== '-') {
      statusHistory.push({
        status: 'Ditugaskan',
        timestamp: rec.hariTanggal || 'Senin, 01 Juni 2026',
        note: `Ditugaskan secara otomatis kepada Petugas Fasilitator Wilayah: ${rec.namaFasilitator}.`,
        updatedBy: 'Sistem SLRT'
      });
    }

    if (statusKunjungan === 'Sudah Dikunjungi') {
      statusHistory.push({
        status: 'Diverifikasi',
        timestamp: rec.tanggalPemeriksaan || 'Kamis, 04 Juni 2026',
        note: catatanPemeriksa || 'Kunjungan rumah & verifikasi 18 instrumen kelayakan di lapangan dinyatakan selesai dan sah.',
        updatedBy: namaPendata || rec.namaFasilitator || 'Fasilitator Lapangan'
      });
    }
  }

  // Parse or resolve latitude and longitude
  let latitude = rec.latitude !== undefined ? Number(rec.latitude) : undefined;
  let longitude = rec.longitude !== undefined ? Number(rec.longitude) : undefined;

  if (latitude === undefined || longitude === undefined || isNaN(latitude) || isNaN(longitude) || latitude === 0 || longitude === 0) {
    const kel = rec.kelurahan || '';
    const center = KELURAHAN_COORDS[kel] || { lat: 2.9645, lng: 99.8005 };

    // Simple deterministic hash based on name to spread visual coordinates slightly
    const hashString = rec.namaKlien || id || '';
    let hashVal = 0;
    for (let i = 0; i < hashString.length; i++) {
      hashVal += hashString.charCodeAt(i);
    }
    const angle = ((hashVal * 17) % 360) * Math.PI / 180;
    const radius = 0.0012 * ((hashVal % 10) / 10 + 0.3); // spread out up to 130 meters

    latitude = Number((center.lat + Math.sin(angle) * radius).toFixed(6));
    longitude = Number((center.lng + Math.cos(angle) * radius).toFixed(6));
  }

  return {
    ...rec,
    statusKunjungan,
    statusKeberadaan,
    status_keberadaan: statusKeberadaan,
    fotoKkKtp,
    fotoDepanRumah,
    dokumentasiBukti,
    fotoRuangTamu,
    fotoKamarMandi,
    fotoRekeningListrik,
    foto_ktp_url: fotoKkKtp,
    foto_hunian_url: fotoDepanRumah,
    catatan_pendata: catatanPemeriksa,
    tanggalPemeriksaan,
    catatanPemeriksa,
    namaPendata,
    indikatorSosialEkonomi,
    kelayakanHuni,
    bantuanDiterimaList,
    statusHistory,
    latitude,
    longitude
  };
}

// Map CSV header variants to SLRTRecord keys
const CSV_HEADER_MAP: Record<string, keyof SLRTRecord> = {
  'id dokumen': 'id',
  'id': 'id',
  'nama klien / penerima': 'namaKlien',
  'nama klien': 'namaKlien',
  'nama': 'namaKlien',
  'kecamatan': 'kecamatan',
  'kelurahan': 'kelurahan',
  'alamat lengkap klien': 'alamatKlien',
  'alamat lengkap': 'alamatKlien',
  'alamat': 'alamatKlien',
  'no telepon / wa': 'noTelpon',
  'no telpon / wa': 'noTelpon',
  'no telepon': 'noTelpon',
  'no telpon': 'noTelpon',
  'kelengkapan berkas kependudukan': 'dokumen',
  'kelengkapan berkas': 'dokumen',
  'dokumen': 'dokumen',
  'status kesejahteraan (dtks)': 'status',
  'status dtks': 'status',
  'status kesejahteraan': 'status',
  'status': 'status',
  'estimasi penghasilan bulanan': 'pendapatanPerbulan',
  'pendapatan perbulan': 'pendapatanPerbulan',
  'pendapatan': 'pendapatanPerbulan',
  'status kepemilikan rumah': 'statusRumah',
  'status rumah': 'statusRumah',
  'sumber penerangan utama': 'jenisPenerangan',
  'sumber penerangan': 'jenisPenerangan',
  'jenis penerangan': 'jenisPenerangan',
  'penerangan': 'jenisPenerangan',
  'kondisi fasilitas sanitasi mck': 'mck',
  'kondisi mck': 'mck',
  'fasilitas mck': 'mck',
  'mck': 'mck',
  'bantuan sosial diterima': 'bantuanDiterima',
  'bantuan diterima': 'bantuanDiterima',
  'bantuan sosial': 'bantuanDiterima',
  'bantuan': 'bantuanDiterima',
  'masalah / deskripsi kasus': 'jenisPengaduan',
  'masalah': 'jenisPengaduan',
  'deskripsi kasus': 'jenisPengaduan',
  'jenis pengaduan': 'jenisPengaduan',
  'jenis layanan rujukan': 'jenisLayanan',
  'jenis layanan': 'jenisLayanan',
  'layanan': 'jenisLayanan',
  'sumber input awal': 'diinputOleh',
  'sumber input': 'diinputOleh',
  'diinput oleh': 'diinputOleh',
  'diinputoleh': 'diinputOleh',
  'tanggal input / registrasi': 'hariTanggal',
  'tanggal input': 'hariTanggal',
  'tanggal registrasi': 'hariTanggal',
  'haritanggal': 'hariTanggal',
  'hari tanggal': 'hariTanggal',
  'fasilitator lapangan': 'namaFasilitator',
  'nama fasilitator': 'namaFasilitator',
  'nama pendata': 'namaPendata',
  'namapendata': 'namaPendata',
  'tanggal verifikasi lapangan (audit)': 'tanggalPemeriksaan',
  'tanggal verifikasi': 'tanggalPemeriksaan',
  'tanggalpemeriksaan': 'tanggalPemeriksaan',
  'catatan petugas lapangan (verifikasi)': 'catatanPemeriksa',
  'catatan pemeriksa': 'catatanPemeriksa',
  'catatandata': 'catatanPemeriksa',
  'status verifikasi kunjungan': 'statusKunjungan',
  'status kunjungan': 'statusKunjungan',
  'statuskunjungan': 'statusKunjungan',
  'foto kk / ktp': 'fotoKkKtp',
  'foto kk': 'fotoKkKtp',
  'foto depan rumah': 'fotoDepanRumah',
  'foto depan': 'fotoDepanRumah',
  'dokumentasi bukti': 'dokumentasiBukti',
  'bukti': 'dokumentasiBukti',
  'indikator kerentanan sosial ekonomi': 'indikatorSosialEkonomi',
  'indikator sosial ekonomi': 'indikatorSosialEkonomi',
  'kerentanan sosial ekonomi': 'indikatorSosialEkonomi',
  'kondisi fisik hunian': 'kelayakanHuni',
  'kelayakan huni': 'kelayakanHuni',
  'kelayakan rumah': 'kelayakanHuni',
  'program bantuan diterima list': 'bantuanDiterimaList',
  'bantuan diterima list': 'bantuanDiterimaList',
  'daftar bantuan diterima': 'bantuanDiterimaList'
};

// Help parse a CSV line considering double quoted sub-segments containing commas
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export default function App() {
  // State for database records
  const [records, setRecords] = useState<SLRTRecord[]>(() => {
    const saved = localStorage.getItem('slrt_records');
    // Skip synchronous JSON.parse + 3500x normalize on mount if legacy localStorage blob is large;
    // initializeOfflineCache() will migrate and load it asynchronously right after initial paint.
    if (saved && saved.length > 200000) {
      return [];
    }
    let loaded: SLRTRecord[] = INITIAL_RECORDS;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          loaded = parsed;
        }
      } catch (err) {}
    }

    const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
    try {
      const deletedIds = JSON.parse(deletedIdsString);
      if (Array.isArray(deletedIds) && deletedIds.length > 0) {
        loaded = loaded.filter(rec => 
          !deletedIds.includes(rec.id) && 
          !rec.isDeleted && 
          (rec as any).isDeleted !== 'true' && 
          rec.statusKunjungan !== 'Dihapus' && 
          rec.statusKunjungan !== 'DELETED'
        );
      } else {
        loaded = loaded.filter(rec => 
          !rec.isDeleted && 
          (rec as any).isDeleted !== 'true' && 
          rec.statusKunjungan !== 'Dihapus' && 
          rec.statusKunjungan !== 'DELETED'
        );
      }
    } catch (e) {
      loaded = loaded.filter(rec => 
        !rec.isDeleted && 
        (rec as any).isDeleted !== 'true' && 
        rec.statusKunjungan !== 'Dihapus' && 
        rec.statusKunjungan !== 'DELETED'
      );
    }
    return mergeRecordsWithOverrides(loaded.map(normalizeRecord));
  });

  // Flag to prevent initial empty/demo state from overwriting IndexedDB cache before loadRecordsCache completes
  const recordsCacheReadyRef = useRef(false);
  const [photosCacheVersion, setPhotosCacheVersion] = useState(0);
  const [visibleListLimit, setVisibleListLimit] = useState(50);

  // State to track if browser storage quota is exceeded
  const [isStorageExceeded, setIsStorageExceeded] = useState(false);

  useEffect(() => {
    const handleStorageFull = () => {
      setIsStorageExceeded(true);
    };
    window.addEventListener('slrt_storage_full', handleStorageFull);
    return () => {
      window.removeEventListener('slrt_storage_full', handleStorageFull);
    };
  }, []);

  // User Authentication & Role Perspective
  const [userRole, setUserRole] = useState<'admin' | 'facilitator' | 'warga'>(() => {
    const saved = localStorage.getItem('slrt_user_role');
    const role = (saved as 'admin' | 'facilitator' | 'warga') || 'admin';
    return role;
  });

  // Active secure session state
  const [session, setSession] = useState<{
    role: 'admin' | 'facilitator' | 'warga';
    email?: string;
    name?: string;
    nik?: string;
    id?: string;
    regionKecamatan?: string;
    regionKelurahan?: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('slrt_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Registered Field Facilitators state
  const [facilitators, setFacilitators] = useState<FacilitatorUser[]>(() => {
    const saved = localStorage.getItem('slrt_facilitators');
    let fList = INITIAL_FACILITATORS;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          fList = parsed;
        }
      } catch (err) {}
    }
    
    // Filter out deleted facilitators
    try {
      const deletedFasString = localStorage.getItem('slrt_deleted_facilitator_ids') || '[]';
      const deletedFasIds = JSON.parse(deletedFasString);
      if (Array.isArray(deletedFasIds) && deletedFasIds.length > 0) {
        fList = fList.filter((f: any) => f && !deletedFasIds.includes(f.id));
      }
    } catch (e) {
      console.error("Gagal menyaring petugas lapangan yang dihapus:", e);
    }

    const savedOverrides = localStorage.getItem('slrt_status_overrides');
    if (savedOverrides) {
      try {
        const overrides = JSON.parse(savedOverrides);
        return fList.map((f: any) => {
          if (f && overrides[f.id]) {
            return { ...f, status: overrides[f.id] };
          }
          return f;
        });
      } catch (e) {
        console.error("Error parsing local overrides:", e);
      }
    }
    return fList;
  });

  const GOOGLE_SHEETS_API_URL = "https://script.google.com/macros/s/AKfycbx475qL3YoVQoDJQ4vtOIMIpjPforxxnXRm8R8dONc_lpE31ks0PleiQvcDJ7WVwURpog/exec";

  // Helper to fetch with a specified timeout (default 90 seconds) to prevent premature abort when downloading 60MB+ dataset from Google Apps Script
  const fetchWithTimeout = async (resource: string, options: RequestInit & { timeout?: number; retries?: number } = {}) => {
    const { timeout = 90000, retries = 1, ...rest } = options;
    let attempt = 0;
    while (attempt <= retries) {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(resource, {
          ...rest,
          signal: controller.signal
        });
        clearTimeout(id);
        return response;
      } catch (error) {
        clearTimeout(id);
        if (attempt < retries) {
          attempt++;
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
        throw error;
      }
    }
    throw new Error("Fetch failed");
  };

  // Reconcile list of facilitators with administrative status overrides
  const getReconciledFacilitators = (rawFacs: FacilitatorUser[]): FacilitatorUser[] => {
    let filteredFacs = rawFacs;
    try {
      const deletedFasString = localStorage.getItem('slrt_deleted_facilitator_ids') || '[]';
      const deletedFasIds = JSON.parse(deletedFasString);
      if (Array.isArray(deletedFasIds) && deletedFasIds.length > 0) {
        filteredFacs = rawFacs.filter(f => f && !deletedFasIds.includes(f.id));
      }
    } catch (e) {
      console.error("Gagal menyaring petugas lapangan yang dihapus:", e);
    }

    const savedOverrides = localStorage.getItem('slrt_status_overrides');
    if (!savedOverrides) return filteredFacs;
    try {
      const overrides = JSON.parse(savedOverrides);
      return filteredFacs.map(f => {
        if (f && overrides[f.id]) {
          return { ...f, status: overrides[f.id] };
        }
        return f;
      });
    } catch (e) {
      console.error("Gagal merekonsoliasi status kustom:", e);
      return filteredFacs;
    }
  };

  // State for synchronization status
  const [cloudLoading, setCloudLoading] = useState(false);
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);
  const [overridesVersion, setOverridesVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setOverridesVersion(v => v + 1);
    window.addEventListener('slrt_overrides_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('slrt_overrides_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Count local overrides pending cloud synchronization confirmation
  const unsyncedCount = useMemo(() => {
    try {
      const savedOver = localStorage.getItem('slrt_record_overrides');
      if (!savedOver) return 0;
      const overrides = JSON.parse(savedOver);
      return Object.keys(overrides).length;
    } catch (e) {
      return 0;
    }
  }, [records, overridesVersion, cloudLoading]);

  // Synchronize all offline changes to Google Sheets
  const handleSyncAllOfflineChanges = async () => {
    try {
      const savedOver = localStorage.getItem('slrt_record_overrides');
      if (!savedOver) return;
      const overrides = JSON.parse(savedOver);
      const keys = Object.keys(overrides);
      if (keys.length === 0) {
        alert("Seluruh data Anda telah sepenuhnya tersinkronisasi dengan database awan Google Sheets!");
        return;
      }
      
      setCloudLoading(true);
      let success = 0;
      for (const id of keys) {
        const rec = overrides[id];
        try {
          const archivePhotos = photosArchiveCache[id];
          const photoFields = buildPhotoSyncPayload(rec, archivePhotos);

          const statusKeberadaanSync = rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '';
          const payload = {
            ...rec,
            statusKeberadaan: statusKeberadaanSync,
            status_keberadaan: statusKeberadaanSync,
            ...photoFields
          };

          await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
            method: "POST",
            mode: "no-cors",
            headers: {
              "Content-Type": "text/plain"
            },
            body: JSON.stringify({
              action: 'syncRecord',
              data: payload
            })
          });
          // Remove from offline overrides list since it has been successfully dispatched
          deleteRecordOverride(id);
          success++;
        } catch (e) {
          console.error("Gagal sinkronisasi data ID:", id, e);
        }
      }
      
      // Force refresh of initial data from cloud which also prunes matches
      await refreshFromCloud(false, true);
      
      alert(`✓ Sinkronisasi Berhasil!\nBerhasil mengirimkan ${success} dari ${keys.length} data perubahan lokal langsung ke Google Sheets secara real-time.`);
    } catch (e) {
      console.error(e);
      alert("Gagal melakukan sinkronisasi data luring. Silakan periksa koneksi internet Anda.");
    } finally {
      setCloudLoading(false);
    }
  };

  // Force clean sync from cloud: clears local browser overrides so that clean, real-time values from other PCs are loaded instantly
  const handleForceSynchronizeFromCloud = async () => {
    const confirmClear = window.confirm(
      "⚠️ PERINGATAN RE-SINKRONISASI COLD-FORCE:\n\n" +
      "Tindakan ini akan menghapus salinan data lokal, daftar luring yang tertunda, dan seluruh overrides pada browser ini, " +
      "kemudian menenggelamkan/mendownload data asli dan terbaru yang ada di database pusat Google Sheets.\n\n" +
      "Gunakan ini jika Anda ingin melihat perubahan instan yang dikirim dari komputer/PC lain secara bersih.\n\n" +
      "Apakah Anda yakin ingin melanjutkan?"
    );
    if (!confirmClear) return;

    setCloudLoading(true);
    try {
      // Clear local states and storage overrides
      await clearRecordsCache();
      localStorage.removeItem('slrt_record_overrides');
      localStorage.removeItem('slrt_deleted_record_ids');
      setIsStorageExceeded(false);
      
      // Reset states
      setSelectedRecordId(null);
      
      // Pull fresh data
      const roleParam = encodeURIComponent(userRole || 'admin');
      const facParam = encodeURIComponent(session?.name || '');
      const response = await fetchWithTimeout(`${GOOGLE_SHEETS_API_URL}?action=getInitialData&role=${roleParam}&facilitator=${facParam}`);
      if (response.ok) {
        const json = await response.json();
        if (json.records && Array.isArray(json.records)) {
          const normalized = json.records.filter((rec: any) => {
            return !rec.isDeleted && 
                   rec.isDeleted !== 'true' && 
                   rec.statusKunjungan !== 'Dihapus' && 
                   rec.statusKunjungan !== 'DELETED';
          }).map(normalizeRecord);
          
          recordsCacheReadyRef.current = true;
          setRecords(normalized);
          saveRecordsCache(stripPhotosFromRecordList(normalized));
        }
        
        if (json.facilitators && Array.isArray(json.facilitators)) {
          const reconciled = getReconciledFacilitators(json.facilitators);
          setFacilitators(reconciled);
          safeLocalStorageSetItem('slrt_facilitators', JSON.stringify(reconciled));
        }
        
        const now = new Date();
        setLastCloudSync(now.toLocaleTimeString('id-ID'));
        alert("✓ Sinkronisasi Paksa Berhasil!\nSeluruh cache telah dinetralkan dan data murni yang terbaru dari Google Sheets sukses dimuat.");
      } else {
        alert("Gagal menghubungi Google Sheets central. Mohon periksa kembali API URL Google Apps Script Anda.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat menyinkronkan data pusat. Pastikan koneksi internet stabil.");
    } finally {
      setCloudLoading(false);
    }
  };

  // Parse User Agent to get friendly device info
  const getDeviceDetails = () => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return "Android HP/Tablet";
    if (/iPad|iPhone|iPod/.test(ua)) return "iOS Apple Device";
    if (/windows/i.test(ua)) return "Windows PC";
    if (/macintosh/i.test(ua)) return "macOS Apple PC";
    if (/linux/i.test(ua)) return "Linux System";
    return "Perangkat Tidak Teridentifikasi (" + navigator.platform + ")";
  };

  const fetchedPhotoIdsRef = useRef<Set<string>>(new Set());

  // Synchronize initial data from Google Sheets database (facilitators + records)
  const refreshFromCloud = async (showNotification: boolean = false, isSilent: boolean = false) => {
    if (!isSilent) {
      setCloudLoading(true);
    }
    try {
      const roleParam = encodeURIComponent(userRole || 'admin');
      const facParam = encodeURIComponent(session?.name || '');
      const response = await fetchWithTimeout(`${GOOGLE_SHEETS_API_URL}?action=getInitialData&role=${roleParam}&facilitator=${facParam}`);
      if (response.ok) {
        const json = await response.json();
        if (json.records && Array.isArray(json.records)) {
          fetchedPhotoIdsRef.current.clear();
          const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
          let deletedIds: string[] = [];
          try {
            deletedIds = JSON.parse(deletedIdsString);
          } catch (e) {}

          const filtered = json.records.filter((rec: any) => {
            return !deletedIds.includes(rec.id) && 
                   !rec.isDeleted && 
                   rec.isDeleted !== 'true' && 
                   rec.statusKunjungan !== 'Dihapus' && 
                   rec.statusKunjungan !== 'DELETED';
          });
          const normalized = filtered.map(normalizeRecord);

          // Clean up local overrides that have successfully integrated/synced to the cloud
          const savedOver = localStorage.getItem('slrt_record_overrides');
          if (savedOver) {
            try {
              const overrides = JSON.parse(savedOver);
              let overridesChanged = false;
              normalized.forEach((cloudRec: any) => {
                if (cloudRec && cloudRec.id && overrides[cloudRec.id]) {
                  // If the record exists in the cloud dataset, it has arrived in Google Sheets.
                  // We can safely prune the local override so the offline pending count decreases.
                  delete overrides[cloudRec.id];
                  overridesChanged = true;
                }
              });
              if (overridesChanged) {
                const cleanedOver: any = {};
                Object.keys(overrides).forEach(k => {
                  cleanedOver[k] = stripPhotosFromRecord(overrides[k]);
                });
                safeLocalStorageSetItem('slrt_record_overrides', JSON.stringify(cleanedOver));
              }
            } catch (pruneErr) {
              console.error("Gagal melakukan pemangkasan override:", pruneErr);
            }
          }

          // If the cloud records are empty (e.g. brand new spreadsheet), we seed/initialize with INITIAL_RECORDS once.
          // Otherwise, we use and trust the synced cloud dataset as the absolute source of truth to avoid resurrecting deleted entities.
          let recordsToMerge = [...normalized];
          if (recordsToMerge.length === 0) {
            const cachedList = await loadRecordsCache();
            if (!cachedList || cachedList.length === 0) {
              recordsToMerge = [...INITIAL_RECORDS];
            }
          }

          const merged = mergeRecordsWithOverrides(recordsToMerge);
          recordsCacheReadyRef.current = true;
          setRecords(merged);
          saveRecordsCache(stripPhotosFromRecordList(merged));
        }
        if (json.facilitators && Array.isArray(json.facilitators)) {
          let facsToProcess = [...json.facilitators];
          if (facsToProcess.length === 0) {
            const locallyRecordedFacs = localStorage.getItem('slrt_facilitators');
            if (!locallyRecordedFacs || locallyRecordedFacs === '[]') {
              facsToProcess = [...INITIAL_FACILITATORS];
            }
          }

          const reconciled = getReconciledFacilitators(facsToProcess);
          setFacilitators(reconciled);
          safeLocalStorageSetItem('slrt_facilitators', JSON.stringify(reconciled));
        }
        const now = new Date();
        setLastCloudSync(now.toLocaleTimeString('id-ID'));
        if (showNotification) {
          alert("✓ Sinkronisasi Berhasil!\nSeluruh data akun pendata dan laporan pengaduan berhasil tersinkronisasi offline/online secara real-time dari Google Sheets.");
        }
      } else {
        if (showNotification) {
          alert(
            "⚠️ Ukuran Data Google Sheets Melebihi Batas 50 MB (Error 404):\n\n" +
            "Total tumpukan foto Base64 di Spreadsheet Anda telah mencapai > 60 MB sehingga ditolak oleh batas respon tunggal Google Apps Script.\n\n" +
            "SOLUSI: Buka menu 'Panduan', salin kode Apps Script terbaru (fitur On-Demand Photo Loading ~750 KB), lalu Deploy Versi Baru di Google Sheets Anda."
          );
        }
      }
    } catch (err: any) {
      console.warn("Gagal terhubung dengan database cloud Google Sheets, sistem beralih menggunakan basis data lokal offline:", err);
      if (showNotification) {
        if (err?.name === 'AbortError') {
          alert("Koneksi ke Google Sheets membutuhkan waktu lebih lama dari biasanya (Timeout 90 Detik saat memproses 2.500+ data beserta foto).\n\nSistem tetap berjalan aman menggunakan cache lokal. Silakan perbarui kode Apps Script di menu 'Panduan' agar ukuran unduhan turun dari 60 MB menjadi ~750 KB (< 2 detik).");
        } else {
          alert(
            "Gagal memuat sekaligus dari Google Sheets karena ukuran arsip foto di Spreadsheet telah melebihi 60 MB (batas maksimal respon Google Apps Script adalah 50 MB).\n\n" +
            "👉 Cara Mengatasi (1 Menit):\n" +
            "1. Buka menu 'Panduan' di aplikasi ini & Salin Kode Skrip terbaru.\n" +
            "2. Tempel di Ekstensi > Apps Script pada Google Sheet Anda.\n" +
            "3. Klik Deploy > Kelola Deployment > Edit > Versi Baru > Deploy.\n\n" +
            "(Sistem saat ini tetap aman menggunakan cache lokal)."
          );
        }
      }
    } finally {
      setCloudLoading(false);
    }
  };

  // Synchronize on startup
  useEffect(() => {
    let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;
    async function initializeOfflineCache() {
      // 1. Run backward-compatible migration from LocalStorage to IndexedDB (including slrt_records)
      await migrateLocalStorageToIndexedDB();

      // 2. Load cached records FIRST so UI renders immediately without waiting for photo cache/cleanup
      const cachedRecords = await loadRecordsCache();
      if (cachedRecords && cachedRecords.length > 0) {
        let deletedIds: string[] = [];
        try {
          deletedIds = JSON.parse(localStorage.getItem('slrt_deleted_record_ids') || '[]');
        } catch (e) {}
        const filteredCached = cachedRecords.filter((rec: any) =>
          !deletedIds.includes(rec.id) &&
          !rec.isDeleted &&
          rec.isDeleted !== 'true' &&
          rec.statusKunjungan !== 'Dihapus' &&
          rec.statusKunjungan !== 'DELETED'
        );
        const restored = mergeRecordsWithOverrides(filteredCached.map(normalizeRecord));
        recordsCacheReadyRef.current = true;
        setRecords(restored);
      } else {
        recordsCacheReadyRef.current = true;
        setRecords(prev => (prev.length > 0 ? prev.map(normalizeRecord) : INITIAL_RECORDS.map(normalizeRecord)));
      }

      // 3. Load photo cache in background without re-normalizing all 3500+ records
      loadPhotosToCache().then(() => {
        setPhotosCacheVersion(v => v + 1);
      }).catch(() => {});

      // 4. Defer periodic archive cleanup by 5s so startup never stalls
      cleanupTimer = setTimeout(() => {
        cleanUpArchive(45).catch(() => {});
      }, 5000);

      // 5. Defer background cloud sync slightly so browser finishes initial page load instantly
      syncTimer = setTimeout(() => {
        refreshFromCloud(false, true);
      }, 600);
    }
    
    initializeOfflineCache();
    return () => {
      if (cleanupTimer) clearTimeout(cleanupTimer);
      if (syncTimer) clearTimeout(syncTimer);
    };
  }, []);

  // Form input states for Authentication Gate
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authUsername, setAuthUsername] = useState(''); // for admin
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Sign up mode toggle for facilitator gate
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Field inputs for facilitator registration Form
  const [regName, setRegName] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regKec, setRegKec] = useState('Datuk Bandar');
  const [regKel, setRegKel] = useState('Pahang');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regSuccess, setRegSuccess] = useState<string | null>(null);

  // Save facilitators and session
  useEffect(() => {
    safeLocalStorageSetItem('slrt_facilitators', JSON.stringify(facilitators));
  }, [facilitators]);

  useEffect(() => {
    if (session) {
      safeLocalStorageSetItem('slrt_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('slrt_session');
    }
  }, [session]);

  // Handle automatic select of first kelurahan when registration kecamatan changes
  useEffect(() => {
    if (TANJUNGBALAI_LOCATIONS[regKec]) {
      setRegKel(TANJUNGBALAI_LOCATIONS[regKec][0]);
    }
  }, [regKec]);

  // Verification dialog & form states
  const [selectedVerifierRecord, setSelectedVerifierRecord] = useState<SLRTRecord | null>(null);
  const [showVerifierModal, setShowVerifierModal] = useState(false);
  const [verifierNotes, setVerifierNotes] = useState('');
  const [verifierPhoto, setVerifierPhoto] = useState('https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&q=80&w=400');
  const [verifierDate, setVerifierDate] = useState('');
  const [verifierNamaPendata, setVerifierNamaPendata] = useState('');
  const [verifierFotoKkKtp, setVerifierFotoKkKtp] = useState('');
  const [verifierFotoDepanRumah, setVerifierFotoDepanRumah] = useState('');
  const [verifierLat, setVerifierLat] = useState<number | null>(null);
  const [verifierLng, setVerifierLng] = useState<number | null>(null);
  const [photoResolutionMode, setPhotoResolutionMode] = useState<'standard' | 'high'>(() => {
    const saved = localStorage.getItem('slrt_photo_resolution_mode');
    return (saved === 'standard' || saved === 'high') ? saved : 'standard';
  });

  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('slrt_auto_sync_enabled');
    return saved === 'true'; // Default to false (disabled) to save maximum mobile internet data
  });

  const [formLatitude, setFormLatitude] = useState<number | null>(null);
  const [formLongitude, setFormLongitude] = useState<number | null>(null);

  const changePhotoResolutionMode = (mode: 'standard' | 'high') => {
    setPhotoResolutionMode(mode);
    safeLocalStorageSetItem('slrt_photo_resolution_mode', mode);
  };

  const toggleAutoSync = () => {
    const newVal = !autoSyncEnabled;
    setAutoSyncEnabled(newVal);
    safeLocalStorageSetItem('slrt_auto_sync_enabled', newVal ? 'true' : 'false');
  };

  // Set up periodic auto sync based on autoSyncEnabled (every 5 minutes / 300,000 ms)
  useEffect(() => {
    if (!autoSyncEnabled) return;

    const syncInterval = setInterval(() => {
      refreshFromCloud(false, true);
    }, 300000); // 5 minutes to drastically save data usage

    return () => clearInterval(syncInterval);
  }, [autoSyncEnabled]);

  const memoizedVerifierFotoKkKtp = useMemo(() => {
    return getSafeBase64Url(verifierFotoKkKtp);
  }, [verifierFotoKkKtp]);

  const memoizedVerifierFotoDepanRumah = useMemo(() => {
    return getSafeBase64Url(verifierFotoDepanRumah);
  }, [verifierFotoDepanRumah]);

  const memoizedVerifierPhoto = useMemo(() => {
    return getSafeBase64Url(verifierPhoto);
  }, [verifierPhoto]);
  const [selectedFacilitatorFilter, setSelectedFacilitatorFilter] = useState<string>('all');
  const [selectedPendataFilter, setSelectedPendataFilter] = useState<string>('all');

  // Link and auto-filter display based on the currently logged-in facilitator account name
  useEffect(() => {
    // Default to 'all' to allow all facilitators to view and verify any item in the queue list (as requested)
    setSelectedFacilitatorFilter('all');
    
    // Auto-fill formFasilitator with the logged-in facilitator's/officer's name
    if (session?.name) {
      setFormFasilitator(session.name);
    }
  }, [userRole, session]);
  const [visiblePasswords, setVisiblePasswords] = useState<{[key: string]: boolean}>({});

  // Real Camera States for Real-time capture & Geotagting
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraFacingMode, setCameraFacingMode] = useState<'user' | 'environment'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [onPhotoCapture, setOnPhotoCapture] = useState<((photoDataUrl: string) => void) | null>(null);
  const [cameraTargetName, setCameraTargetName] = useState<string>('');

  // Warga Portal Specific Input form / search
  const [wargaSearchQuery, setWargaSearchQuery] = useState('');
  const [wargaAddNama, setWargaAddNama] = useState('');
  const [wargaAddKecamatan, setWargaAddKecamatan] = useState('Datuk Bandar');
  const [wargaAddKelurahan, setWargaAddKelurahan] = useState('Pahang');
  const [wargaAddAlamat, setWargaAddAlamat] = useState('');
  const [wargaAddPhone, setWargaAddPhone] = useState('');
  const [wargaAddPengaduan, setWargaAddPengaduan] = useState('');
  const [wargaAddPekerjaan, setWargaAddPekerjaan] = useState('');
  const [wargaAddNik, setWargaAddNik] = useState('');
  const [wargaAddNamaKuasa, setWargaAddNamaKuasa] = useState('-');
  const [wargaAddDokumen, setWargaAddDokumen] = useState('KK, KTP');
  const [wargaAddStatus, setWargaAddStatus] = useState('Miskin');
  const [wargaAddBantuanDiterima, setWargaAddBantuanDiterima] = useState('Belum Ada');
  const [wargaAddStatusRumah, setWargaAddStatusRumah] = useState('Milik Sendiri');
  const [wargaAddJenisPenerangan, setWargaAddJenisPenerangan] = useState('PLN Bersubsidi 450W');
  const [wargaAddMck, setWargaAddMck] = useState('Sendiri Layak');
  const [wargaAddPendapatanPerbulan, setWargaAddPendapatanPerbulan] = useState('');
  const [wargaAddJenisLayanan, setWargaAddJenisLayanan] = useState('');
  const [wargaAddIndikatorSosialEkonomi, setWargaAddIndikatorSosialEkonomi] = useState<string[]>([]);
  const [wargaAddKelayakanHuni, setWargaAddKelayakanHuni] = useState<string[]>([]);
  const [wargaAddBantuanDiterimaList, setWargaAddBantuanDiterimaList] = useState<string[]>([]);
  const [wargaFormSuccess, setWargaFormSuccess] = useState<string | null>(null);

  const [backgroundSyncStatus, setBackgroundSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [syncingTargetName, setSyncingTargetName] = useState<string>('');

  // State for active tabs: 'all-records' | 'add-record' | 'smart-parser' | 'help' | 'dashboard-summary' | 'facilitators'
  const [activeTab, setActiveTab ] = useState<'all-records' | 'add-record' | 'smart-parser' | 'help' | 'dashboard-summary' | 'facilitators'>('all-records');

  // State for filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKecamatan, setFilterKecamatan] = useState('');
  const [filterKelurahan, setFilterKelurahan] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterKunjungan, setFilterKunjungan] = useState(''); // filter by visit status
  const [filterKeberadaan, setFilterKeberadaan] = useState(''); // filter by family presence status
  const [filterStartMonth, setFilterStartMonth] = useState('');
  const [filterStartYear, setFilterStartYear] = useState('');
  const [filterEndMonth, setFilterEndMonth] = useState('');
  const [filterEndYear, setFilterEndYear] = useState('');
  const [filterVerifStartDate, setFilterVerifStartDate] = useState('');
  const [filterVerifEndDate, setFilterVerifEndDate] = useState('');
  const [filterBulanBerjalan, setFilterBulanBerjalan] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Selected Record state
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  // Google Sheets integration helper state
  const [syncingRecordId, setSyncingRecordId] = useState<string | null>(null);
  const [photoFetchStatus, setPhotoFetchStatus] = useState<'idle' | 'loading' | 'legacy_script' | 'empty' | 'error'>('idle');
  // Master-detail full-page navigation, pagination, and responsive drawer state
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUtilityPanel, setShowUtilityPanel] = useState(false);
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);
  const savedListScrollYRef = useRef<number>(0);
  const PAGE_SIZE = 24;

  // Input states (Form State)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formFasilitator, setFormFasilitator] = useState('');
  const [formKecamatan, setFormKecamatan] = useState('Datuk Bandar');
  const [formKelurahan, setFormKelurahan] = useState('Pahang');
  const [formHariTanggal, setFormHariTanggal] = useState('');
  const [formNamaKlien, setFormNamaKlien] = useState('');
  const [formNik, setFormNik] = useState('');
  const [isWargaNikFocused, setIsWargaNikFocused] = useState(false);
  const [isFormNikFocused, setIsFormNikFocused] = useState(false);
  const [isRegNikFocused, setIsRegNikFocused] = useState(false);
  const [formPekerjaanKrt, setFormPekerjaanKrt] = useState('');
  const [formNamaKuasa, setFormNamaKuasa] = useState('-');
  const [formAlamatKlien, setFormAlamatKlien] = useState('');
  const [formNoTelpon, setFormNoTelpon] = useState('');
  const [formDokumen, setFormDokumen] = useState('KK, KTP');
  const [formStatus, setFormStatus] = useState('Miskin');
  const [formBantuanDiterima, setFormBantuanDiterima] = useState('Belum Ada');
  const [formStatusRumah, setFormStatusRumah] = useState('Milik Sendiri');
  const [formJenisPenerangan, setFormJenisPenerangan] = useState('PLN Bersubsidi 450W');
  const [formMck, setFormMck] = useState('Sendiri Layak');
  const [formPendapatanPerbulan, setFormPendapatanPerbulan] = useState('');
  const [formJenisPengaduan, setFormJenisPengaduan] = useState('');
  const [formJenisLayanan, setFormJenisLayanan] = useState('');
  const [formIndikatorSosialEkonomi, setFormIndikatorSosialEkonomi] = useState<string[]>([]);
  const [formKelayakanHuni, setFormKelayakanHuni] = useState<string[]>([]);
  const [formBantuanDiterimaList, setFormBantuanDiterimaList] = useState<string[]>([]);

  // Automatically acquire coordinate geolocation on opening "Input Kunjungan Baru"
  useEffect(() => {
    if (activeTab === 'add-record' && !editingId) {
      // It is a new record creation, fetch the client's current location immediately
      getGeotagCoordinates().then(geo => {
        setFormLatitude(geo.latitude);
        setFormLongitude(geo.longitude);
      }).catch(err => {
        console.error("Gagal mendapatkan koordinat otomatis:", err);
      });
    }
  }, [activeTab, editingId]);

  // Viewport/context auto-scroll on transitioning to 'Add Record' or opening 'Verifier' modal
  useEffect(() => {
    if (activeTab === 'add-record') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

  useEffect(() => {
    if (showVerifierModal) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // If there's an internal scrollable panel for the verifier modal (e.g. max-h-[90vh] overflow-y-auto), reset its scroll position too
      const timer = setTimeout(() => {
        const verifierInnerElement = document.querySelector('#verifier-modal > div');
        if (verifierInnerElement) {
          verifierInnerElement.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [showVerifierModal]);

  // Synchronize from central database whenever user opens the statistics summary tab to ensure latest numbers on hosting
  useEffect(() => {
    if (activeTab === 'dashboard-summary') {
      refreshFromCloud(false, true);
    }
  }, [activeTab]);

  // Raw Chat Copy-paste parser tool states
  const [rawText, setRawText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<Partial<SLRTRecord> | null>(null);
  const [parseStatusMsg, setParseStatusMsg] = useState('');

  // Dialog notifications / copy triggers
  const [copiedRecordId, setCopiedRecordId] = useState<'list' | 'tbl' | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showDeleteFacilitatorConfirm, setShowDeleteFacilitatorConfirm] = useState<string | null>(null);

  // Auto-save changes to IndexedDB (bebas batas 5MB LocalStorage sehingga 3.500+ data tidak memicu QuotaExceededError)
  useEffect(() => {
    if (!recordsCacheReadyRef.current) return;
    saveRecordsCache(stripPhotosFromRecordList(records));
  }, [records]);

  useEffect(() => {
    safeLocalStorageSetItem('slrt_user_role', userRole);
  }, [userRole]);

  // Adjust kelurahan list automatically when form kecamatan changes
  useEffect(() => {
    if (TANJUNGBALAI_LOCATIONS[formKecamatan]) {
      setFormKelurahan(TANJUNGBALAI_LOCATIONS[formKecamatan][0]);
    }
  }, [formKecamatan]);

  // Handle format of Hari/Tanggal automatically
  const handleAutoDate = (dateString: string) => {
    if (!dateString) return;
    try {
      const date = new Date(dateString);
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const indonedianDay = days[date.getDay()];
      const dayNum = date.getDate().toString().padStart(2, '0');
      const indonesianMonth = months[date.getMonth()];
      const year = date.getFullYear();
      
      setFormHariTanggal(`${indonedianDay}, ${dayNum} ${indonesianMonth} ${year}`);
    } catch (e) {
      // Keep manual values
    }
  };

  // ==========================================
  // AUTHENTICATION & LOGIN PROCESSORS
  // ==========================================

  // 1. Admin Login Submission (Credentials check: Username: STEMPEL KITO, Password: STEMPELKITO9102)
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError("Harap lengkapi semua bidang login.");
      return;
    }

    if (authUsername.trim() === 'STEMPEL KITO' && authPassword.trim() === 'STEMPELKITO9102') {
      const newSession = {
        role: 'admin' as const,
        name: 'Administrator STEMPEL KITO',
        email: 'admin@tanjungbalaikota.go.id'
      };
      setSession(newSession);
      setUserRole('admin');
      setActiveTab('all-records');
      setAuthUsername('');
      setAuthPassword('');
      setAuthError(null);
      alert("Autentikasi Berhasil! Selamat datang di Master Web Dashboard STEMPEL KITO Pemerintah Kota Tanjungbalai.");
    } else {
      setAuthError("Kredensial Administrator tidak valid. Pastikan Username dan Password sesuai.");
    }
  };

  // 2. Facilitator Login Submission with Live Google Sheets Verification
  const handleFacilitatorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError("Harap lengkapi Email dan Password.");
      return;
    }

    setCloudLoading(true);
    let currentFacs = facilitators;
    try {
      // Use fetchWithTimeout (8s timeout) to prevent infinite hanging under weak cellular network
      const response = await fetchWithTimeout(`${GOOGLE_SHEETS_API_URL}?action=getInitialData`);
      if (response.ok) {
        const json = await response.json();
        if (json.facilitators && Array.isArray(json.facilitators)) {
          let facsToProcess = [...json.facilitators];
          if (facsToProcess.length === 0) {
            const locallyRecordedFacs = localStorage.getItem('slrt_facilitators');
            if (!locallyRecordedFacs || locallyRecordedFacs === '[]') {
              facsToProcess = [...INITIAL_FACILITATORS];
            }
          }
          const reconciled = getReconciledFacilitators(facsToProcess);
          currentFacs = reconciled;
          setFacilitators(reconciled);
          safeLocalStorageSetItem('slrt_facilitators', JSON.stringify(reconciled));
        }
        if (json.records && Array.isArray(json.records)) {
          const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
          let deletedIds: string[] = [];
          try {
            deletedIds = JSON.parse(deletedIdsString);
          } catch (e) {}

          const filtered = json.records.filter((rec: any) => {
            return !deletedIds.includes(rec.id) && 
                   !rec.isDeleted && 
                   rec.isDeleted !== 'true' && 
                   rec.statusKunjungan !== 'Dihapus' && 
                   rec.statusKunjungan !== 'DELETED';
          });
          const normalized = filtered.map(normalizeRecord);

          let recordsToMerge = [...normalized];
          if (recordsToMerge.length === 0) {
            const cachedList = await loadRecordsCache();
            if (!cachedList || cachedList.length === 0) {
              recordsToMerge = [...INITIAL_RECORDS];
            }
          }

          const merged = mergeRecordsWithOverrides(recordsToMerge);
          recordsCacheReadyRef.current = true;
          setRecords(merged);
          saveRecordsCache(stripPhotosFromRecordList(merged));
        }
        const now = new Date();
        setLastCloudSync(now.toLocaleTimeString('id-ID'));
      }
    } catch (err: any) {
      console.warn("Gagal sinkron data cloud saat login, memproses dengan data luring offline lokal:", err);
      // Give clear & friendly user feedback that the system is safely falling back to local cached credentials
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      if (isTimeout) {
        alert("💡 Koneksi Google Sheets lambat/terputus.\nSistem otomatis beralih ke Mode Luring (Offline) agar Anda tetap dapat login menggunakan akun lokal terdaftar.");
      }
    } finally {
      setCloudLoading(false);
    }

    const matched = currentFacs.find(f => f.email.trim().toLowerCase() === authEmail.trim().toLowerCase());
    if (!matched) {
      setAuthError("Surel/Email tidak ditemukan dalam sistem. Jika Anda baru, silakan lakukan Registrasi terlebih dahulu.");
      return;
    }

    if (matched.password !== authPassword.trim()) {
      setAuthError("Kata sandi / Password salah. Silakan coba kembali dengan teliti.");
      return;
    }

    // Verify approval status
    if (matched.status === 'PENDING_APPROVAL') {
      setAuthError("⚠️ AKSES DITOLAK: Pendaftaran Anda masih dalam status 'PENDING_APPROVAL' (Menunggu Tinjauan). Harap hubungi Administrator Dinsos untuk aktivasi akun.");
      return;
    }

    if (matched.status === 'REJECTED') {
      setAuthError("❌ AKSES DIKUNCI: Pendaftaran Anda berstatus 'DITOLAK' oleh Dinas Sosial. Silakan hubungi admin pusat.");
      return;
    }

    // Success login
    const newSession = {
      role: 'facilitator' as const,
      email: matched.email,
      name: matched.name,
      nik: matched.nik,
      id: matched.id,
      regionKecamatan: matched.regionKecamatan,
      regionKelurahan: matched.regionKelurahan
    };
    setSession(newSession);
    setUserRole('facilitator');
    setActiveTab('all-records');
    setAuthEmail('');
    setAuthPassword('');
    setAuthError(null);
    alert(`Autentikasi Berhasil! Selamat bekerja di lapangan, Fasilitator ${matched.name}.`);
  };

  // 3. Facilitator New Registration / Sign-Up Submission (Initial status: PENDING_APPROVAL)
  const handleFacilitatorRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setRegSuccess(null);

    if (!regName.trim() || !regNik.trim() || !regPhone.trim() || !regEmail.trim() || !regPassword.trim()) {
      setAuthError("Mohon lengkapi seluruh formulir registrasi.");
      return;
    }

    if (regNik.trim().length !== 16 || !/^\d+$/.test(regNik.trim())) {
      setAuthError("NIK / ID Pegawai wajib berupa tepat 16 digit angka.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setAuthError("Konfirmasi password tidak cocok dengan password.");
      return;
    }

    setCloudLoading(true);
    let currentFacs = facilitators;
    try {
      // Sync facilitators from cloud to guarantee duplication check is 100% accurate across all devices
      const response = await fetchWithTimeout(`${GOOGLE_SHEETS_API_URL}?action=getInitialData`);
      if (response.ok) {
        const json = await response.json();
        if (json.facilitators && Array.isArray(json.facilitators)) {
          const reconciled = getReconciledFacilitators(json.facilitators);
          currentFacs = reconciled;
          setFacilitators(reconciled);
          safeLocalStorageSetItem('slrt_facilitators', JSON.stringify(reconciled));
        }
      }
    } catch (err) {
      console.warn("Gagal mengecek tumpukan data awan saat registrasi, melanjutkan secara lokal:", err);
    } finally {
      setCloudLoading(false);
    }

    // Check NIK duplication or Email duplication
    const hasEmail = currentFacs.some(f => f.email.toLowerCase() === regEmail.trim().toLowerCase());
    if (hasEmail) {
      setAuthError("Email ini sudah terdaftar dalam sistem. Gunakan email lain atau login kembali.");
      return;
    }

    const hasNik = currentFacs.some(f => f.nik === regNik.trim());
    if (hasNik) {
      setAuthError("Nomor NIK ini sudah terdaftar dalam sistem.");
      return;
    }

    const today = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const createdDateString = `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

    const newFacilitator: FacilitatorUser = {
      id: `fac-${Date.now()}`,
      name: regName.trim(),
      nik: regNik.trim(),
      regionKecamatan: regKec,
      regionKelurahan: regKel,
      phone: regPhone.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword.trim(),
      status: 'PENDING_APPROVAL', // Mandatory initial state for registration review
      createdAt: createdDateString
    };

    setCloudLoading(true);
    try {
      // Post registration down to Google Sheets database including current parsed device details
      await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain"
        },
        body: JSON.stringify({
          action: 'registerFacilitator',
          data: {
            ...newFacilitator,
            perangkat: getDeviceDetails()
          }
        })
      });

      // Under mode: "no-cors", the fetch resolves successfully once the request has been dispatched.
      setFacilitators(prev => [...prev, newFacilitator]);
      setRegSuccess(`Registrasi sukses untuk "${regName}"! Akun Anda kini tercatat online di Google Sheets dengan status PENDING_APPROVAL. Silakan hubungi Administrator Dinsos untuk aktivasi.`);
    } catch (err) {
      console.error("Cloud registration failed:", err);
      // Fallback local registration
      setFacilitators(prev => [...prev, newFacilitator]);
      setRegSuccess(`Registrasi sukses (offline/lokal) untuk "${regName}"! Akun Anda kini tersimpan dalam cache lokal dengan status PENDING_APPROVAL.`);
    } finally {
      setCloudLoading(false);
    }

    // Clear registration fields
    setRegName('');
    setRegNik('');
    setRegPhone('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    setIsRegisterMode(false); // return to login area for feedback
  };

  // 4. Admin Action: Approve/Reject Facilitator Status with Google Sheets update
  const handleUpdateFacilitatorStatus = async (id: string, newStatus: 'APPROVED' | 'REJECTED') => {
    const matched = facilitators.find(f => f.id === id);

    // Save the status override locally so it cannot be reverted by background synchronization
    try {
      const savedOverrides = localStorage.getItem('slrt_status_overrides');
      const overrides = savedOverrides ? JSON.parse(savedOverrides) : {};
      overrides[id] = newStatus;
      safeLocalStorageSetItem('slrt_status_overrides', JSON.stringify(overrides));
    } catch (e) {
      console.error("Gagal menyimpan override status lokal:", e);
    }

    setFacilitators(prev => prev.map(f => {
      if (f.id === id) {
        return { ...f, status: newStatus };
      }
      return f;
    }));
    
    // Sync status change directly to Google Sheets database (bypassing CORS)
    try {
      await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain"
        },
        body: JSON.stringify({
          action: 'updateFacilitatorStatus',
          id: id,
          status: newStatus
        })
      });
    } catch (err) {
      console.error("Gagal sinkron status fasilitas ke cloud:", err);
    }

    const label = newStatus === 'APPROVED' ? 'DISETUJUI (Aktif)' : 'DITOLAK (Nonaktif)';
    alert(`Fasilitator "${matched?.name || ''}" berhasil diubah status menjadi: ${label}`);
  };

  // 5. Admin Action: Delete Facilitator Account with Google Sheets update
  const handleDeleteFacilitator = async (id: string) => {
    // Save to local deleted facilitator list to prevent cloud sync restoring it
    try {
      const deletedFasString = localStorage.getItem('slrt_deleted_facilitator_ids') || '[]';
      const deletedFasIds = JSON.parse(deletedFasString);
      if (!deletedFasIds.includes(id)) {
        deletedFasIds.push(id);
        safeLocalStorageSetItem('slrt_deleted_facilitator_ids', JSON.stringify(deletedFasIds));
      }
    } catch (e) {
      console.error("Gagal menyimpan ID fasilitator terhapus:", e);
    }

    // Purge any local status override for this deleted accounts
    try {
      const savedOverrides = localStorage.getItem('slrt_status_overrides');
      if (savedOverrides) {
        const overrides = JSON.parse(savedOverrides);
        delete overrides[id];
        safeLocalStorageSetItem('slrt_status_overrides', JSON.stringify(overrides));
      }
    } catch (e) {
      console.error("Gagal menghapus override status lokal:", e);
    }

    setFacilitators(prev => prev.filter(f => f.id !== id));
    
    // Delete facilitator from Google Sheets database (bypassing CORS)
    try {
      await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain"
        },
        body: JSON.stringify({
          action: 'deleteFacilitator',
          id: id
        })
      });
    } catch (err) {
      console.error("Gagal menghapus fasilitas di database cloud:", err);
    }
    
    alert("Akun Fasilitator berhasil dihapus dari sistem.");
  };

  // Preloaded templates for Smart Parser testing
  const SMART_PARSER_SAMPLES = [
    {
      label: "Format Laporan WhatsApp 1",
      text: `LAPORAN PENGADUAN STEMPEL KITO
Nama Fasilitator: M. Riza Syahputra
Kelurahan: Sijambi
Kecamatan: Datuk Bandar
Hari/Tanggal: Rabu, 03 Juni 2026
Nama Klien: Khairuddin Harahap
Pekerjaan KRT: Penarik Becak Motor
Nama Kuasa: - (Langsung)
Alamat Klien: Jl. Jend. Sudirman Gg. Setia No. 89, Sijambi
No Telpon: 081299002211
Dokumen: KK, KTP, Surat Diagnosa Rumah Sakit
Status: Sangat Miskin
Bantuan: Belum Ada
Status Rumah: Menumpang (Milik Keluarga)
Penerangan: PLN Bersubsidi 450W
MCK: Sendiri Kurang Layak
Pendapatan: Rp 500.000 / bulan
Pengaduan: Klien menderita penyakit stroke ringan selama 1 tahun, kesulitan dalam membeli obat-obatan rutin. Memohon dialihkan ke KIS PBI karena KIS mandiri terblokir denda.
Layanan: Pengusulan peralihan KIS Mandiri ke KIS APBD (Penerima Bantuan Iuran) Kota Tanjungbalai.`
    },
    {
      label: "Format Narasi / Chat Acak",
      text: `Selamat siang Admin STEMPEL Kito Tanjungbalai, saya fasilitator Halimah ingin melaporkan kunjungan hari ini Kamis tanggal 4 Juni 2026.
Tadi saya mengunjungi ibu klien yang bernama Rosmawati di Kelurahan Sirantau, Kecamatan Datuk Bandar. Alamat lengkapnya di Gg. Bersama No. 3A, Sirantau. Beliau ini seorang janda (Pekerjaan KRT: Penjual Kue Keliling), untuk kuasa tidak ada (langsung sendiri). No hp yang bisa dihubungi: 081377884455.
Dokumen yang dia siapkan ada KK sama KTP. Kondisi ekonominya Sangat Miskin. Belum ada dapat bantuan pkh atau bpnt sama sekali, kasihan sekali. Rumahnya statusnya masih sewa bulanan. Untuk listrik beliau pakai PLN Bersubsidi. Urusan MCK di rumah itu tidak layak karena sumurnya sering keruh dan toiletnya rusak. Pendapatan perbulan hanya sekitar Rp 600.000.
Ibu Rosmawati mengadu karena anaknya yang umur 12 tahun tidak bisa melanjutkan sekolah ke jenjang SMP karena biaya masuk sekolah dan peralatan yang mahal. Dia ingin mengajukan Layanan bantuan beasiswa siswa kurang mampu atau Kartu Indonesia Pintar (KIP) serta bantuan sosial DTKS.`
    }
  ];

  // Raw Chat parsing engine
  const handleParseRawText = () => {
    if (!rawText.trim()) {
      setParseStatusMsg("Silakan masukkan teks laporan terlebih dahulu.");
      return;
    }

    const lines = rawText.split('\n');
    const result: Partial<SLRTRecord> = {
      namaFasilitator: '',
      kelurahan: '',
      kecamatan: '',
      hariTanggal: '',
      namaKlien: '',
      pekerjaanKrt: '',
      namaKuasa: '-',
      alamatKlien: '',
      noTelpon: '',
      dokumen: '',
      status: 'Miskin',
      bantuanDiterima: 'Belum Ada',
      statusRumah: 'Milik Sendiri',
      jenisPenerangan: 'PLN Bersubsidi 450W',
      mck: 'Sendiri Layak',
      pendapatanPerbulan: '',
      jenisPengaduan: '',
      jenisLayanan: ''
    };

    const getMatch = (regexes: RegExp[], line: string): string | null => {
      for (const regex of regexes) {
        const match = line.match(regex);
        if (match && match[1]) {
          return match[1].trim();
        }
      }
      return null;
    };

    lines.forEach(line => {
      const fas = getMatch([/Fasilitator\s*:\s*(.*)/i, /Nama Fasilitator\s*:\s*(.*)/i, /Fasil\s*:\s*(.*)/i, /fasilitator\s*([a-zA-Z\s.]+)/i], line);
      if (fas && !result.namaFasilitator) result.namaFasilitator = fas;

      const kel = getMatch([/Kelurahan\s*:\s*(.*)/i, /Kel\s*:\s*(.*)/i, /kelurahan\s*([a-zA-Z\s]+)/i], line);
      if (kel && !result.kelurahan) result.kelurahan = kel;

      const kec = getMatch([/Kecamatan\s*:\s*(.*)/i, /Kec\s*:\s*(.*)/i, /kecamatan\s*([a-zA-Z\s]+)/i], line);
      if (kec && !result.kecamatan) result.kecamatan = kec;

      const htg = getMatch([/Hari\/Tanggal\s*:\s*(.*)/i, /Tanggal\s*:\s*(.*)/i, /Hari\/Tgl\s*:\s*(.*)/i, /tanggal\s*([0-9a-zA-Z\s,]+)/i], line);
      if (htg && !result.hariTanggal) result.hariTanggal = htg;

      const kli = getMatch([/Nama Klien\s*:\s*(.*)/i, /Klien\s*:\s*(.*)/i, /klien bernama\s*([a-zA-Z\s.]+)/i, /Nama\s*:\s*(.*)/i], line);
      if (kli && !result.namaKlien) result.namaKlien = kli;

      const pek = getMatch([/Pekerjaan KRT\s*:\s*(.*)/i, /Pekerjaan\s*:\s*(.*)/i, /pekerjaan\s*([a-zA-Z\s/]+)/i], line);
      if (pek && !result.pekerjaanKrt) result.pekerjaanKrt = pek;

      const kua = getMatch([/Nama Kuasa\s*:\s*(.*)/i, /Kuasa\s*:\s*(.*)/i, /diwakilkan oleh\s*(.*)/i, /diwakilkan kepada\s*(.*)/i], line);
      if (kua && !result.namaKuasa) result.namaKuasa = kua;

      const alm = getMatch([/Alamat Klien\s*:\s*(.*)/i, /Alamat\s*:\s*(.*)/i, /alamat lengkapnya\s*di\s*(.*)/i, /alamat\s*di\s*(.*)/i], line);
      if (alm && !result.alamatKlien) result.alamatKlien = alm;

      const tel = getMatch([/No Telpon\s*:\s*(.*)/i, /No HP\s*:\s*(.*)/i, /No hp\/telepon\s*:\s*(.*)/i, /hp\s*:\s*([0-9\-\s]+)/i, /No\s*Telpon\/HP\s*:\s*(.*)/i], line);
      if (tel && !result.noTelpon) result.noTelpon = tel;

      const dok = getMatch([/Dokumen\s*:\s*(.*)/i, /Berkas\s*:\s*(.*)/i, /dokumen yang dibawa\s*([a-zA-Z,\s]+)/i, /dokumen berupa\s*(.*)/i], line);
      if (dok && !result.dokumen) result.dokumen = dok;

      const stt = getMatch([/Status Klien\s*:\s*(.*)/i, /Status\s*:\s*(.*)/i, /kondisi ekonominya\s*([a-zA-Z\s]+)/i], line);
      if (stt && !result.status) result.status = stt;

      const ban = getMatch([/Bantuan yang Sudah Diperoleh\s*:\s*(.*)/i, /Bantuan\s*:\s*(.*)/i, /sudah dapat\s*bantuan\s*([a-zA-Z,\s\/]+)/i, /menerima bantuan\s*(.*)/i], line);
      if (ban && !result.bantuanDiterima) result.bantuanDiterima = ban;

      const srm = getMatch([/Status Rumah\s*:\s*(.*)/i, /Rumah\s*:\s*(.*)/i, /status rumah\s*sebagai\s*(.*)/i, /rumah tinggal\s*([a-zA-Z\s]+)/i], line);
      if (srm && !result.statusRumah) result.statusRumah = srm;

      const pen = getMatch([/Jenis Penerangan\s*:\s*(.*)/i, /Penerangan\s*:\s*(.*)/i, /listrik\s*([a-zA-Z0-9\s]+)/i, /listrik pakai\s*(.*)/i], line);
      if (pen && !result.jenisPenerangan) result.jenisPenerangan = pen;

      const mck_match = getMatch([/MCK\s*:\s*(.*)/i, /toilet\s*([a-zA-Z\s]+)/i, /kondisi MCK\s*(.*)/i], line);
      if (mck_match && !result.mck) result.mck = mck_match;

      const pen_bul = getMatch([/Pendapatan Perbulan\s*:\s*(.*)/i, /Pendapatan\s*:\s*(.*)/i, /gaji perbulan\s*(.*)/i, /penghasilan\s*(.*)/i], line);
      if (pen_bul && !result.pendapatanPerbulan) result.pendapatanPerbulan = pen_bul;

      const peng = getMatch([/Jenis Pengaduan\s*:\s*(.*)/i, /Pengaduan\s*:\s*(.*)/i, /mengeluh karena\s*(.*)/i, /mengadu karena\s*(.*)/i], line);
      if (peng && !result.jenisPengaduan) result.jenisPengaduan = peng;

      const lay = getMatch([/Jenis Layanan yang Diinginkan\s*:\s*(.*)/i, /Layanan\s*:\s*(.*)/i, /layanan berupa\s*(.*)/i, /usulan layanan\s*(.*)/i], line);
      if (lay && !result.jenisLayanan) result.jenisLayanan = lay;
    });

    // Fallbacks
    if (!result.namaKlien) {
      const matchKlien = rawText.match(/(?:nama klien|klien bernama|klien)\s*:\s*([a-zA-Z\s.]+)/i);
      if (matchKlien && matchKlien[1]) result.namaKlien = matchKlien[1].trim();
    }
    if (!result.kelurahan) {
      const matchKel = rawText.match(/(?:kelurahan|kel)\s*([a-zA-Z\s]+?)(?:,|$|\n)/i);
      if (matchKel && matchKel[1]) result.kelurahan = matchKel[1].trim();
    }
    if (!result.kecamatan) {
      const matchKec = rawText.match(/(?:kecamatan|kec)\s*([a-zA-Z\s]+?)(?:,|$|\n)/i);
      if (matchKec && matchKec[1]) result.kecamatan = matchKec[1].trim();
    }

    setParsedPreview(result);
    setParseStatusMsg("Berhasil menganalisis data secara otomatis!");
  };

  // Apply parsed results to state
  const applyParsedDataToForm = () => {
    if (!parsedPreview) return;

    setFormFasilitator(parsedPreview.namaFasilitator || '');
    setFormKecamatan(Object.keys(TANJUNGBALAI_LOCATIONS).includes(parsedPreview.kecamatan || '') ? (parsedPreview.kecamatan || 'Datuk Bandar') : 'Datuk Bandar');
    setFormKelurahan(parsedPreview.kelurahan || 'Pahang');
    setFormHariTanggal(parsedPreview.hariTanggal || '');
    setFormNamaKlien(parsedPreview.namaKlien || '');
    let parsedNik = parsedPreview.nik || '';
    if (!parsedNik && parsedPreview.dokumen) {
      const match = parsedPreview.dokumen.match(/NIK:\s*(\d{16})/i);
      if (match) {
        parsedNik = match[1];
      }
    }
    setFormNik(parsedNik);
    setFormPekerjaanKrt(parsedPreview.pekerjaanKrt || '');
    setFormNamaKuasa(parsedPreview.namaKuasa || '-');
    setFormAlamatKlien(parsedPreview.alamatKlien || '');
    setFormNoTelpon(parsedPreview.noTelpon || '');
    setFormDokumen(parsedPreview.dokumen || 'KK, KTP');
    setFormStatus(parsedPreview.status || 'Miskin');
    setFormBantuanDiterima(parsedPreview.bantuanDiterima || 'Belum Ada');
    setFormStatusRumah(parsedPreview.statusRumah || 'Milik Sendiri');
    setFormJenisPenerangan(parsedPreview.jenisPenerangan || 'PLN Bersubsidi 450W');
    setFormMck(parsedPreview.mck || 'Sendiri Layak');
    setFormPendapatanPerbulan(parsedPreview.pendapatanPerbulan || '');
    setFormJenisPengaduan(parsedPreview.jenisPengaduan || '');
    setFormJenisLayanan(parsedPreview.jenisLayanan || '');

    setEditingId(null);
    setActiveTab('add-record');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Check if case-insensitive keywords for high-priority are in text description
  const checkIsHighPriority = (text: string | undefined): boolean => {
    if (!text) return false;
    const lower = text.toLowerCase();
    return lower.includes('darurat') || lower.includes('stroke') || lower.includes('butuh segera');
  };

  // Submit form handler
  const handleSubmitRecord = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formNamaKlien.trim() || !formFasilitator.trim() || !formKelurahan.trim()) {
      alert("Harap lengkapi setidaknya Nama Fasilitator, Kelurahan, dan Nama Klien.");
      return;
    }

    const cleanNik = formNik.trim();
    if (!cleanNik) {
      alert("⚠️ NIK Klien wajib diisi!");
      return;
    }
    if (cleanNik.length !== 16 || !/^\d+$/.test(cleanNik)) {
      alert("⚠️ NIK Klien harus tepat 16 digit angka.");
      return;
    }

    const isDuplicate = records.some(r => r.nik === cleanNik && r.id !== editingId);
    if (isDuplicate) {
      const dupRec = records.find(r => r.nik === cleanNik && r.id !== editingId);
      alert(`⚠️ Duplikasi NIK Terdeteksi!\n\nNIK (${cleanNik}) sudah terdaftar atas nama "${dupRec?.namaKlien}" (Kelurahan ${dupRec?.kelurahan}, Status Kunjungan: ${dupRec?.statusKunjungan || 'Belum Dikunjungi'}).\n\nHarap periksa kembali NIK yang dimasukkan.`);
      return;
    }

    const existingRec = editingId ? records.find(r => r.id === editingId) : null;

    // Build or update statusHistory
    let statusHistory = existingRec?.statusHistory ? [...existingRec.statusHistory] : [];
    
    if (!existingRec) {
      // Creation phase
      const dateString = formHariTanggal.trim() || (() => {
        const today = new Date();
        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const months = [
          'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
          'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        return `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
      })();
      statusHistory = [
        {
          status: 'Dibuat',
          timestamp: typeof dateString === 'function' ? dateString() : dateString,
          note: 'Aduan diregistrasi secara resmi oleh Petugas Admin Dinas Sosial Kota Tanjungbalai.',
          updatedBy: session?.name || 'Admin Dinsos'
        }
      ];
      if (formFasilitator.trim()) {
        statusHistory.push({
          status: 'Ditugaskan',
          timestamp: typeof dateString === 'function' ? dateString() : dateString,
          note: `Ditugaskan secara otomatis kepada Fasilitator: ${formFasilitator.trim()}.`,
          updatedBy: session?.name || 'Admin Dinsos'
        });
      }
    } else {
      // Update phase
      const today = new Date();
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const todayFormatted = `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

      if (existingRec.namaFasilitator !== formFasilitator.trim() && formFasilitator.trim()) {
        statusHistory.push({
          status: 'Ditugaskan',
          timestamp: todayFormatted,
          note: `Penugasan dialihkan dari ${existingRec.namaFasilitator || 'Tanpa Fasilitator'} kepada ${formFasilitator.trim()}.`,
          updatedBy: session?.name || 'Admin Dinsos'
        });
      }
    }

    const compiledRecord: SLRTRecord = {
      id: editingId || `rec-${Date.now()}`,
      namaFasilitator: formFasilitator.trim(),
      kelurahan: formKelurahan.trim(),
      kecamatan: formKecamatan,
      hariTanggal: formHariTanggal.trim() || (() => {
        const today = new Date();
        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const months = [
          'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
          'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        return `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
      })(),
      namaKlien: formNamaKlien.trim(),
      nik: cleanNik,
      pekerjaanKrt: formPekerjaanKrt.trim() || '-',
      namaKuasa: formNamaKuasa.trim() || '-',
      alamatKlien: formAlamatKlien.trim() || '-',
      noTelpon: formNoTelpon.trim() || '-',
      dokumen: formDokumen.trim() ? (formDokumen.trim().includes('(NIK:') ? formDokumen.trim() : `${formDokumen.trim()} (NIK: ${cleanNik})`) : `KK, KTP (NIK: ${cleanNik})`,
      status: formStatus,
      bantuanDiterima: formBantuanDiterimaList.length > 0 ? formBantuanDiterimaList.join(', ') : 'Belum Ada',
      statusRumah: formStatusRumah,
      jenisPenerangan: formJenisPenerangan,
      mck: formMck,
      pendapatanPerbulan: formPendapatanPerbulan.trim() || 'Tidak Tetap/Kerja Serabutan',
      jenisPengaduan: formJenisPengaduan.trim(),
      jenisLayanan: formJenisLayanan.trim() || 'Rujukan Bantuan Sosial',
      isHighPriority: checkIsHighPriority(formJenisPengaduan.trim()),
      
      // Keep existing role/status properties if editing, or default to initial state
      statusKunjungan: existingRec ? existingRec.statusKunjungan : 'Belum Dikunjungi',
      tanggalPemeriksaan: existingRec?.tanggalPemeriksaan,
      catatanPemeriksa: existingRec?.catatanPemeriksa,
      dokumentasiBukti: existingRec?.dokumentasiBukti,
      fotoKkKtp: existingRec?.fotoKkKtp,
      fotoDepanRumah: existingRec?.fotoDepanRumah,
      foto_hunian_url: existingRec?.foto_hunian_url,
      foto_ktp_url: existingRec?.foto_ktp_url,
      namaPendata: formFasilitator.trim() || existingRec?.namaPendata,
      catatan_pendata: existingRec?.catatan_pendata,
      diinputOleh: existingRec ? existingRec.diinputOleh : 'Admin',
      latitude: formLatitude !== null ? formLatitude : (existingRec?.latitude !== undefined ? existingRec.latitude : undefined),
      longitude: formLongitude !== null ? formLongitude : (existingRec?.longitude !== undefined ? existingRec.longitude : undefined),
      
      // New fields
      indikatorSosialEkonomi: formIndikatorSosialEkonomi,
      kelayakanHuni: formKelayakanHuni,
      bantuanDiterimaList: formBantuanDiterimaList,
      statusHistory
    };

    if (editingId) {
      setRecords(prev => prev.map(rec => rec.id === editingId ? compiledRecord : rec));
      setSelectedRecordId(editingId);
      setEditingId(null);
    } else {
      setRecords(prev => [compiledRecord, ...prev]);
      setSelectedRecordId(compiledRecord.id);
    }

    saveRecordOverride(compiledRecord);

    // Auto-sync directly to Google Sheets database in the background
    handleSyncToGoogleSheets(compiledRecord, true);

    resetForm();
    setActiveTab('all-records');
    setIsDetailViewOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset form
  const resetForm = () => {
    setEditingId(null);
    setFormFasilitator(session?.name || '');
    setFormHariTanggal('');
    setFormNamaKlien('');
    setFormNik('');
    setFormPekerjaanKrt('');
    setFormNamaKuasa('-');
    setFormAlamatKlien('');
    setFormNoTelpon('');
    setFormDokumen('KK, KTP');
    setFormStatus('Miskin');
    setFormBantuanDiterima('Belum Ada');
    setFormStatusRumah('Milik Sendiri');
    setFormJenisPenerangan('PLN Bersubsidi 450W');
    setFormMck('Sendiri Layak');
    setFormPendapatanPerbulan('');
    setFormJenisPengaduan('');
    setFormJenisLayanan('');
    setFormIndikatorSosialEkonomi([]);
    setFormKelayakanHuni([]);
    setFormBantuanDiterimaList([]);
    setFormLatitude(null);
    setFormLongitude(null);
  };

  // Global-like in-memory cache variable inside App closure to prevent GPS hardware wait lag on consecutive captures
  const cachedGeotagCoordinatesRef = useRef<{ latitude: number; longitude: number; timestamp: string; address: string } | null>(null);

  // Silent automatic GPS coordinate pre-fetching & continuous background high-accuracy tracking on startup
  useEffect(() => {
    let watchId: number | null = null;
    if (navigator.geolocation) {
      // 1. Initial high-accuracy capture
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const today = new Date();
          const timestampStr = today.toLocaleString('id-ID') + ' WIB';
          cachedGeotagCoordinatesRef.current = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            timestamp: timestampStr,
            address: 'GPS Akurasi Tinggi Lapangan'
          };
        },
        () => {},
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );

      // 2. Continuous high-accuracy watcher to refine active GPS coordinates dynamically
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const today = new Date();
          const timestampStr = today.toLocaleString('id-ID') + ' WIB';
          cachedGeotagCoordinatesRef.current = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            timestamp: timestampStr,
            address: 'GPS Akurasi Tinggi Lapangan'
          };
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    }

    return () => {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  // Geotagging Coordinates Utility - Now with High-Accuracy and Background GPS synchronization
  const getGeotagCoordinates = (): Promise<{ latitude: number; longitude: number; timestamp: string; address: string }> => {
    const today = new Date();
    const timestampStr = today.toLocaleString('id-ID') + ' WIB';

    if (cachedGeotagCoordinatesRef.current) {
      // Return the background and watcher-refined position with fresh timezone timestamp immediately
      return Promise.resolve({
        ...cachedGeotagCoordinatesRef.current,
        timestamp: timestampStr
      });
    }

    return new Promise((resolve) => {
      let fallbackLat = 2.9645;
      let fallbackLng = 99.8005;
      let fallbackAddress = 'GPS Estimasi Wilayah Kota';

      if (selectedRecord && selectedRecord.kelurahan) {
        const coords = KELURAHAN_COORDS[selectedRecord.kelurahan];
        if (coords) {
          fallbackLat = coords.lat;
          fallbackLng = coords.lng;
          fallbackAddress = `Pusat Kelurahan ${selectedRecord.kelurahan}, Tanjungbalai`;
        }
      }

      const defaultData = {
        latitude: fallbackLat,
        longitude: fallbackLng,
        timestamp: timestampStr,
        address: fallbackAddress
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const result = {
              latitude: Number(pos.coords.latitude.toFixed(6)),
              longitude: Number(pos.coords.longitude.toFixed(6)),
              timestamp: timestampStr,
              address: 'GPS Akurasi Tinggi Lapangan'
            };
            cachedGeotagCoordinatesRef.current = result; // cache it for consecutive photos
            resolve(result);
          },
          () => {
            // tight randomized fallback around selected kelurahan center or city center
            const rLat = fallbackLat + (Math.random() - 0.5) * 0.001;
            const rLon = fallbackLng + (Math.random() - 0.5) * 0.001;
            resolve({
              latitude: Number(rLat.toFixed(6)),
              longitude: Number(rLon.toFixed(6)),
              timestamp: timestampStr,
              address: fallbackAddress
            });
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 } // High-accuracy, realistic GPS lock timeout
        );
      } else {
        resolve(defaultData);
      }
    });
  };

  // Camera action handlers
  const videoRef = useRef<HTMLVideoElement>(null);

  const startLiveCamera = async (mode: 'user' | 'environment') => {
    setCameraError(null);
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: mode, 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        }
      });
      setCameraStream(stream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err: any) {
      console.error("Error opening camera stream with constraints, trying fallback:", err);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        setCameraStream(fallbackStream);
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = fallbackStream;
          }
        }, 100);
      } catch (fallbackErr: any) {
        console.error("Error with fallback camera stream:", fallbackErr);
        setCameraError("Gagal mengakses kamera internal. Hubungi admin atau gunakan opsi 'Upload & Kompres'.");
      }
    }
  };

  const stopLiveCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  const switchFacingMode = () => {
    const nextMode = cameraFacingMode === 'user' ? 'environment' : 'user';
    setCameraFacingMode(nextMode);
    startLiveCamera(nextMode);
  };

  const captureLivePhoto = () => {
    if (videoRef.current && onPhotoCapture) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      // Set resolution directly at photo click based on user setting
      const isHighRes = photoResolutionMode === 'high';
      const targetW = isHighRes ? 960 : 480;
      const targetH = video.videoWidth ? Math.round((video.videoHeight / video.videoWidth) * targetW) : (isHighRes ? 720 : 360);
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', isHighRes ? 0.85 : 0.70);
        
        // Stop stream and close modal
        stopLiveCamera();
        setCameraModalOpen(false);
        
        // Add Geotag to captured image and compress
        processGeotagAndCompression(dataUrl, true, onPhotoCapture);
      }
    }
  };

  // Main canvas-level processor for geotagging drawing and iterative JPG quality compression
  const processGeotagAndCompression = (
    imageUrl: string,
    addGeotag: boolean,
    callback: (compressedDataUrl: string) => void
  ) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = async () => {
      // Dynamic max dimensions based on the user-controlled photoResolutionMode
      // Capped to ensure base64 output stays under Google Sheets 50,000-char cell limit
      const isHighRes = photoResolutionMode === 'high';
      const maxDimension = isHighRes ? 720 : 480;
      
      let width = img.width;
      let height = img.height;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw original image onto canvas
      ctx.drawImage(img, 0, 0, width, height);

      if (addGeotag) {
        const geo = await getGeotagCoordinates();
        setVerifierLat(geo.latitude);
        setVerifierLng(geo.longitude);

        // Translucent dark slate overlay background for clear telemetry contrast text representation
        const labelBarHeight = Math.round(height * 0.22);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(0, height - labelBarHeight, width, labelBarHeight);

        // Emerald horizontal accent brand line
        ctx.fillStyle = '#059669';
        ctx.fillRect(0, height - labelBarHeight, width, Math.max(2, Math.round(height * 0.008)));

        // Write information text inside overlay
        const fontSize = Math.max(7, Math.round(width * 0.026));
        ctx.font = `bold ${fontSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#ffffff';

        const paddingLeft = Math.round(width * 0.04);
        let textY = height - labelBarHeight + Math.round(labelBarHeight * 0.32);

        ctx.fillText(`📍 GPS: Lat ${geo.latitude}, Lon ${geo.longitude}`, paddingLeft, textY);

        textY += Math.round(labelBarHeight * 0.26);
        ctx.font = `${fontSize - 1}px "Inter", sans-serif`;
        ctx.fillStyle = '#f1f5f9';
        ctx.fillText(`📅 WAKTU: ${geo.timestamp}`, paddingLeft, textY);

        textY += Math.round(labelBarHeight * 0.26);
        ctx.font = `italic ${fontSize - 1.5}px sans-serif`;
        ctx.fillStyle = '#34d399';
        
        let displayAddr = geo.address;
        if (displayAddr.length > 50) {
          displayAddr = displayAddr.substring(0, 47) + '...';
        }
        ctx.fillText(`🏷️ LOKASI: ${displayAddr}`, paddingLeft, textY);
      }

      // Progressively compress JPG based on size limits of selected quality mode
      // Strict 33KB binary (~44,000 chars base64) ceiling guarantees compatibility with Google Sheets 50,000-character cell limit
      const maxPayloadKb = isHighRes ? 33 : 26;
      const maxBase64Length = 45000;
      let quality = isHighRes ? 0.78 : 0.68;
      let compressedUrl = canvas.toDataURL('image/jpeg', quality);
      let calculatedPayloadKb = (compressedUrl.length * 0.75) / 1024;

      let cycles = 0;
      while ((calculatedPayloadKb > maxPayloadKb || compressedUrl.length > maxBase64Length) && quality > 0.15 && cycles < 10) {
        quality -= 0.08;
        compressedUrl = canvas.toDataURL('image/jpeg', Math.max(0.15, quality));
        calculatedPayloadKb = (compressedUrl.length * 0.75) / 1024;
        cycles++;
      }

      // If still exceeding target limit scale down the resolution and quality iteratively
      // Guarantees base64 stays safely under Google Sheets 50,000-character cell limit even when Drive fallback triggers
      let currentCanvas = canvas;
      let shrinkAttempts = 0;
      let shrinkQuality = isHighRes ? 0.52 : 0.45;
      while ((calculatedPayloadKb > maxPayloadKb || compressedUrl.length > maxBase64Length) && shrinkAttempts < 8) {
        const shrinkCanvas = document.createElement('canvas');
        shrinkCanvas.width = Math.max(180, Math.round(currentCanvas.width * 0.78));
        shrinkCanvas.height = Math.max(180, Math.round(currentCanvas.height * 0.78));
        const shrinkCtx = shrinkCanvas.getContext('2d');
        if (shrinkCtx) {
          shrinkCtx.drawImage(currentCanvas, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
          compressedUrl = shrinkCanvas.toDataURL('image/jpeg', Math.max(0.2, shrinkQuality));
          calculatedPayloadKb = (compressedUrl.length * 0.75) / 1024;
          currentCanvas = shrinkCanvas;
        }
        shrinkQuality -= 0.05;
        shrinkAttempts++;
      }

      callback(compressedUrl);
    };
  };

  // Convert uploaded regular image to compressed base64 format under 32KB
  const handleImageUploadHelper = (file: File, callback: (result: string) => void) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const rawResult = reader.result;
        // Run compression (without always adding geotags since it is custom citizen uploaded document files)
        processGeotagAndCompression(rawResult, false, callback);

        // Fetch precise real-time coordinates of the device during upload and pin to physical coordinates
        getGeotagCoordinates().then(geo => {
          setVerifierLat(geo.latitude);
          setVerifierLng(geo.longitude);
        });
      }
    };
    reader.readAsDataURL(file);
  };

  // Handler helper to initiate verification from facilitator or admin perspective
  const handleOpenVerifierModal = (rec: SLRTRecord) => {
    setSelectedVerifierRecord(rec);
    setVerifierNotes(rec.catatanPemeriksa || rec.catatan_pendata || '');
    
    const isAlreadyVerified = rec.statusKunjungan === 'Sudah Dikunjungi';
    const existingPendata = rec.namaPendata && rec.namaPendata !== 'Administrator STEMPEL KITO' ? rec.namaPendata : '';
    const activeName = (isAlreadyVerified && existingPendata)
      ? existingPendata
      : (session?.name || existingPendata || rec.namaFasilitator || 'Petugas STEMPEL KITO');
    setVerifierNamaPendata(activeName);
    
    const archivePhotos = photosArchiveCache[rec.id];
    setVerifierFotoKkKtp(rec.fotoKkKtp || rec.foto_ktp_url || archivePhotos?.fotoKkKtp || '');
    setVerifierFotoDepanRumah(rec.fotoDepanRumah || rec.foto_hunian_url || archivePhotos?.fotoDepanRumah || '');
    
    // Use existing verifier photo (dokumentasiBukti) if present
    const existingBukti = rec.dokumentasiBukti || rec.fotoOps || archivePhotos?.dokumentasiBukti || '';
    if (existingBukti) {
      setVerifierPhoto(existingBukti);
    } else {
      setVerifierPhoto('');
    }

    // Preserve existing verification timestamp if already verified, otherwise set current real-world timestamp
    const today = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const hrs = String(today.getHours()).padStart(2, '0');
    const mins = String(today.getMinutes()).padStart(2, '0');
    const secs = String(today.getSeconds()).padStart(2, '0');
    const formattedDateTime = `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()} Pukul ${hrs}:${mins}:${secs} WIB`;
    
    if (isAlreadyVerified && rec.tanggalPemeriksaan && rec.tanggalPemeriksaan !== '-') {
      setVerifierDate(rec.tanggalPemeriksaan);
    } else {
      setVerifierDate(formattedDateTime);
    }
    setVerifierLat(rec.latitude || null);
    setVerifierLng(rec.longitude || null);
    setShowVerifierModal(true);

    // Otomatisasi deteksi GPS real-time ketika fasilitator saat membuka modal verifikasi aduan
    getGeotagCoordinates()
      .then((geo) => {
        setVerifierLat(geo.latitude);
        setVerifierLng(geo.longitude);
      })
      .catch((err) => {
        console.warn("Auto GPS detection in verifier modal failed:", err);
      });
  };

  // Submit/save visitation verification from facilitator perspective
  const handleConfirmVerifierVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVerifierRecord) return;

    let compiledRecordForSync: SLRTRecord | null = null;
    const updatedRecords = records.map(rec => {
      if (rec.id === selectedVerifierRecord.id) {
        const history = rec.statusHistory ? [...rec.statusHistory] : [];
        const activeDate = verifierDate.trim() || 'Hari Ini';
        const activeNotes = verifierNotes.trim() || 'Kunjungan fisik lapangan dan pemeriksaan 18 indikator selesai diverifikasi tanpa catatan khusus.';
        const activeBy = verifierNamaPendata.trim() || session?.name || rec.namaFasilitator || 'Petugas STEMPEL KITO';
        
        // Remove prior verified log if somehow present to prevent doubles, then push fresh
        const filteredHistory = history.filter(h => h.status !== 'Diverifikasi');
        filteredHistory.push({
          status: 'Diverifikasi',
          timestamp: activeDate,
          note: activeNotes,
          updatedBy: activeBy
        });

        const updated = normalizeRecord({
          ...rec,
          statusKunjungan: 'Sudah Dikunjungi' as const,
          tanggalPemeriksaan: activeDate,
          
          namaFasilitator: activeBy,
          namaPendata: activeBy,
          nama_pendata: activeBy,
          namapendata: activeBy,
          
          dokumentasiBukti: verifierPhoto,
          dokumentasibukti: verifierPhoto,
          dokumentasi_bukti: verifierPhoto,
          fotoOps: verifierPhoto,
          foto_ops: verifierPhoto,
          foto_ops_url: verifierPhoto,
          
          catatanPemeriksa: activeNotes,
          catatanpemeriksa: activeNotes,
          catatan_pemeriksa: activeNotes,
          catatan_pendata: activeNotes,
          
          fotoKkKtp: verifierFotoKkKtp,
          foto_ktp_url: verifierFotoKkKtp,
          foto_kk_ktp: verifierFotoKkKtp,
          fotokkktp: verifierFotoKkKtp,
          fotoKk: verifierFotoKkKtp,
          fotoKtp: verifierFotoKkKtp,
          
          fotoDepanRumah: verifierFotoDepanRumah,
          foto_hunian_url: verifierFotoDepanRumah,
          foto_depan_rumah: verifierFotoDepanRumah,
          fotodepanrumah: verifierFotoDepanRumah,
          fotoRumah: verifierFotoDepanRumah,
          statusHistory: filteredHistory,
          latitude: verifierLat !== null ? verifierLat : (cachedGeotagCoordinatesRef.current ? cachedGeotagCoordinatesRef.current.latitude : rec.latitude),
          longitude: verifierLng !== null ? verifierLng : (cachedGeotagCoordinatesRef.current ? cachedGeotagCoordinatesRef.current.longitude : rec.longitude)
        });
        compiledRecordForSync = updated;
        return updated;
      }
      return rec;
    });

    setRecords(updatedRecords);
    setSelectedRecordId(selectedVerifierRecord.id);
    setShowVerifierModal(false);
    setSelectedVerifierRecord(null);

    // Auto-sync the verified visitation fields back to the Google Sheets central database
    if (compiledRecordForSync) {
      saveToArchive(selectedVerifierRecord.id, {
        fotoKkKtp: verifierFotoKkKtp,
        fotoDepanRumah: verifierFotoDepanRumah,
        dokumentasiBukti: verifierPhoto
      });
      saveRecordOverride(compiledRecordForSync);
      handleSyncToGoogleSheets(compiledRecordForSync, true);
    }
  };

  // Multi-step DTSEN Verification Wizard submit handler
  const handleSaveWizardVerification = (payload: {
    visitId: string;
    statusKeberadaan: StatusKeberadaanKeluarga;
    namaPendata: string;
    tanggalPemeriksaan: string;
    catatanPemeriksa: string;
    fotoKkKtp: string;
    fotoDepanRumah: string;
    fotoRuangTamu: string;
    fotoKamarMandi: string;
    fotoRekeningListrik: string;
    dokumentasiBukti: string;
    latitude: number | null;
    longitude: number | null;
    verificationForm: DTSENVerificationData;
  }) => {
    if (!selectedVerifierRecord) return;

    let compiledRecordForSync: SLRTRecord | null = null;
    const updatedRecords = records.map(rec => {
      if (rec.id === selectedVerifierRecord.id) {
        const history = rec.statusHistory ? [...rec.statusHistory] : [];
        const activeDate = payload.tanggalPemeriksaan.trim() || 'Hari Ini';
        const statusLabel = payload.statusKeberadaan || 'DITEMUKAN';
        const activeNotes = payload.catatanPemeriksa.trim() || (
          statusLabel === 'DITEMUKAN'
            ? 'Verifikasi kunjungan fisik DTSEN selesai.'
            : `Hasil kunjungan lapangan: ${statusLabel}.`
        );
        const activeBy = payload.namaPendata.trim() || session?.name || rec.namaFasilitator || 'Petugas STEMPEL KITO';

        history.push({
          status: 'Diverifikasi',
          timestamp: activeDate,
          note: `[${payload.visitId}] [${statusLabel}] ${activeNotes}`,
          updatedBy: activeBy
        });

        const updated = normalizeRecord({
          ...rec,
          statusKunjungan: 'Sudah Dikunjungi' as const,
          statusKeberadaan: statusLabel,
          status_keberadaan: statusLabel,
          tanggalPemeriksaan: activeDate,

          namaFasilitator: activeBy,
          namaPendata: activeBy,
          nama_pendata: activeBy,
          namapendata: activeBy,

          dokumentasiBukti: payload.dokumentasiBukti,
          dokumentasibukti: payload.dokumentasiBukti,
          dokumentasi_bukti: payload.dokumentasiBukti,
          fotoOps: payload.dokumentasiBukti,
          foto_ops: payload.dokumentasiBukti,
          foto_ops_url: payload.dokumentasiBukti,

          catatanPemeriksa: activeNotes,
          catatanpemeriksa: activeNotes,
          catatan_pemeriksa: activeNotes,
          catatan_pendata: activeNotes,

          fotoKkKtp: payload.fotoKkKtp,
          foto_ktp_url: payload.fotoKkKtp,
          foto_kk_ktp: payload.fotoKkKtp,
          fotokkktp: payload.fotoKkKtp,
          fotoKk: payload.fotoKkKtp,
          fotoKtp: payload.fotoKkKtp,

          fotoDepanRumah: payload.fotoDepanRumah,
          foto_hunian_url: payload.fotoDepanRumah,
          foto_depan_rumah: payload.fotoDepanRumah,
          fotodepanrumah: payload.fotoDepanRumah,
          fotoRumah: payload.fotoDepanRumah,

          fotoRuangTamu: payload.fotoRuangTamu,
          fotoKamarMandi: payload.fotoKamarMandi,
          fotoRekeningListrik: payload.fotoRekeningListrik,
          verificationForm: payload.verificationForm,

          statusHistory: history,
          latitude: payload.latitude !== null ? payload.latitude : (cachedGeotagCoordinatesRef.current ? cachedGeotagCoordinatesRef.current.latitude : rec.latitude),
          longitude: payload.longitude !== null ? payload.longitude : (cachedGeotagCoordinatesRef.current ? cachedGeotagCoordinatesRef.current.longitude : rec.longitude)
        });

        compiledRecordForSync = updated;
        return updated;
      }
      return rec;
    });

    setRecords(updatedRecords);
    setSelectedRecordId(selectedVerifierRecord.id);
    setShowVerifierModal(false);
    setSelectedVerifierRecord(null);

    if (compiledRecordForSync) {
      saveToArchive(selectedVerifierRecord.id, {
        fotoKkKtp: payload.fotoKkKtp,
        fotoDepanRumah: payload.fotoDepanRumah,
        dokumentasiBukti: payload.dokumentasiBukti,
        fotoRuangTamu: payload.fotoRuangTamu,
        fotoKamarMandi: payload.fotoKamarMandi,
        fotoRekeningListrik: payload.fotoRekeningListrik
      });
      saveRecordOverride(compiledRecordForSync);
      handleSyncToGoogleSheets(compiledRecordForSync, true);
    }
  };

  // Administrator action: Mark a record as needing re-verification (Verifikasi Ulang)
  const handleMarkReverification = (rec: SLRTRecord, note: string) => {
    const activeBy = session?.name || 'Admin';
    const today = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const hrs = String(today.getHours()).padStart(2, '0');
    const mins = String(today.getMinutes()).padStart(2, '0');
    const secs = String(today.getSeconds()).padStart(2, '0');
    const formattedDateTime = `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()} Pukul ${hrs}:${mins}:${secs} WIB`;

    const updatedRecords = records.map(r => {
      if (r.id === rec.id) {
        const history = r.statusHistory ? [...r.statusHistory] : [];
        history.push({
          status: 'Perlu Verifikasi Ulang',
          timestamp: formattedDateTime,
          note: note,
          updatedBy: activeBy
        });

        const updated = normalizeRecord({
          ...r,
          statusKunjungan: 'Perlu Verifikasi Ulang',
          statusHistory: history,
          diinputOleh: r.diinputOleh || 'Admin'
        });

        // Trigger save and sync immediately
        saveRecordOverride(updated);
        handleSyncToGoogleSheets(updated, true);
        return updated;
      }
      return r;
    });

    setRecords(updatedRecords);
  };

  // Citizen direct report submit handler (Pelaporan Mandiri Warga)
  const handleWargaSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wargaAddNama.trim() || !wargaAddPhone.trim() || !wargaAddPengaduan.trim()) {
      alert("Harap lengkapi setidaknya Nama Lengkap, No HP/WhatsApp, dan Keluhan Anda.");
      return;
    }

    const cleanNik = wargaAddNik.trim();
    if (!cleanNik) {
      alert("⚠️ NIK Klien wajib diisi!");
      return;
    }
    if (cleanNik.length !== 16 || !/^\d+$/.test(cleanNik)) {
      alert("⚠️ NIK Klien harus tepat 16 digit angka.");
      return;
    }

    const isDuplicate = records.some(r => r.nik === cleanNik);
    if (isDuplicate) {
      const dupRec = records.find(r => r.nik === cleanNik);
      alert(`⚠️ Duplikasi NIK Terdeteksi!\n\nNIK (${cleanNik}) sudah pernah terdaftar atas nama "${dupRec?.namaKlien}" (Kelurahan ${dupRec?.kelurahan}, Status Kunjungan: ${dupRec?.statusKunjungan || 'Belum Dikunjungi'}).\n\nLaporan rujukan mandiri baru tidak dapat diajukan apabila NIK telah terdaftar sebelumnya dalam database pelayanan STEMPEL KITO.`);
      return;
    }

    const today = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const dateFormatted = `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

    // Select randomly from the approved list of facilitators to assign this ticket
    const activeFacilitatingStaff = facilitators.filter(f => f.status === 'APPROVED').map(f => f.name);
    const assignedFasil = activeFacilitatingStaff.length > 0 
      ? activeFacilitatingStaff[Math.floor(Math.random() * activeFacilitatingStaff.length)]
      : 'Belum Ditugaskan';

    const statusHistory = [
      {
        status: 'Dibuat',
        timestamp: dateFormatted,
        note: 'Pendaftaran aduan mandiri secara daring melalui portal mandiri warga.',
        updatedBy: wargaAddNama.trim()
      }
    ];

    if (assignedFasil) {
      statusHistory.push({
        status: 'Ditugaskan',
        timestamp: dateFormatted,
        note: `Ditugaskan secara otomatis oleh sistem kepada Petugas Fasilitator Wilayah: ${assignedFasil}.`,
        updatedBy: 'Sistem SLRT'
      });
    }

    const CitizenReport: SLRTRecord = {
      id: `warga-${Date.now()}`,
      namaFasilitator: assignedFasil,
      kelurahan: wargaAddKelurahan,
      kecamatan: wargaAddKecamatan,
      hariTanggal: dateFormatted,
      namaKlien: wargaAddNama.trim(),
      nik: cleanNik,
      pekerjaanKrt: wargaAddPekerjaan.trim() || 'Tidak Tetap/Serabutan',
      namaKuasa: wargaAddNamaKuasa.trim() || '-',
      alamatKlien: wargaAddAlamat.trim() || 'Alamat dikonfirmasi saat kunjungan lapangan.',
      noTelpon: wargaAddPhone.trim(),
      dokumen: `KK, KTP (NIK: ${cleanNik})`,
      status: wargaAddStatus,
      bantuanDiterima: wargaAddBantuanDiterimaList.length > 0 ? wargaAddBantuanDiterimaList.join(', ') : 'Belum Ada',
      statusRumah: wargaAddStatusRumah,
      jenisPenerangan: wargaAddJenisPenerangan,
      mck: wargaAddMck,
      pendapatanPerbulan: wargaAddPendapatanPerbulan.trim() || 'Tidak Tetap/Kerja Serabutan',
      jenisPengaduan: wargaAddPengaduan.trim(),
      jenisLayanan: wargaAddJenisLayanan.trim() || 'Pengusulan DTKS & Bantuan Sosial Berjalan',
      isHighPriority: checkIsHighPriority(wargaAddPengaduan.trim()),
      
      statusKunjungan: 'Belum Dikunjungi',
      diinputOleh: 'Warga',

      // New fields
      indikatorSosialEkonomi: wargaAddIndikatorSosialEkonomi,
      kelayakanHuni: wargaAddKelayakanHuni,
      bantuanDiterimaList: wargaAddBantuanDiterimaList,
      statusHistory
    };

    setRecords(prev => [CitizenReport, ...prev]);
    saveRecordOverride(CitizenReport);
    
    // Auto-sync directly to Google Sheets database in the background
    handleSyncToGoogleSheets(CitizenReport, true);

    setWargaSearchQuery(wargaAddPhone.trim()); // auto lock lookup search query to easily let citizen track it!
    setWargaFormSuccess(`Laporan Anda berhasil dikirim! Silakan lacak dengan menggunakan kata kunci nomor HP: ${wargaAddPhone}`);
    
    // Reset warga form inputs
    setWargaAddNama('');
    setWargaAddAlamat('');
    setWargaAddPhone('');
    setWargaAddPengaduan('');
    setWargaAddPekerjaan('');
    setWargaAddNik('');
    setWargaAddNamaKuasa('-');
    setWargaAddDokumen('KK, KTP');
    setWargaAddStatus('Miskin');
    setWargaAddBantuanDiterima('Belum Ada');
    setWargaAddStatusRumah('Milik Sendiri');
    setWargaAddJenisPenerangan('PLN Bersubsidi 450W');
    setWargaAddMck('Sendiri Layak');
    setWargaAddPendapatanPerbulan('');
    setWargaAddJenisLayanan('');
    setWargaAddIndikatorSosialEkonomi([]);
    setWargaAddKelayakanHuni([]);
    setWargaAddBantuanDiterimaList([]);

    // Clear success message after 12 secs
    setTimeout(() => {
      setWargaFormSuccess(null);
    }, 12000);
  };

  // Delete Record
  const handleDeleteRecord = (id: string) => {
    if (userRole !== 'admin') {
      alert("Hanya Admin Database yang diperbolehkan menghapus data.");
      return;
    }

    const recordToDelete = records.find(rec => rec.id === id);
    if (recordToDelete) {
      // Set statusKunjungan to 'Dihapus' to synchronize with Google Sheets in near real-time
      const updatedDeletedRecord = {
        ...recordToDelete,
        statusKunjungan: 'Dihapus' as any,
        diinputOleh: 'Admin (Deleted)'
      };
      handleSyncToGoogleSheets(updatedDeletedRecord, true);

      // Try to physically delete from Google Sheets if they have updated the Apps Script code
      fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'deleteRecord',
          id: id
        })
      }).catch(err => console.warn("Optional physical delete record failed:", err));
    }

    try {
      const deletedIdsString = localStorage.getItem('slrt_deleted_record_ids') || '[]';
      const deletedIds = JSON.parse(deletedIdsString);
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        safeLocalStorageSetItem('slrt_deleted_record_ids', JSON.stringify(deletedIds));
      }
    } catch (e) {
      console.error("Error storing deleted record ID:", e);
    }

    setRecords(prev => prev.filter(rec => rec.id !== id));
    deleteRecordOverride(id);
    if (selectedRecordId === id) {
      setSelectedRecordId(null);
      setIsDetailViewOpen(false);
    }
    setShowDeleteConfirm(null);
  };

  // Set up edit form
  const handleEditRecordSetup = (rec: SLRTRecord) => {
    setEditingId(rec.id);
    setFormFasilitator(rec.namaFasilitator);
    setFormKecamatan(rec.kecamatan);
    setFormKelurahan(rec.kelurahan);
    setFormHariTanggal(rec.hariTanggal);
    setFormNamaKlien(rec.namaKlien);
    let nikVal = rec.nik || '';
    if (!nikVal && rec.dokumen) {
      const match = rec.dokumen.match(/NIK:\s*(\d{16})/i);
      if (match) {
        nikVal = match[1];
      }
    }
    setFormNik(nikVal);
    setFormPekerjaanKrt(rec.pekerjaanKrt);
    setFormNamaKuasa(rec.namaKuasa);
    setFormAlamatKlien(rec.alamatKlien);
    setFormNoTelpon(rec.noTelpon);
    setFormDokumen(rec.dokumen);
    setFormStatus(rec.status);
    setFormBantuanDiterima(rec.bantuanDiterima);
    setFormStatusRumah(rec.statusRumah);
    setFormJenisPenerangan(rec.jenisPenerangan);
    setFormMck(rec.mck);
    setFormPendapatanPerbulan(rec.pendapatanPerbulan);
    setFormJenisPengaduan(rec.jenisPengaduan);
    setFormJenisLayanan(rec.jenisLayanan);
    setFormIndikatorSosialEkonomi(rec.indikatorSosialEkonomi || []);
    setFormKelayakanHuni(rec.kelayakanHuni || []);
    setFormBantuanDiterimaList(rec.bantuanDiterimaList || []);
    setFormLatitude(rec.latitude !== undefined && rec.latitude !== null ? rec.latitude : null);
    setFormLongitude(rec.longitude !== undefined && rec.longitude !== null ? rec.longitude : null);

    setActiveTab('add-record');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter(rec => {
      const matchesSearch = 
        (rec.namaKlien || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rec.namaFasilitator || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rec.alamatKlien || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rec.jenisPengaduan || '').toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesKecamatan = filterKecamatan ? (rec.kecamatan || '') === filterKecamatan : true;
      const matchesKelurahan = filterKelurahan ? (rec.kelurahan || '').toLowerCase() === filterKelurahan.toLowerCase() : true;
      const matchesStatus = filterStatus ? (rec.status || '') === filterStatus : true;
      const matchesKunjungan = filterKunjungan ? (rec.statusKunjungan || 'Belum Dikunjungi') === filterKunjungan : true;
      const recKeberadaan = String(rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '').trim().toUpperCase();
      const matchesKeberadaan = !filterKeberadaan
        ? true
        : filterKeberadaan === '__EMPTY__'
          ? recKeberadaan === ''
          : recKeberadaan === filterKeberadaan.toUpperCase();

      let matchesFasilitatorFilter = true;
      if (selectedFacilitatorFilter && selectedFacilitatorFilter !== 'all') {
        matchesFasilitatorFilter = (rec.namaFasilitator || '') === selectedFacilitatorFilter;
      }

      let matchesPendataFilter = true;
      if (selectedPendataFilter && selectedPendataFilter !== 'all') {
        matchesPendataFilter = (rec.namaPendata || '') === selectedPendataFilter;
      }

      // Range Month & Year filter
      const parsedDate = parseMonthAndYear(rec.hariTanggal);
      
      const startRangeVal = filterStartYear && filterStartMonth 
        ? parseInt(filterStartYear, 10) * 12 + parseInt(filterStartMonth, 10)
        : filterStartYear 
          ? parseInt(filterStartYear, 10) * 12 + 1
          : null;

      const endRangeVal = filterEndYear && filterEndMonth 
        ? parseInt(filterEndYear, 10) * 12 + parseInt(filterEndMonth, 10)
        : filterEndYear 
          ? parseInt(filterEndYear, 10) * 12 + 12
          : null;

      let matchesDateRange = true;
      if (parsedDate) {
        if (startRangeVal !== null && parsedDate.value < startRangeVal) {
          matchesDateRange = false;
        }
        if (endRangeVal !== null && parsedDate.value > endRangeVal) {
          matchesDateRange = false;
        }
      } else {
        // Only screen if at least one filter boundary is active
        if (startRangeVal !== null || endRangeVal !== null) {
          matchesDateRange = false;
        }
      }

      // Rentang tanggal verifikasi lapangan (tanggalPemeriksaan)
      let matchesVerifDateRange = true;
      if (filterVerifStartDate || filterVerifEndDate) {
        if (rec.tanggalPemeriksaan) {
          const pDate = parseVerificationDate(rec.tanggalPemeriksaan);
          if (pDate) {
            if (filterVerifStartDate) {
              const startD = new Date(filterVerifStartDate);
              startD.setHours(0,0,0,0);
              if (pDate < startD) matchesVerifDateRange = false;
            }
            if (filterVerifEndDate) {
              const endD = new Date(filterVerifEndDate);
              endD.setHours(23,59,59,999);
              if (pDate > endD) matchesVerifDateRange = false;
            }
          } else {
            matchesVerifDateRange = false;
          }
        } else {
          matchesVerifDateRange = false;
        }
      }

      return matchesSearch && matchesKecamatan && matchesKelurahan && matchesStatus && matchesKunjungan && matchesKeberadaan && matchesFasilitatorFilter && matchesPendataFilter && matchesDateRange && matchesVerifDateRange;
    });
  }, [
    records, 
    searchQuery, 
    filterKecamatan, 
    filterKelurahan, 
    filterStatus, 
    filterKunjungan,
    filterKeberadaan,
    selectedFacilitatorFilter,
    selectedPendataFilter,
    filterStartMonth,
    filterStartYear,
    filterEndMonth,
    filterEndYear,
    filterVerifStartDate,
    filterVerifEndDate
  ]);

  // Reset sidebar pagination window whenever filters change
  useEffect(() => {
    setVisibleListLimit(50);
  }, [
    searchQuery,
    filterKecamatan,
    filterKelurahan,
    filterStatus,
    filterKunjungan,
    filterKeberadaan,
    selectedFacilitatorFilter,
    selectedPendataFilter,
    filterStartMonth,
    filterStartYear,
    filterEndMonth,
    filterEndYear,
    filterVerifStartDate,
    filterVerifEndDate
  ]);

  // Selected Object (attach cached photos on demand without re-normalizing entire list)
  const selectedRecord = useMemo(() => {
    const rec = records.find(r => r.id === selectedRecordId) || null;
    if (!rec) return null;
    const cached = photosArchiveCache[rec.id];
    if (!cached) return rec;
    if (
      (!rec.fotoKkKtp && cached.fotoKkKtp) ||
      (!rec.fotoDepanRumah && cached.fotoDepanRumah) ||
      (!rec.dokumentasiBukti && cached.dokumentasiBukti)
    ) {
      return {
        ...rec,
        fotoKkKtp: rec.fotoKkKtp || cached.fotoKkKtp || '',
        fotoDepanRumah: rec.fotoDepanRumah || cached.fotoDepanRumah || '',
        dokumentasiBukti: rec.dokumentasiBukti || cached.dokumentasiBukti || ''
      };
    }
    return rec;
  }, [records, selectedRecordId, photosCacheVersion]);

  // On-demand photo loader: fetches single-record photos from Google Sheets when a visited record is clicked
  useEffect(() => {
    if (!selectedRecordId) {
      setPhotoFetchStatus('idle');
      return;
    }
    const rec = records.find(r => r.id === selectedRecordId);
    if (!rec || rec.statusKunjungan !== 'Sudah Dikunjungi') {
      setPhotoFetchStatus('idle');
      return;
    }

    const cached = photosArchiveCache[selectedRecordId];
    const hasCorePhotos = Boolean(
      (rec.fotoKkKtp || cached?.fotoKkKtp) &&
      (rec.fotoDepanRumah || cached?.fotoDepanRumah) &&
      (rec.dokumentasiBukti || cached?.dokumentasiBukti)
    );
    const hasDtsenPhotos = Boolean(
      (rec.fotoRuangTamu || rec.verificationForm?.fotoRuangTamu || cached?.fotoRuangTamu) &&
      (rec.fotoKamarMandi || rec.verificationForm?.fotoKamarMandi || cached?.fotoKamarMandi) &&
      (rec.fotoRekeningListrik || rec.verificationForm?.fotoRekeningListrik || cached?.fotoRekeningListrik)
    );
    const hasAnyPhoto = Boolean(
      rec.fotoKkKtp || rec.fotoDepanRumah || rec.dokumentasiBukti ||
      rec.fotoRuangTamu || rec.fotoKamarMandi || rec.fotoRekeningListrik ||
      cached?.fotoKkKtp || cached?.fotoDepanRumah || cached?.dokumentasiBukti ||
      cached?.fotoRuangTamu || cached?.fotoKamarMandi || cached?.fotoRekeningListrik
    );
    if ((hasCorePhotos && hasDtsenPhotos) || fetchedPhotoIdsRef.current.has(selectedRecordId)) {
      setPhotoFetchStatus('idle');
      return;
    }

    let isCancelled = false;
    fetchedPhotoIdsRef.current.add(selectedRecordId);
    if (!hasAnyPhoto) {
      setPhotoFetchStatus('loading');
    }
    (async () => {
      try {
        const res = await fetchWithTimeout(
          `${GOOGLE_SHEETS_API_URL}?action=getRecordPhotos&id=${encodeURIComponent(selectedRecordId)}`,
          { timeout: 15000, retries: 0 }
        );
        if (!res.ok || isCancelled) {
          if (!isCancelled) {
            fetchedPhotoIdsRef.current.delete(selectedRecordId);
            if (!hasAnyPhoto) setPhotoFetchStatus('error');
          }
          return;
        }
        const data = await res.json();
        if (isCancelled) return;
        if (data?.status !== 'success') {
          const msg = String(data?.message || '').toLowerCase();
          if (!hasAnyPhoto) {
            if (msg.includes('aksi tidak dikenal')) {
              setPhotoFetchStatus('legacy_script');
            } else {
              setPhotoFetchStatus('empty');
            }
          }
          return;
        }

        const fKk = data.fotoKkKtp || '';
        const fRumah = data.fotoDepanRumah || '';
        const fBukti = data.dokumentasiBukti || '';
        const fRuangTamu = data.fotoRuangTamu || data.foto_ruang_tamu || '';
        const fKamarMandi = data.fotoKamarMandi || data.foto_kamar_mandi || '';
        const fRekeningListrik = data.fotoRekeningListrik || data.foto_rekening_listrik || '';
        if (!fKk && !fRumah && !fBukti && !fRuangTamu && !fKamarMandi && !fRekeningListrik) {
          if (!hasAnyPhoto) setPhotoFetchStatus('empty');
          return;
        }

        saveToArchive(selectedRecordId, {
          ...(fKk ? { fotoKkKtp: fKk } : {}),
          ...(fRumah ? { fotoDepanRumah: fRumah } : {}),
          ...(fBukti ? { dokumentasiBukti: fBukti } : {}),
          ...(fRuangTamu ? { fotoRuangTamu: fRuangTamu } : {}),
          ...(fKamarMandi ? { fotoKamarMandi: fKamarMandi } : {}),
          ...(fRekeningListrik ? { fotoRekeningListrik: fRekeningListrik } : {})
        });
        setPhotoFetchStatus('idle');

        setRecords(prev =>
          prev.map(r =>
            r.id === selectedRecordId
              ? normalizeRecord({
                  ...r,
                  fotoKkKtp: fKk || r.fotoKkKtp,
                  foto_ktp_url: fKk || r.foto_ktp_url,
                  fotoDepanRumah: fRumah || r.fotoDepanRumah,
                  foto_hunian_url: fRumah || r.foto_hunian_url,
                  dokumentasiBukti: fBukti || r.dokumentasiBukti,
                  fotoOps: fBukti || r.fotoOps,
                  fotoRuangTamu: fRuangTamu || r.fotoRuangTamu,
                  fotoKamarMandi: fKamarMandi || r.fotoKamarMandi,
                  fotoRekeningListrik: fRekeningListrik || r.fotoRekeningListrik
                })
              : r
          )
        );
      } catch (_) {
        if (!isCancelled) {
          fetchedPhotoIdsRef.current.delete(selectedRecordId);
          if (!hasAnyPhoto) setPhotoFetchStatus('error');
        }
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [selectedRecordId, selectedRecord?.statusKunjungan]);

  // Stats per Kelurahan for all records
  const kelurahanStats = useMemo(() => {
    const stats: Record<string, { total: number; visited: number; unvisited: number }> = {};
    records.forEach(r => {
      if (r.isDeleted === true || r.isDeleted === 'true') return;
      const kel = r.kelurahan || 'Tidak Diketahui';
      if (!stats[kel]) {
        stats[kel] = { total: 0, visited: 0, unvisited: 0 };
      }
      stats[kel].total += 1;
      if (r.statusKunjungan === 'Sudah Dikunjungi') {
        stats[kel].visited += 1;
      } else {
        stats[kel].unvisited += 1;
      }
    });
    return stats;
  }, [records]);

  // 18 formats text generator
  const generateListText = (rec: SLRTRecord) => {
    return `1. Nama Fasilitator: ${rec.namaFasilitator}
2. Kelurahan: ${rec.kelurahan}
3. Kecamatan: ${rec.kecamatan}
4. Hari/Tanggal: ${rec.hariTanggal}
5. Nama Klien: ${rec.namaKlien}
6. Pekerjaan KRT (Kepala Rumah Tangga): ${rec.pekerjaanKrt}
7. Nama Kuasa: ${rec.namaKuasa}
8. Alamat Klien: ${rec.alamatKlien}
9. No Telpon: ${rec.noTelpon}
10. Dokumen: ${rec.dokumen}
11. Status: ${rec.status}
12. Bantuan yang Sudah Diperoleh: ${rec.bantuanDiterima}
13. Status Rumah: ${rec.statusRumah}
14. Jenis Penerangan: ${rec.jenisPenerangan}
15. MCK: ${rec.mck}
16. Pendapatan Perbulan: ${rec.pendapatanPerbulan}
17. Jenis Pengaduan: ${rec.jenisPengaduan}
18. Jenis Layanan yang Diinginkan: ${rec.jenisLayanan}`;
  };

  // Markdown generator
  const generateMarkdownTable = (recList: SLRTRecord[]) => {
    const headers = `| No | Nama Klien | J.Kel | Alamat | Pekerjaan KRT | Bantuan Terstruktur | Status Sosial | Penghasilan | Kelurahan | Pengaduan | Layanan yang Diinginkan |`;
    const separator = `|---|---|---|---|---|---|---|---|---|---|---|`;
    
    if (cloudLoading) {
      return `${headers}\n${separator}\n| - | **Loading data antrian...** | - | - | - | - | - | - | - | - | - |\n`;
    }
    
    if (!recList || recList.length === 0) {
      return `${headers}\n${separator}\n| - | **Tidak ada data antrian yang cocok dengan filter saat ini** | - | - | - | - | - | - | - | - | - |\n`;
    }

    let md = `${headers}\n${separator}\n`;
    
    recList.forEach((rec, idx) => {
      const cleanNama = (rec.namaKlien || '').replace(/\|/g, '\\|').trim();
      const jkel = (rec as any).jKel || (rec as any).jenisKelamin || '-';
      const cleanAlamat = (rec.alamatKlien || '').replace(/\|/g, '\\|').replace(/\n/g, ' ').trim();
      const cleanPekerjaan = (rec.pekerjaanKrt || '').replace(/\|/g, '\\|').trim();
      const cleanBantuan = (rec.bantuanDiterima || '').replace(/\|/g, '\\|').trim();
      const cleanStatus = (rec.status || '').replace(/\|/g, '\\|').trim();
      const cleanPenghasilan = (rec.pendapatanPerbulan || '').replace(/\|/g, '\\|').trim();
      const cleanKelurahan = (rec.kelurahan || '').replace(/\|/g, '\\|').trim();
      const cleanKeluhan = (rec.jenisPengaduan || '').substring(0, 150).replace(/\|/g, '\\|').replace(/\n/g, ' ').trim() + ((rec.jenisPengaduan || '').length > 150 ? '...' : '');
      const cleanLayanan = (rec.jenisLayanan || '').replace(/\|/g, '\\|').replace(/\n/g, ' ').trim();
      
      md += `| ${idx + 1} | **${cleanNama || '-'}** | ${jkel} | ${cleanAlamat || '-'} | ${cleanPekerjaan || '-'} | ${cleanBantuan || '-'} | **${cleanStatus || '-'}** | ${cleanPenghasilan || '-'} | Kel. ${cleanKelurahan || '-'} | ${cleanKeluhan || '-'} | ${cleanLayanan || '-'} |\n`;
    });
    return md;
  };

  // Clipboard copy
  const handleCopyToClipboard = (text: string, type: 'list' | 'tbl') => {
    navigator.clipboard.writeText(text);
    setCopiedRecordId(type);
    setTimeout(() => {
      setCopiedRecordId(null);
    }, 2000);
  };

  // Export
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Data_STEMPEL_KITO_Tanjungbalai_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Advanced Export to CSV / XLSX with custom columns (Nama Petugas, Tanggal Verifikasi, Catatan Petugas, Status Verifikasi)
  const handleAdvancedExport = async (format: 'CSV' | 'xlsx') => {
    if (filteredRecords.length === 0) {
      alert("Tidak ada data hasil filter untuk diekspor. Silakan ubah kriteria saringan.");
      return;
    }

    const dtsenQuestionMap = new globalThis.Map(DTSEN_QUESTIONS.map(q => [q.id, q]));
    const formatMemberSummary = (rec: SLRTRecord): { count: number | string; summary: string } => {
      const vf = rec.verificationForm;
      if (!vf) return { count: '', summary: '' };
      const members = Array.isArray(vf.familyMembers) && vf.familyMembers.length > 0 ? vf.familyMembers : null;
      if (members) {
        const blocks = members.map((m, idx) => {
          const mAns = m.answers || {};
          const relation = (mAns['q54'] || '').trim();
          const name = (m.namaAnggota || '').trim();
          const header = `Anggota ${idx + 1}${name ? ` (${name})` : ''}${relation ? ` - ${relation}` : ''} [ID: ${m.id || `AK-${idx + 1}`}]`;
          const details = Object.entries(mAns)
            .filter(([k, v]) => /^q(5[1-9]|6[0-2])$/.test(k) && String(v || '').trim().length > 0)
            .sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
            .map(([k, v]) => {
              const qMeta = dtsenQuestionMap.get(k);
              const label = qMeta ? `${qMeta.number}. ${qMeta.label}` : k.toUpperCase();
              const val = v === 'Yang lain:' && mAns[`${k}_other`] ? `Yang lain: ${mAns[`${k}_other`]}` : String(v);
              return `${label}: ${val}`;
            });
          return details.length > 0 ? `${header} | ${details.join('; ')}` : `${header} | (Belum ada isian Q51–Q62)`;
        });
        return { count: members.length, summary: blocks.join(' || ') };
      }
      const legacyDetails = Object.entries(vf.answers || {})
        .filter(([k, v]) => /^q(5[1-9]|6[0-2])$/.test(k) && String(v || '').trim().length > 0)
        .sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
        .map(([k, v]) => {
          const qMeta = dtsenQuestionMap.get(k);
          const label = qMeta ? `${qMeta.number}. ${qMeta.label}` : k.toUpperCase();
          const val = v === 'Yang lain:' && vf.answers[`${k}_other`] ? `Yang lain: ${vf.answers[`${k}_other`]}` : String(v);
          return `${label}: ${val}`;
        });
      if (legacyDetails.length === 0) return { count: 0, summary: '' };
      return { count: 1, summary: `Anggota 1 | ${legacyDetails.join('; ')}` };
    };

    const exportData = filteredRecords.map((rec, idx) => {
      const memberExport = formatMemberSummary(rec);
      return {
        'No': idx + 1,
        'ID Dokumen': rec.id,
        'Nama Klien / Penerima': rec.namaKlien,
        'Kecamatan': rec.kecamatan,
        'Kelurahan': rec.kelurahan,
        'Alamat Lengkap Klien': rec.alamatKlien,
        'No Telepon / WA': rec.noTelpon,
        'Kelengkapan Berkas Kependudukan': rec.dokumen,
        'Status Kesejahteraan (DTKS)': rec.status,
        'Estimasi Penghasilan Bulanan': rec.pendapatanPerbulan,
        'Status Kepemilikan Rumah': rec.statusRumah,
        'Sumber Penerangan Utama': rec.jenisPenerangan,
        'Kondisi Fasilitas Sanitasi MCK': rec.mck,
        'Bantuan Sosial Diterima': rec.bantuanDiterima || 'Belum Terdaftar',
        'Masalah / Deskripsi Kasus': rec.jenisPengaduan,
        'Jenis Layanan Rujukan': rec.jenisLayanan,
        'Sumber Input Awal': rec.diinputOleh || 'Admin',
        'Tanggal Input / Registrasi': rec.hariTanggal,
        
        // Target requested verification metrics with side-by-side columns
        'Fasilitator Lapangan': rec.namaFasilitator || 'Belum Ditunjuk',
        'Nama Pendata': rec.namaPendata || (rec.statusKunjungan === 'Sudah Dikunjungi' ? (rec.namaFasilitator || 'Petugas STEMPEL KITO') : 'Belum Diverifikasi'),
        'Tanggal Verifikasi Lapangan (Audit)': rec.tanggalPemeriksaan || 'Belum Diverifikasi',
        'Tanggal Verifikasi': (rec.statusKunjungan === 'Sudah Dikunjungi') ? (rec.tanggalPemeriksaan || '') : '',
        'Catatan Petugas Lapangan (Verifikasi)': rec.catatanPemeriksa || 'Belum ada catatan lapangan',
        'Status Verifikasi Kunjungan': rec.statusKunjungan || 'Belum Dikunjungi',
        'Status Keberadaan Keluarga': rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '',
        'Jumlah Anggota Keluarga': memberExport.count,
        'Data Anggota Keluarga (DTSEN)': memberExport.summary
      };
    });

    // Construct metadata filename
    let fileNamePrefix = 'Laporan_Terpadu_STEMPEL_KITO_Tanjungbalai';
    if (selectedFacilitatorFilter && selectedFacilitatorFilter !== 'all') {
      fileNamePrefix += `_Fas_${selectedFacilitatorFilter.replace(/\s+/g, '_')}`;
    }
    if (selectedPendataFilter && selectedPendataFilter !== 'all') {
      fileNamePrefix += `_Pen_${selectedPendataFilter.replace(/\s+/g, '_')}`;
    }
    if (filterVerifStartDate || filterVerifEndDate) {
      fileNamePrefix += `_Verif_${filterVerifStartDate || 'Awal'}_to_${filterVerifEndDate || 'Akhir'}`;
    }
    const currentFormattedDate = new Date().toISOString().slice(0, 10);

    if (format === 'xlsx') {
      const XLSX = await import('xlsx');
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan SLRT KITO");
      
      const max_cols = exportData.reduce((acc, row) => {
        Object.keys(row).forEach((key, idx) => {
          const val = row[key as keyof typeof row] ? row[key as keyof typeof row]!.toString() : '';
          acc[idx] = Math.max(acc[idx] || 0, val.length, key.length);
        });
        return acc;
      }, [] as number[]);
      worksheet['!cols'] = max_cols.map(len => ({ wch: Math.min(len + 3, 50) }));

      XLSX.writeFile(workbook, `${fileNamePrefix}_${currentFormattedDate}.xlsx`);
    } else {
      const headers = Object.keys(exportData[0]).join(',');
      const rows = exportData.map(row => {
        return Object.values(row).map(val => {
          const strVal = val ? val.toString().replace(/"/g, '""').replace(/\n/g, ' ') : '';
          return `"${strVal}"`;
        }).join(',');
      });
      
      const csvStr = "\uFEFF" + [headers, ...rows].join('\n');
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", url);
      downloadAnchor.setAttribute("download", `${fileNamePrefix}_${currentFormattedDate}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
  };

  // Google Sheets Web App Synchronization (Real Integration)
  const handleSyncToGoogleSheets = async (rec: SLRTRecord, silent: boolean = false) => {
    setSyncingRecordId(rec.id);
    if (silent) {
      setBackgroundSyncStatus('syncing');
      setSyncingTargetName(rec.namaKlien);
    }
    try {
      const archivePhotos = photosArchiveCache[rec.id];
      const photoFields = buildPhotoSyncPayload(rec, archivePhotos);

      const statusKeberadaanSync = rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '';
      const flatRec = {
        ...rec,
        statusKeberadaan: statusKeberadaanSync,
        status_keberadaan: statusKeberadaanSync,
        indikatorSosialEkonomi: Array.isArray(rec.indikatorSosialEkonomi) ? rec.indikatorSosialEkonomi.join('; ') : (rec.indikatorSosialEkonomi || ''),
        kelayakanHuni: Array.isArray(rec.kelayakanHuni) ? rec.kelayakanHuni.join('; ') : (rec.kelayakanHuni || ''),
        bantuanDiterimaList: Array.isArray(rec.bantuanDiterimaList) ? rec.bantuanDiterimaList.join('; ') : (rec.bantuanDiterimaList || ''),
        statusHistory: Array.isArray(rec.statusHistory) ? JSON.stringify(rec.statusHistory) : (rec.statusHistory || ''),
        ...photoFields
      };

      await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain"
        },
        body: JSON.stringify({
          action: 'syncRecord',
          data: flatRec
        })
      });
      
      // Remove from offline pending queue since it has been dispatched to Google Sheets
      deleteRecordOverride(rec.id);

      if (silent) {
        setBackgroundSyncStatus('success');
        setTimeout(() => setBackgroundSyncStatus('idle'), 4000);
      } else {
        alert(`Berhasil Mengirim Data!\nCatatan pemohon "${rec.namaKlien}" telah disinkronisasikan langsung ke Google Sheets Anda secara real-time.`);
      }

      // Refresh cloud data non-blockingly after 5 seconds to avoid Google Apps Script lock collisions
      setTimeout(() => {
        refreshFromCloud(false, true).catch(err => console.warn("Background cloud refresh error:", err));
      }, 5000);
    } catch (err) {
      console.error("Gagal sinkronisasi ke Google Sheets:", err);
      if (silent) {
        setBackgroundSyncStatus('error');
        setTimeout(() => setBackgroundSyncStatus('idle'), 4000);
      } else {
        alert("Data tersimpan aman di penyimpanan lokal (Mode Luring). Koneksi Google Sheets sedang sibuk, data akan tersinkron otomatis.");
      }
    } finally {
      setSyncingRecordId(null);
    }
  };

  // Bulk Google Sheets Synchronization
  const handleBulkSyncToGoogleSheets = async () => {
    if (records.length === 0) {
      alert("Tidak ada data dalam database untuk disinkronkan.");
      return;
    }
    
    const confirmSync = window.confirm(`Apakah Anda yakin ingin mengekspor seluruh database (${records.length} data) ke Google Sheets secara massal?`);
    if (!confirmSync) return;
    
    setSyncingRecordId('all');
    let successCount = 0;
    
    for (const rec of records) {
      try {
        const archivePhotos = photosArchiveCache[rec.id];
        const photoFields = buildPhotoSyncPayload(rec, archivePhotos);

        const statusKeberadaanSync = rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan || '';
        const flatRec = {
          ...rec,
          statusKeberadaan: statusKeberadaanSync,
          status_keberadaan: statusKeberadaanSync,
          indikatorSosialEkonomi: Array.isArray(rec.indikatorSosialEkonomi) ? rec.indikatorSosialEkonomi.join('; ') : (rec.indikatorSosialEkonomi || ''),
          kelayakanHuni: Array.isArray(rec.kelayakanHuni) ? rec.kelayakanHuni.join('; ') : (rec.kelayakanHuni || ''),
          bantuanDiterimaList: Array.isArray(rec.bantuanDiterimaList) ? rec.bantuanDiterimaList.join('; ') : (rec.bantuanDiterimaList || ''),
          statusHistory: Array.isArray(rec.statusHistory) ? JSON.stringify(rec.statusHistory) : (rec.statusHistory || ''),
          ...photoFields
        };

        await fetchWithTimeout(GOOGLE_SHEETS_API_URL, {
          method: "POST",
          mode: "no-cors",
          headers: {
            "Content-Type": "text/plain"
          },
          body: JSON.stringify({
            action: 'syncRecord',
            data: flatRec
          })
        });
        successCount++;
      } catch (err) {
        console.error("Failed to sync record ID: " + rec.id, err);
      }
    }
    
    alert(`Sinkronisasi Selesai!\nSistem berhasil mengirimkan ${successCount} dari ${records.length} data rujukan SLRT ke Google Sheets.`);
    setSyncingRecordId(null);
  };

  // Input Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          if (event.target?.result) {
            const parsed = JSON.parse(event.target.result as string);
            if (Array.isArray(parsed)) {
              const proceed = window.confirm(`Apakah Anda yakin ingin mengimpor ${parsed.length} data kunjungan?`);
              if (proceed) {
                setRecords(prev => {
                  const merged = [...parsed, ...prev];
                  const unique = merged.filter((item, index, self) => 
                    index === self.findIndex((t) => t.id === item.id)
                  );
                  return unique;
                });
                alert("Berhasil mengimpor data!");
              }
            } else {
              alert("Data JSON tidak sesuai format.");
            }
          }
        } catch (err) {
          alert("Gagal membaca file JSON.");
        }
      };
    }
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          if (event.target?.result) {
            const text = event.target.result as string;
            const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
            if (lines.length < 2) {
              alert("Berkas CSV kosongan atau tidak memiliki baris data.");
              return;
            }

            const rawHeaders = parseCSVLine(lines[0]);
            const headerIndices: { key: keyof SLRTRecord; index: number }[] = [];

            rawHeaders.forEach((h, idx) => {
              const cleanH = h.toLowerCase().trim().replace(/["]/g, '');
              const mappedKey = CSV_HEADER_MAP[cleanH] || CSV_HEADER_MAP[cleanH.replace(/_/, ' ')];
              if (mappedKey) {
                headerIndices.push({ key: mappedKey, index: idx });
              }
            });

            if (headerIndices.length === 0) {
              alert("Gagal mengidentifikasi kolom data di baris header CSV. Pastikan tajuk kolom sesuai format resmi.");
              return;
            }

            const parsedRecords: SLRTRecord[] = [];
            for (let i = 1; i < lines.length; i++) {
              const columns = parseCSVLine(lines[i]);
              if (columns.length === 0 || (columns.length === 1 && columns[0] === '')) continue;
              
              const rec: Partial<SLRTRecord> = {};
              headerIndices.forEach(({ key, index }) => {
                if (index < columns.length) {
                  let val: any = columns[index].trim();
                  // Clean surrounding quotes
                  if (val.startsWith('"') && val.endsWith('"')) {
                    val = val.substring(1, val.length - 1).trim();
                  }

                  if (key === 'isHighPriority') {
                    val = val === 'true' || val === '1' || val === 'Ya' || val === 'true';
                  } else if (key === 'indikatorSosialEkonomi' || key === 'kelayakanHuni' || key === 'bantuanDiterimaList') {
                    if (val) {
                      // Determine separator
                      if (val.includes(';')) {
                        val = val.split(';').map((s: string) => s.trim()).filter((s: string) => s);
                      } else if (val.includes(',')) {
                        val = val.split(',').map((s: string) => s.trim()).filter((s: string) => s);
                      } else {
                        val = [val.trim()];
                      }
                    } else {
                      val = [];
                    }
                  }
                  (rec as any)[key] = val;
                }
              });

              if (!rec.id) {
                rec.id = `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
              }
              if (!rec.namaKlien) {
                continue;
              }
              
              // Maintain synchronization between assistance types (list vs string format)
              if (rec.bantuanDiterimaList && rec.bantuanDiterimaList.length > 0 && (!rec.bantuanDiterima || rec.bantuanDiterima === 'Belum Ada')) {
                rec.bantuanDiterima = rec.bantuanDiterimaList.join(', ');
              } else if (rec.bantuanDiterima && (!rec.bantuanDiterimaList || rec.bantuanDiterimaList.length === 0)) {
                rec.bantuanDiterimaList = rec.bantuanDiterima.split(';').map((s: string) => s.trim()).filter((s: string) => s);
                if (rec.bantuanDiterimaList.length === 0 && rec.bantuanDiterima !== 'Belum Ada') {
                  rec.bantuanDiterimaList = rec.bantuanDiterima.split(',').map((s: string) => s.trim()).filter((s: string) => s);
                }
              }

              rec.namaFasilitator = rec.namaFasilitator || 'Petugas SLRT';
              rec.kecamatan = rec.kecamatan || 'Tanjungbalai Selatan';
              rec.kelurahan = rec.kelurahan || 'Indra Sakti';
              rec.hariTanggal = rec.hariTanggal || new Date().toLocaleDateString('id-ID');
              rec.statusKunjungan = (rec.statusKunjungan as any) || 'Belum Dikunjungi';

              // Call normalizeRecord to apply defaults, history, status and database synchronization rules
              const normalized = normalizeRecord(rec as SLRTRecord);
              parsedRecords.push(normalized);
            }

            if (parsedRecords.length === 0) {
              alert("Tidak ada data valid yang dapat diimpor dari file CSV.");
              return;
            }

            const proceed = window.confirm(`Apakah Anda yakin ingin mengimpor ${parsedRecords.length} data rujukan SLRT dari berkas CSV ini?`);
            if (proceed) {
              setRecords(prev => {
                const merged = [...parsedRecords, ...prev];
                const unique = merged.filter((item, index, self) => 
                  index === self.findIndex((t) => t.id === item.id)
                );
                return unique;
              });
              alert(`Berhasil mengimpor ${parsedRecords.length} data rujukan SLRT dari CSV!`);
            }
          }
        } catch (err) {
          console.error(err);
          alert("Gagal memproses berkas CSV.");
        }
      };
    }
  };

  const handleDownloadCSVTemplate = () => {
    const headers = [
      "ID",
      "Nama Klien",
      "Kecamatan",
      "Kelurahan",
      "Alamat Lengkap",
      "No Telpon",
      "Dokumen Pendukung",
      "Status DTKS",
      "Pendapatan Perbulan",
      "Status Rumah",
      "Jenis Penerangan",
      "Kondisi MCK",
      "Bantuan Sudah Diperoleh",
      "Jenis Pengaduan",
      "Jenis Layanan",
      "Nama Fasilitator",
      "Hari Tanggal Input",
      "Status Kunjungan",
      "Tanggal Verifikasi",
      "Catatan Pemeriksa",
      "Indikator Sosial Ekonomi",
      "Kelayakan Huni",
      "Bantuan Diterima List"
    ];

    const sampleRow1 = [
      "rec-tpl-001",
      "Maimunah",
      "Tanjungbalai Selatan",
      "Indra Sakti",
      "Jl. Masjid No. 24, Lingkungan II",
      "081234567890",
      "KK, KTP",
      "Sangat Miskin",
      "750000",
      "Sewa Bulanan",
      "PLN Bersubsidi 450W",
      "MCK Umum/Tidak Layak",
      "Belum Ada",
      "Kurang modal usaha pedagang asongan dan jaminan KIS",
      "PKH, PBI Jaminan Kesehatan",
      "Ahmad Fauzi",
      "Senin, 01 Juni 2026",
      "Belum Dikunjungi",
      "",
      "",
      "Pendapatan di bawah UMR / tidak menentu; Pekerjaan Kepala Keluarga serabutan / non-formal",
      "Status tinggal menyewa / sewa bulanan / menumpang keluarga; MCK menumpang / umum / tidak layak",
      "Belum Ada"
    ];

    const sampleRow2 = [
      "rec-tpl-002",
      "Syamsudin",
      "Tanjungbalai Utara",
      "Kuala Silau Bestari",
      "Jl. Pantai Amor, Lingkungan IV",
      "085398765432",
      "KK",
      "Miskin",
      "1200000",
      "Milik Sendiri",
      "PLN Bersubsidi 450W",
      "Sendiri Layak",
      "PKH",
      "Keluarga sakit menahun butuh rujukan RSUD",
      "PBI Jaminan Kesehatan / KIS",
      "Siti Rahma",
      "Selasa, 02 Juni 2026",
      "Sudah Dikunjungi",
      "Kamis, 04 Juni 2026",
      "Rumah sudah disurvei lapangan. Atap keropos layak program rutilahu.",
      "Pendapatan di bawah UMR / tidak menentu; Anggota keluarga sakit menahun / disabilitas tanpa perawatan medik",
      "Atap rumah bocor parah / seng keropos",
      "PKH (Program Keluarga Harapan)"
    ];

    const csvContent = "\uFEFF" + [
      headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','),
      sampleRow1.map(v => `"${v.replace(/"/g, '""')}"`).join(','),
      sampleRow2.map(v => `"${v.replace(/"/g, '""')}"`).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "SLRT_Tanjungbalai_Template_Impor.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Seed Reset
  const handleResetToDemo = () => {
    if (window.confirm("Apakah Anda yakin ingin mengatur ulang data kembali ke data contoh bawaan?")) {
      localStorage.removeItem('slrt_deleted_record_ids');
      localStorage.removeItem('slrt_record_overrides');
      localStorage.removeItem('slrt_records');
      setRecords(INITIAL_RECORDS);
      setSelectedRecordId(null);
      saveRecordsCache(INITIAL_RECORDS);
    }
  };

  // Clear Database completely
  const handleClearDatabase = () => {
    if (window.confirm("Apakah Anda yakin ingin MENGOSONGKAN seluruh database? Tindakan ini tidak dapat dibatalkan dan akan menghapus semua data rujukan serta akun petugas lapangan lokal.")) {
      clearRecordsCache();
      localStorage.removeItem('slrt_deleted_record_ids');
      localStorage.removeItem('slrt_record_overrides');
      localStorage.removeItem('slrt_facilitators');
      localStorage.removeItem('slrt_deleted_facilitator_ids');
      localStorage.removeItem('slrt_status_overrides');
      
      setRecords([]);
      setFacilitators([]);
      setSelectedRecordId(null);
      alert("Seluruh database berhasil dikosongkan sepenuhnya!");
    }
  };

  // Navigation helpers for clean SPA master-detail transitions
  const openRecordDetail = (id: string) => {
    savedListScrollYRef.current = window.scrollY;
    setSelectedRecordId(id);
    setActiveTab('all-records');
    setIsDetailViewOpen(true);
    setMobileMenuOpen(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const closeRecordDetail = () => {
    setIsDetailViewOpen(false);
    const prevY = savedListScrollYRef.current;
    requestAnimationFrame(() => {
      window.scrollTo({ top: prevY, behavior: 'auto' });
    });
  };

  const navigateToTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setIsDetailViewOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setFilterKecamatan('');
    setFilterKelurahan('');
    setFilterStatus('');
    setFilterKunjungan('');
    setFilterKeberadaan('');
    setFilterStartMonth('');
    setFilterStartYear('');
    setFilterEndMonth('');
    setFilterEndYear('');
    setFilterVerifStartDate('');
    setFilterVerifEndDate('');
    setFilterBulanBerjalan(false);
    setSelectedFacilitatorFilter('all');
    setSelectedPendataFilter('all');
    setCurrentPage(1);
  };

  // Handle reset filters and navigate to Database tab to show all sources (Warga, Admin, Fasilitator)
  const handleViewDatabaseKunjungan = () => {
    resetAllFilters();
    setActiveTab('all-records');
    setIsDetailViewOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset pagination to page 1 when search or filter values change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    filterKecamatan,
    filterKelurahan,
    filterStatus,
    filterKunjungan,
    filterKeberadaan,
    filterStartMonth,
    filterStartYear,
    filterEndMonth,
    filterEndYear,
    filterVerifStartDate,
    filterVerifEndDate,
    filterBulanBerjalan,
    selectedFacilitatorFilter,
    selectedPendataFilter
  ]);

  // Formatted client slip generation
  const handlePrintSlip = () => {
    if (!selectedRecord) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>SLRT KITO - Laporan Pengaduan: ${selectedRecord.namaKlien}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            body { 
              font-family: 'Inter', sans-serif; 
              padding: 40px; 
              color: #1e293b; 
              line-height: 1.5; 
              background-color: #fff;
              max-width: 800px;
              margin: 0 auto;
            }
            .header-container { 
              display: flex; 
              align-items: center; 
              justify-content: center; 
              gap: 20px; 
              border-bottom: 3px double #94a3b8; 
              padding-bottom: 16px; 
              margin-bottom: 24px; 
            }
            .header-logo { 
              height: 75px; 
              flex-shrink: 0; 
            }
            .header-text { 
              text-align: center; 
              flex-grow: 1; 
            }
            .header-text h1 { 
              margin: 0; 
              font-size: 16px; 
              text-transform: uppercase; 
              font-weight: 700; 
              color: #1e293b; 
              letter-spacing: 0.5px;
            }
            .header-text h2 { 
              margin: 3px 0 0; 
              font-size: 18px; 
              text-transform: uppercase; 
              color: #0f766e; 
              font-weight: 700; 
              letter-spacing: 0.5px;
            }
            .header-text h3 { 
              margin: 4px 0 0; 
              font-size: 10px; 
              font-weight: 500; 
              color: #64748b; 
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .header-text p { 
              margin: 2px 0 0; 
              font-size: 9px; 
              color: #94a3b8; 
            }
            
            .doc-title {
              font-size: 14px;
              font-weight: 700;
              color: #0f172a;
              margin-bottom: 4px;
              text-transform: uppercase;
            }
            .doc-metadata {
              font-size: 10px;
              color: #64748b;
              margin-bottom: 20px;
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 8px;
            }
            
            .section-title {
              background-color: #f1f5f9;
              color: #0f766e;
              font-size: 11px;
              font-weight: 700;
              padding: 6px 12px;
              margin-top: 20px;
              margin-bottom: 12px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              border-radius: 4px;
            }
            
            .info-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 10px;
            }
            .info-table td {
              padding: 6px 8px;
              font-size: 11px;
              vertical-align: top;
              border-bottom: 1px solid #f8fafc;
            }
            .info-table td.label {
              width: 32%;
              font-weight: 600;
              color: #64748b;
            }
            .info-table td.separator {
              width: 3%;
              color: #64748b;
              text-align: center;
              padding-right: 0;
              padding-left: 0;
            }
            .info-table td.value {
              width: 65%;
              color: #1e293b;
              word-break: break-word;
            }
            
            .grid-2col {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
            }

            .row-fullwidth {
              border-bottom: 1px solid #f1f5f9;
              padding: 8px;
              font-size: 11px;
            }
            .row-fullwidth .label {
              font-weight: 600;
              color: #64748b;
              margin-bottom: 4px;
            }
            .row-fullwidth .value {
              color: #1e293b;
              white-space: pre-wrap;
              line-height: 1.6;
              word-break: break-word;
            }

            /* Section V Documentation */
            .doc-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
              margin-top: 10px;
            }
            .doc-card {
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              padding: 10px;
              background-color: #f8fafc;
              text-align: center;
            }
            .doc-img-container {
              width: 100%;
              height: 180px;
              background-color: #e2e8f0;
              border-radius: 6px;
              margin-bottom: 8px;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              border: 1px dashed #94a3b8;
            }
            .doc-img {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
            .doc-placeholder {
              color: #94a3b8;
              font-size: 10px;
              font-weight: 600;
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 6px;
            }
            .doc-placeholder-icon {
              font-size: 24px;
            }
            .doc-caption {
              font-size: 10px;
              font-weight: 700;
              color: #334155;
              margin-top: 4px;
            }
            .doc-subcaption {
              font-size: 9px;
              color: #64748b;
              margin-top: 2px;
            }

            .signatures-container {
              display: flex;
              justify-content: flex-end;
              margin-top: 40px;
              page-break-inside: avoid;
            }
            .sig-box {
              text-align: center;
              width: 250px;
              font-size: 11px;
            }
            .sig-space {
              height: 60px;
            }
            .sig-name {
              font-weight: 700;
              border-bottom: 1px solid #1e293b;
              display: inline-block;
              padding-bottom: 2px;
              min-width: 180px;
              margin-top: 10px;
            }
            
            .footer-disclaimer {
              margin-top: 40px;
              border-top: 1px solid #e2e8f0;
              padding-top: 8px;
              font-size: 8px;
              font-style: italic;
              color: #94a3b8;
              display: flex;
              justify-content: space-between;
              page-break-inside: avoid;
            }

            .btn-print { 
              background: #0f766e; 
              color: #fff; 
              border: 0; 
              padding: 10px 20px; 
              border-radius: 8px; 
              font-family: inherit; 
              font-size: 12px;
              cursor: pointer; 
              margin-bottom: 20px; 
              font-weight: 600; 
              transition: all 0.2s; 
              box-shadow: 0 4px 6px -1px rgba(15, 118, 110, 0.2);
            }
            .btn-print:hover { 
              background: #0d5c56; 
              box-shadow: 0 4px 12px -1px rgba(15, 118, 110, 0.3);
            }
            @page {
              size: A4;
              margin: 1.5cm;
            }
            @media print {
              .btn-print { display: none; }
              body { 
                padding: 0; 
                margin: 0;
                font-size: 10px;
                background-color: #fff;
                color: #000;
              }
              .section-title {
                page-break-after: avoid;
                margin-top: 15px;
              }
              .info-table tr, .row-fullwidth, .signatures-container {
                page-break-inside: avoid;
              }
              .doc-grid {
                page-break-inside: avoid;
              }
              .doc-card { 
                page-break-inside: avoid; 
              }
            }
          </style>
        </head>
        <body>
          <button class="btn-print" onclick="window.print()">Cetak Slip Dokumen (Ctrl + P)</button>
          
          <div class="header-container">
            <img class="header-logo" src="https://upload.wikimedia.org/wikipedia/commons/9/90/LOGO_KOTA_TANJUNG_BALAI.png" referrerPolicy="no-referrer" onerror="this.style.display='none'" />
            <div class="header-text">
              <h1>PEMERINTAH KOTA TANJUNGBALAI</h1>
              <h2>DINAS SOSIAL KOTA TANJUNGBALAI</h2>
              <h3>SENTRA PELAYANAN TERPADU MASYARAKAT KOTA TANJUNGBALAI - STEMPEL KITO</h3>
              <p>Kawasan Kantor Walikota, Kota Tanjungbalai, Sumatera Utara</p>
            </div>
          </div>
          
          <div class="doc-title">FORMULIR REGISTER & VERIFIKASI PENGADUAN KLIEN</div>
          <div class="doc-metadata">
            ID Dokumen: ${selectedRecord.id} &nbsp;|&nbsp; Penginput: ${selectedRecord.diinputOleh || 'Admin'}
          </div>

          <div class="section-title">I. IDENTITAS UTAMA PENGADU & KLIEN</div>
          <div class="grid-2col">
            <table class="info-table">
              <tr>
                <td class="label">Nama Klien</td>
                <td class="separator">:</td>
                <td class="value"><strong>${selectedRecord.namaKlien}</strong></td>
              </tr>
              <tr>
                <td class="label">No. HP/WA Active</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.noTelpon}</td>
              </tr>
              <tr>
                <td class="label">Penerima Kuasa</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.namaKuasa || '-'}</td>
              </tr>
              <tr>
                <td class="label">Kelengkapan Berkas</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.dokumen}</td>
              </tr>
            </table>

            <table class="info-table">
              <tr>
                <td class="label">Kecamatan / Kel.</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.kecamatan} / ${selectedRecord.kelurahan}</td>
              </tr>
              <tr>
                <td class="label">Pekerjaan Kepala RT</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.pekerjaanKrt || '-'}</td>
              </tr>
              <tr>
                <td class="label">Estimasi Pendapatan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.pendapatanPerbulan || '-'}</td>
              </tr>
              <tr>
                <td class="label">Status Sosial</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.status}</td>
              </tr>
            </table>
          </div>

          <div class="row-fullwidth">
            <div class="label">Alamat Lengkap</div>
            <div class="value">${selectedRecord.alamatKlien}</div>
          </div>

          <div class="section-title">II. FASILITAS HUNIAN & INTEGRASI BANTUAN</div>
          <div class="grid-2col">
            <table class="info-table">
              <tr>
                <td class="label">Rumah Kepemilikan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.statusRumah}</td>
              </tr>
              <tr>
                <td class="label">Akses Sanitasi / MCK</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.mck}</td>
              </tr>
            </table>

            <table class="info-table">
              <tr>
                <td class="label">Sumber Penerangan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.jenisPenerangan}</td>
              </tr>
              <tr>
                <td class="label">Bansos Sedang Aktif</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.bantuanDiterima || 'Belum Terdaftar'}</td>
              </tr>
            </table>
          </div>

          <div class="section-title">III. DETAIL KASUS ADUAN & RUJUKAN</div>
          <div class="grid-2col">
            <table class="info-table">
              <tr>
                <td class="label">Jenis Layanan Tujuan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.jenisLayanan}</td>
              </tr>
            </table>
            <table class="info-table">
              <tr>
                <td class="label">Fasilitator Terkait</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.namaFasilitator}</td>
              </tr>
            </table>
          </div>
          <div class="row-fullwidth">
            <div class="label">Deskripsi Keluhan</div>
            <div class="value">${selectedRecord.jenisPengaduan}</div>
          </div>

          <div class="section-title">IV. STATUS VERIFIKASI FISIK & LAPANGAN (AUDIT)</div>
          <div class="grid-2col">
            <table class="info-table">
              <tr>
                <td class="label">Status Kunjungan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.statusKunjungan || 'Belum Dikunjungi'}</td>
              </tr>
              <tr>
                <td class="label">Nama Fasilitator</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.namaPendata || selectedRecord.namaFasilitator || 'Belum Diverifikasi'}</td>
              </tr>
            </table>
            <table class="info-table">
              <tr>
                <td class="label">Tanggal Pemeriksaan</td>
                <td class="separator">:</td>
                <td class="value">${selectedRecord.tanggalPemeriksaan || 'Belum Diperiksa'}</td>
              </tr>
              <tr>
                <td class="label">Keberadaan Keluarga</td>
                <td class="separator">:</td>
                <td class="value"><strong>${selectedRecord.statusKeberadaan || selectedRecord.verificationForm?.statusKeberadaan || '-'}</strong></td>
              </tr>
            </table>
          </div>
          <div class="row-fullwidth">
            <div class="label">Catatan Petugas Lapangan</div>
            <div class="value">${selectedRecord.catatanPemeriksa || 'Belum ada catatan verifikasi fisik lapangan dari petugas terkait.'}</div>
          </div>

          <div class="section-title">V. DOKUMENTASI HASIL VERIFIKASI LAPORAN</div>
          <div class="doc-grid">
            <div class="doc-card">
              <div class="doc-img-container">
                ${(selectedRecord.fotoDepanRumah || selectedRecord.dokumentasiBukti) ? `
                  <img class="doc-img" src="${getSafeBase64Url(selectedRecord.fotoDepanRumah || selectedRecord.dokumentasiBukti)}" />
                ` : `
                  <div class="doc-placeholder">
                    <span class="doc-placeholder-icon">🏠</span>
                    <span>Foto Kondisi Rumah Klien</span>
                    <span style="font-size: 8px; color: #94a3b8; font-weight: normal; margin-top: 4px;">(Belum Diunggah)</span>
                  </div>
                `}
              </div>
              <div class="doc-caption">Foto 1: Kondisi Kelayakan Hunian</div>
              <div class="doc-subcaption">Kondisi fisik luar dan perumahan klien</div>
            </div>

            <div class="doc-card">
              <div class="doc-img-container">
                ${selectedRecord.fotoKkKtp ? `
                  <img class="doc-img" src="${getSafeBase64Url(selectedRecord.fotoKkKtp)}" />
                ` : `
                  <div class="doc-placeholder">
                    <span class="doc-placeholder-icon">📄</span>
                    <span>Foto KK / KTP Klien</span>
                    <span style="font-size: 8px; color: #94a3b8; font-weight: normal; margin-top: 4px;">(Belum Diunggah)</span>
                  </div>
                `}
              </div>
              <div class="doc-caption">Foto 2: Berkas Kependudukan</div>
              <div class="doc-subcaption">Arsip administrasi resmi KK/KTP terverifikasi</div>
            </div>

            ${selectedRecord.fotoRuangTamu ? `
              <div class="doc-card">
                <div class="doc-img-container">
                  <img class="doc-img" src="${getSafeBase64Url(selectedRecord.fotoRuangTamu)}" />
                </div>
                <div class="doc-caption">Foto 3: Ruang Tamu</div>
                <div class="doc-subcaption">Dokumentasi DTSEN No. 65</div>
              </div>
            ` : ''}

            ${selectedRecord.fotoKamarMandi ? `
              <div class="doc-card">
                <div class="doc-img-container">
                  <img class="doc-img" src="${getSafeBase64Url(selectedRecord.fotoKamarMandi)}" />
                </div>
                <div class="doc-caption">Foto 4: Kamar Mandi</div>
                <div class="doc-subcaption">Dokumentasi DTSEN No. 66</div>
              </div>
            ` : ''}

            ${selectedRecord.fotoRekeningListrik ? `
              <div class="doc-card">
                <div class="doc-img-container">
                  <img class="doc-img" src="${getSafeBase64Url(selectedRecord.fotoRekeningListrik)}" />
                </div>
                <div class="doc-caption">Foto 5: Rekening Listrik</div>
                <div class="doc-subcaption">Dokumentasi DTSEN No. 67</div>
              </div>
            ` : ''}
          </div>

          ${selectedRecord.verificationForm ? (() => {
            const vf = selectedRecord.verificationForm;
            const esc = (raw: unknown): string =>
              String(raw ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
            const sk = (selectedRecord.statusKeberadaan || vf.statusKeberadaan || 'DITEMUKAN').toUpperCase();
            const isNonFound = sk !== 'DITEMUKAN' && ['PINDAH', 'TIDAK DITEMUKAN', 'MENOLAK DIDATA'].includes(sk);
            if (isNonFound) {
              return `
                <div class="section-title">VI. RINGKASAN STATUS KEBERADAAN KELUARGA</div>
                <div class="row-fullwidth" style="margin-bottom:8px;">
                  <div class="label">ID Kunjungan</div>
                  <div class="value">${esc(vf.visitId)} · Status Keberadaan: <strong>${esc(sk)}</strong> · Verifikator: ${esc(vf.verifierName)}</div>
                </div>
                <div class="row-fullwidth" style="margin-bottom:8px;">
                  <div class="label">Keterangan</div>
                  <div class="value">Pendataan sosial ekonomi, aset, dan anggota keluarga tidak diisi karena status keluarga: <strong>${esc(sk)}</strong>.</div>
                </div>
                <div class="row-fullwidth">
                  <div class="label">Catatan Petugas</div>
                  <div class="value">${esc(selectedRecord.catatanPemeriksa || '-')}</div>
                </div>
              `;
            }
            const qMap = new globalThis.Map(DTSEN_QUESTIONS.map(q => [q.id, q]));
            const members = Array.isArray(vf.familyMembers) && vf.familyMembers.length > 0 ? vf.familyMembers : null;
            const isMemberKey = (k: string) => {
              if (!/^q\d+$/.test(k)) return false;
              const num = Number(k.slice(1));
              return num >= 51 && num <= 62;
            };
            const mainRows = Object.entries(vf.answers || {})
              .filter(([k, v]) => /^q\d+$/.test(k) && (!members || !isMemberKey(k)) && String(v || '').trim().length > 0)
              .sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
              .map(([k, v]) => {
                const otherKey = `${k}_other`;
                const displayVal = v === 'Yang lain:' && vf.answers[otherKey]
                  ? `Yang lain: ${vf.answers[otherKey]}`
                  : v;
                const qMeta = qMap.get(k);
                const labelText = qMeta ? `${qMeta.number}. ${qMeta.label}` : k.toUpperCase();
                return `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:4px 6px; font-weight:700; width:42%;">${esc(labelText)}</td><td style="padding:4px 6px;">${esc(displayVal)}</td></tr>`;
              })
              .join('');
            const membersHtml = members
              ? `
                <div style="margin-top:12px; font-size:11px; font-weight:700; color:#0f2440; text-transform:uppercase; letter-spacing:0.03em;">
                  Data Anggota Keluarga (${members.length} orang) — Pertanyaan 51–62
                </div>
                ${members.map((m, idx) => {
                  const mAns = m.answers || {};
                  const relation = (mAns['q54'] || '').trim();
                  const name = (m.namaAnggota || '').trim();
                  const mRows = Object.entries(mAns)
                    .filter(([k, v]) => isMemberKey(k) && String(v || '').trim().length > 0)
                    .sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
                    .map(([k, v]) => {
                      const otherKey = `${k}_other`;
                      const displayVal = v === 'Yang lain:' && mAns[otherKey]
                        ? `Yang lain: ${mAns[otherKey]}`
                        : v;
                      const qMeta = qMap.get(k);
                      const labelText = qMeta ? `${qMeta.number}. ${qMeta.label}` : k.toUpperCase();
                      return `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:4px 6px; font-weight:600; width:42%;">${esc(labelText)}</td><td style="padding:4px 6px;">${esc(displayVal)}</td></tr>`;
                    })
                    .join('');
                  return `
                    <div style="margin-top:8px; border:1px solid #cbd5e1; border-radius:4px; overflow:hidden; page-break-inside:avoid;">
                      <div style="background:#f1f5f9; padding:5px 8px; font-size:10px; font-weight:700; color:#0f2440; border-bottom:1px solid #cbd5e1;">
                        Anggota Keluarga ${idx + 1}${relation ? ` — ${esc(relation)}` : ''}${name ? ` (${esc(name)})` : ''}
                        <span style="font-weight:400; color:#475569; margin-left:6px;">ID: ${esc(m.id || `AK-${idx + 1}`)}</span>
                      </div>
                      ${mRows
                        ? `<table class="info-table" style="width:100%; border-collapse:collapse; font-size:10px;">${mRows}</table>`
                        : `<div style="padding:6px 8px; font-size:10px; color:#64748b; font-style:italic;">Belum ada jawaban Q51–Q62 untuk anggota ini.</div>`}
                    </div>
                  `;
                }).join('')}
              `
              : '';
            return `
              <div class="section-title">VI. HASIL FORMULIR VERIFIKASI KUNJUNGAN FISIK (${esc(vf.formTitle)})</div>
              <div class="row-fullwidth" style="margin-bottom:8px;">
                <div class="label">ID Kunjungan</div>
                <div class="value">${esc(vf.visitId)} · Keberadaan: <strong>${esc(sk)}</strong> · Status: ${esc(vf.statusPengisian)} · Verifikator: ${esc(vf.verifierName)}</div>
              </div>
              <table class="info-table" style="width:100%; border-collapse:collapse; font-size:10px;">
                ${mainRows}
              </table>
              ${membersHtml}
            `;
          })() : ''}

          <div class="signatures-container">
            <div class="sig-box">
              <p>Tanjungbalai, ${(selectedRecord.tanggalPemeriksaan || selectedRecord.hariTanggal || '').split(',')[1]?.trim() || '_________________'}</p>
              <p>STEMPEL KITO</p>
              <p>Dinas Sosial Kota Tanjungbalai</p>
              <div class="sig-space"></div>
              <div class="sig-name">${selectedRecord.namaPendata || selectedRecord.namaFasilitator || 'Petugas STEMPEL KITO'}</div>
            </div>
          </div>
          
          <div class="footer-disclaimer">
            <span>Pernyataan: Dokumen ini divalidasi sah secara elektronik oleh Sentra Pelayanan Terpadu Masyarakat STEMPEL KITO Kota Tanjungbalai.</span>
            <span>STEMPEL KITO</span>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Professional PDF Client Detailed Report download via jsPDF
  const handleDownloadPDF = async () => {
    if (!selectedRecord) return;
    const rec = selectedRecord;
    const { jsPDF } = await import('jspdf');
    
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Helper to asynchronously convert external emblem to base64
    const loadEmblemBase64 = (): Promise<string> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/png'));
          } else {
            resolve('');
          }
        };
        img.onerror = () => {
          resolve('');
        };
        img.src = 'https://upload.wikimedia.org/wikipedia/commons/9/90/LOGO_KOTA_TANJUNG_BALAI.png';
      });
    };

    // Helper to load any internal base64 or external url with timeout and auto-conversion to standard JPEG
    const loadAnyImageBase64 = (srcUrl: string): Promise<string> => {
      return new Promise((resolve) => {
        const normalizedUrl = getSafeBase64Url(srcUrl);
        if (!normalizedUrl) {
          resolve('');
          return;
        }
        
        // If it is already a base64 data url, we resolve immediately for extreme performance and 100% reliability
        if (normalizedUrl.startsWith('data:')) {
          resolve(normalizedUrl);
          return;
        }

        // For non-JPEG base64 and external URLs, we load them into canvas to convert to JPEG format
        const img = new Image();
        if (!normalizedUrl.startsWith('data:')) {
          img.crossOrigin = 'Anonymous';
        }
        
        const timeoutId = setTimeout(() => {
          resolve(normalizedUrl.startsWith('data:') ? normalizedUrl : '');
        }, 2500);

        img.onload = () => {
          clearTimeout(timeoutId);
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width || 645;
            canvas.height = img.height || 480;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
            } else {
              resolve(normalizedUrl.startsWith('data:') ? normalizedUrl : '');
            }
          } catch (e) {
            resolve(normalizedUrl.startsWith('data:') ? normalizedUrl : '');
          }
        };

        img.onerror = () => {
          clearTimeout(timeoutId);
          resolve(normalizedUrl.startsWith('data:') ? normalizedUrl : '');
        };

        img.src = normalizedUrl;
      });
    };

    const logoBase64 = await loadEmblemBase64();

    if (logoBase64) {
      // Set the official emblem image
      doc.addImage(logoBase64, 'PNG', 14, 11, 15, 19);
    } else {
      // High quality fallback vector emblem
      doc.setFillColor(15, 118, 110);
      doc.triangle(15, 15, 29, 15, 22, 28, 'F');
      doc.rect(15, 11, 14, 4, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(255, 255, 255);
      doc.text('PEMKOT', 22, 14, { align: 'center' });
    }

    // Header letterhead setup
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(30, 41, 59);
    doc.text('PEMERINTAH KOTA TANJUNGBALAI', 112, 17, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(15, 118, 110);
    doc.text('DINAS SOSIAL KOTA TANJUNGBALAI', 112, 23, { align: 'center' });

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('SENTRA PELAYANAN TERPADU MASYARAKAT KOTA TANJUNGBALAI - STEMPEL KITO', 112, 29, { align: 'center' });

    // Double divider lines
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.6);
    doc.line(15, 35, 195, 35);
    doc.setLineWidth(0.2);
    doc.line(15, 37, 195, 37);

    // Document Title
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('FORMULIR REGISTER & VERIFIKASI PENGADUAN KLIEN', 15, 45);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`ID Dokumen: ${rec.id}   |   Penginput: ${rec.diinputOleh || 'Admin'}`, 15, 50);

    let totalPageCount = 1;

    // Helper to start a new page dynamically
    const handleNewPage = (): number => {
      doc.addPage();
      totalPageCount++;
      
      // Draw dynamic top header line on subsequent pages
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Klien: ${rec.namaKlien}   |   ID Dokumen: ${rec.id}`, 15, 14);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(15, 16, 195, 16);
      return 22; // reset content origin on current page
    };

    let currentY = 55;

    // Dynamic space controller
    const ensureSpace = (neededHeight: number): number => {
      // If current cursor + needed height exceeds safety page limit (265mm), move to next A4 page
      if (currentY + neededHeight > 265) {
        currentY = handleNewPage();
      }
      return currentY;
    };

    // Helper functions for sections
    const drawSectionHeader = (title: string) => {
      currentY = ensureSpace(10);
      doc.setFillColor(241, 245, 249);
      doc.rect(15, currentY, 180, 6, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 118, 110);
      doc.text(title, 18, currentY + 4.5);
      currentY += 10;
    };

    const drawRow = (label1: string, val1: string, label2?: string, val2?: string) => {
      // Column 1 starts at x=18. Label limited to 32mm. Value limited to 53mm
      // Column 2 starts at x=110. Label limited to 32mm. Value limited to 51mm
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      const label1Lines = doc.splitTextToSize(label1, 32);
      
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      const val1Lines = doc.splitTextToSize(val1 || '-', 53);
      
      let col1Height = Math.max(label1Lines.length, val1Lines.length) * 4;
      let col2Height = 0;
      
      let label2Lines: string[] = [];
      let val2Lines: string[] = [];
      
      if (label2) {
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        label2Lines = doc.splitTextToSize(label2, 32);
        
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        val2Lines = doc.splitTextToSize(val2 || '-', 51);
        
        col2Height = Math.max(label2Lines.length, val2Lines.length) * 4;
      }
      
      const rowHeight = Math.max(col1Height, col2Height, 5.5);
      currentY = ensureSpace(rowHeight + 3.5);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(label1Lines, 18, currentY);
      
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(':', 50, currentY);
      doc.text(val1Lines, 52, currentY);
      
      if (label2) {
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(label2Lines, 110, currentY);
        
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(':', 142, currentY);
        doc.text(val2Lines, 144, currentY);
      }
      
      const nextY = currentY + rowHeight;
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.1);
      doc.line(15, nextY, 195, nextY);
      currentY = nextY + 3.5;
    };

    const drawRowFullWidth = (label: string, val: string) => {
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      const labelLines = doc.splitTextToSize(label, 32);
      
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      const wrappedText = doc.splitTextToSize(val || '-', 138);

      const textHeight = wrappedText.length * 4;
      const rowHeight = textHeight + 1;

      currentY = ensureSpace(rowHeight + 3.5);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(label, 18, currentY);
      
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(':', 52, currentY);
      doc.text(wrappedText, 54, currentY);
      
      const nextY = currentY + rowHeight;
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.1);
      doc.line(15, nextY, 195, nextY);
      currentY = nextY + 3.5;
    };

    // SECTION I
    drawSectionHeader('I. IDENTITAS UTAMA PENGADU & KLIEN');
    drawRow('Nama Lengkap Klien', rec.namaKlien, 'Kecamatan / Kel.', `${rec.kecamatan} / ${rec.kelurahan}`);
    drawRow('No. HP/WA Active', rec.noTelpon, 'Pekerjaan Kepala RT', rec.pekerjaanKrt);
    drawRow('Penerima Kuasa', rec.namaKuasa, 'Estimasi Pendapatan', rec.pendapatanPerbulan);
    drawRow('Kelengkapan Berkas', rec.dokumen, 'Status Sosial', rec.status);
    drawRowFullWidth('Alamat Lengkap', rec.alamatKlien);

    // SECTION II
    drawSectionHeader('II. FASILITAS HUNIAN & INTEGRASI BANTUAN');
    drawRow('Rumah Kepemilikan', rec.statusRumah, 'Sumber Penerangan', rec.jenisPenerangan);
    drawRow('Akses Sanitasi / MCK', rec.mck, 'Bansos Sedang Aktif', rec.bantuanDiterima || 'Belum Terdaftar');

    // SECTION III
    drawSectionHeader('III. DETAIL KASUS ADUAN & RUJUKAN');
    drawRow('Jenis Layanan Tujuan', rec.jenisLayanan, 'Fasilitator Terkait', rec.namaFasilitator);
    drawRowFullWidth('Deskripsi Keluhan', rec.jenisPengaduan);

    // SECTION IV
    drawSectionHeader('IV. STATUS VERIFIKASI FISIK & LAPANGAN (AUDIT)');
    drawRow('Status Kunjungan', rec.statusKunjungan || 'Belum Dikunjungi', 'Tanggal Pemeriksaan', rec.tanggalPemeriksaan || 'Belum Diperiksa');
    drawRow('Nama Fasilitator', rec.namaPendata || rec.namaFasilitator || 'Belum Diverifikasi');
    drawRowFullWidth('Catatan Pengawas', rec.catatanPemeriksa || 'Belum ada catatan verifikasi fisik lapangan dari petugas terkait.');

    // SECTION V
    // Calculate total height needed for Section V
    // 10mm (header) + 3mm (gap) + 40mm (boxes) + 4mm (caption margin) + 7mm (caption texts) = 64mm
    const sectionVHeight = 64;
    currentY = ensureSpace(sectionVHeight);

    drawSectionHeader('V. DOKUMENTASI HASIL VERIFIKASI LAPORAN');
    
    const boxWidth = 54;
    const boxHeight = 40;
    const boxY = currentY + 3;
    
    // Column 1 Box
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.setFillColor(248, 250, 252);
    doc.rect(15, boxY, boxWidth, boxHeight, 'FD');
    
    // Column 2 Box
    doc.rect(78, boxY, boxWidth, boxHeight, 'FD');

    // Column 3 Box
    doc.rect(141, boxY, boxWidth, boxHeight, 'FD');

    // Helper to draw geometric placeholder graphics with camera icon
    const drawPhotoPlaceholder = (x: number, y: number, w: number, h: number, title: string) => {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.rect(x + 2, y + 2, w - 4, h - 4); // Inner border
      
      const cx = x + (w / 2);
      const cy = y + (h / 2) - 3;
      doc.setFillColor(241, 245, 249);
      doc.rect(cx - 5, cy - 3, 10, 6, 'F');
      
      // Draw camera lens circle
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.4);
      doc.circle(cx, cy, 1.8);
      
      // Flash bar
      doc.setFillColor(148, 163, 184);
      doc.rect(cx - 2.5, cy - 4.5, 5, 1, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text(title, cx, cy + 7, { align: 'center' });
      
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(5.5);
      doc.text('Bukti Lapangan (GPS)', cx, cy + 10.5, { align: 'center' });
    };

    // Load actual photographs with crossOrigin safety
    const img1Base64 = await loadAnyImageBase64(rec.fotoDepanRumah || rec.foto_hunian_url || '');
    const img2Base64 = await loadAnyImageBase64(rec.fotoKkKtp || rec.foto_ktp_url || '');
    const img3Base64 = await loadAnyImageBase64(rec.dokumentasiBukti || '');

    // Function to parse dynamic image format from mime types with robust fallback
    const detectFormat = (base64Str: string): string => {
      const lower = base64Str.toLowerCase();
      if (lower.includes('data:image/png') || lower.includes('png')) return 'PNG';
      if (lower.includes('data:image/webp') || lower.includes('webp')) return 'WEBP';
      if (lower.includes('data:image/gif') || lower.includes('gif')) return 'GIF';
      return 'JPEG';
    };

    if (img1Base64) {
      try {
        const fmt1 = detectFormat(img1Base64);
        doc.addImage(img1Base64, fmt1, 15.5, boxY + 0.5, boxWidth - 1, boxHeight - 1);
      } catch (err) {
        drawPhotoPlaceholder(15, boxY, boxWidth, boxHeight, 'FOTO DEPAN RUMAH');
      }
    } else {
      drawPhotoPlaceholder(15, boxY, boxWidth, boxHeight, 'FOTO DEPAN RUMAH');
    }

    if (img2Base64) {
      try {
        const fmt2 = detectFormat(img2Base64);
        doc.addImage(img2Base64, fmt2, 78.5, boxY + 0.5, boxWidth - 1, boxHeight - 1);
      } catch (err) {
        drawPhotoPlaceholder(78, boxY, boxWidth, boxHeight, 'FOTO KK / KTP');
      }
    } else {
      drawPhotoPlaceholder(78, boxY, boxWidth, boxHeight, 'FOTO KK / KTP');
    }

    if (img3Base64) {
      try {
        const fmt3 = detectFormat(img3Base64);
        doc.addImage(img3Base64, fmt3, 141.5, boxY + 0.5, boxWidth - 1, boxHeight - 1);
      } catch (err) {
        drawPhotoPlaceholder(141, boxY, boxWidth, boxHeight, 'FOTO KONTROL KUNJUNGAN');
      }
    } else {
      drawPhotoPlaceholder(141, boxY, boxWidth, boxHeight, 'FOTO KONTROL KUNJUNGAN');
    }

    // Captions below photos
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text('Foto 1: Kelayakan Hunian', 15, boxY + boxHeight + 4);
    doc.text('Foto 2: Berkas Kependudukan', 78, boxY + boxHeight + 4);
    doc.text('Foto 3: Kontrol Kunjungan', 141, boxY + boxHeight + 4);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Kondisi fisik tempat tinggal.', 15, boxY + boxHeight + 7);
    doc.text('Arsip data kependudukan.', 78, boxY + boxHeight + 7);
    doc.text('Dokumentasi kontrol petugas.', 141, boxY + boxHeight + 7);

    currentY = boxY + boxHeight + 11;

    // Put signatures in a safe place
    currentY = ensureSpace(35);
    const sigY = currentY + 4;

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    // Right Signature: STEMPEL KITO Dinas Sosial Kota Tanjungbalai
    const datePart = (rec.tanggalPemeriksaan || rec.hariTanggal || '').split(',')[1]?.trim() || '_________________';
    doc.text(`Tanjungbalai, ${datePart}`, 135, sigY);
    doc.text('STEMPEL KITO', 135, sigY + 4);
    doc.text('Dinas Sosial Kota Tanjungbalai', 135, sigY + 8);
    doc.setFont('Helvetica', 'normal');
    doc.text('_____________________________', 135, sigY + 24);
    doc.setFont('Helvetica', 'bold');
    const visitingFacName = rec.namaPendata || rec.namaFasilitator || 'Petugas STEMPEL KITO';
    doc.text(`( ${visitingFacName} )`, 135, sigY + 28);

    // DRAW FOOTERS DYNAMICALLY ON EVERY PAGE
    const drawPageFooter = (pageNum: number, totalPages: number) => {
      doc.setPage(pageNum);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(15, 280, 195, 280);

      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Pernyataan: Dokumen ini divalidasi sah secara elektronik oleh Sentra Pelayanan Terpadu Masyarakat STEMPEL KITO Kota Tanjungbalai.', 15, 284);
      doc.text(`Halaman ${pageNum} dari ${totalPages}`, 195, 284, { align: 'right' });
    };

    for (let i = 1; i <= totalPageCount; i++) {
      drawPageFooter(i, totalPageCount);
    }

    // Download PDF triggers
    doc.save(`SLRT_KITO_Layanan_${rec.namaKlien.replace(/\s+/g, '_')}_${rec.id}.pdf`);
  };

  return (
    <div className="min-h-screen app-canvas-bg text-slate-900 flex flex-col font-sans select-none antialiased">
      
      {isStorageExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-6 py-2.5 flex items-center justify-between gap-4 z-50">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="leading-snug">
              <strong className="font-semibold">Penyimpanan browser penuh.</strong> Data Anda tetap aman di memori aktif sesi ini. Jangan tutup atau muat ulang halaman sebelum menyinkronkan ke Google Sheets.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsStorageExceeded(false)}
            className="px-3 py-1 rounded-md border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            Mengerti
          </button>
        </div>
      )}

      {/* UNIFIED INSTITUTIONAL TOP BAR */}
      <header className="h-14 lg:h-16 bg-gradient-to-r from-[#0c213d] via-[#11365c] to-[#0d6266] text-white border-b border-white/15 shadow-md sticky top-0 z-30 shrink-0">
        <div className="max-w-[1600px] mx-auto h-full px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: Hamburger (mobile) + Civic Crest & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            {userRole !== 'warga' && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 transition-colors"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-white/95 border border-white/40 rounded-xl flex items-center justify-center p-1 shrink-0 shadow-xs">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/9/90/LOGO_KOTA_TANJUNG_BALAI.png"
                alt="Logo Kota Tanjungbalai"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-[15px] font-bold leading-none text-white tracking-tight whitespace-nowrap">
                STEMPEL KITO
              </h1>
              <p className="text-[11px] text-teal-100/90 leading-none mt-1 whitespace-nowrap hidden sm:block">
                Dinas Sosial Kota Tanjungbalai
              </p>
            </div>
          </div>

          {/* Center: Clean Segmented Role Switcher (Desktop) */}
          <nav
            aria-label="Pilih Peran Pengguna"
            className="hidden lg:flex items-center bg-white/12 backdrop-blur-xs p-1 rounded-xl border border-white/15 shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setUserRole('admin');
                navigateToTab('all-records');
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                userRole === 'admin'
                  ? 'bg-white text-[#0f2440] shadow-xs'
                  : 'text-teal-50/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUserRole('facilitator');
                navigateToTab('all-records');
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                userRole === 'facilitator'
                  ? 'bg-white text-[#0f2440] shadow-xs'
                  : 'text-teal-50/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Fasilitator</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUserRole('warga');
                setIsDetailViewOpen(false);
                setMobileMenuOpen(false);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                userRole === 'warga'
                  ? 'bg-emerald-400 text-[#0c213d] shadow-xs'
                  : 'text-teal-50/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Portal Warga</span>
            </button>
          </nav>

          {/* Right: Sync Action & User Context */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => refreshFromCloud(true)}
              disabled={cloudLoading}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-white/25 bg-white/12 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              title="Sinkronkan data terbaru dari Google Sheets"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-teal-200 ${cloudLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{cloudLoading ? 'Sinkron...' : 'Sinkron'}</span>
              {lastCloudSync && !cloudLoading && (
                <span className="hidden xl:inline text-[11px] font-medium text-teal-100/80 tabular-nums border-l border-white/20 pl-2 ml-0.5">
                  {lastCloudSync}
                </span>
              )}
            </button>

            <div className="hidden lg:block w-px h-6 bg-white/20 mx-0.5" />

            <div className="hidden xl:block text-right">
              <p className="text-xs font-semibold text-white leading-none whitespace-nowrap">
                {userRole === 'admin'
                  ? 'Administrator Dinsos'
                  : userRole === 'facilitator'
                  ? (session?.name || 'Petugas Fasilitator')
                  : 'Layanan Mandiri Warga'}
              </p>
              <p className="text-[11px] text-teal-100/85 mt-1 leading-none whitespace-nowrap">
                {userRole === 'admin'
                  ? 'Pengelola Data SLRT'
                  : userRole === 'facilitator'
                  ? 'Verifikator Lapangan'
                  : 'Aduan & Lacak Status'}
              </p>
            </div>

            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-teal-400/25 border border-teal-200/40 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {userRole === 'admin' ? 'AD' : userRole === 'facilitator' ? 'FL' : 'WR'}
            </div>

            {((userRole === 'admin' && session?.role === 'admin') ||
              (userRole === 'facilitator' && session?.role === 'facilitator')) && (
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setAuthEmail('');
                  setAuthPassword('');
                  setAuthUsername('');
                  setActiveTab('all-records');
                  setIsDetailViewOpen(false);
                }}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 border border-white/25 bg-white/10 hover:bg-rose-500/85 hover:border-rose-300/60 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors whitespace-nowrap shrink-0"
                title="Keluar Sesi"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE ROLE QUICK BAR FOR PORTAL WARGA */}
      {userRole === 'warga' && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-3.5 py-2 flex items-center justify-center">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 w-full max-w-md">
            {[
              { role: 'admin' as const, label: 'Admin' },
              { role: 'facilitator' as const, label: 'Fasilitator' },
              { role: 'warga' as const, label: 'Portal Warga' }
            ].map(item => (
              <button
                key={item.role}
                type="button"
                onClick={() => {
                  setUserRole(item.role);
                  if (item.role !== 'warga') navigateToTab('all-records');
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  userRole === item.role ? 'bg-[#0f2440] text-white' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN CONTAINER */}
      {userRole === 'warga' ? (
        <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full overflow-y-auto font-sans flex flex-col gap-6">
          <div className="bg-slate-900 text-white p-6 md:p-8 rounded-2xl shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-slate-800">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-teal-300 tracking-wide">
                Portal Pengaduan Mandiri &amp; Lacak Status
              </p>
              <h2 className="text-xl md:text-2xl font-bold mt-2 tracking-tight text-white">
                Layanan Terpadu Warga &amp; Dinas Sosial Tanjungbalai
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Daftarkan pengaduan rujukan jaminan sosial rumah tangga Anda secara mandiri, lalu pantau perkembangan kunjungan verifikasi lapangan oleh petugas fasilitator secara terbuka.
              </p>
            </div>
            <div className="bg-slate-800/80 px-5 py-4 rounded-xl border border-slate-700 shrink-0 self-stretch md:self-auto flex flex-col justify-center">
              <div className="text-2xl font-bold tabular-nums text-white">
                {records.filter(r => r.statusKunjungan === 'Sudah Dikunjungi').length.toLocaleString('id-ID')}
                <span className="text-slate-400 text-base font-medium"> / {records.length.toLocaleString('id-ID')}</span>
              </div>
              <div className="text-xs text-slate-300 mt-1">Kunjungan terverifikasi</div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6 select-text">
            
            {/* PORTAL WARGA LEFT: FORM INPUT */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 flex flex-col gap-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-700" />
                    Formulir Aduan Mandiri Warga
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Pengajuan mandiri untuk diusulkan ke dalam DTKS bagi rumah tangga yang membutuhkan bantuan sosial.
                  </p>
                </div>

                {wargaFormSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs p-4 rounded-xl animate-fadeIn flex flex-col gap-1.5">
                    <p className="font-semibold flex items-center gap-1.5 text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Pendaftaran berhasil dikirim
                    </p>
                    <p className="leading-relaxed text-emerald-800">
                      {wargaFormSuccess}
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-1">
                      Petugas fasilitator akan menindaklanjuti dengan kunjungan ke alamat Anda.
                    </p>
                  </div>
                )}

                <form onSubmit={handleWargaSubmitReport} className="flex flex-col gap-5 text-xs">
                  {/* SECTION A - IDENTITAS */}
                  <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-150 flex flex-col gap-4">
                    <h4 className="text-[11px] font-black text-amber-700 uppercase tracking-widest pb-1 border-b border-rose-200/50">
                      A. Profil Identitas Kepala Keluarga &amp; Klien
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">1. Nama Klien Utama *</label>
                        <input
                          type="text"
                          required
                          placeholder="Nama lengkap pemohon/klien..."
                          value={wargaAddNama}
                          onChange={(e) => setWargaAddNama(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 font-sans"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">2. No. Telpon / HP Aktif *</label>
                        <input
                          type="tel"
                          required
                          placeholder="Contoh: 08123456789 (Tanpa spasi)"
                          value={wargaAddPhone}
                          onChange={(e) => setWargaAddPhone(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 font-sans"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">3. Kecamatan Klien *</label>
                        <select
                          value={wargaAddKecamatan}
                          onChange={(e) => {
                            setWargaAddKecamatan(e.target.value);
                            setWargaAddKelurahan(TANJUNGBALAI_LOCATIONS[e.target.value as keyof typeof TANJUNGBALAI_LOCATIONS][0]);
                          }}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-850 focus:outline-none focus:border-amber-600 font-sans font-bold cursor-pointer"
                        >
                          {Object.keys(TANJUNGBALAI_LOCATIONS).map(kel => (
                            <option key={kel} value={kel}>{kel}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">4. Kelurahan Klien *</label>
                        <select
                          value={wargaAddKelurahan}
                          onChange={(e) => setWargaAddKelurahan(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-850 focus:outline-none focus:border-amber-600 font-sans font-bold cursor-pointer"
                        >
                          {TANJUNGBALAI_LOCATIONS[wargaAddKecamatan as keyof typeof TANJUNGBALAI_LOCATIONS]?.map(kel => (
                            <option key={kel} value={kel}>{kel}</option>
                          )) || <option value="">Pilih Kelurahan</option>}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="relative">
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">5. NIK Klien (16 Digit) *</label>
                        <input
                          type="text"
                          maxLength={16}
                          placeholder="Masukkan 16 digit NIK..."
                          value={wargaAddNik}
                          onChange={(e) => setWargaAddNik(e.target.value.replace(/\D/g, ''))}
                          onFocus={() => setIsWargaNikFocused(true)}
                          onBlur={() => setIsWargaNikFocused(false)}
                          className={`w-full bg-white text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none font-mono tracking-widest border transition-all duration-200 ${
                            wargaAddNik.trim().length > 0 && wargaAddNik.trim().length < 16
                              ? 'border-amber-400 focus:ring-1 focus:ring-amber-400 bg-amber-50/10'
                              : wargaAddNik.trim().length === 16 && records.some(r => r.nik === wargaAddNik.trim())
                              ? 'border-rose-500 focus:ring-1 focus:ring-rose-500 bg-rose-50/25'
                              : wargaAddNik.trim().length === 16
                              ? 'border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-emerald-50/10'
                              : 'border-slate-200 focus:border-amber-600'
                          }`}
                          required
                        />
                        <NikValidationOverlay
                          nik={wargaAddNik}
                          type="client"
                          records={records}
                          isVisible={isWargaNikFocused || wargaAddNik.trim().length > 0}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">6. Pekerjaan Pokok KRT</label>
                        <input
                          type="text"
                          placeholder="Contoh: Nelayan, Serabutan, IRT..."
                          value={wargaAddPekerjaan}
                          onChange={(e) => setWargaAddPekerjaan(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 font-sans"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-505 block mb-1 uppercase tracking-wider">7. Nama Kuasa (Jika Numpang/Kuasa)</label>
                        <input
                          type="text"
                          value={wargaAddNamaKuasa}
                          onChange={(e) => setWargaAddNamaKuasa(e.target.value)}
                          className="w-full bg-white border border-slate-202 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 font-sans"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">8. Alamat Klien Lengkap</label>
                        <textarea
                          rows={2}
                          placeholder="Sertakan nama jalan, gang, nomor rumah, dan nomor lingkungan..."
                          value={wargaAddAlamat}
                          onChange={(e) => setWargaAddAlamat(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 resize-none font-sans leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-505 block mb-1 uppercase tracking-wider">9. Dokumen Yang Dibawa Klien</label>
                        <input
                          type="text"
                          placeholder="Contoh: KK, KTP, Surat SKTM..."
                          value={wargaAddDokumen}
                          onChange={(e) => setWargaAddDokumen(e.target.value)}
                          className="w-full bg-white border border-slate-202 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 font-sans"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SECTION B - SOSIAL EKONOMI */}
                  <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-150 flex flex-col gap-4">
                    <h4 className="text-[11px] font-black text-amber-700 uppercase tracking-widest pb-1 border-b border-rose-200/50">
                      B. Indikator Sosial Ekonomi &amp; Kelayakan Hunian
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-505 block mb-1 uppercase tracking-wider">10. Status Kesejahteraan Klien</label>
                        <select
                          value={wargaAddStatus}
                          onChange={(e) => setWargaAddStatus(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-800"
                        >
                          <option value="Sangat Miskin">Sangat Miskin</option>
                          <option value="Miskin">Miskin</option>
                          <option value="Rentan">Rentan</option>
                          <option value="Hampir Sejahtera">Hampir Sejahtera</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">12. Status Kepemilikan Rumah</label>
                        <select
                          value={wargaAddStatusRumah}
                          onChange={(e) => setWargaAddStatusRumah(e.target.value)}
                          className="w-full bg-white border border-slate-205 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-805 font-medium"
                        >
                          <option value="Milik Sendiri">Milik Sendiri</option>
                          <option value="Sewa">Sewa / Kontrak</option>
                          <option value="Menumpang">Menumpang (Keluarga)</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">13. Jenis Penerangan Utama</label>
                        <select
                          value={wargaAddJenisPenerangan}
                          onChange={(e) => setWargaAddJenisPenerangan(e.target.value)}
                          className="w-full bg-white border border-slate-205 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-805 font-medium"
                        >
                          <option value="PLN Bersubsidi 450W">PLN Bersubsidi (450W / 900W)</option>
                          <option value="PLN Non-Subsidi">PLN Non-Subsidi (&gt;= 1300W)</option>
                          <option value="Listrik Numpang Tetangga">Listrik Numpang Tetangga</option>
                          <option value="Tanpa Listrik">Tanpa Listrik</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">14. Kondisi Fasilitas MCK</label>
                        <select
                          value={wargaAddMck}
                          onChange={(e) => setWargaAddMck(e.target.value)}
                          className="w-full bg-white border border-slate-205 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-805 font-medium"
                        >
                          <option value="Sendiri Layak">Sendiri Layak</option>
                          <option value="Sendiri Kurang Layak">Sendiri Kurang Layak</option>
                          <option value="MCK Umum / Bersama">MCK Umum / Bersama</option>
                          <option value="Tidak Layak / Tidak Ada Toilet">Tidak Layak / Tidak Ada Toilet</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">15. Est. Pendapatan KRT Perbulan</label>
                        <input
                          type="text"
                          placeholder="Contoh: Rp 600.000"
                          value={wargaAddPendapatanPerbulan}
                          onChange={(e) => setWargaAddPendapatanPerbulan(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-800"
                        />
                      </div>

                      {/* MULTI-SELECT CHECKBOXES FOR BANTUAN YANG SUDAH DIPEROLEH */}
                      <div className="col-span-1 sm:col-span-2 md:col-span-3">
                        <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">11. Program Bantuan Sosial yang Pernah Diterima (Pilih Semua yang Sesuai)</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                          {KRITERIA_BANTUAN_SOSIAL.map((bantuan) => {
                            const isChecked = wargaAddBantuanDiterimaList.includes(bantuan);
                            return (
                              <label key={bantuan} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-950 transition-colors py-1">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setWargaAddBantuanDiterimaList([...wargaAddBantuanDiterimaList, bantuan]);
                                    } else {
                                      setWargaAddBantuanDiterimaList(wargaAddBantuanDiterimaList.filter(b => b !== bantuan));
                                    }
                                  }}
                                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                                />
                                <span>{bantuan}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* MULTI-SELECT CHECKBOXES FOR INDIKATOR SOSIAL EKONOMI */}
                      <div className="col-span-1 sm:col-span-2 md:col-span-3">
                        <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">16. Indikator Kerentanan Sosial Ekonomi (Pilih Semua yang Sesuai)</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-52 overflow-y-auto">
                          {KRITERIA_SOSIAL_EKONOMI.map((kriteria) => {
                            const isChecked = wargaAddIndikatorSosialEkonomi.includes(kriteria);
                            return (
                              <label key={kriteria} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-950 transition-colors py-1">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setWargaAddIndikatorSosialEkonomi([...wargaAddIndikatorSosialEkonomi, kriteria]);
                                    } else {
                                      setWargaAddIndikatorSosialEkonomi(wargaAddIndikatorSosialEkonomi.filter(k => k !== kriteria));
                                    }
                                  }}
                                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                                />
                                <span>{kriteria}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* MULTI-SELECT CHECKBOXES FOR KELAYAKAN HUNI */}
                      <div className="col-span-1 sm:col-span-2 md:col-span-3">
                        <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">17. Kondisi Fisik Hunian / Kelayakan Rumah (Pilih Semua yang Sesuai)</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-52 overflow-y-auto">
                          {KRITERIA_KELAYAKAN_HUNI.map((kriteria) => {
                            const isChecked = wargaAddKelayakanHuni.includes(kriteria);
                            return (
                              <label key={kriteria} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-950 transition-colors py-1">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setWargaAddKelayakanHuni([...wargaAddKelayakanHuni, kriteria]);
                                    } else {
                                      setWargaAddKelayakanHuni(wargaAddKelayakanHuni.filter(k => k !== kriteria));
                                    }
                                  }}
                                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                                />
                                <span>{kriteria}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* SECTION C - ADUAN */}
                  <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-150 flex flex-col gap-4">
                    <h4 className="text-[11px] font-black text-amber-700 uppercase tracking-widest pb-1 border-b border-rose-200/50">
                      C. Substansi Penyaluran Pengaduan
                    </h4>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 block mb-1 uppercase tracking-wider">18. Rincian Pengaduan / Keluhan Klien *</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Jelaskan kondisi ekonomi rumahtangga dan bantuan apa saja yang ingin diajukan (misal: PKH, Bedah Rumah, dll)..."
                          value={wargaAddPengaduan}
                          onChange={(e) => setWargaAddPengaduan(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 focus:outline-none focus:border-amber-600 resize-none leading-relaxed font-sans"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">19. Jenis Layanan Yang Diinginkan / Diusulkan</label>
                        <input
                          type="text"
                          placeholder="Contoh: Reaktivasi KIS PBI, Bedah Rumah RTLH, Beasiswa PIP..."
                          value={wargaAddJenisLayanan}
                          onChange={(e) => setWargaAddJenisLayanan(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs px-3 py-2.5 rounded-xl outline-none focus:border-amber-600 text-slate-805 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-teal-700 hover:bg-teal-800 text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition-colors text-xs flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Kirim Laporan Aduan Mandiri
                  </button>
                </form>
              </div>
            </div>

            {/* PORTAL WARGA RIGHT: TRACK STATUS */}
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 flex flex-col gap-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Search className="w-4 h-4 text-teal-700" />
                    Pelacakan Status Layanan
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Masukkan nama, NIK, atau nomor handphone pendaftar untuk memantau status kunjungan verifikasi fasilitator.
                  </p>
                </div>

                <div className="relative">
                  <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Masukkan nama atau nomor HP/WA untuk mencari..."
                    value={wargaSearchQuery}
                    onChange={(e) => setWargaSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-xs py-3 pl-10 pr-4 rounded-xl placeholder-slate-450 focus:outline-none focus:border-indigo-600 font-bold text-slate-800 font-sans"
                  />
                  {wargaSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setWargaSearchQuery('')}
                      className="absolute right-3.5 top-2.5 text-[10px] bg-slate-250 hover:bg-slate-350 text-slate-600 px-2 py-1 rounded-md font-mono"
                    >
                      Batal
                    </button>
                  )}
                </div>

                {/* TRACKER LOGIC SEARCH RESULTS AND TIMELINE */}
                {(() => {
                  const cleanedQuery = wargaSearchQuery.trim().toLowerCase();
                  if (!cleanedQuery) {
                    return (
                      <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl text-center text-slate-450 flex flex-col items-center justify-center gap-2.5 font-sans">
                        <Building2 className="w-10 h-10 text-slate-300" />
                        <h4 className="text-xs font-bold text-slate-705">Menunggu Input Kata Kunci</h4>
                        <p className="text-[11px] text-slate-400 max-w-sm leading-relaxed">
                          Gunakan kolom pencarian di atas untuk memasukkan identitas pendaftar rujukan.
                        </p>
                        <div className="bg-white p-3 rounded-xl border border-slate-150 text-[10px] mt-1.5 self-stretch">
                          <p className="text-slate-500 font-bold text-center">Contoh Data Berjalan (Klik untuk Melacak Langsung):</p>
                          <div className="flex gap-2 justify-center mt-2.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setWargaSearchQuery('Sahrial')}
                              className="bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                            >
                              Sahrial (Menunggu Kunjungan)
                            </button>
                            <button
                              type="button"
                              onClick={() => setWargaSearchQuery('Siti Nur')}
                              className="bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                            >
                              Siti Nur (Terverifikasi)
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  // Find matching records
                  const matches = records.filter(rec => 
                    rec.namaKlien.toLowerCase().includes(cleanedQuery) ||
                    (rec.noTelpon && rec.noTelpon.includes(cleanedQuery)) ||
                    (rec.alamatKlien && rec.alamatKlien.toLowerCase().includes(cleanedQuery)) ||
                    (rec.dokumen && rec.dokumen.toLowerCase().includes(cleanedQuery)) ||
                    rec.id.toLowerCase().includes(cleanedQuery)
                  );

                  if (matches.length === 0) {
                    return (
                      <div className="bg-rose-50 border border-rose-200 p-6 rounded-xl text-center text-rose-800 flex flex-col items-center justify-center gap-2 animate-fadeIn">
                        <AlertCircle className="w-6 h-6 text-rose-600" />
                        <h4 className="text-sm font-semibold text-rose-900">Data tidak ditemukan</h4>
                        <p className="text-xs text-rose-700 max-w-sm leading-relaxed">
                          Pastikan ejaan nama atau nomor HP/WA sudah sesuai. Jika baru saja mendaftar, silakan hubungi petugas Dinas Sosial.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-6 animate-fadeIn font-sans">
                      
                      {/* List of matched items if more than one */}
                      {matches.length > 1 && (
                        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-150 flex flex-col gap-1.5">
                          <span className="text-[9px] font-black text-slate-450 uppercase tracking-widest pl-1">Ditemukan {matches.length} Klien Terkait:</span>
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {matches.map(m => (
                              <button
                                type="button"
                                key={m.id}
                                onClick={() => setWargaSearchQuery(m.namaKlien)}
                                className="bg-white border border-slate-200 hover:border-indigo-600 p-2.5 rounded-xl text-left shadow-2xs cursor-pointer min-w-44 select-none shrink-0 transition-all"
                              >
                                <p className="text-xs font-black text-slate-800 truncate leading-none">{m.namaKlien}</p>
                                <p className="text-[9px] text-slate-500 mt-1">Kel. {m.kelurahan}</p>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Display the detailed tracker timeline for the first match */}
                      {(() => {
                        const rec = matches[0];
                        const isVisited = rec.statusKunjungan === 'Sudah Dikunjungi';
                        
                        return (
                          <div className="bg-slate-50 rounded-2xl border border-slate-180 p-4 md:p-5 flex flex-col gap-5">
                            
                            {/* Summary Dossier */}
                            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between flex-wrap gap-3 shadow-xs">
                              <div>
                                <p className="text-[10px] text-indigo-600 font-extrabold uppercase leading-none tracking-wider">IDENTITAS KLIEN KEPEMILIHAN</p>
                                <h4 className="text-sm font-black text-slate-900 mt-1.5">{rec.namaKlien}</h4>
                                <p className="text-[11px] text-slate-550 mt-1">Alamat: {rec.alamatKlien}</p>
                              </div>
                              <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
                                rec.statusKunjungan === 'Sudah Dikunjungi'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : rec.statusKunjungan === 'Perlu Verifikasi Ulang'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}>
                                {rec.statusKunjungan === 'Sudah Dikunjungi' ? 'Selesai Diverifikasi' : rec.statusKunjungan === 'Perlu Verifikasi Ulang' ? 'Perlu Verifikasi Ulang' : 'Menunggu Kunjungan'}
                              </span>
                            </div>

                            {/* TIMELINE TRACKING */}
                            <div className="relative pl-7 border-l border-slate-200 flex flex-col gap-7 py-2">
                              
                              {/* STEP 1: REGISTERED */}
                              <div className="relative">
                                <div className="absolute -left-[34px] top-0.5 w-3.5 h-3.5 rounded-full bg-slate-900 border-2 border-white" />
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="text-xs font-bold text-slate-900">1. Perekaman Database SLRT</h5>
                                    <span className="text-[11px] font-medium text-emerald-700">· Tercatat</span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                    Data pengaduan rujukan rumah tangga tersimpan dalam sistem SLRT KITO Kota Tanjungbalai.
                                  </p>
                                  <div className="mt-2 text-xs text-slate-600 tabular-nums">
                                    Tanggal masuk: <strong className="text-slate-800">{rec.hariTanggal}</strong> · Diinput oleh: <strong className="text-slate-800">{rec.diinputOleh || 'Admin'}</strong>
                                  </div>
                                </div>
                              </div>

                              {/* STEP 2: ASSIGNED FASILITATOR */}
                              <div className="relative">
                                <div className="absolute -left-[34px] top-0.5 w-3.5 h-3.5 rounded-full bg-teal-700 border-2 border-white" />
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="text-xs font-bold text-slate-900">2. Penunjukan Petugas Lapangan</h5>
                                    <span className="text-[11px] font-medium text-teal-700">· Ditugaskan</span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                    Dinas Sosial menugaskan fasilitator wilayah untuk melakukan survei verifikasi instrumen 18 kriteria kelayakan.
                                  </p>
                                  <div className="mt-2 inline-flex items-center gap-2 text-xs text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
                                    <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                                    <span className="text-slate-500">Petugas:</span>
                                    <strong className="text-slate-900">{rec.namaFasilitator}</strong>
                                  </div>
                                </div>
                              </div>

                              {/* STEP 3: INSPECTION AND VERIFICATION */}
                              <div className="relative">
                                <div className={`absolute -left-[34px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                                  isVisited ? 'bg-emerald-600' : rec.statusKunjungan === 'Perlu Verifikasi Ulang' ? 'bg-amber-600' : 'bg-slate-400'
                                }`} />
                                
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="text-xs font-bold text-slate-900">3. Kunjungan Lapangan &amp; Verifikasi</h5>
                                    <span className={`text-[11px] font-medium ${
                                      isVisited ? 'text-emerald-700' : rec.statusKunjungan === 'Perlu Verifikasi Ulang' ? 'text-amber-700' : 'text-slate-500'
                                    }`}>
                                      · {isVisited ? 'Sudah Dikunjungi' : rec.statusKunjungan === 'Perlu Verifikasi Ulang' ? 'Perlu Verifikasi Ulang' : 'Dalam Antrean'}
                                    </span>
                                  </div>

                                  {!isVisited && rec.statusKunjungan === 'Perlu Verifikasi Ulang' ? (
                                    <div className="mt-2.5 bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
                                      <p className="text-xs text-amber-900 leading-relaxed font-medium">
                                        Berkas atau dokumentasi kunjungan sebelumnya perlu dilengkapi ulang berdasarkan tinjauan Admin Dinas Sosial.
                                      </p>
                                      {(() => {
                                        const latestReverify = [...(rec.statusHistory || [])]
                                          .reverse()
                                          .find(h => h.status === 'Perlu Verifikasi Ulang');
                                        if (latestReverify) {
                                          return (
                                            <p className="text-xs text-rose-700 mt-1.5 leading-relaxed font-medium">
                                              Catatan perbaikan: &ldquo;{latestReverify.note}&rdquo;
                                            </p>
                                          );
                                        }
                                        return null;
                                      })()}
                                      <p className="text-xs text-amber-800 mt-1.5 leading-relaxed">
                                        Fasilitator <strong>{rec.namaFasilitator}</strong> akan menghubungi Anda kembali untuk pembaruan data lapangan.
                                      </p>
                                    </div>
                                  ) : !isVisited ? (
                                    <div className="mt-2.5 bg-white border border-slate-200 p-3.5 rounded-xl">
                                      <p className="text-xs text-slate-700 leading-relaxed">
                                        Fasilitator <strong>{rec.namaFasilitator}</strong> akan berkunjung ke alamat rumah Anda untuk verifikasi kelayakan.
                                      </p>
                                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                                        Mohon siapkan fotokopi <strong>Kartu Keluarga (KK)</strong>, <strong>KTP</strong>, atau rekening listrik untuk mempercepat proses.
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="mt-3 bg-white p-4 rounded-xl border border-emerald-200 flex flex-col gap-3">
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-b border-slate-100 pb-3">
                                        <div>
                                          <p className="text-[11px] text-slate-500">Tanggal verifikasi selesai</p>
                                          <p className="text-xs font-semibold text-slate-900 mt-0.5 tabular-nums">{rec.tanggalPemeriksaan}</p>
                                        </div>
                                        <div>
                                          <p className="text-[11px] text-slate-500">Rekomendasi kesejahteraan</p>
                                          <p className="text-xs font-semibold text-emerald-700 mt-0.5">{rec.status}</p>
                                        </div>
                                      </div>

                                      {rec.catatanPemeriksa && (
                                        <div>
                                          <p className="text-[11px] text-slate-500">Catatan fasilitator</p>
                                          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                                            &ldquo;{rec.catatanPemeriksa}&rdquo;
                                          </p>
                                        </div>
                                      )}

                                      {rec.dokumentasiBukti && (
                                        <div>
                                          <p className="text-[11px] text-slate-500 mb-1.5">Dokumentasi kunjungan lapangan</p>
                                          <div className="relative max-w-sm rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                            <img
                                              src={rec.dokumentasiBukti}
                                              referrerPolicy="no-referrer"
                                              alt="Dokumentasi Kunjungan"
                                              className="w-full h-36 object-cover"
                                            />
                                            <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded font-medium">
                                              Terverifikasi di lokasi
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      
                                      <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100 text-xs text-emerald-900 leading-relaxed">
                                        <strong>Usulan rujukan layanan:</strong> {rec.jenisLayanan}
                                      </div>
                                    </div>
                                  )}
                                  
                                </div>
                              </div>

                            </div>
                          </div>
                        );
                      })()}

                    </div>
                  );
                })()}

              </div>
            </div>

          </div>
        </main>
      ) : (userRole === 'admin' && session?.role !== 'admin') || (userRole === 'facilitator' && session?.role !== 'facilitator') ? (
        <main className="flex-1 px-4 py-10 md:py-16 max-w-md mx-auto w-full flex flex-col justify-center animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 p-7 md:p-8 shadow-sm flex flex-col gap-6">
            <div className="text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-1.5 mb-4">
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/9/90/LOGO_KOTA_TANJUNG_BALAI.png"
                  alt="Logo Kota Tanjungbalai"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="text-xs font-medium text-teal-700 tracking-wide">
                Sistem Informasi SLRT · Kota Tanjungbalai
              </p>
              <h3 className="text-xl font-bold text-slate-900 mt-1 tracking-tight">
                {userRole === 'admin' ? 'Masuk Administrator' : isRegisterMode ? 'Registrasi Fasilitator' : 'Masuk Fasilitator Lapangan'}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-xs">
                {userRole === 'admin'
                  ? 'Akses khusus Administrator Dinas Sosial Kota Tanjungbalai.'
                  : isRegisterMode
                    ? 'Daftarkan akun fasilitator lapangan untuk verifikasi data rujukan.'
                    : 'Gunakan email dan kata sandi yang telah disetujui Administrator.'}
              </p>
            </div>

            {regSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs p-3.5 rounded-xl leading-relaxed">
                <p className="font-semibold flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Registrasi berhasil dikirim
                </p>
                <p>{regSuccess}</p>
                <p className="text-[11px] text-emerald-700 mt-1.5">
                  Status akun: Menunggu persetujuan Admin.
                </p>
              </div>
            )}

            {authError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3.5 rounded-xl font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{authError}</span>
              </div>
            )}

            {userRole === 'admin' && (
              <form onSubmit={handleAdminLogin} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    placeholder="Masukkan username admin"
                    value={authUsername}
                    onChange={(e) => setAuthUsername(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-sm px-3.5 py-2.5 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">Kata Sandi</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Masukkan kata sandi"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-sm px-3.5 py-2.5 rounded-lg pr-11 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors mt-1 cursor-pointer text-sm flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Masuk sebagai Admin</span>
                </button>
              </form>
            )}

            {userRole === 'facilitator' && !isRegisterMode && (
              <form onSubmit={handleFacilitatorLogin} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">Alamat Email</label>
                  <input
                    type="email"
                    required
                    placeholder="nama@slrt.id"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-sm px-3.5 py-2.5 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">Kata Sandi</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Masukkan kata sandi"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-sm px-3.5 py-2.5 rounded-lg pr-11 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-teal-700 hover:bg-teal-800 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors mt-1 cursor-pointer text-sm flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Masuk sebagai Fasilitator</span>
                </button>

                <div className="text-center pt-3 border-t border-slate-100 text-xs">
                  <p className="text-slate-500">
                    Belum memiliki akun?{' '}
                    <button
                      type="button"
                      onClick={() => { setIsRegisterMode(true); setAuthError(null); setRegSuccess(null); }}
                      className="text-teal-700 font-semibold hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      Daftar fasilitator baru
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </p>
                </div>
              </form>
            )}

            {userRole === 'facilitator' && isRegisterMode && (
              <form onSubmit={handleFacilitatorRegister} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama lengkap"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                    />
                  </div>

                  <div className="relative">
                    <label className="text-xs font-medium text-slate-700 block mb-1">NIK / ID Pegawai</label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      placeholder="16 digit NIK"
                      value={regNik}
                      onChange={(e) => setRegNik(e.target.value.replace(/\D/g, ''))}
                      onFocus={() => setIsRegNikFocused(true)}
                      onBlur={() => setIsRegNikFocused(false)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 tabular-nums"
                    />
                    <NikValidationOverlay
                      nik={regNik}
                      type="facilitator"
                      facilitators={facilitators}
                      isVisible={isRegNikFocused || regNik.trim().length > 0}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">No. HP / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      placeholder="0812xxxxxxxx"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">Alamat Email</label>
                    <input
                      type="email"
                      required
                      placeholder="nama@email.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <label className="text-[11px] font-medium text-slate-600 block mb-1">Kecamatan Tugas</label>
                    <select
                      value={regKec}
                      onChange={(e) => setRegKec(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-2.5 py-2 rounded-lg text-slate-800"
                    >
                      {Object.keys(TANJUNGBALAI_LOCATIONS).map(kec => (
                        <option key={kec} value={kec}>{kec}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-slate-600 block mb-1">Kelurahan Tugas</label>
                    <select
                      value={regKel}
                      onChange={(e) => setRegKel(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-2.5 py-2 rounded-lg text-slate-800"
                    >
                      {TANJUNGBALAI_LOCATIONS[regKec]?.map(kel => (
                        <option key={kel} value={kel}>{kel}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">Kata Sandi Baru</label>
                    <input
                      type="password"
                      required
                      placeholder="Buat kata sandi"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">Konfirmasi Sandi</label>
                    <input
                      type="password"
                      required
                      placeholder="Ulangi kata sandi"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-teal-700 hover:bg-teal-800 text-white font-semibold py-2.5 px-4 rounded-lg cursor-pointer text-sm flex items-center justify-center gap-2 transition-colors mt-1"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Kirim Formulir Registrasi</span>
                </button>

                <div className="text-center pt-2 border-t border-slate-100 text-xs">
                  <p className="text-slate-500">
                    Sudah memiliki akun?{' '}
                    <button
                      type="button"
                      onClick={() => { setIsRegisterMode(false); setAuthError(null); }}
                      className="text-teal-700 font-semibold hover:underline cursor-pointer"
                    >
                      Kembali ke halaman masuk
                    </button>
                  </p>
                </div>
              </form>
            )}

            <div className="text-center text-[11px] text-slate-400 border-t border-slate-100 pt-3">
              Dinas Sosial Kota Tanjungbalai · STEMPEL KITO
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 max-w-[1600px] w-full mx-auto px-3.5 sm:px-5 lg:px-6 py-4 sm:py-6 pb-20 lg:pb-8 flex flex-col lg:flex-row gap-6 items-start">
        
        {/* DESKTOP DEDICATED SIDEBAR NAVIGATION */}
        <aside className="hidden lg:flex lg:w-[252px] shrink-0 flex-col gap-4 sticky top-[88px] self-start">
          <nav aria-label="Menu Utama" className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 flex flex-col gap-1">
            <div className="px-3 pt-1.5 pb-2">
              <p className="text-[11px] font-semibold text-slate-400">Navigasi Utama</p>
            </div>
            
            <button
              type="button"
              onClick={() => navigateToTab('all-records')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                activeTab === 'all-records'
                  ? 'bg-[#0f2440] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Database className={`w-4 h-4 shrink-0 ${activeTab === 'all-records' ? 'text-teal-300' : 'text-slate-400'}`} />
                <span className="truncate">Database Kunjungan</span>
              </span>
              <span className={`text-[11px] tabular-nums shrink-0 ${activeTab === 'all-records' ? 'text-teal-200' : 'text-slate-400'}`}>
                {records.length.toLocaleString('id-ID')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('dashboard-summary')}
              id="dashboard-tab-trigger"
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                activeTab === 'dashboard-summary'
                  ? 'bg-[#0f2440] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BarChart3 className={`w-4 h-4 shrink-0 ${activeTab === 'dashboard-summary' ? 'text-teal-300' : 'text-slate-400'}`} />
              <span className="truncate">Ringkasan Statistik</span>
            </button>

            <button
              type="button"
              onClick={() => { resetForm(); navigateToTab('add-record'); }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                activeTab === 'add-record' && !editingId
                  ? 'bg-[#0f2440] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Plus className={`w-4 h-4 shrink-0 ${activeTab === 'add-record' && !editingId ? 'text-teal-300' : 'text-slate-400'}`} />
                <span className="truncate">Input Kunjungan Baru</span>
              </span>
              {editingId && (
                <span className="text-[11px] font-semibold text-amber-500 shrink-0">Edit</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('smart-parser')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                activeTab === 'smart-parser'
                  ? 'bg-[#0f2440] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Wand2 className={`w-4 h-4 shrink-0 ${activeTab === 'smart-parser' ? 'text-teal-300' : 'text-slate-400'}`} />
              <span className="truncate">Parser WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('help')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                activeTab === 'help'
                  ? 'bg-[#0f2440] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BookOpen className={`w-4 h-4 shrink-0 ${activeTab === 'help' ? 'text-teal-300' : 'text-slate-400'}`} />
              <span className="truncate">Panduan &amp; Skrip Sheets</span>
            </button>

            {userRole === 'admin' && (
              <button
                type="button"
                onClick={() => navigateToTab('facilitators')}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                  activeTab === 'facilitators'
                    ? 'bg-[#0f2440] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Users className={`w-4 h-4 shrink-0 ${activeTab === 'facilitators' ? 'text-teal-300' : 'text-slate-400'}`} />
                  <span className="truncate">Verifikasi Petugas</span>
                </span>
                {facilitators.filter(f => f.status === 'PENDING_APPROVAL').length > 0 ? (
                  <span className="text-[11px] font-bold text-amber-600 tabular-nums shrink-0">
                    {facilitators.filter(f => f.status === 'PENDING_APPROVAL').length}
                  </span>
                ) : (
                  <span className={`text-[11px] tabular-nums shrink-0 ${activeTab === 'facilitators' ? 'text-teal-200' : 'text-slate-400'}`}>
                    {facilitators.length}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Compact Cloud Sync Status Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">Status Cloud</span>
              <span className={`font-semibold text-[11px] ${unsyncedCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {unsyncedCount > 0 ? `${unsyncedCount} luring` : 'Tersinkron'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {lastCloudSync ? `Terakhir diperbarui pukul ${lastCloudSync}` : 'Terhubung ke Google Sheets SLRT'}
            </p>
            <button
              type="button"
              onClick={toggleAutoSync}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Auto-Sync 5 mnt</span>
              <span className={autoSyncEnabled ? 'text-teal-700' : 'text-slate-400'}>
                {autoSyncEnabled ? 'Aktif' : 'Mati'}
              </span>
            </button>
            {unsyncedCount > 0 && (
              <button
                type="button"
                onClick={handleSyncAllOfflineChanges}
                disabled={cloudLoading}
                className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Kirim {unsyncedCount} Data Luring</span>
              </button>
            )}
          </div>
        </aside>

        {/* Hidden file inputs for import */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImportJSON}
          accept=".json"
          className="hidden"
        />
        <input
          type="file"
          ref={csvFileInputRef}
          onChange={handleImportCSV}
          accept=".csv"
          className="hidden"
        />

        {/* MAIN DEDICATED WORKSPACE VIEWPORT */}
        <section className="flex-1 min-w-0 w-full flex flex-col gap-5">
          
          {/* 1. DATABASE KUNJUNGAN — DEDICATED LIST VIEW OR FULL-PAGE DETAIL VIEW */}
          {activeTab === 'all-records' && (
            isDetailViewOpen && selectedRecord ? (
              <div key={`detail-${selectedRecord.id}`}>
                <BentoRecordDetails
                  rec={selectedRecord}
                  onPrint={handlePrintSlip}
                  onDownloadPDF={handleDownloadPDF}
                  onCopyFormatList={() => handleCopyToClipboard(generateListText(selectedRecord), 'list')}
                  copiedRecordId={copiedRecordId}
                  listText={generateListText(selectedRecord)}
                  userRole={userRole}
                  onVerifyVisit={handleOpenVerifierModal}
                  onSyncSheets={handleSyncToGoogleSheets}
                  isSyncingSheets={syncingRecordId === selectedRecord.id}
                  onMarkReverification={handleMarkReverification}
                  photoFetchStatus={photoFetchStatus}
                  onBack={closeRecordDetail}
                  onEdit={(rec) => handleEditRecordSetup(rec)}
                  onDelete={userRole === 'admin' ? (id) => setShowDeleteConfirm(id) : undefined}
                />
              </div>
            ) : (() => {
              const totalRecordsCount = records.length;
              const verifiedCount = records.filter(r => r.statusKunjungan === 'Sudah Dikunjungi').length;
              const pendingCount = totalRecordsCount - verifiedCount;
              const activeStaffCount = Array.from(new Set(records.map(r => r.namaFasilitator).filter(Boolean))).length;
              const verifiedPct = totalRecordsCount > 0 ? Math.round((verifiedCount / totalRecordsCount) * 100) : 0;
              const pendingPct = totalRecordsCount > 0 ? Math.round((pendingCount / totalRecordsCount) * 100) : 0;

              const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
              const safePage = Math.min(currentPage, totalPages);
              const startIdx = (safePage - 1) * PAGE_SIZE;
              const endIdx = Math.min(filteredRecords.length, startIdx + PAGE_SIZE);
              const paginatedRecords = filteredRecords.slice(startIdx, endIdx);

              const hasActiveFilters = Boolean(
                searchQuery || filterKecamatan || filterKelurahan || filterKunjungan || filterKeberadaan ||
                filterStatus || selectedFacilitatorFilter !== 'all' || selectedPendataFilter !== 'all' ||
                filterStartMonth || filterStartYear || filterEndMonth || filterEndYear ||
                filterVerifStartDate || filterVerifEndDate
              );

              const pageNumbers: (number | string)[] = [];
              if (totalPages <= 7) {
                for (let p = 1; p <= totalPages; p++) pageNumbers.push(p);
              } else {
                pageNumbers.push(1);
                if (safePage > 3) pageNumbers.push('...');
                for (let p = Math.max(2, safePage - 1); p <= Math.min(totalPages - 1, safePage + 1); p++) {
                  pageNumbers.push(p);
                }
                if (safePage < totalPages - 2) pageNumbers.push('...');
                pageNumbers.push(totalPages);
              }

              return (
                <div key="list-view" className="flex flex-col gap-5 animate-fadeIn">
                  {/* Vibrant Gradient Dashboard Banner */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f2440] via-[#124869] to-[#0f766e] text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative z-10">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                        Database Kunjungan
                      </h2>
                      <p className="text-xs sm:text-sm text-teal-50/85 mt-1">
                        Kelola dan pantau data rujukan serta hasil verifikasi lapangan SLRT Kota Tanjungbalai.
                      </p>
                    </div>
                    <div className="relative z-10 flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setShowUtilityPanel(prev => !prev)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          showUtilityPanel
                            ? 'bg-white text-[#0f2440] border-white shadow-xs'
                            : 'bg-white/12 hover:bg-white/22 text-white border-white/25'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Ekspor &amp; Sinkron</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { resetForm(); navigateToTab('add-record'); }}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#0c213d] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs active:scale-[0.98]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Input Kunjungan</span>
                      </button>
                    </div>
                  </div>

                  {/* 4 EXECUTIVE KPI STAT CARDS (2 cols mobile, 4 cols desktop) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-gradient-to-br from-white via-white to-sky-50/90 rounded-2xl border border-sky-200/70 shadow-xs p-4 sm:p-5 flex flex-col gap-3 hover:border-sky-300 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">Total Klien</span>
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f2440] to-sky-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Database className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f2440] tabular-nums">
                          {totalRecordsCount.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">Seluruh berkas terdaftar</p>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-white via-white to-emerald-50/95 rounded-2xl border border-emerald-200/75 shadow-xs p-4 sm:p-5 flex flex-col gap-3 hover:border-emerald-300 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">Terverifikasi</span>
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-700 tabular-nums">
                          {verifiedCount.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-emerald-700/80 mt-1 tabular-nums">{verifiedPct}% sudah dikunjungi</p>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-white via-white to-amber-50/95 rounded-2xl border border-amber-200/80 shadow-xs p-4 sm:p-5 flex flex-col gap-3 hover:border-amber-300 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">Menunggu</span>
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Clock className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-amber-700 tabular-nums">
                          {pendingCount.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-amber-700/80 mt-1 tabular-nums">{pendingPct}% menunggu kunjungan</p>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-white via-white to-teal-50/95 rounded-2xl border border-teal-200/75 shadow-xs p-4 sm:p-5 flex flex-col gap-3 hover:border-teal-300 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">Petugas Aktif</span>
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Users className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-teal-800 tabular-nums">
                          {activeStaffCount.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-teal-700/80 mt-1">Fasilitator di lapangan</p>
                      </div>
                    </div>
                  </div>

                  {/* COLLAPSIBLE EXPORT, BACKUP & SYNC UTILITY PANEL */}
                  {showUtilityPanel && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col gap-4 animate-fadeIn">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#0f2440]">Ekspor, Impor &amp; Sinkronisasi Cloud</h3>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {filteredRecords.length.toLocaleString('id-ID')} data sesuai filter aktif siap diekspor
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowUtilityPanel(false)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          aria-label="Tutup panel ekspor"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-slate-700">Unduh Laporan</p>
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => handleAdvancedExport('xlsx')}
                              className="min-h-[38px] w-full bg-teal-700 hover:bg-teal-800 text-white py-2 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              Ekspor Excel (.xlsx)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdvancedExport('CSV')}
                              className="min-h-[38px] w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 py-2 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5 text-slate-400" />
                              Unduh CSV
                            </button>
                          </div>
                        </div>

                        {userRole === 'admin' && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-slate-700">Backup &amp; Impor Data</p>
                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                onClick={handleExportJSON}
                                className="min-h-[38px] bg-slate-50 hover:bg-slate-100 border border-slate-200 py-2 px-2 text-xs font-semibold rounded-xl cursor-pointer text-slate-700 transition-colors"
                              >
                                JSON
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="min-h-[38px] bg-slate-50 hover:bg-slate-100 border border-slate-200 py-2 px-2 text-xs font-semibold rounded-xl cursor-pointer text-slate-700 transition-colors"
                              >
                                Impor JSON
                              </button>
                              <button
                                type="button"
                                onClick={() => csvFileInputRef.current?.click()}
                                className="min-h-[38px] bg-slate-50 hover:bg-slate-100 border border-slate-200 py-2 px-2 text-xs font-semibold rounded-xl cursor-pointer text-slate-700 transition-colors"
                              >
                                Impor CSV
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={handleDownloadCSVTemplate}
                              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer inline-flex items-center gap-1.5 pt-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Unduh template CSV SLRT
                            </button>
                          </div>
                        )}

                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-slate-700">Kontrol Cloud &amp; Cache</p>
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => refreshFromCloud(true)}
                              disabled={cloudLoading}
                              className="min-h-[38px] w-full bg-[#0f2440] hover:bg-[#17345a] disabled:bg-slate-300 text-white font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${cloudLoading ? 'animate-spin' : ''}`} />
                              {cloudLoading ? 'Menyinkronkan...' : 'Muat Ulang dari Cloud'}
                            </button>
                            <button
                              type="button"
                              onClick={handleForceSynchronizeFromCloud}
                              disabled={cloudLoading}
                              className="min-h-[38px] w-full bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-600 hover:text-rose-700 py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-xs font-medium"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Bersihkan Cache &amp; Tarik Ulang
                            </button>
                            {userRole === 'admin' && (
                              <button
                                type="button"
                                onClick={handleBulkSyncToGoogleSheets}
                                disabled={syncingRecordId !== null}
                                className="min-h-[38px] w-full bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-50 text-slate-700 font-medium py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer"
                              >
                                <Database className="w-3.5 h-3.5 text-slate-400" />
                                {syncingRecordId === 'all' ? 'Mengirim massal...' : 'Ekspor Massal ke Sheets'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {userRole === 'admin' && (
                        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-xs">
                          <button
                            type="button"
                            onClick={handleResetToDemo}
                            className="text-slate-500 hover:text-slate-800 cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Atur ulang data simulasi
                          </button>
                          <button
                            type="button"
                            onClick={handleClearDatabase}
                            className="text-rose-600 hover:text-rose-800 cursor-pointer inline-flex items-center gap-1.5 font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Kosongkan semua data
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SEARCH & FILTER BAR */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col gap-3.5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-5 relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Cari nama klien, alamat, atau kelurahan..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full min-h-[42px] bg-slate-50 focus:bg-white border border-slate-200 text-xs sm:text-sm py-2 pl-10 pr-9 rounded-xl placeholder-slate-400 focus:outline-none focus:border-teal-700 text-slate-800 transition-colors"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Hapus pencarian"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="md:col-span-2">
                        <select
                          value={filterKecamatan}
                          onChange={(e) => { setFilterKecamatan(e.target.value); setFilterKelurahan(''); }}
                          className="w-full min-h-[42px] bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs px-3 py-2 focus:border-teal-700 text-slate-700 font-medium outline-none cursor-pointer"
                        >
                          <option value="">Semua Kecamatan</option>
                          {Object.keys(TANJUNGBALAI_LOCATIONS).map(k => (
                            <option key={k} value={k}>{k}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <select
                          value={filterKelurahan}
                          onChange={(e) => setFilterKelurahan(e.target.value)}
                          className="w-full min-h-[42px] bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs px-3 py-2 focus:border-teal-700 text-slate-700 font-medium outline-none cursor-pointer"
                        >
                          <option value="">Semua Kelurahan</option>
                          {filterKecamatan ? (
                            TANJUNGBALAI_LOCATIONS[filterKecamatan as keyof typeof TANJUNGBALAI_LOCATIONS]?.map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))
                          ) : (
                            Array.from(new Set(Object.values(TANJUNGBALAI_LOCATIONS).flat())).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))
                          )}
                        </select>
                      </div>

                      <div className="md:col-span-3 flex gap-2">
                        <select
                          value={filterKunjungan}
                          onChange={(e) => setFilterKunjungan(e.target.value)}
                          className="flex-1 min-w-0 min-h-[42px] bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs px-3 py-2 focus:border-teal-700 outline-none font-medium text-slate-700 cursor-pointer"
                        >
                          <option value="">Semua Status</option>
                          <option value="Belum Dikunjungi">Belum Dikunjungi</option>
                          <option value="Sudah Dikunjungi">Sudah Dikunjungi</option>
                          <option value="Perlu Verifikasi Ulang">Verifikasi Ulang</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                          className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                            showAdvancedFilters
                              ? 'bg-[#0f2440] text-white border-[#0f2440]'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                          title="Filter lanjutan & periode"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Filter</span>
                        </button>
                      </div>
                    </div>

                    {/* Filter Status Keberadaan Keluarga */}
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-500 mr-1">Keberadaan Keluarga:</span>
                      {[
                        { value: '', label: 'Semua' },
                        ...STATUS_KEBERADAAN_OPTIONS.map(opt => ({ value: opt.value, label: opt.label })),
                        { value: '__EMPTY__', label: 'Belum Diisi' }
                      ].map(item => {
                        const isActive = filterKeberadaan === item.value;
                        const meta = item.value && item.value !== '__EMPTY__' ? getStatusKeberadaanMeta(item.value) : null;
                        return (
                          <button
                            key={item.value || 'all'}
                            type="button"
                            onClick={() => setFilterKeberadaan(item.value)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isActive
                                ? (meta ? `${meta.badgeClass} ring-1 ring-current/20` : 'bg-[#0f2440] text-white border-[#0f2440]')
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            {meta && <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />}
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    {showAdvancedFilters && (
                      <div className="pt-3.5 border-t border-slate-100 flex flex-col gap-4 animate-fadeIn">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Fasilitator Lapangan</label>
                            <select
                              value={selectedFacilitatorFilter}
                              onChange={(e) => setSelectedFacilitatorFilter(e.target.value)}
                              className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 focus:border-teal-700 text-slate-700 outline-none font-medium"
                            >
                              <option value="all">Semua Fasilitator</option>
                              {facilitators.filter(f => f.status === 'APPROVED').map(f => (
                                <option key={f.id} value={f.name}>{f.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Nama Pendata</label>
                            <select
                              value={selectedPendataFilter}
                              onChange={(e) => setSelectedPendataFilter(e.target.value)}
                              className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 focus:border-teal-700 text-slate-700 outline-none font-medium"
                            >
                              <option value="all">Semua Pendata</option>
                              {facilitators.filter(f => f.status === 'APPROVED').map(f => (
                                <option key={f.id} value={f.name}>{f.name}</option>
                              ))}
                              <option value="Admin Dinsos">Admin Dinsos</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Rentang Mulai Verifikasi</label>
                            <input
                              type="date"
                              value={filterVerifStartDate}
                              onChange={(e) => setFilterVerifStartDate(e.target.value)}
                              className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none font-medium"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Sampai Tanggal Verifikasi</label>
                            <input
                              type="date"
                              value={filterVerifEndDate}
                              onChange={(e) => setFilterVerifEndDate(e.target.value)}
                              className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none font-medium"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Mulai Periode (Bulan &amp; Tahun)</label>
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={filterStartMonth}
                                onChange={(e) => setFilterStartMonth(e.target.value)}
                                className="min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none"
                              >
                                <option value="">Bulan</option>
                                {['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'].map((m, idx) => (
                                  <option key={m} value={String(idx + 1)}>{m}</option>
                                ))}
                              </select>
                              <select
                                value={filterStartYear}
                                onChange={(e) => setFilterStartYear(e.target.value)}
                                className="min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none"
                              >
                                <option value="">Tahun</option>
                                {['2024','2025','2026','2027','2028'].map(y => (
                                  <option key={y} value={y}>{y}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Akhir Periode (Bulan &amp; Tahun)</label>
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={filterEndMonth}
                                onChange={(e) => setFilterEndMonth(e.target.value)}
                                className="min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none"
                              >
                                <option value="">Bulan</option>
                                {['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'].map((m, idx) => (
                                  <option key={m} value={String(idx + 1)}>{m}</option>
                                ))}
                              </select>
                              <select
                                value={filterEndYear}
                                onChange={(e) => setFilterEndYear(e.target.value)}
                                className="min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl text-xs px-2.5 py-1.5 text-slate-700 focus:border-teal-700 outline-none"
                              >
                                <option value="">Tahun</option>
                                {['2024','2025','2026','2027','2028'].map(y => (
                                  <option key={y} value={y}>{y}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        {Object.keys(kelurahanStats).length > 0 && (
                          <div className="pt-2 border-t border-slate-100">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-slate-600">Saring Cepat per Kelurahan</span>
                              {filterKelurahan && (
                                <button
                                  type="button"
                                  onClick={() => setFilterKelurahan('')}
                                  className="text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
                                >
                                  Reset kelurahan
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 max-h-[168px] overflow-y-auto pr-1">
                              {(Object.entries(kelurahanStats) as [string, { total: number; visited: number; unvisited: number }][])
                                .map(([kelName, stats]) => {
                                  const isKelActive = filterKelurahan.toLowerCase() === kelName.toLowerCase();
                                  return (
                                    <button
                                      key={kelName}
                                      type="button"
                                      onClick={() => setFilterKelurahan(isKelActive ? '' : kelName)}
                                      className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                                        isKelActive
                                          ? 'bg-teal-50 border-teal-600 text-teal-950'
                                          : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                                      }`}
                                    >
                                      <span className="text-[11px] font-bold truncate block">{kelName}</span>
                                      <span className="text-[10px] text-slate-500 tabular-nums mt-0.5 block">
                                        {stats.visited}/{stats.total} selesai
                                      </span>
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Result count & Reset */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
                      <span>
                        {filteredRecords.length === 0
                          ? 'Tidak ada data yang cocok dengan filter.'
                          : `Menampilkan ${startIdx + 1}–${endIdx} dari ${filteredRecords.length.toLocaleString('id-ID')} data klien`}
                      </span>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset semua filter
                        </button>
                      )}
                    </div>
                  </div>

                  {/* CLIENT QUEUE CARD GRID */}
                  {cloudLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 animate-pulse">
                          <div className="flex justify-between gap-2">
                            <div className="h-4 bg-slate-200 rounded w-2/3" />
                            <div className="h-4 bg-slate-100 rounded w-16" />
                          </div>
                          <div className="h-3 bg-slate-100 rounded w-full" />
                          <div className="h-3 bg-slate-100 rounded w-1/2" />
                        </div>
                      ))}
                    </div>
                  ) : filteredRecords.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                        <Search className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-900">Tidak ada kunjungan ditemukan</p>
                      <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                        Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh data klien.
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="mt-1 px-4 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Reset Filter
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                        {paginatedRecords.map((rec) => {
                          const isVisited = rec.statusKunjungan === 'Sudah Dikunjungi';
                          const isReverify = rec.statusKunjungan === 'Perlu Verifikasi Ulang';
                          const statusColorText = isVisited
                            ? 'text-emerald-700'
                            : isReverify
                              ? 'text-amber-700'
                              : 'text-slate-600';
                          const StatusIcon = isVisited
                            ? CheckCircle2
                            : isReverify
                              ? RefreshCw
                              : Clock;
                          const keberadaanMeta = getStatusKeberadaanMeta(
                            rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan
                          );
                          const photoCount = [
                            rec.fotoKkKtp || rec.foto_ktp_url,
                            rec.fotoDepanRumah || rec.foto_hunian_url,
                            rec.fotoRuangTamu || rec.verificationForm?.fotoRuangTamu,
                            rec.fotoKamarMandi || rec.verificationForm?.fotoKamarMandi,
                            rec.fotoRekeningListrik || rec.verificationForm?.fotoRekeningListrik,
                            rec.dokumentasiBukti
                          ].filter(Boolean).length;

                          return (
                            <div
                              key={rec.id}
                              onClick={() => openRecordDetail(rec.id)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openRecordDetail(rec.id);
                                }
                              }}
                              className="bg-white rounded-2xl border border-slate-200 hover:border-teal-600 hover:shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all group active:scale-[0.99] text-left"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <h3 className="text-sm font-bold text-[#0f2440] group-hover:text-teal-800 transition-colors truncate">
                                    {rec.namaKlien || '-'}
                                  </h3>
                                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                                    {rec.alamatKlien || '-'}
                                  </p>
                                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                                    Kel. {rec.kelurahan || '-'} · Kec. {rec.kecamatan || '-'}
                                  </p>
                                  {keberadaanMeta && (
                                    <span className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${keberadaanMeta.badgeClass}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${keberadaanMeta.dotClass}`} />
                                      {keberadaanMeta.label}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleEditRecordSetup(rec); }}
                                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer transition-colors"
                                    title="Ubah data"
                                    aria-label="Ubah data"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  {userRole === 'admin' && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(rec.id); }}
                                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer transition-colors"
                                      title="Hapus data"
                                      aria-label="Hapus data"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${statusColorText}`}>
                                    <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                                    {isVisited ? 'Terverifikasi' : isReverify ? 'Verifikasi Ulang' : 'Menunggu'}
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="text-slate-600 truncate">
                                    {rec.status || 'Miskin'}
                                  </span>
                                </div>

                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 shrink-0">
                                  {rec.isHighPriority && (
                                    <span className="text-rose-600 mr-1">Prioritas</span>
                                  )}
                                  {photoCount > 0 && (
                                    <span className="text-slate-400 tabular-nums mr-1 inline-flex items-center gap-0.5">
                                      <ImageIcon className="w-3 h-3" />
                                      {photoCount}
                                    </span>
                                  )}
                                  <span>Detail</span>
                                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* PAGINATION BAR */}
                      {totalPages > 1 && (
                        <nav aria-label="Navigasi halaman data" className="bg-white rounded-2xl border border-slate-200 shadow-xs px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                          <span className="text-xs text-slate-500 tabular-nums">
                            Halaman <strong className="text-slate-900">{safePage}</strong> dari <strong className="text-slate-900">{totalPages}</strong>
                          </span>

                          <div className="flex items-center gap-1 flex-wrap justify-center">
                            <button
                              type="button"
                              onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                              disabled={safePage === 1}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Halaman pertama"
                            >
                              <ChevronsLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                              disabled={safePage === 1}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Halaman sebelumnya"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>

                            {pageNumbers.map((num, idx) =>
                              num === '...' ? (
                                <span key={`dots-${idx}`} className="px-2 text-xs text-slate-400">...</span>
                              ) : (
                                <button
                                  key={num}
                                  type="button"
                                  onClick={() => { setCurrentPage(Number(num)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                  className={`min-h-[38px] min-w-[38px] px-2.5 flex items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                                    safePage === num
                                      ? 'bg-[#0f2440] text-white'
                                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {num}
                                </button>
                              )
                            )}

                            <button
                              type="button"
                              onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                              disabled={safePage === totalPages}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Halaman berikutnya"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                              disabled={safePage === totalPages}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Halaman terakhir"
                            >
                              <ChevronsRight className="w-4 h-4" />
                            </button>
                          </div>
                        </nav>
                      )}
                    </>
                  )}

                  {/* COLLAPSIBLE MARKDOWN TABLE GENERATOR */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowMarkdownPreview(prev => !prev)}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 hover:text-teal-700 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                        <span>Ringkasan Tabel Markdown (Hasil Filter)</span>
                        {showMarkdownPreview ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyToClipboard(generateMarkdownTable(filteredRecords), 'tbl')}
                        className="min-h-[36px] bg-[#0f2440] hover:bg-[#17345a] text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {copiedRecordId === 'tbl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5 text-slate-300" />}
                        <span>{copiedRecordId === 'tbl' ? 'Tabel tersalin' : 'Salin Tabel'}</span>
                      </button>
                    </div>
                    {showMarkdownPreview && (
                      <div className="px-5 pb-5">
                        <div className="max-h-56 overflow-y-auto font-mono text-[10px] bg-[#0a1628] p-4 rounded-xl text-slate-200 border border-slate-800 select-all overflow-x-auto whitespace-pre leading-relaxed">
                          {generateMarkdownTable(filteredRecords.slice(0, 50))}
                        </div>
                        {filteredRecords.length > 50 && (
                          <p className="text-[11px] text-slate-500 mt-2">
                            Pratinjau menampilkan 50 dari {filteredRecords.length.toLocaleString('id-ID')} baris agar halaman tetap ringan. Klik &ldquo;Salin Tabel&rdquo; untuk menyalin seluruh hasil filter.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          )}

          {/* 2. FORM ADD OR EDIT DATA TAB */}
          {activeTab === 'add-record' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden font-sans">
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingId ? 'Sunting Data Laporan Klien' : 'Input Data Rujukan Baru'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Formulir 18 indikator layanan · Dinas Sosial Kota Tanjungbalai</p>
                </div>
                
                <button
                  type="button"
                  onClick={() => { resetForm(); handleViewDatabaseKunjungan(); }}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 py-1.5 px-3 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Kembali ke Database
                </button>
              </div>

              <form onSubmit={handleSubmitRecord} className="p-6 flex flex-col gap-6 text-xs">
                
                {/* SECTION A */}
                <div className="bg-slate-100/40 p-4 rounded-xl border border-slate-150">
                  <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1 border-b border-slate-200/50">
                    A. Profil Pendata &amp; Lokasi Dinsos
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">1. Nama Penginput Data Rujukan *</label>
                      <input
                        type="text"
                        placeholder="Nama penginput data rujukan..."
                        value={formFasilitator}
                        onChange={(e) => setFormFasilitator(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">3. Kecamatan Penugasan *</label>
                      <select
                        value={formKecamatan}
                        onChange={(e) => setFormKecamatan(e.target.value)}
                        className="w-full bg-white border border-slate-205 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        {Object.keys(TANJUNGBALAI_LOCATIONS).map((k) => (
                          <option key={k} value={k}>{k}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">2. Kelurahan Penugasan *</label>
                      <select
                        value={formKelurahan}
                        onChange={(e) => setFormKelurahan(e.target.value)}
                        className="w-full bg-white border border-slate-205 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        {TANJUNGBALAI_LOCATIONS[formKecamatan]?.map((k) => (
                          <option key={k} value={k}>{k}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Automatic Location Geotagging telemetry status */}
                  <div className="mt-4 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                        <span className="text-[10px] font-bold text-indigo-900 uppercase tracking-widest font-mono">
                          DETEKSI LOKASI OTOMATIS (GPS ADVANCED)
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-500 leading-normal">
                        Koordinat GPS klien terdeteksi otomatis saat formulir ini dibuka guna memastikan data spasial real-time yang akurat.
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-700 flex gap-2">
                        <span>Lat: <strong>{formLatitude !== null ? formLatitude.toFixed(6) : "Mencari..."}</strong></span>
                        <span className="text-slate-300">|</span>
                        <span>Lng: <strong>{formLongitude !== null ? formLongitude.toFixed(6) : "Mencari..."}</strong></span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const geo = await getGeotagCoordinates();
                          setFormLatitude(geo.latitude);
                          setFormLongitude(geo.longitude);
                        }}
                        className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[9px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        🔄 Segarkan GPS
                      </button>
                    </div>
                  </div>
                </div>

                {/* SECTION B */}
                <div className="bg-slate-100/45 p-4 rounded-xl border border-slate-150">
                  <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1 border-b border-slate-200/50">
                    B. Profil Identitas Kepala Keluarga &amp; Klien
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">4. Hari, Tanggal Kunjungan</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Hari, 01 Juni 2026"
                          value={formHariTanggal}
                          onChange={(e) => setFormHariTanggal(e.target.value)}
                          className="flex-1 bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800 font-medium"
                        />
                        <input
                          type="date"
                          helper-text="Pilih otomatis"
                          onChange={(e) => handleAutoDate(e.target.value)}
                          className="bg-slate-50 border border-slate-200 text-xs px-2 rounded-lg cursor-pointer hover:bg-slate-100 font-semibold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">5. Nama Klien Utama *</label>
                      <input
                        type="text"
                        placeholder="Nama lengkap klien..."
                        value={formNamaKlien}
                        onChange={(e) => setFormNamaKlien(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                        required
                      />
                    </div>

                    <div className="relative">
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">5.1. NIK Klien (16 Digit) *</label>
                      <input
                        type="text"
                        maxLength={16}
                        placeholder="Masukkan 16 digit NIK..."
                        value={formNik}
                        onChange={(e) => setFormNik(e.target.value.replace(/\D/g, ''))}
                        onFocus={() => setIsFormNikFocused(true)}
                        onBlur={() => setIsFormNikFocused(false)}
                        className={`w-full bg-white text-xs px-3 py-2 rounded-lg outline-none font-mono tracking-widest border-2 transition-all duration-200 ${
                          formNik.trim().length > 0 && formNik.trim().length < 16
                            ? 'border-amber-400 focus:border-amber-600 bg-amber-50/10'
                            : formNik.trim().length === 16 && records.some(r => r.nik === formNik.trim() && r.id !== editingId)
                            ? 'border-rose-500 bg-rose-50/25 focus:border-rose-600'
                            : formNik.trim().length === 16
                            ? 'border-emerald-500 bg-emerald-50/10 focus:border-emerald-600'
                            : 'border-slate-200 focus:border-indigo-500 text-slate-800'
                        }`}
                        required
                      />
                      <NikValidationOverlay
                        nik={formNik}
                        type="client"
                        records={records}
                        editingId={editingId}
                        isVisible={isFormNikFocused || formNik.trim().length > 0}
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">6. Pekerjaan Pokok KRT</label>
                      <input
                        type="text"
                        placeholder="Contoh: Nelayan, Buruh Tani, dll..."
                        value={formPekerjaanKrt}
                        onChange={(e) => setFormPekerjaanKrt(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">7. Nama Kuasa (Isi '-' jika langsung)</label>
                      <input
                        type="text"
                        value={formNamaKuasa}
                        onChange={(e) => setFormNamaKuasa(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">9. No Telpon / HP Aktif *</label>
                      <input
                        type="text"
                        placeholder="Contoh: 0812xxxxxxxx"
                        value={formNoTelpon}
                        onChange={(e) => setFormNoTelpon(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">10. Dokumen Yang Dibawa Klien</label>
                      <input
                        type="text"
                        placeholder="Contoh: KK, KTP, Surat SKTM..."
                        value={formDokumen}
                        onChange={(e) => setFormDokumen(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">8. Alamat Klien Lengkap</label>
                      <textarea
                        rows={2}
                        placeholder="Sertakan nama jalan, gang, nomor rumah, dan nomor lingkungan..."
                        value={formAlamatKlien}
                        onChange={(e) => setFormAlamatKlien(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800 resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION C */}
                <div className="bg-slate-100/40 p-4 rounded-xl border border-slate-150">
                  <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1 border-b border-slate-200/50">
                    C. Indikator Sosial Ekonomi &amp; Kelayakan Hunian
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">11. Status Kesejahteraan Klien</label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        <option value="Sangat Miskin">Sangat Miskin</option>
                        <option value="Miskin">Miskin</option>
                        <option value="Rentan">Rentan</option>
                        <option value="Hampir Sejahtera">Hampir Sejahtera</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">13. Status Kepemilikan Rumah</label>
                      <select
                        value={formStatusRumah}
                        onChange={(e) => setFormStatusRumah(e.target.value)}
                        className="w-full bg-white border border-slate-205 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        <option value="Milik Sendiri">Milik Sendiri</option>
                        <option value="Sewa">Sewa / Kontrak</option>
                        <option value="Menumpang">Menumpang (Keluarga)</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">14. Jenis Penerangan Utama</label>
                      <select
                        value={formJenisPenerangan}
                        onChange={(e) => setFormJenisPenerangan(e.target.value)}
                        className="w-full bg-white border border-slate-205 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        <option value="PLN Bersubsidi 450W">PLN Bersubsidi (450W / 900W)</option>
                        <option value="PLN Non-Subsidi">PLN Non-Subsidi (&gt;= 1300W)</option>
                        <option value="Listrik Numpang Tetangga">Listrik Numpang Tetangga</option>
                        <option value="Tanpa Listrik">Tanpa Listrik</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">15. Kondisi Fasilitas MCK</label>
                      <select
                        value={formMck}
                        onChange={(e) => setFormMck(e.target.value)}
                        className="w-full bg-white border border-slate-205 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      >
                        <option value="Sendiri Layak">Sendiri Layak</option>
                        <option value="Sendiri Kurang Layak">Sendiri Kurang Layak</option>
                        <option value="MCK Umum / Bersama">MCK Umum / Bersama</option>
                        <option value="Tidak Layak / Tidak Ada Toilet">Tidak Layak / Tidak Ada Toilet</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">16. Est. Pendapatan KRT Perbulan</label>
                      <input
                        type="text"
                        placeholder="Contoh: Rp 600.000"
                        value={formPendapatanPerbulan}
                        onChange={(e) => setFormPendapatanPerbulan(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    {/* ADMIN MULTI-SELECT CHECKBOXES FOR BANTUAN YANG SUDAH DIPEROLEH */}
                    <div className="col-span-1 sm:col-span-3">
                      <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">12. Program Bantuan Sosial yang Pernah Diterima (Pilih Semua yang Sesuai)</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                        {KRITERIA_BANTUAN_SOSIAL.map((bantuan) => {
                          const isChecked = formBantuanDiterimaList.includes(bantuan);
                          return (
                            <label key={bantuan} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-indigo-650 transition-colors py-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormBantuanDiterimaList([...formBantuanDiterimaList, bantuan]);
                                  } else {
                                    setFormBantuanDiterimaList(formBantuanDiterimaList.filter(b => b !== bantuan));
                                  }
                                }}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                              />
                              <span>{bantuan}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* ADMIN MULTI-SELECT CHECKBOXES FOR INDIKATOR SOSIAL EKONOMI */}
                    <div className="col-span-1 sm:col-span-3">
                      <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">Indikator Kerentanan Sosial Ekonomi (Pilih Semua yang Sesuai)</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-52 overflow-y-auto">
                        {KRITERIA_SOSIAL_EKONOMI.map((kriteria) => {
                          const isChecked = formIndikatorSosialEkonomi.includes(kriteria);
                          return (
                            <label key={kriteria} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-indigo-650 transition-colors py-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormIndikatorSosialEkonomi([...formIndikatorSosialEkonomi, kriteria]);
                                  } else {
                                    setFormIndikatorSosialEkonomi(formIndikatorSosialEkonomi.filter(k => k !== kriteria));
                                  }
                                }}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                              />
                              <span>{kriteria}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* ADMIN MULTI-SELECT CHECKBOXES FOR KELAYAKAN HUNI */}
                    <div className="col-span-1 sm:col-span-3">
                      <label className="text-[10px] font-black text-slate-550 block mb-1.5 uppercase tracking-wider">Kondisi Fisik Hunian / Kelayakan Rumah (Pilih Semua yang Sesuai)</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-white p-3 rounded-xl border border-slate-200 max-h-52 overflow-y-auto">
                        {KRITERIA_KELAYAKAN_HUNI.map((kriteria) => {
                          const isChecked = formKelayakanHuni.includes(kriteria);
                          return (
                            <label key={kriteria} className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:text-indigo-650 transition-colors py-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormKelayakanHuni([...formKelayakanHuni, kriteria]);
                                  } else {
                                    setFormKelayakanHuni(formKelayakanHuni.filter(k => k !== kriteria));
                                  }
                                }}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 shrink-0 transition-all cursor-pointer"
                              />
                              <span>{kriteria}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                </div>

                {/* SECTION D */}
                <div className="bg-slate-100/40 p-4 rounded-xl border border-slate-150">
                  <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1 border-b border-slate-200/50">
                    D. Substansi Penyaluran Pengaduan
                  </h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">17. Jenis Pengaduan / Uraian Masalah Klien *</label>
                      <textarea
                        rows={3}
                        placeholder="Tulis keluhan pemohon di lapangan lengkap untuk pertimbangan validator..."
                        value={formJenisPengaduan}
                        onChange={(e) => setFormJenisPengaduan(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800 resize-none leading-relaxed"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-550 block mb-1 uppercase tracking-wider">18. Jenis Layanan Yang Diinginkan / Diusulkan</label>
                      <input
                        type="text"
                        placeholder="Contoh: Reaktivasi KIS PBI, Bedah Rumah RTLH, Beasiswa PIP..."
                        value={formJenisLayanan}
                        onChange={(e) => setFormJenisLayanan(e.target.value)}
                        className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg outline-none focus:border-indigo-500 text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* Submition Row */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 flex-wrap">
                  <button
                    type="button"
                    onClick={() => { resetForm(); setActiveTab('all-records'); }}
                    className="px-5 py-2 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 font-bold transition-all cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-lg shadow-md hover:shadow transition-all flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
                  >
                    <CheckCircle2 className="w-4 h-4" /> 
                    {editingId ? 'Simpan Laporan' : 'Simpan ke Database'}
                  </button>
                </div>
                
              </form>
            </div>
          )}

          {/* 3. PARSER CHAT TAB */}
          {activeTab === 'smart-parser' && (
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Memuat Asisten Parser...</div>}>
              <SmartParserTab
                rawText={rawText}
                setRawText={setRawText}
                parsedPreview={parsedPreview}
                parseStatusMsg={parseStatusMsg}
                onParse={handleParseRawText}
                onApply={applyParsedDataToForm}
                samples={SMART_PARSER_SAMPLES}
              />
            </Suspense>
          )}

          {/* 4. HELP PANDUAN GUIDE TAB */}
          {activeTab === 'help' && (
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Memuat Panduan...</div>}>
              <HelpTab />
            </Suspense>
          )}

          {/* 4.5. DASHBOARD STATISTICAL SUMMARY TAB */}
          {activeTab === 'dashboard-summary' && (
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Memuat Ringkasan Statistik...</div>}>
              <DashboardSummary 
                key={`dashboard-summary-${activeTab}-${records.length}`}
                records={records} 
                onSelectRecord={(id) => {
                  openRecordDetail(id);
                }}
              />
            </Suspense>
          )}

          {/* 5. FACILITATOR MANAGEMENT TAB (ONLY ADMIN ACCESS) */}
          {activeTab === 'facilitators' && userRole === 'admin' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col gap-6 font-sans">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Verifikasi Registrasi &amp; Persetujuan Petugas</h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Seluruh pendaftar petugas lapangan dikunci hingga disetujui oleh Administrator Dinas Sosial.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => refreshFromCloud(true)}
                    disabled={cloudLoading}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${cloudLoading ? 'animate-spin' : ''}`} />
                    <span>{cloudLoading ? 'Menyinkronkan...' : 'Sinkron Akun Baru'}</span>
                  </button>
                  <div className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-lg text-xs text-slate-700 tabular-nums">
                    Menunggu: <strong className="text-slate-900">{facilitators.filter(f => f.status === 'PENDING_APPROVAL').length} orang</strong>
                  </div>
                </div>
              </div>

              {/* Technical Notice */}
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex gap-3 text-xs text-amber-900 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-950">
                    Catatan Pembaruan Google Apps Script
                  </p>
                  <p className="mt-1">
                    Jika status persetujuan petugas kembali menjadi menunggu tinjauan setelah dimuat ulang, pastikan versi Google Apps Script terbaru sudah diterapkan pada Spreadsheet Anda (menggantikan penggunaan lama <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-rose-700">sheet.getCell(...)</code>).
                  </p>
                  <p className="mt-2">
                    Buka menu{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('help')}
                      className="underline font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
                    >
                      Panduan &amp; Skrip Sheets
                    </button>{' '}
                    untuk menyalin skrip terbaru dan terapkan sebagai penerapan baru (akses: <strong>Anyone</strong>).
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-150 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-250 text-slate-550 font-black uppercase tracking-wider text-[10px]">
                      <th className="p-4">Identitas Petugas</th>
                      <th className="p-4">Kontak / HP / WhatsApp</th>
                      <th className="p-4 animate-pulse">Kredensial / Sandi</th>
                      <th className="p-4">Wilayah Tugas Administratif</th>
                      <th className="p-4">Status Akun</th>
                      <th className="p-4 text-center">Tindakan Otorisasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {facilitators.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                          Belum ada petugas lapangan terdaftar dalam sistem.
                        </td>
                      </tr>
                    ) : (
                      facilitators.map((fac) => (
                        <tr key={fac.id} className="hover:bg-slate-50/55 transition-colors">
                          <td className="p-4">
                            <p className="font-extrabold text-slate-905">{fac.name}</p>
                            <p className="text-[10px] text-slate-450 font-mono mt-0.5">NIK: {fac.nik}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-medium text-slate-800">{fac.phone}</p>
                            <p className="text-[10px] text-slate-400 font-medium">{fac.email}</p>
                          </td>
                          <td className="p-4 font-sans select-none">
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 py-1 px-2 rounded-lg max-w-[125px] justify-between shadow-xs">
                              <span className="text-[10px] font-extrabold text-slate-700 tracking-wider font-mono">
                                {visiblePasswords[fac.id] ? (fac.password || '••••••••') : '••••••••'}
                              </span>
                              <button 
                                type="button"
                                onClick={() => setVisiblePasswords(prev => ({ ...prev, [fac.id]: !prev[fac.id] }))}
                                className="text-slate-400 hover:text-indigo-600 font-bold focus:outline-none transition-colors cursor-pointer text-xs p-0.5 mt-0.5 block"
                                title={visiblePasswords[fac.id] ? "Sembunyikan Sandi" : "Tampilkan Sandi"}
                              >
                                {visiblePasswords[fac.id] ? '👁️' : '🙈'}
                              </button>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col gap-0.5">
                              <span className="bg-indigo-50 border border-indigo-100 text-indigo-800 text-[9px] font-black px-2 py-0.5 rounded-md self-start">
                                Kec. {fac.regionKecamatan}
                              </span>
                              <span className="text-[10px] text-slate-550 font-semibold pl-1.5 mt-1">
                                📍 Kel. {fac.regionKelurahan}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 font-sans">
                            {fac.status === 'APPROVED' ? (
                              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-250 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> AKTIF / DISETUJUI
                              </span>
                            ) : fac.status === 'REJECTED' ? (
                              <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-800 border border-rose-250 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full">
                                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span> DITOLAK
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-850 border border-amber-250 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full animate-pulse">
                                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></span> MENUNGGU TINJAUAN
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex justify-center items-center gap-2">
                              {fac.status !== 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateFacilitatorStatus(fac.id, 'APPROVED')}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-1.5 px-3 rounded-lg text-[10px] cursor-pointer transition-colors shadow-xs"
                                >
                                  Terima
                                </button>
                              )}
                              {fac.status !== 'REJECTED' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateFacilitatorStatus(fac.id, 'REJECTED')}
                                  className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold py-1.5 px-3 rounded-lg text-[10px] cursor-pointer transition-colors shadow-xs"
                                >
                                  Tolak
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setShowDeleteFacilitatorConfirm(fac.id)}
                                className="text-[10px] text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-extrabold py-1.5 px-2.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                title="Hapus Akun Permanen"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </section>

      </main>
    )}

      {/* MOBILE BOTTOM NAVIGATION BAR (4 THUMB-FRIENDLY TABS) */}
      {userRole !== 'warga' && (
        <nav
          aria-label="Navigasi bawah seluler"
          className="lg:hidden fixed bottom-0 inset-x-0 h-14 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 grid grid-cols-4 items-center"
        >
          <button
            type="button"
            onClick={() => navigateToTab('all-records')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'all-records' ? 'text-[#0f2440]' : 'text-slate-400'
            }`}
          >
            <Database className={`w-5 h-5 ${activeTab === 'all-records' ? 'text-teal-700' : 'text-slate-400'}`} />
            <span>Database</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToTab('dashboard-summary')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'dashboard-summary' ? 'text-[#0f2440]' : 'text-slate-400'
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${activeTab === 'dashboard-summary' ? 'text-teal-700' : 'text-slate-400'}`} />
            <span>Statistik</span>
          </button>

          <button
            type="button"
            onClick={() => { resetForm(); navigateToTab('add-record'); }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'add-record' ? 'text-[#0f2440]' : 'text-slate-400'
            }`}
          >
            <Plus className={`w-5 h-5 ${activeTab === 'add-record' ? 'text-teal-700' : 'text-slate-400'}`} />
            <span>Input</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
              mobileMenuOpen || ['smart-parser', 'help', 'facilitators'].includes(activeTab) ? 'text-[#0f2440]' : 'text-slate-400'
            }`}
          >
            <MoreHorizontal className={`w-5 h-5 ${['smart-parser', 'help', 'facilitators'].includes(activeTab) ? 'text-teal-700' : 'text-slate-400'}`} />
            <span>Menu</span>
          </button>
        </nav>
      )}

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && userRole !== 'warga' && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs lg:hidden flex justify-end animate-fadeIn"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[82vw] max-w-[320px] h-full bg-white shadow-2xl flex flex-col animate-slideInRight overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0f2440] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold leading-none">STEMPEL KITO</p>
                <p className="text-[11px] text-teal-300 mt-1">Dinas Sosial Kota Tanjungbalai</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-5 flex-1">
              {/* Role Switcher */}
              <div>
                <p className="text-[11px] font-semibold text-slate-400 mb-2">Ganti Mode Akses</p>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  {[
                    { role: 'admin' as const, label: 'Admin' },
                    { role: 'facilitator' as const, label: 'Fasilitator' },
                    { role: 'warga' as const, label: 'Warga' }
                  ].map(item => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setUserRole(item.role);
                        setMobileMenuOpen(false);
                        if (item.role !== 'warga') navigateToTab('all-records');
                      }}
                      className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        userRole === item.role ? 'bg-[#0f2440] text-white' : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* All Menu Items */}
              <div className="flex flex-col gap-1">
                <p className="text-[11px] font-semibold text-slate-400 mb-1">Menu Utama</p>
                {[
                  { id: 'all-records' as const, label: 'Database Kunjungan', icon: Database, count: records.length },
                  { id: 'dashboard-summary' as const, label: 'Ringkasan Statistik', icon: BarChart3 },
                  { id: 'add-record' as const, label: 'Input Kunjungan Baru', icon: Plus },
                  { id: 'smart-parser' as const, label: 'Parser WhatsApp', icon: Wand2 },
                  { id: 'help' as const, label: 'Panduan & Skrip Sheets', icon: BookOpen },
                  ...(userRole === 'admin'
                    ? [{ id: 'facilitators' as const, label: 'Verifikasi Petugas', icon: Users, count: facilitators.filter(f => f.status === 'PENDING_APPROVAL').length }]
                    : [])
                ].map(item => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === 'add-record') resetForm();
                        navigateToTab(item.id);
                      }}
                      className={`min-h-[44px] w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                        active ? 'bg-[#0f2440] text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${active ? 'text-teal-300' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && item.count > 0 && (
                        <span className={`text-[11px] tabular-nums ${active ? 'text-teal-200' : 'text-slate-400'}`}>
                          {item.count.toLocaleString('id-ID')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Sync & Account Footer */}
              <div className="mt-auto pt-4 border-t border-slate-100 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => { refreshFromCloud(true); setMobileMenuOpen(false); }}
                  disabled={cloudLoading}
                  className="min-h-[44px] w-full rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${cloudLoading ? 'animate-spin' : ''}`} />
                  <span>{cloudLoading ? 'Menyinkronkan...' : 'Sinkronkan Google Sheets'}</span>
                </button>

                {((userRole === 'admin' && session?.role === 'admin') ||
                  (userRole === 'facilitator' && session?.role === 'facilitator')) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSession(null);
                      setAuthEmail('');
                      setAuthPassword('');
                      setAuthUsername('');
                      setActiveTab('all-records');
                      setIsDetailViewOpen(false);
                      setMobileMenuOpen(false);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUIET INSTITUTIONAL FOOTER */}
      <footer className="hidden lg:flex h-11 bg-white border-t border-slate-200 text-slate-500 text-xs items-center justify-between px-6 mt-auto shrink-0">
        <span>© 2026 Dinas Sosial Kota Tanjungbalai</span>
        <span>STEMPEL KITO · Sistem Monitoring dan Pelayanan Data Kunjungan</span>
      </footer>

      {/* CONFIRMATION OVERLAYS */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 animate-scaleIn font-sans">
            <h4 className="text-sm font-extrabold text-slate-900 uppercase">Hapus Kunjungan Klien?</h4>
            <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
              Apakah Anda benar-benar yakin ingin menghapus data kunjungan klien ini? Tindak lanjut ini bersih permanen dari database.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteRecord(showDeleteConfirm)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteFacilitatorConfirm && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 animate-scaleIn font-sans">
            <h4 className="text-sm font-extrabold text-slate-900 uppercase">Hapus Akun Petugas?</h4>
            <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
              Apakah Anda benar-benar yakin ingin menghapus akun Fasilitator/Petugas Lapangan ini secara permanen dari database? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                onClick={() => setShowDeleteFacilitatorConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  handleDeleteFacilitator(showDeleteFacilitatorConfirm);
                  setShowDeleteFacilitatorConfirm(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {showVerifierModal && selectedVerifierRecord && (
        <VerificationWizard
          record={selectedVerifierRecord}
          verifierSessionName={session?.name || verifierNamaPendata || 'Petugas STEMPEL KITO'}
          verifierSessionRole={userRole}
          initialNamaPendata={verifierNamaPendata}
          initialDate={verifierDate}
          initialNotes={verifierNotes}
          initialFotoKkKtp={verifierFotoKkKtp}
          initialFotoDepanRumah={verifierFotoDepanRumah}
          initialFotoKontrol={verifierPhoto}
          initialFotoRuangTamu={
            selectedVerifierRecord.fotoRuangTamu ||
            selectedVerifierRecord.verificationForm?.fotoRuangTamu ||
            photosArchiveCache[selectedVerifierRecord.id]?.fotoRuangTamu ||
            ''
          }
          initialFotoKamarMandi={
            selectedVerifierRecord.fotoKamarMandi ||
            selectedVerifierRecord.verificationForm?.fotoKamarMandi ||
            photosArchiveCache[selectedVerifierRecord.id]?.fotoKamarMandi ||
            ''
          }
          initialFotoRekeningListrik={
            selectedVerifierRecord.fotoRekeningListrik ||
            selectedVerifierRecord.verificationForm?.fotoRekeningListrik ||
            photosArchiveCache[selectedVerifierRecord.id]?.fotoRekeningListrik ||
            ''
          }
          initialLat={verifierLat}
          initialLng={verifierLng}
          photoResolutionMode={photoResolutionMode}
          onChangeResolutionMode={changePhotoResolutionMode}
          onRefreshGPS={async () => {
            const geo = await getGeotagCoordinates();
            setVerifierLat(geo.latitude);
            setVerifierLng(geo.longitude);
            return geo;
          }}
          onOpenCamera={(targetLabel, callback) => {
            setCameraTargetName(targetLabel);
            setOnPhotoCapture(() => callback);
            setCameraModalOpen(true);
            startLiveCamera(cameraFacingMode);
          }}
          onUploadFile={(file, callback) => {
            handleImageUploadHelper(file, callback);
          }}
          onClose={() => {
            setShowVerifierModal(false);
            setSelectedVerifierRecord(null);
          }}
          onSubmit={handleSaveWizardVerification}
        />
      )}

      {/* 📷 MODAL KAMERA GEOTAGGING REAL-TIME */}
      {cameraModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-[100] font-sans">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6 flex flex-col gap-5 text-white animate-scaleIn">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">LIVE INSTANT CAM</span>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">{cameraTargetName || 'Ambil Dokumentasi'}</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopLiveCamera();
                  setCameraModalOpen(false);
                }}
                className="text-slate-400 hover:text-white font-extrabold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Video preview container */}
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
              {cameraError ? (
                <div className="p-4 text-center space-y-3">
                  <p className="text-xs text-rose-400 font-semibold">{cameraError}</p>
                  <p className="text-[10px] text-slate-400">
                    Sistem akan mengizinkan Anda mengambil foto dari rol kamera atau berkas lokal perangkat.
                  </p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Camera overlays for visual alignment */}
                  <div className="absolute inset-4 border border-white/20 pointer-events-none rounded-xl"></div>
                  <div className="absolute top-1/2 left-4 right-4 h-[1px] bg-white/10 pointer-events-none"></div>
                  <div className="absolute left-1/2 top-4 bottom-4 w-[1px] bg-white/10 pointer-events-none"></div>
                  <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[8px] font-bold py-0.5 px-1.5 rounded animate-pulse">
                    LIVE STREAMING
                  </span>
                </>
              )}
            </div>

            {/* Live resolution selection in camera modal */}
            <div className="bg-slate-950 p-2.5 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">RESOLUSI BIDIK:</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => changePhotoResolutionMode('standard')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all whitespace-nowrap cursor-pointer ${
                    photoResolutionMode === 'standard'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-750 text-slate-400'
                  }`}
                >
                  Standard (~28KB)
                </button>
                <button
                  type="button"
                  onClick={() => changePhotoResolutionMode('high')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all whitespace-nowrap cursor-pointer ${
                    photoResolutionMode === 'high'
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-slate-800 hover:bg-slate-750 text-slate-400'
                  }`}
                >
                  HD (~33KB)
                </button>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-col gap-3">
              {!cameraError && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={switchFacingMode}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    🔄 Ganti Kamera ({cameraFacingMode === 'user' ? 'Depan' : 'Belakang'})
                  </button>
                  <button
                    type="button"
                    onClick={captureLivePhoto}
                    className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wide shadow-md"
                  >
                    📸 Ambil Foto
                  </button>
                </div>
              )}

              {/* Native camera capture or upload fallback */}
              <div className="pt-2 border-t border-slate-850 flex flex-col items-center gap-2">
                <p className="text-[10px] text-slate-400 text-center leading-normal">
                  Jika kamera video tidak terbuka (masalah browser/iframe), gunakan kamera bawaan HP (Native) di bawah:
                </p>
                <label className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black text-center transition-colors cursor-pointer flex items-center justify-center gap-1.5">
                  📱 Buka Kamera Bawaan HP / Gambar
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && onPhotoCapture) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          if (typeof reader.result === 'string') {
                            const rawResult = reader.result;
                            stopLiveCamera();
                            setCameraModalOpen(false);
                            // Process Geotag and compress
                            processGeotagAndCompression(rawResult, true, onPhotoCapture);
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BACKGROUND AUTO-SYNC TOAST NOTIFICATION */}
      {backgroundSyncStatus !== 'idle' && (
        <div className="fixed bottom-12 right-6 bg-slate-900 border border-slate-800 text-white p-3.5 rounded-2xl shadow-2xl z-50 flex items-center gap-3 font-sans max-w-sm transition-all duration-350 transform scale-100 animate-slideUp">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-600">
            {backgroundSyncStatus === 'syncing' && (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            )}
            {backgroundSyncStatus === 'success' && (
              <span className="text-white text-xs font-bold font-sans">✓</span>
            )}
            {backgroundSyncStatus === 'error' && (
              <span className="text-red-300 text-xs font-bold font-sans">✕</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h5 className="text-[10px] font-black tracking-wider uppercase text-slate-400 leading-none">Sinkronisasi Database Cloud</h5>
            <p className="text-[11px] font-bold text-slate-100 mt-1 leading-tight truncate">
              {backgroundSyncStatus === 'syncing' && `Mengirim data "${syncingTargetName}" ke Google Sheets...`}
              {backgroundSyncStatus === 'success' && `Data "${syncingTargetName}" tersimpan otomatis!`}
              {backgroundSyncStatus === 'error' && `Data "${syncingTargetName}" tersimpan luring (Akan disinkron ulang)`}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
