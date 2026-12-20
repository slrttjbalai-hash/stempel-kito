import React, { useEffect, useState } from 'react';
import { SLRTRecord, getSafeBase64Url } from '../types';
import {
  Printer,
  Calendar,
  FileText,
  Clipboard,
  Check,
  ShieldCheck,
  Camera,
  Clock,
  CheckCircle2,
  User,
  UserCheck,
  Download,
  Home,
  RefreshCw,
  X,
  ZoomIn,
  MapPin,
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet
} from 'lucide-react';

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
  photoFetchStatus = 'idle'
}: BentoRecordDetailsProps) {
  const [reverifyNote, setReverifyNote] = useState('');
  const [reverifyError, setReverifyError] = useState('');
  const [previewPhotoModal, setPreviewPhotoModal] = useState<{ url: string; title: string } | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFailedUrls({});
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
  const catatan = rec.catatanPemeriksa || rec.catatan_pendata || (rec as any).catatanpemeriksa || (rec as any).catatan_pemeriksa || '';

  const countPhotos = [fotoKk, fotoRumah, fotoOps].filter(Boolean).length;
  const photoStatusText = countPhotos > 0 ? `${countPhotos} dari 3 foto tersedia` : 'Belum ada foto';

  const docList = (rec.dokumen || 'KK, KTP')
    .split(',')
    .map(doc => doc.trim())
    .filter(doc => doc.length > 0);

  const isVerified = rec.statusKunjungan === 'Sudah Dikunjungi';
  const isReverify = rec.statusKunjungan === 'Perlu Verifikasi Ulang';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 auto-rows-auto">
      {/* CARD 1: PROFILE HEADER */}
      <div
        id="bento-profile"
        className="col-span-1 md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start gap-4"
      >
        <div className="w-12 h-12 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-600 shrink-0">
          <User className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-bold tracking-tight text-slate-900 truncate">
                  {rec.namaKlien}
                </h3>
                {rec.isHighPriority && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                    Prioritas Tinggi
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-600 mt-1.5 flex items-center gap-x-2 gap-y-1 flex-wrap tabular-nums">
                <span className="font-medium text-slate-800">{rec.pekerjaanKrt || 'Tidak bekerja'}</span>
                {rec.noTelpon && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>{rec.noTelpon}</span>
                  </>
                )}
                {rec.nik && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span title="Nomor Induk Kependudukan">NIK {rec.nik}</span>
                  </>
                )}
              </div>
            </div>

            <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border shrink-0 self-start ${getStatusClass(rec.status)}`}>
              {rec.status || 'Miskin'}
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100 flex items-start gap-2 leading-relaxed">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>
              {rec.alamatKlien}, Kel. {rec.kelurahan}, Kec. {rec.kecamatan}
            </span>
          </p>
        </div>
      </div>

      {/* CARD 2: ASSIGNMENT METADATA */}
      <div
        id="bento-metadata"
        className="col-span-1 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 flex flex-col justify-between"
      >
        <div>
          <p className="text-[11px] font-medium text-teal-300 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            Fasilitator Lapangan
          </p>
          <p className="text-lg font-bold mt-1.5 tracking-tight text-white">
            {rec.namaFasilitator || '-'}
          </p>
        </div>
        <div className="mt-6 pt-4 border-t border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Waktu Pencatatan
          </p>
          <p className="text-sm font-medium mt-1 text-slate-200 tabular-nums">
            {rec.hariTanggal || '-'}
          </p>
        </div>
      </div>

      {/* CARD 3: VERIFICATION STATUS & DOCUMENTATION */}
      <div
        id="bento-visit-verification"
        className="col-span-1 md:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col lg:flex-row gap-6 items-stretch"
      >
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Dokumentasi Hasil Verifikasi
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Kelengkapan bukti lapangan · {photoStatusText}
                </p>
              </div>

              <span
                className={`px-2.5 py-1 text-xs font-semibold rounded-md border inline-flex items-center gap-1.5 self-start sm:self-center ${
                  isVerified
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : isReverify
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {isVerified ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Sudah Dikunjungi
                  </>
                ) : isReverify ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                    Perlu Verifikasi Ulang
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Belum Dikunjungi
                  </>
                )}
              </span>
            </div>

            {isVerified ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-500">Tanggal Verifikasi</p>
                    <p className="text-slate-900 font-semibold mt-0.5 tabular-nums">{rec.tanggalPemeriksaan || rec.hariTanggal || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Nama Pendata</p>
                    <p className="text-slate-900 font-semibold mt-0.5">{rec.namaPendata || rec.namaFasilitator || 'Petugas SLRT'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Sumber Input</p>
                    <p className="text-slate-900 font-semibold mt-0.5">
                      {rec.diinputOleh === 'Warga' ? 'Mandiri Warga' : 'Admin Dinsos'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-slate-500 mb-1.5">Catatan Fasilitator</p>
                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                    {catatan || 'Telah diverifikasi sesuai standar operasional SLRT Dinas Sosial Kota Tanjungbalai.'}
                  </p>
                </div>

                {(rec.latitude || rec.longitude) && (
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-1 text-xs">
                    <div className="text-slate-600 tabular-nums">
                      <span className="text-slate-500 mr-1.5">Koordinat GPS:</span>
                      <span className="font-medium text-slate-900">
                        {rec.latitude || '-'}, {rec.longitude || '-'}
                      </span>
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${rec.latitude},${rec.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-teal-700 rounded-lg text-xs font-medium transition-colors"
                    >
                      <span>Buka di Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {userRole === 'admin' && onMarkReverification && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Minta Verifikasi Ulang
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tambahkan catatan perbaikan jika dokumentasi atau data lapangan belum lengkap.
                      </p>
                    </div>
                    <textarea
                      placeholder="Contoh: Foto depan rumah buram atau dokumen KK kurang jelas..."
                      value={reverifyNote}
                      onChange={(e) => {
                        setReverifyNote(e.target.value);
                        if (reverifyError) setReverifyError('');
                      }}
                      className="w-full bg-white border border-slate-300 text-xs p-2.5 rounded-lg outline-none focus:border-teal-700 text-slate-800 resize-none"
                      rows={2}
                    />
                    {reverifyError && (
                      <p className="text-xs text-rose-600 font-medium">{reverifyError}</p>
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
                      }}
                      className="self-end px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                    >
                      Kirim Permintaan Verifikasi Ulang
                    </button>
                  </div>
                )}
              </div>
            ) : isReverify ? (
              <div className="space-y-3 text-xs">
                <p className="text-slate-700 leading-relaxed">
                  Klien ini ditandai oleh <strong className="text-slate-900">Admin Dinas Sosial</strong> untuk verifikasi ulang lapangan karena data atau dokumentasi sebelumnya perlu dilengkapi.
                </p>
                {(() => {
                  const latestReverify = [...(rec.statusHistory || [])]
                    .reverse()
                    .find(h => h.status === 'Perlu Verifikasi Ulang');
                  if (!latestReverify) return null;
                  return (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
                      <p className="text-[11px] font-semibold text-amber-800 mb-1">Instruksi perbaikan dari Admin</p>
                      <p className="text-xs text-amber-950 leading-relaxed">
                        &ldquo;{latestReverify.note}&rdquo;
                      </p>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed space-y-2">
                <p>
                  Data rujukan berasal dari <strong className="text-slate-900">{rec.diinputOleh === 'Warga' ? 'Portal Warga' : 'Admin Dinsos'}</strong> dan saat ini menunggu kunjungan verifikasi langsung ke alamat klien.
                </p>
                <p className="text-slate-500">
                  Fasilitator bertugas memeriksa 18 indikator kelayakan serta mengunggah foto KK/KTP dan foto tampak depan rumah.
                </p>
              </div>
            )}
          </div>

          {/* Primary verification CTA */}
          {!isVerified && userRole === 'facilitator' && onVerifyVisit && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onVerifyVisit(rec)}
                className="py-2.5 px-4 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{isReverify ? 'Mulai Verifikasi Ulang' : 'Mulai Verifikasi Lapangan'}</span>
              </button>
            </div>
          )}

          {isVerified && countPhotos === 0 && onVerifyVisit && (
            <div className={`mt-5 p-3.5 border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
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
              <button
                type="button"
                onClick={() => onVerifyVisit(rec)}
                className="shrink-0 px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5 self-start sm:self-center"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Unggah Foto</span>
              </button>
            </div>
          )}

          {!isVerified && userRole !== 'facilitator' && onVerifyVisit && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Gunakan peran Fasilitator untuk verifikasi lapangan, atau input langsung sebagai Admin.
              </span>
              <button
                type="button"
                onClick={() => onVerifyVisit(rec)}
                className="shrink-0 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Input Verifikasi</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: 3-Slot Photo Proof Column */}
        <div className="w-full lg:w-[240px] shrink-0 lg:border-l lg:border-slate-100 lg:pl-6 flex flex-col gap-3">
          <h5 className="text-xs font-semibold text-slate-900">
            Berkas &amp; Foto Lapangan
          </h5>

          {[
            { label: 'Foto KK / KTP', url: fotoKk, title: 'Dokumentasi Berkas KK / KTP', icon: FileText },
            { label: 'Foto Depan Rumah', url: fotoRumah, title: 'Dokumentasi Depan Rumah', icon: Home },
            { label: 'Foto Kontrol Kunjungan', url: fotoOps, title: 'Dokumentasi Kontrol Lapangan', icon: Camera }
          ].map((slot) => {
            const SlotIcon = slot.icon;
            const resolvedUrl = slot.url ? getSafeBase64Url(slot.url) : '';
            const isFailed = resolvedUrl ? Boolean(failedUrls[resolvedUrl]) : false;
            return (
              <div key={slot.label} className="space-y-1">
                <span className="text-[11px] text-slate-500 block">{slot.label}</span>
                {resolvedUrl && !isFailed ? (
                  <div
                    onClick={() => setPreviewPhotoModal({ url: resolvedUrl, title: slot.title })}
                    className="h-20 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 relative group cursor-zoom-in hover:border-teal-600 transition-colors"
                  >
                    <img
                      src={resolvedUrl}
                      alt={slot.label}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedUrls(prev => ({ ...prev, [resolvedUrl]: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors flex items-center justify-center">
                      <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ) : resolvedUrl && isFailed ? (
                  <a
                    href={slot.url.startsWith('http') ? slot.url : resolvedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-14 bg-amber-50 rounded-lg border border-amber-200 flex items-center justify-center gap-1.5 text-amber-800 text-[11px] font-medium hover:bg-amber-100 transition-colors px-2 text-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Buka tautan foto</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onVerifyVisit && onVerifyVisit(rec)}
                    className={`w-full h-14 bg-slate-50 rounded-lg border border-dashed border-slate-300 flex items-center justify-center gap-2 text-slate-500 text-[11px] ${
                      onVerifyVisit ? 'cursor-pointer hover:border-teal-600 hover:text-teal-700 hover:bg-teal-50/40 transition-colors' : ''
                    }`}
                  >
                    <SlotIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{onVerifyVisit ? 'Unggah foto' : 'Belum tersedia'}</span>
                  </button>
                )}
              </div>
            );
          })}

          {onVerifyVisit && (
            <button
              type="button"
              onClick={() => onVerifyVisit(rec)}
              className="mt-1 w-full py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-teal-700" />
              <span>{countPhotos > 0 ? 'Perbarui Foto' : 'Unggah Foto'}</span>
            </button>
          )}
        </div>
      </div>

      {/* CARD 4: SOCIAL & ECONOMY */}
      <div
        id="bento-economy"
        className="col-span-1 md:row-span-2 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h4 className="text-sm font-bold text-slate-900">
              Ekonomi &amp; Hunian
            </h4>
            <span className="text-[11px] text-slate-500 tabular-nums">18 indikator</span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between items-center py-2.5 gap-3">
              <span className="text-slate-500">Penghasilan / bulan</span>
              <span className="font-semibold text-slate-900 text-right tabular-nums">{rec.pendapatanPerbulan || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2.5 gap-3">
              <span className="text-slate-500">Kepemilikan rumah</span>
              <span className="font-semibold text-slate-900 text-right">{rec.statusRumah || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2.5 gap-3">
              <span className="text-slate-500">Listrik / penerangan</span>
              <span className="font-semibold text-slate-900 text-right truncate max-w-[160px]" title={rec.jenisPenerangan}>
                {rec.jenisPenerangan || '-'}
              </span>
            </div>
            <div className="flex justify-between items-center py-2.5 gap-3">
              <span className="text-slate-500">Fasilitas MCK</span>
              <span className="font-semibold text-slate-900 text-right truncate max-w-[160px]" title={rec.mck}>
                {rec.mck || '-'}
              </span>
            </div>
          </div>

          {rec.indikatorSosialEkonomi && rec.indikatorSosialEkonomi.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-[11px] font-semibold text-slate-600 mb-2">Indikator Kerentanan Sosial</p>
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
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-[11px] font-semibold text-slate-600 mb-2">Kondisi Fisik Hunian</p>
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

        <div className="mt-6 pt-4 border-t border-slate-100">
          <p className="text-[11px] text-slate-500">Mewakili Kuasa</p>
          <p className="text-sm font-semibold text-slate-900 mt-0.5">{rec.namaKuasa || '-'}</p>
        </div>
      </div>

      {/* CARD 5: COMPLAINT & SERVICE REFERRAL */}
      <div
        id="bento-complaint"
        className="col-span-1 md:col-span-2 md:row-span-2 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between"
      >
        <div>
          <h4 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 mb-4">
            Uraian Pengaduan &amp; Masalah Klien
          </h4>
          <p className="text-[11px] font-medium text-slate-500 mb-1.5">
            Ringkasan keluhan hasil pendataan
          </p>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
              {rec.jenisPengaduan || 'Tidak ada uraian keluhan tertulis.'}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          <p className="text-[11px] font-medium text-slate-500 mb-2">
            Layanan yang Diusulkan
          </p>
          <div className="flex gap-2 flex-wrap">
            {(rec.jenisLayanan || '-').split(',').map((layanan, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-md text-xs font-medium"
              >
                {layanan.trim()}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* CARD 6: DOCUMENTS & ACTIVE AID */}
      <div
        id="bento-documents"
        className="col-span-1 md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-6"
      >
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            Lampiran Berkas Kependudukan
          </h4>
          <div className="flex gap-x-4 gap-y-1.5 mt-2.5 flex-wrap text-xs text-slate-700">
            {docList.length === 0 ? (
              <span className="text-slate-400">Tidak ada lampiran dokumen</span>
            ) : (
              docList.map((doc, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {doc}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="hidden sm:block w-px h-10 bg-slate-200 shrink-0" />

        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-semibold text-slate-900">
            Bantuan Sosial Terdaftar
          </h4>
          <p className="text-slate-700 text-xs font-medium mt-2">
            {rec.bantuanDiterima || 'Belum terdaftar bantuan sosial'}
          </p>
        </div>
      </div>

      {/* CARD 7: DOCUMENT & SYNC ACTIONS */}
      <div
        id="bento-actions"
        className="col-span-1 bg-white p-5 rounded-2xl border border-slate-200 flex flex-col gap-2 justify-center"
      >
        <button
          type="button"
          onClick={onPrint}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Cetak Slip Formulir</span>
        </button>

        {onDownloadPDF && (
          <button
            type="button"
            onClick={onDownloadPDF}
            className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Laporan PDF</span>
          </button>
        )}

        {onSyncSheets && (
          <button
            type="button"
            onClick={() => onSyncSheets(rec)}
            disabled={isSyncingSheets}
            className="w-full py-2 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-60 text-slate-800 font-medium rounded-lg transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isSyncingSheets ? 'Mengirim...' : 'Kirim ke Google Sheets'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCopyFormatList}
          className="w-full py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium rounded-lg transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {copiedRecordId === 'list' ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Clipboard className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span>{copiedRecordId === 'list' ? 'Format tersalin' : 'Salin Format 18 Poin'}</span>
        </button>
      </div>

      {/* CARD 8: STATUS HISTORY TIMELINE */}
      <div
        id="bento-status-history"
        className="col-span-1 md:col-span-3 bg-white p-6 rounded-2xl border border-slate-200"
      >
        <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-100">
          <Clock className="w-4 h-4 text-teal-700" />
          <h4 className="font-bold text-sm text-slate-900">
            Riwayat Status &amp; Proses Verifikasi
          </h4>
        </div>

        <div className="relative border-l border-slate-200 ml-2.5 pl-6 space-y-5">
          {rec.statusHistory && rec.statusHistory.length > 0 ? (
            rec.statusHistory.map((step, idx) => {
              const isCreated = step.status === 'Dibuat';
              const isAssigned = step.status === 'Ditugaskan';
              const isDone = step.status === 'Diverifikasi';

              const dotColor = isDone
                ? 'bg-emerald-600'
                : isAssigned
                  ? 'bg-teal-700'
                  : isCreated
                    ? 'bg-slate-900'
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

      {/* TEXT PREVIEW */}
      <div className="col-span-1 md:col-span-3">
        <p className="text-[11px] font-medium text-slate-500 mb-2">
          Pratinjau Format Teks 18 Indikator
        </p>
        <div className="max-h-28 bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-y-auto block font-mono text-[11px] text-slate-200 select-all whitespace-pre leading-relaxed">
          {listText}
        </div>
      </div>

      {/* FULL-SIZE PHOTO LIGHTBOX */}
      {previewPhotoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setPreviewPhotoModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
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
                  className="px-2.5 py-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium"
                  title="Unduh Foto"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPhotoModal(null)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-950/60 min-h-[300px]">
              <img
                src={previewPhotoModal.url}
                alt={previewPhotoModal.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="px-5 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>Klien: <strong className="text-slate-200">{rec.namaKlien}</strong></span>
              <span>ID: <strong className="text-slate-200">{rec.id}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
