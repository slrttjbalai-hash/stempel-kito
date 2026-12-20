import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, X, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import { SLRTRecord, FacilitatorUser } from '../types';

interface NikValidationOverlayProps {
  nik: string;
  type: 'client' | 'facilitator';
  records?: SLRTRecord[];
  facilitators?: FacilitatorUser[];
  editingId?: string | null;
  isVisible: boolean;
}

export default function NikValidationOverlay({
  nik,
  type,
  records = [],
  facilitators = [],
  editingId = null,
  isVisible
}: NikValidationOverlayProps) {
  const cleanNik = (nik || '').trim();
  const digitCount = cleanNik.length;

  const hasSixteenDigits = digitCount === 16;

  const isNumericOnly = useMemo(() => {
    if (digitCount === 0) return false;
    return /^\d+$/.test(cleanNik);
  }, [cleanNik, digitCount]);

  const duplicateOwner = useMemo(() => {
    if (!hasSixteenDigits) return null;

    if (type === 'client') {
      const dup = records.find(r => r.nik === cleanNik && r.id !== editingId);
      if (dup) {
        return {
          name: dup.namaKlien || 'Tanpa Nama',
          location: `Kel. ${dup.kelurahan || '-'}, Kec. ${dup.kecamatan || '-'}`,
          status: dup.statusKunjungan || 'Belum Dikunjungi'
        };
      }
    } else {
      const dup = facilitators.find(f => f.nik === cleanNik);
      if (dup) {
        return {
          name: dup.name || 'Tanpa Nama',
          location: dup.email || '-',
          status: 'Fasilitator Lapangan'
        };
      }
    }
    return null;
  }, [cleanNik, hasSixteenDigits, type, records, facilitators, editingId]);

  const isUnique = !duplicateOwner;
  const progressPercent = Math.min((digitCount / 16) * 100, 100);

  const checkList = [
    {
      label: `Panjang digit: ${digitCount} / 16`,
      isValid: hasSixteenDigits,
      description: digitCount < 16 ? `Kurang ${16 - digitCount} digit lagi` : digitCount > 16 ? 'Kelebihan digit' : 'Sesuai 16 digit KTP'
    },
    {
      label: 'Hanya karakter angka',
      isValid: digitCount > 0 && isNumericOnly,
      description: isNumericOnly ? 'Format numerik valid' : digitCount === 0 ? 'Masukkan angka saja' : 'Terdapat huruf atau simbol'
    },
    {
      label: 'Belum terdaftar di sistem',
      isValid: isUnique,
      description: isUnique ? 'NIK tersedia dan unik' : 'NIK sudah tercatat di database'
    }
  ];

  const overallStatus = useMemo(() => {
    if (digitCount === 0) return 'empty';
    if (!isNumericOnly) return 'invalid-chars';
    if (!hasSixteenDigits) return 'typing';
    if (duplicateOwner) return 'duplicate';
    return 'valid';
  }, [digitCount, isNumericOnly, hasSixteenDigits, duplicateOwner]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="relative w-full z-10 mt-2"
        >
          <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-4 text-left text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
              <span className="text-[11px] font-semibold text-slate-300">
                Validasi NIK
              </span>

              <span
                className={`text-[11px] font-medium inline-flex items-center gap-1 ${
                  overallStatus === 'valid'
                    ? 'text-emerald-400'
                    : overallStatus === 'typing'
                      ? 'text-amber-300'
                      : overallStatus === 'duplicate' || overallStatus === 'invalid-chars'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                }`}
              >
                {overallStatus === 'valid' && (<><Check className="w-3.5 h-3.5" /> Valid</>)}
                {overallStatus === 'typing' && (<><Clock className="w-3.5 h-3.5" /> Mengetik</>)}
                {overallStatus === 'duplicate' && (<><X className="w-3.5 h-3.5" /> Duplikat</>)}
                {overallStatus === 'invalid-chars' && (<><AlertTriangle className="w-3.5 h-3.5" /> Format salah</>)}
                {overallStatus === 'empty' && 'Wajib 16 digit'}
              </span>
            </div>

            <div className="mb-3.5">
              <div className="flex justify-between items-center text-[11px] text-slate-400 mb-1.5 tabular-nums">
                <span>Progres digit</span>
                <span className="font-semibold text-slate-200">{digitCount} / 16</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className={`h-full transition-all duration-200 ${
                    hasSixteenDigits && isUnique
                      ? 'bg-emerald-500'
                      : duplicateOwner
                        ? 'bg-rose-500'
                        : 'bg-teal-500'
                  }`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {checkList.map((item, id) => (
                <div key={id} className="flex gap-2.5 items-start">
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                      item.isValid
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    {item.isValid ? (
                      <Check className="w-2.5 h-2.5" />
                    ) : (
                      <span className="w-1 h-1 rounded-full bg-slate-500" />
                    )}
                  </div>
                  <div>
                    <p className={`font-medium text-[11px] tabular-nums ${item.isValid ? 'text-slate-100' : 'text-slate-400'}`}>
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {duplicateOwner && (
              <div className="mt-3 p-3 bg-rose-950/40 border border-rose-900/60 rounded-lg flex gap-2.5 items-start">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="leading-snug text-[11px]">
                  <p className="font-semibold text-rose-300">NIK sudah terdaftar</p>
                  <p className="text-slate-100 font-semibold mt-0.5">{duplicateOwner.name}</p>
                  <p className="text-slate-400">{duplicateOwner.location}</p>
                  <p className="text-slate-400 mt-0.5">
                    Status: <strong className="text-amber-400 font-medium">{duplicateOwner.status}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
