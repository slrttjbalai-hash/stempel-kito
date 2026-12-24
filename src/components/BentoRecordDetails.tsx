import React, { useEffect, useState } from 'react';
import { SLRTRecord, getSafeBase64Url, getStatusKeberadaanMeta } from '../types';
import {
  ArrowLeft,
  Printer,
  Calendar,
  FileText,
  Clipboard,
  Check,
  ShieldCheck,
  Camera,
  Clock,
  CheckCircle2,
  UserCheck,
  Download,
  Home,
  RefreshCw,
  X,
  ZoomIn,
  MapPin,
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  Edit,
  Trash2,
  Phone,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Info,
  Sofa,
  Droplets,
  Zap,
  ClipboardCheck,
  Users
} from 'lucide-react';
import { DTSEN_QUESTIONS, DTSEN_SECTIONS } from '../data/dtsenFormSchema';

interface BentoRecordDetailsProps {
  rec: SLRTRecord;
  onPrint: () => void;
  onDownloadPDF?: () => void;
  onCopyFormatList: () => void;
  copiedRecordId: 'list' | 'tbl' | null;
  listText: string;
  userRole?: 'admin' | 'facilitator' | 'warga';
  onVerifyVisit?: (rec: SLRTRecord) => void;
  onSyncSheets?: (rec: SLRTRecord) => void;
  isSyncingSheets?: boolean;
  onMarkReverification?: (rec: SLRTRecord, note: string) => void;
  photoFetchStatus?: 'idle' | 'loading' | 'legacy_script' | 'empty' | 'error';
  onBack?: () => void;
  onEdit?: (rec: SLRTRecord) => void;
  onDelete?: (id: string) => void;
}

