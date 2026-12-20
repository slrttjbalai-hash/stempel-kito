import React from 'react';
import { SLRTRecord } from '../types';
import { Wand2, Check, CheckCircle2, FileText } from 'lucide-react';

interface SmartParserTabProps {
  rawText: string;
  setRawText: (text: string) => void;
  parsedPreview: Partial<SLRTRecord> | null;
  parseStatusMsg: string;
  onParse: () => void;
  onApply: () => void;
  samples: { label: string; text: string }[];
}

export default function SmartParserTab({
  rawText,
  setRawText,
  parsedPreview,
  parseStatusMsg,
  onParse,
  onApply,
  samples
}: SmartParserTabProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* INPUT CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-5">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-teal-700" />
            Ekstraktor Laporan WhatsApp
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Tempel pesan laporan kunjungan dari grup WhatsApp untuk memetakan 18 parameter data klien secara otomatis ke formulir.
          </p>
        </div>

        {/* Sample loaders */}
        <div>
          <span className="text-xs font-medium text-slate-600 block mb-2">
            Contoh format laporan
          </span>
          <div className="flex gap-2 flex-wrap">
            {samples.map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRawText(sample.text)}
                className="bg-slate-50 border border-slate-200 hover:border-teal-600 hover:text-teal-800 text-slate-700 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Text Area */}
        <div>
          <label className="text-xs font-medium text-slate-700 block mb-1.5">
            Teks laporan mentah
          </label>
          <textarea
            rows={8}
            placeholder="Contoh: 1. Nama Fasilitator: Ahmad Fauzi, Kelurahan: Sijambi ..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 text-xs p-4 rounded-xl outline-none font-mono focus:border-teal-700 focus:bg-white text-slate-800 transition-colors leading-relaxed resize-y"
          />
        </div>

        {/* Action Row */}
        <div className="flex items-center justify-between flex-wrap gap-3 pt-1 border-t border-slate-100">
          {parseStatusMsg ? (
            <span className="text-xs font-medium text-teal-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
              {parseStatusMsg}
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onParse}
            className="ml-auto bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-5 py-2.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5 text-teal-300" />
            <span>Ekstrak Data</span>
          </button>
        </div>
      </div>

      {/* EXTRACTED PREVIEW CARD */}
      {parsedPreview && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 flex-wrap gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Pratinjau Hasil Ekstraksi
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Periksa kembali nilai di bawah sebelum memindahkannya ke formulir input.
              </p>
            </div>

            <button
              type="button"
              onClick={onApply}
              className="bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Gunakan di Formulir</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 text-xs bg-slate-50 p-5 rounded-xl border border-slate-200">
            {[
              { label: '1. Nama Fasilitator', value: parsedPreview.namaFasilitator },
              { label: '2. Kelurahan', value: parsedPreview.kelurahan },
              { label: '3. Kecamatan', value: parsedPreview.kecamatan },
              { label: '4. Hari / Tanggal', value: parsedPreview.hariTanggal },
              { label: '5. Nama Klien', value: parsedPreview.namaKlien, highlight: true },
              { label: '6. Pekerjaan KRT', value: parsedPreview.pekerjaanKrt || '-' },
              { label: '7. Nama Kuasa', value: parsedPreview.namaKuasa || '-' },
              { label: '8. Alamat Klien', value: parsedPreview.alamatKlien },
              { label: '9. No. Telepon', value: parsedPreview.noTelpon || '-', tabular: true },
              { label: '10. Dokumen', value: parsedPreview.dokumen || 'KK, KTP' },
              { label: '11. Status Klien', value: parsedPreview.status || 'Miskin' },
              { label: '12. Bantuan Diperoleh', value: parsedPreview.bantuanDiterima || 'Belum ada' },
              { label: '13. Status Rumah', value: parsedPreview.statusRumah || '-' },
              { label: '14. Penerangan / Listrik', value: parsedPreview.jenisPenerangan || '-' },
              { label: '15. Fasilitas MCK', value: parsedPreview.mck || '-' },
              { label: '16. Pendapatan', value: parsedPreview.pendapatanPerbulan || 'Tidak tetap', tabular: true }
            ].map((field) => (
              <div key={field.label}>
                <span className="text-[11px] text-slate-500 block mb-0.5">{field.label}</span>
                <span
                  className={`block truncate ${
                    !field.value
                      ? 'text-amber-700 font-medium'
                      : field.highlight
                        ? 'text-slate-900 font-bold'
                        : 'text-slate-800 font-medium'
                  } ${field.tabular ? 'tabular-nums' : ''}`}
                >
                  {field.value || 'Belum terdeteksi'}
                </span>
              </div>
            ))}

            <div className="md:col-span-2 border-t border-slate-200 pt-3 mt-1">
              <span className="text-[11px] text-slate-500 block mb-0.5">17. Jenis Pengaduan</span>
              <span className="text-slate-800 block leading-relaxed">
                {parsedPreview.jenisPengaduan || 'Belum terdeteksi'}
              </span>
            </div>

            <div className="md:col-span-1 border-t border-slate-200 pt-3 mt-1">
              <span className="text-[11px] text-slate-500 block mb-0.5">18. Jenis Layanan</span>
              <span className="text-teal-800 font-semibold block">
                {parsedPreview.jenisLayanan || 'Belum terdeteksi'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