export default function BentoRecordDetails({
  rec,
  onPrint,
  onDownloadPDF,
  onCopyFormatList,
  copiedRecordId,
  listText,
  userRole = 'admin',
  onVerifyVisit,
  onSyncSheets,
  isSyncingSheets = false,
  onMarkReverification,
  photoFetchStatus = 'idle',
  onBack,
  onEdit,
  onDelete
}: BentoRecordDetailsProps) {
  const [reverifyNote, setReverifyNote] = useState('');
  const [reverifyError, setReverifyError] = useState('');
  const [reverifySent, setReverifySent] = useState(false);
  const [previewPhotoModal, setPreviewPhotoModal] = useState<{ url: string; title: string } | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [showTextPreview, setShowTextPreview] = useState(false);
  const [showDtsenAnswers, setShowDtsenAnswers] = useState(true);

  useEffect(() => {
    setFailedUrls({});
    setReverifyNote('');
    setReverifyError('');
    setReverifySent(false);
  }, [rec.id]);

  const getStatusClass = (status: string | undefined) => {
    const s = (status || 'Miskin').toLowerCase();
    if (s.includes('sangat')) return 'bg-rose-50 text-rose-800 border-rose-200';
    if (s.includes('rentan')) return 'bg-amber-50 text-amber-800 border-amber-200';
    if (s.includes('miskin')) return 'bg-orange-50 text-orange-800 border-orange-200';
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  };

  const fotoKk = rec.fotoKkKtp || rec.foto_ktp_url || (rec as any).foto_kk_ktp || (rec as any).fotokkktp || (rec as any).fotoKk || '';
  const fotoRumah = rec.fotoDepanRumah || rec.foto_hunian_url || (rec as any).foto_depan_rumah || (rec as any).fotodepanrumah || (rec as any).fotoRumah || '';
  const fotoOps = rec.dokumentasiBukti || (rec as any).dokumentasibukti || (rec as any).dokumentasi_bukti || (rec as any).dokumentasi || (rec as any).fotoOps || (rec as any).foto_ops || '';
  const fotoRuangTamu = rec.fotoRuangTamu || rec.verificationForm?.fotoRuangTamu || '';
  const fotoKamarMandi = rec.fotoKamarMandi || rec.verificationForm?.fotoKamarMandi || '';
  const fotoRekeningListrik = rec.fotoRekeningListrik || rec.verificationForm?.fotoRekeningListrik || '';
  const catatan = rec.catatanPemeriksa || rec.catatan_pendata || (rec as any).catatanpemeriksa || (rec as any).catatan_pemeriksa || '';

  const statusKeberadaanMeta = getStatusKeberadaanMeta(
    rec.statusKeberadaan || rec.status_keberadaan || rec.verificationForm?.statusKeberadaan
  );
  const isNonFoundStatus = Boolean(statusKeberadaanMeta && statusKeberadaanMeta.value !== 'DITEMUKAN');
  const hasDtsenExtraPhotos = Boolean(fotoRuangTamu || fotoKamarMandi || fotoRekeningListrik);
  const showDtsenExtraPhotoSlots = !isNonFoundStatus
    ? Boolean(rec.verificationForm || hasDtsenExtraPhotos)
    : hasDtsenExtraPhotos;

  const allPhotosList = isNonFoundStatus
    ? [fotoOps, fotoKk, fotoRumah, fotoRuangTamu, fotoKamarMandi, fotoRekeningListrik]
    : [fotoKk, fotoRumah, fotoRuangTamu, fotoKamarMandi, fotoRekeningListrik, fotoOps];
  const countPhotos = allPhotosList.filter(Boolean).length;
  const totalSlots = isNonFoundStatus
    ? Math.max(1, [fotoOps, fotoKk, fotoRumah, fotoRuangTamu, fotoKamarMandi, fotoRekeningListrik].filter(Boolean).length || 1)
    : (showDtsenExtraPhotoSlots ? 6 : 3);
  const photoStatusText = countPhotos > 0
    ? (isNonFoundStatus ? `${countPhotos} foto dokumentasi tersedia` : `${countPhotos} dari ${totalSlots} foto tersedia`)
    : 'Belum ada foto';

  const docList = (rec.dokumen || 'KK, KTP')
    .split(',')
    .map(doc => doc.trim())
    .filter(doc => doc.length > 0);

  const isVerified = rec.statusKunjungan === 'Sudah Dikunjungi';
  const isReverify = rec.statusKunjungan === 'Perlu Verifikasi Ulang';

  const initials = (rec.namaKlien || 'KL')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'KL';

  const photoSlots = isNonFoundStatus
    ? [
        { label: 'Foto Kunjungan / Kontrol Lapangan', desc: `Bukti kunjungan (${statusKeberadaanMeta?.label || 'Lapangan'})`, url: fotoOps, title: 'Dokumentasi Kunjungan Lapangan', icon: Camera },
        ...(fotoKk ? [{ label: 'Foto KTP / KK', desc: 'Dokumen kependudukan klien', url: fotoKk, title: 'Dokumentasi Berkas KTP / KK', icon: FileText }] : []),
        ...(fotoRumah ? [{ label: 'Foto Depan Rumah', desc: 'Kondisi tampak depan hunian', url: fotoRumah, title: 'Dokumentasi Depan Rumah', icon: Home }] : []),
        ...(fotoRuangTamu ? [{ label: 'Foto Ruang Tamu', desc: 'Kondisi ruang tamu hunian', url: fotoRuangTamu, title: 'Dokumentasi Ruang Tamu (Q65)', icon: Sofa }] : []),
        ...(fotoKamarMandi ? [{ label: 'Foto Kamar Mandi', desc: 'Kondisi MCK dan sanitasi', url: fotoKamarMandi, title: 'Dokumentasi Kamar Mandi (Q66)', icon: Droplets }] : []),
        ...(fotoRekeningListrik ? [{ label: 'Foto Rekening Listrik', desc: 'Struk atau meteran PLN', url: fotoRekeningListrik, title: 'Dokumentasi Rekening Listrik (Q67)', icon: Zap }] : [])
      ]
    : [
        { label: 'Foto KTP / KK', desc: 'Dokumen kependudukan klien', url: fotoKk, title: 'Dokumentasi Berkas KTP / KK', icon: FileText },
        { label: 'Foto Depan Rumah', desc: 'Kondisi tampak depan hunian', url: fotoRumah, title: 'Dokumentasi Depan Rumah', icon: Home },
        ...(showDtsenExtraPhotoSlots
          ? [
              { label: 'Foto Ruang Tamu', desc: 'Kondisi ruang tamu hunian', url: fotoRuangTamu, title: 'Dokumentasi Ruang Tamu (Q65)', icon: Sofa },
              { label: 'Foto Kamar Mandi', desc: 'Kondisi MCK dan sanitasi', url: fotoKamarMandi, title: 'Dokumentasi Kamar Mandi (Q66)', icon: Droplets },
              { label: 'Foto Rekening Listrik', desc: 'Struk atau meteran PLN', url: fotoRekeningListrik, title: 'Dokumentasi Rekening Listrik (Q67)', icon: Zap }
            ]
          : []),
        { label: 'Foto Kontrol Kunjungan', desc: 'Bukti kunjungan lapangan petugas', url: fotoOps, title: 'Dokumentasi Kontrol Lapangan', icon: Camera }
      ];

  const latestReverify = [...(rec.statusHistory || [])]
    .reverse()
    .find(h => h.status === 'Perlu Verifikasi Ulang');

  return (
    <div className="flex flex-col gap-5 animate-fadeIn">
      {/* TOP NAVIGATION & ACTION BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4 text-[#0f2440]" />
              <span>Kembali ke Daftar</span>
            </button>
          )}
          <div className="min-w-0 hidden sm:block">
            <p className="text-[11px] text-slate-500 leading-none truncate">
              Database Kunjungan / Detail Klien
            </p>
            <p className="text-sm font-bold text-slate-900 mt-1 leading-none truncate">
              {rec.namaKlien}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-start sm:justify-end">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(rec)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              title="Ubah data klien"
            >
              <Edit className="w-3.5 h-3.5 text-slate-500" />
              <span>Ubah</span>
            </button>
          )}
          {onSyncSheets && (
            <button
              type="button"
              onClick={() => onSyncSheets(rec)}
              disabled={isSyncingSheets}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-200 hover:text-teal-800 disabled:opacity-60 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline">{isSyncingSheets ? 'Mengirim...' : 'Kirim ke Sheets'}</span>
              <span className="md:hidden">{isSyncingSheets ? '...' : 'Sheets'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onPrint}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
          {onDownloadPDF && (
            <button
              type="button"
              onClick={onDownloadPDF}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
          )}
          {userRole === 'admin' && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(rec.id)}
              className="min-h-[38px] inline-flex items-center justify-center px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              title="Hapus data klien"
              aria-label="Hapus data klien"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* BAGIAN 1: IDENTITAS KLIEN */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-[#0f2440] text-white px-5 py-5 sm:px-6 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-teal-600/25 border border-teal-400/30 text-teal-200 flex items-center justify-center font-bold text-lg shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[11px] font-medium text-teal-300">
                  Bagian 1 · Identitas Klien
                </p>
                {rec.isHighPriority && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-rose-500/20 text-rose-100 border border-rose-400/40">
                    Prioritas Tinggi
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1 break-words">
                {rec.namaKlien}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 mt-1.5 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-teal-300/80" />
                  {rec.pekerjaanKrt || 'Tidak bekerja'}
                </span>
                {rec.noTelpon && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-teal-300/80" />
                    {rec.noTelpon}
                  </span>
                )}
                {rec.nik && (
                  <span>NIK {rec.nik}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/10">
            <span className="text-[11px] text-slate-400">Status Kesejahteraan</span>
            <span className={`px-3 py-1 text-xs font-semibold rounded-lg border ${getStatusClass(rec.status)}`}>
              {rec.status || 'Miskin'}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Address & Key Identity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="sm:col-span-2">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-teal-700" />
                Alamat Lengkap
              </p>
              <p className="text-sm font-medium text-slate-900 mt-1.5 leading-relaxed">
                {rec.alamatKlien || '-'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Kelurahan {rec.kelurahan || '-'} · Kecamatan {rec.kecamatan || '-'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Mewakili Kuasa</p>
              <p className="text-sm font-semibold text-slate-900 mt-1.5">{rec.namaKuasa || '-'}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">ID Data Kunjungan</p>
              <p className="text-xs font-mono font-medium text-slate-700 mt-2 break-all">{rec.id}</p>
            </div>
          </div>

          {/* Economy & Housing + Documents */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5 border-t border-slate-100">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900">Kondisi Ekonomi &amp; Hunian</h3>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="flex justify-between py-2 gap-3">
                  <dt className="text-slate-500">Penghasilan / bulan</dt>
                  <dd className="font-semibold text-slate-900 text-right tabular-nums">{rec.pendapatanPerbulan || '-'}</dd>
                </div>
                <div className="flex justify-between py-2 gap-3">
                  <dt className="text-slate-500">Status rumah</dt>
                  <dd className="font-semibold text-slate-900 text-right">{rec.statusRumah || '-'}</dd>
                </div>
                <div className="flex justify-between py-2 gap-3">
                  <dt className="text-slate-500">Penerangan</dt>
                  <dd className="font-semibold text-slate-900 text-right">{rec.jenisPenerangan || '-'}</dd>
                </div>
                <div className="flex justify-between py-2 gap-3">
                  <dt className="text-slate-500">Fasilitas MCK</dt>
                  <dd className="font-semibold text-slate-900 text-right">{rec.mck || '-'}</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-4">
              <div>
                <h3 className="text-xs font-bold text-slate-900 mb-2">Uraian Pengaduan &amp; Masalah Klien</h3>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-4 whitespace-pre-wrap">
                  {rec.jenisPengaduan || 'Tidak ada uraian keluhan tertulis.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Layanan yang Diusulkan</p>
                  <p className="text-xs font-semibold text-teal-800 leading-relaxed">
                    {(rec.jenisLayanan || '-').split(',').map(s => s.trim()).filter(Boolean).join(' · ') || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Bantuan Sosial Terdaftar</p>
                  <p className="text-xs font-medium text-slate-800 leading-relaxed">
                    {rec.bantuanDiterima || 'Belum terdaftar bantuan sosial'}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                  Lampiran Berkas Kependudukan
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-700">
                  {docList.length === 0 ? (
                    <span className="text-slate-400">Tidak ada lampiran dokumen</span>
                  ) : (
                    docList.map((doc, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 font-medium">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        {doc}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {((rec.indikatorSosialEkonomi && rec.indikatorSosialEkonomi.length > 0) ||
            (rec.kelayakanHuni && rec.kelayakanHuni.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
              {rec.indikatorSosialEkonomi && rec.indikatorSosialEkonomi.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2.5">Indikator Kerentanan Sosial</h4>
                  <ul className="space-y-1.5">
                    {rec.indikatorSosialEkonomi.map((kriteria, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-snug">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                        <span>{kriteria}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {rec.kelayakanHuni && rec.kelayakanHuni.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2.5">Kondisi Fisik Hunian</h4>
                  <ul className="space-y-1.5">
                    {rec.kelayakanHuni.map((kriteria, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-snug">
                        <Home className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{kriteria}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* BAGIAN 2: STATUS KUNJUNGAN */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-[11px] font-medium text-teal-700">Bagian 2</p>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">Status Kunjungan</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {statusKeberadaanMeta && (
              <span
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border inline-flex items-center gap-1.5 ${statusKeberadaanMeta.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${statusKeberadaanMeta.dotClass}`} />
                {statusKeberadaanMeta.label}
              </span>
            )}
            <span
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 ${
                isVerified
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : isReverify
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {isVerified ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Sudah Dikunjungi
                </>
              ) : isReverify ? (
                <>
                  <RefreshCw className="w-4 h-4 text-amber-600" />
                  Perlu Verifikasi Ulang
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 text-slate-500" />
                  Menunggu Kunjungan
                </>
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-5">
          <div>
            <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Tanggal Kunjungan
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1.5 tabular-nums">
              {rec.tanggalPemeriksaan || rec.hariTanggal || '-'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              Nama Petugas / Pendata
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1.5">
              {rec.namaPendata || rec.namaFasilitator || 'Petugas SLRT'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Sumber Input</p>
            <p className="text-sm font-semibold text-slate-900 mt-1.5">
              {rec.diinputOleh === 'Warga' ? 'Portal Mandiri Warga' : 'Admin Dinsos'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
              Status Dokumentasi
            </p>
            <p className={`text-sm font-semibold mt-1.5 tabular-nums ${countPhotos > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
              {photoStatusText}
            </p>
          </div>
        </div>
      </section>

      {/* BAGIAN 3: DOKUMENTASI HASIL VERIFIKASI */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-[11px] font-medium text-teal-700">Bagian 3</p>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">Dokumentasi Hasil Verifikasi</h3>
          </div>
          {onVerifyVisit && (
            <button
              type="button"
              onClick={() => onVerifyVisit(rec)}
              className="min-h-[40px] px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer self-start sm:self-center active:scale-[0.98]"
            >
              <Camera className="w-4 h-4" />
              <span>
                {isVerified ? 'Perbarui Verifikasi & Foto' : isReverify ? 'Mulai Verifikasi Ulang' : 'Mulai Verifikasi Lapangan'}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
          <div className="lg:col-span-2 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Catatan Petugas Lapangan</p>
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-sm text-slate-700 leading-relaxed min-h-[88px] whitespace-pre-wrap">
              {catatan && catatan !== '-'
                ? catatan
                : isVerified
                  ? 'Telah diverifikasi sesuai standar operasional SLRT Dinas Sosial Kota Tanjungbalai.'
                  : isReverify
                    ? 'Kunjungan ini sedang menunggu verifikasi ulang lapangan oleh petugas fasilitator.'
                    : 'Belum ada catatan hasil verifikasi lapangan. Data masih menunggu kunjungan langsung ke alamat klien.'}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-700">Koordinat GPS Lapangan</p>
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 flex flex-col gap-3">
              {rec.latitude || rec.longitude ? (
                <>
                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Latitude</span>
                      <span className="font-mono font-semibold text-slate-900 mt-0.5 block">{rec.latitude || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">Longitude</span>
                      <span className="font-mono font-semibold text-slate-900 mt-0.5 block">{rec.longitude || '-'}</span>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${rec.latitude},${rec.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#0f2440] hover:bg-[#17345a] text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-teal-300" />
                    <span>Buka di Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                </>
              ) : (
                <div className="text-xs text-slate-500 leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>Koordinat GPS otomatis terekam saat petugas mengambil foto lapangan menggunakan kamera verifikasi.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BAGIAN 4: BERKAS DAN FOTO LAPANGAN */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-[11px] font-medium text-teal-700">Bagian 4</p>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">Berkas dan Foto Lapangan</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{photoStatusText} · Ketuk foto untuk memperbesar</p>
          </div>
          {onVerifyVisit && (
            <button
              type="button"
              onClick={() => onVerifyVisit(rec)}
              className="min-h-[40px] px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer self-start sm:self-center"
            >
              <Camera className="w-4 h-4 text-teal-700" />
              <span>{countPhotos > 0 ? 'Perbarui Foto' : 'Unggah Foto'}</span>
            </button>
          )}
        </div>

        {isVerified && countPhotos === 0 && (
          <div className={`mt-4 p-4 border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            photoFetchStatus === 'legacy_script'
              ? 'bg-amber-50 border-amber-200'
              : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="text-xs text-slate-700 leading-relaxed">
              <p className="font-semibold text-slate-900">
                {photoFetchStatus === 'loading'
                  ? 'Memeriksa lampiran foto di cloud...'
                  : photoFetchStatus === 'legacy_script'
                    ? 'Apps Script belum diperbarui'
                    : photoFetchStatus === 'error'
                      ? 'Gagal memuat lampiran foto dari cloud'
                      : 'Foto tidak ditemukan di Google Sheets'}
              </p>
              <p className="text-slate-600 mt-0.5">
                {photoFetchStatus === 'loading'
                  ? 'Sedang mengambil berkas foto dari Google Sheets untuk data kunjungan ini.'
                  : photoFetchStatus === 'legacy_script'
                    ? 'Skrip Google Apps Script yang aktif belum mendukung pengambilan foto per-data. Buka menu Panduan untuk memperbarui & Deploy Versi Baru.'
                    : photoFetchStatus === 'error'
                      ? 'Koneksi ke server Google Sheets sedang sibuk. Coba muat ulang beberapa saat lagi atau unggah foto susulan.'
                      : 'Kolom foto pada Google Sheets masih kosong untuk data ini. Pastikan fasilitator mengirim ulang foto atau unggah foto susulan.'}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
          {photoSlots.map((slot) => {
            const SlotIcon = slot.icon;
            const resolvedUrl = slot.url ? getSafeBase64Url(slot.url) : '';
            const isFailed = resolvedUrl ? Boolean(failedUrls[resolvedUrl]) : false;

            return (
              <div key={slot.label} className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{slot.label}</h4>
                    <p className="text-[11px] text-slate-500">{slot.desc}</p>
                  </div>
                </div>

                {resolvedUrl && !isFailed ? (
                  <button
                    type="button"
                    onClick={() => setPreviewPhotoModal({ url: resolvedUrl, title: slot.title })}
                    className="aspect-[4/3] w-full bg-slate-100 rounded-xl overflow-hidden border border-slate-200 relative group cursor-zoom-in hover:border-teal-600 transition-colors focus:outline-none"
                  >
                    <img
                      src={resolvedUrl}
                      alt={slot.label}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedUrls(prev => ({ ...prev, [resolvedUrl]: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/35 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium">
                        <ZoomIn className="w-3.5 h-3.5" />
                        Perbesar
                      </span>
                    </div>
                  </button>
                ) : resolvedUrl && isFailed ? (
                  <a
                    href={slot.url.startsWith('http') ? slot.url : resolvedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-[4/3] w-full bg-amber-50 rounded-xl border border-amber-200 flex flex-col items-center justify-center gap-2 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors p-4 text-center"
                  >
                    <ExternalLink className="w-5 h-5" />
                    <span>Buka tautan foto langsung</span>
                    <span className="text-[11px] font-normal text-amber-700">Pratinjau tidak dapat dimuat di browser ini</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onVerifyVisit && onVerifyVisit(rec)}
                    className={`aspect-[4/3] w-full bg-slate-50 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs p-4 text-center ${
                      onVerifyVisit ? 'cursor-pointer hover:border-teal-600 hover:text-teal-700 hover:bg-teal-50/40 transition-colors' : ''
                    }`}
                  >
                    <SlotIcon className="w-6 h-6 text-slate-400" />
                    <span className="font-semibold">{onVerifyVisit ? 'Unggah foto' : 'Belum tersedia'}</span>
                    <span className="text-[11px] text-slate-400">Belum ada lampiran tersimpan</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* HASIL VERIFIKASI KUNJUNGAN FISIK (ADAPTIF BERDASARKAN STATUS KEBERADAAN) */}
      {(rec.verificationForm || statusKeberadaanMeta) && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 sm:px-6 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-teal-700 flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5" />
                {isNonFoundStatus
                  ? 'Ringkasan Status Keberadaan Keluarga'
                  : `Formulir Audit Lapangan · ${rec.verificationForm?.formTitle || 'DTSEN DINAS SOSIAL'}`}
              </p>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                {isNonFoundStatus
                  ? `Kunjungan Selesai — ${statusKeberadaanMeta?.label}`
                  : 'Hasil Verifikasi Kunjungan Fisik'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {rec.verificationForm?.visitId && (
                  <>ID Kunjungan: <span className="font-mono font-semibold text-slate-700">{rec.verificationForm.visitId}</span> · </>
                )}
                Status Keberadaan:{' '}
                <span className="font-semibold text-slate-800">
                  {statusKeberadaanMeta?.label || 'DITEMUKAN'}
                </span>
                {rec.verificationForm?.statusPengisian && !isNonFoundStatus && (
                  <> · <span className="font-semibold text-emerald-700">{rec.verificationForm.statusPengisian}</span></>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onPrint}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Laporan
              </button>
              {!isNonFoundStatus && rec.verificationForm && (
                <button
                  type="button"
                  onClick={() => setShowDtsenAnswers(prev => !prev)}
                  className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {showDtsenAnswers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  {showDtsenAnswers ? 'Sembunyikan Jawaban' : 'Lihat Jawaban Lengkap'}
                </button>
              )}
            </div>
          </div>

          <div className="px-5 py-4 sm:px-6 bg-slate-50/60 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">Nama Klien / KK</span>
              <span className="font-bold text-slate-900 mt-0.5 block">{rec.namaKlien}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Nama Verifikator</span>
              <span className="font-bold text-slate-900 mt-0.5 block">{rec.verificationForm?.verifierName || rec.namaPendata || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Tanggal &amp; Waktu Kunjungan</span>
              <span className="font-semibold text-slate-900 mt-0.5 block tabular-nums">{rec.verificationForm?.verifiedAt || rec.tanggalPemeriksaan || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Status Keberadaan Keluarga</span>
              {statusKeberadaanMeta ? (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-1 rounded-md border text-[11px] font-bold ${statusKeberadaanMeta.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusKeberadaanMeta.dotClass}`} />
                  {statusKeberadaanMeta.label}
                </span>
              ) : (
                <span className="font-bold text-emerald-700 mt-0.5 block">{rec.verificationForm?.statusPengisian || 'DITEMUKAN'}</span>
              )}
            </div>
          </div>

          {isNonFoundStatus && (
            <div className="p-5 sm:p-6 space-y-3">
              <div className={`p-4 rounded-xl border text-xs leading-relaxed ${statusKeberadaanMeta?.badgeClass || 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                <p className="font-bold">{statusKeberadaanMeta?.label}</p>
                <p className="mt-1 opacity-90">{statusKeberadaanMeta?.description}</p>
                <p className="mt-2 font-medium opacity-85">
                  Formulir pendataan sosial ekonomi, aset, dan anggota keluarga tidak diisi untuk status ini.
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Catatan Petugas Lapangan</p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {catatan && catatan !== '-' ? catatan : 'Tidak ada catatan tambahan dari petugas lapangan.'}
                </div>
              </div>
            </div>
          )}

          {!isNonFoundStatus && rec.verificationForm && showDtsenAnswers && (() => {
            const vf = rec.verificationForm;
            if (!vf) return null;
            const anggotaSection = DTSEN_SECTIONS.find(s => s.id === 'anggota');
            const anggotaQuestions = DTSEN_QUESTIONS.filter(q => q.sectionId === 'anggota');
            const savedMembers = Array.isArray(vf.familyMembers) && vf.familyMembers.length > 0
              ? vf.familyMembers
              : null;
            const legacyAnswered = anggotaQuestions.filter(q => (vf.answers[q.id] || '').trim());

            return (
              <div className="p-5 sm:p-6 space-y-6">
                {DTSEN_SECTIONS.slice(0, 3).map(sec => {
                  const secQuestions = DTSEN_QUESTIONS.filter(q => q.sectionId === sec.id);
                  const answered = secQuestions.filter(q => (vf.answers[q.id] || '').trim());
                  if (answered.length === 0) return null;
                  return (
                    <div key={sec.id} className="space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                        {sec.title} ({answered.length}/{secQuestions.length})
                      </h4>
                      <dl className="divide-y divide-slate-100 text-xs">
                        {answered.map(q => {
                          let val = vf.answers[q.id] || '';
                          if (q.allowOther && val === 'Yang lain:' && vf.answers[`${q.id}_other`]) {
                            val = `Yang lain: ${vf.answers[`${q.id}_other`]}`;
                          }
                          return (
                            <div key={q.id} className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                              <dt className="sm:col-span-6 text-slate-600 leading-snug">
                                <span className="font-semibold text-slate-500 tabular-nums mr-1">{q.number}.</span>
                                {q.label}
                              </dt>
                              <dd className="sm:col-span-6 sm:text-right font-semibold text-slate-900 leading-snug break-words">
                                {val}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </div>
                  );
                })}

                {/* Bagian 4: Data Anggota Keluarga (Multi-Anggota / Fallback Legacy) */}
                {savedMembers ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                      <h4 className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-700" />
                        {anggotaSection?.title || 'Keterangan Anggota Keluarga'} ({savedMembers.length} orang)
                      </h4>
                      <span className="text-[11px] font-medium text-slate-500">
                        Pertanyaan 51–62 per anggota KK
                      </span>
                    </div>

                    <div className="space-y-3">
                      {savedMembers.map((member, mIdx) => {
                        const memberAnswers = member.answers || {};
                        const answered = anggotaQuestions.filter(q => (memberAnswers[q.id] || '').trim());
                        const isComplete = answered.length === anggotaQuestions.length;
                        const relation = (memberAnswers['q54'] || '').trim();
                        const displayName = (member.namaAnggota || '').trim();

                        return (
                          <div
                            key={member.id || `member-${mIdx}`}
                            className="rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden"
                          >
                            <div className="px-4 py-3 bg-slate-100/70 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-6 h-6 rounded-full bg-[#0f2440] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                  {mIdx + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    Anggota Keluarga {mIdx + 1}
                                    {relation ? ` — ${relation}` : ''}
                                    {displayName ? ` (${displayName})` : ''}
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono truncate">
                                    ID: {member.id || `AK-${mIdx + 1}`}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[11px] text-slate-600 tabular-nums">
                                  {answered.length}/{anggotaQuestions.length} terisi
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    isComplete
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {isComplete ? 'Lengkap' : 'Belum lengkap'}
                                </span>
                              </div>
                            </div>

                            {answered.length > 0 ? (
                              <dl className="px-4 py-1 divide-y divide-slate-200/60 text-xs bg-white">
                                {answered.map(q => {
                                  let val = memberAnswers[q.id] || '';
                                  if (q.allowOther && val === 'Yang lain:' && memberAnswers[`${q.id}_other`]) {
                                    val = `Yang lain: ${memberAnswers[`${q.id}_other`]}`;
                                  }
                                  return (
                                    <div key={`${member.id || mIdx}-${q.id}`} className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                      <dt className="sm:col-span-6 text-slate-600 leading-snug">
                                        <span className="font-semibold text-slate-500 tabular-nums mr-1">{q.number}.</span>
                                        {q.label}
                                      </dt>
                                      <dd className="sm:col-span-6 sm:text-right font-semibold text-slate-900 leading-snug break-words">
                                        {val}
                                      </dd>
                                    </div>
                                  );
                                })}
                              </dl>
                            ) : (
                              <p className="px-4 py-3 text-xs text-slate-500 bg-white italic">
                                Belum ada jawaban Q51–Q62 yang diisi untuk anggota ini.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : legacyAnswered.length > 0 ? (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                      {anggotaSection?.title || 'Keterangan Anggota Keluarga'} ({legacyAnswered.length}/{anggotaQuestions.length})
                    </h4>
                    <dl className="divide-y divide-slate-100 text-xs">
                      {legacyAnswered.map(q => {
                        let val = vf.answers[q.id] || '';
                        if (q.allowOther && val === 'Yang lain:' && vf.answers[`${q.id}_other`]) {
                          val = `Yang lain: ${vf.answers[`${q.id}_other`]}`;
                        }
                        return (
                          <div key={q.id} className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                            <dt className="sm:col-span-6 text-slate-600 leading-snug">
                              <span className="font-semibold text-slate-500 tabular-nums mr-1">{q.number}.</span>
                              {q.label}
                            </dt>
                            <dd className="sm:col-span-6 sm:text-right font-semibold text-slate-900 leading-snug break-words">
                              {val}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                ) : null}
              </div>
            );
          })()}
        </section>
      )}

      {/* BAGIAN 5: VERIFIKASI ULANG & RIWAYAT TINDAK LANJUT */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-6">
        <div className="pb-4 border-b border-slate-100">
          <p className="text-[11px] font-medium text-teal-700">Bagian 5</p>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">Verifikasi Ulang &amp; Riwayat Tindak Lanjut</h3>
        </div>

        {isReverify && latestReverify && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-amber-900">Instruksi perbaikan dari Admin</p>
              <p className="text-amber-950 leading-relaxed mt-1">&ldquo;{latestReverify.note}&rdquo;</p>
              <p className="text-[11px] text-amber-700 mt-1.5 tabular-nums">
                Oleh {latestReverify.updatedBy || 'Admin'} · {latestReverify.timestamp}
              </p>
            </div>
          </div>
        )}

        {userRole === 'admin' && isVerified && onMarkReverification && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 sm:p-5 flex flex-col gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Minta Verifikasi Ulang</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Kirim catatan perbaikan kepada fasilitator jika dokumentasi atau data lapangan belum lengkap.
              </p>
            </div>
            <textarea
              placeholder="Contoh: Foto depan rumah buram atau dokumen KK kurang jelas..."
              value={reverifyNote}
              onChange={(e) => {
                setReverifyNote(e.target.value);
                if (reverifyError) setReverifyError('');
                if (reverifySent) setReverifySent(false);
              }}
              className="w-full bg-white border border-slate-300 text-xs sm:text-sm p-3 rounded-xl outline-none focus:border-teal-700 text-slate-800 resize-none"
              rows={3}
            />
            {reverifyError && (
              <p className="text-xs text-rose-600 font-medium">{reverifyError}</p>
            )}
            {reverifySent && (
              <p className="text-xs text-emerald-700 font-medium">Permintaan verifikasi ulang berhasil dikirim.</p>
            )}
            <button
              type="button"
              onClick={() => {
                if (!reverifyNote.trim()) {
                  setReverifyError('Isi alasan atau catatan perbaikan terlebih dahulu.');
                  return;
                }
                onMarkReverification(rec, reverifyNote.trim());
                setReverifyNote('');
                setReverifyError('');
                setReverifySent(true);
              }}
              className="min-h-[42px] sm:self-end px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer active:scale-[0.98]"
            >
              Kirim Permintaan Verifikasi Ulang
            </button>
          </div>
        )}

        <div>
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-teal-700" />
            Riwayat Status &amp; Proses Verifikasi
          </h4>
          <div className="relative border-l border-slate-200 ml-2.5 pl-6 space-y-5">
            {rec.statusHistory && rec.statusHistory.length > 0 ? (
              rec.statusHistory.map((step, idx) => {
                const isCreated = step.status === 'Dibuat';
                const isAssigned = step.status === 'Ditugaskan';
                const isDone = step.status === 'Diverifikasi';
                const isRev = step.status === 'Perlu Verifikasi Ulang';

                const dotColor = isDone
                  ? 'bg-emerald-600'
                  : isRev
                    ? 'bg-amber-500'
                    : isAssigned
                      ? 'bg-teal-700'
                      : isCreated
                        ? 'bg-[#0f2440]'
                        : 'bg-slate-400';

                return (
                  <div key={idx} className="relative">
                    <div className={`absolute -left-[29.5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white ${dotColor}`} />
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900">{step.status}</span>
                        <span className="text-[11px] text-slate-400 tabular-nums">{step.timestamp}</span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Oleh <strong className="font-medium text-slate-700">{step.updatedBy || 'Sistem'}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      {step.note || 'Status diperbarui tanpa catatan tambahan.'}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 py-1">
                Belum ada riwayat perubahan status untuk data ini.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* FORMAT TEKS 18 INDIKATOR (COLLAPSIBLE UTILITY) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowTextPreview(prev => !prev)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 hover:text-teal-700 cursor-pointer transition-colors"
          >
            <FileText className="w-4 h-4 text-slate-400" />
            <span>Pratinjau Format Teks 18 Indikator</span>
            {showTextPreview ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onCopyFormatList}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            {copiedRecordId === 'list' ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Clipboard className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{copiedRecordId === 'list' ? 'Format tersalin' : 'Salin Format 18 Poin'}</span>
          </button>
        </div>

        {showTextPreview && (
          <div className="px-5 pb-5">
            <div className="max-h-56 bg-[#0a1628] border border-slate-800 rounded-xl p-4 overflow-y-auto block font-mono text-[11px] text-slate-200 select-all whitespace-pre leading-relaxed">
              {listText}
            </div>
          </div>
        )}
      </section>

      {/* FULL-SIZE PHOTO LIGHTBOX */}
      {previewPhotoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setPreviewPhotoModal(null)}
        >
          <div
            className="bg-[#0f2440] border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-scaleIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <Camera className="w-4 h-4 text-teal-400 shrink-0" />
                <h4 className="text-sm font-semibold text-slate-100 truncate">
                  {previewPhotoModal.title}
                </h4>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewPhotoModal.url}
                  target="_blank"
                  rel="noreferrer"
                  download="dokumentasi_kunjungan.jpg"
                  className="min-h-[36px] px-3 py-1.5 text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium"
                  title="Unduh Foto"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPhotoModal(null)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-[#0a1628] min-h-[280px]">
              <img
                src={previewPhotoModal.url}
                alt={previewPhotoModal.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="px-5 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
              <span>Klien: <strong className="text-white">{rec.namaKlien}</strong></span>
              <span>ID: <strong className="text-white font-mono">{rec.id}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
