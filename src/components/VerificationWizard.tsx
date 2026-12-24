import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Save,
  CheckCircle2,
  AlertCircle,
  Camera,
  Upload,
  MapPin,
  RefreshCw,
  Trash2,
  Search,
  UserCheck,
  Calendar,
  FileText,
  Home,
  Sofa,
  Droplets,
  Zap,
  ShieldCheck,
  Edit3,
  Clock,
  Check,
  SlidersHorizontal,
  Plus,
  Users,
  ChevronDown,
  ChevronUp,
  Truck,
  SearchX,
  UserX,
  MessageSquareText
} from 'lucide-react';
import {
  DTSENFamilyMember,
  DTSENVerificationData,
  SLRTRecord,
  STATUS_KEBERADAAN_OPTIONS,
  StatusKeberadaanKeluarga,
  getSafeBase64Url,
  getStatusKeberadaanMeta
} from '../types';
import {
  DTSEN_FORM_TITLE,
  DTSEN_QUESTIONS,
  DTSEN_SECTIONS,
  DTSENQuestion
} from '../data/dtsenFormSchema';

interface VerificationWizardPayload {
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
}

interface VerificationWizardProps {
  record: SLRTRecord;
  verifierSessionName: string;
  verifierSessionRole?: string;
  initialNamaPendata: string;
  initialDate: string;
  initialNotes: string;
  initialFotoKkKtp: string;
  initialFotoDepanRumah: string;
  initialFotoKontrol: string;
  initialFotoRuangTamu?: string;
  initialFotoKamarMandi?: string;
  initialFotoRekeningListrik?: string;
  initialLat: number | null;
  initialLng: number | null;
  photoResolutionMode: 'standard' | 'high';
  onChangeResolutionMode: (mode: 'standard' | 'high') => void;
  onRefreshGPS: () => Promise<{ latitude: number; longitude: number }>;
  onOpenCamera: (targetLabel: string, callback: (photoUrl: string) => void) => void;
  onUploadFile: (file: File, callback: (photoUrl: string) => void) => void;
  onClose: () => void;
  onSubmit: (payload: VerificationWizardPayload) => Promise<void> | void;
}

interface DraftStoragePayload {
  visitId: string;
  statusKeberadaan?: StatusKeberadaanKeluarga | '';
  stepIndex: number;
  answers: Record<string, string>;
  familyMembers?: DTSENFamilyMember[];
  namaPendata: string;
  tanggalPemeriksaan: string;
  catatanPemeriksa: string;
  savedAt: string;
}

const ANGGOTA_QUESTIONS = DTSEN_QUESTIONS.filter(q => q.sectionId === 'anggota');
const ANGGOTA_QUESTION_IDS = new Set(ANGGOTA_QUESTIONS.map(q => q.id));

function createMemberId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MEM-${Date.now()}-${rand}`;
}

function createEmptyFamilyMember(): DTSENFamilyMember {
  return {
    id: createMemberId(),
    namaAnggota: '',
    answers: {}
  };
}

function cloneFamilyMembers(list: DTSENFamilyMember[]): DTSENFamilyMember[] {
  return list.map(m => ({
    id: m.id || createMemberId(),
    namaAnggota: m.namaAnggota || '',
    answers: { ...(m.answers || {}) }
  }));
}

function countMemberAnswered(member: DTSENFamilyMember): number {
  return ANGGOTA_QUESTIONS.filter(q => Boolean((member.answers[q.id] || '').trim())).length;
}

const DRAFT_KEY_PREFIX = 'stempel_kito_dtsen_draft_';

const WIZARD_STEPS = [
  ...DTSEN_SECTIONS.map(s => ({
    id: s.id,
    shortTitle: s.shortTitle,
    title: s.title,
    description: s.description,
    rangeLabel: s.rangeLabel
  })),
  {
    id: 'ringkasan',
    shortTitle: 'Ringkasan',
    title: 'Ringkasan & Simpan Hasil Verifikasi',
    description: 'Periksa seluruh identitas, status keberadaan, catatan petugas, jawaban formulir, dan foto dokumentasi sebelum disimpan ke database.',
    rangeLabel: 'Tinjauan Akhir'
  }
];

const NON_FOUND_STEPS = [
  {
    id: 'dokumentasi',
    shortTitle: 'Dokumentasi',
    title: 'Dokumentasi Kunjungan Lapangan',
    description: 'Unggah bukti foto kunjungan/kontrol lapangan dan tuliskan catatan keterangan sesuai kondisi di alamat keluarga.',
    rangeLabel: 'Bukti Kunjungan & Catatan Petugas'
  },
  {
    id: 'ringkasan',
    shortTitle: 'Ringkasan',
    title: 'Ringkasan Hasil Verifikasi',
    description: 'Periksa identitas kunjungan, status keberadaan keluarga, catatan petugas, dan dokumentasi foto sebelum disimpan.',
    rangeLabel: 'Tinjauan Akhir'
  }
];

function getStatusIcon(status: StatusKeberadaanKeluarga) {
  switch (status) {
    case 'DITEMUKAN':
      return UserCheck;
    case 'PINDAH':
      return Truck;
    case 'TIDAK DITEMUKAN':
      return SearchX;
    case 'MENOLAK DIDATA':
      return UserX;
  }
}

function generateVisitId(recordId: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  const cleanId = (recordId || 'KL').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  return `KUN-${y}${m}${d}-${cleanId}-${rand}`;
}

function formatNowWIB(): string {
  const today = new Date();
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const hrs = String(today.getHours()).padStart(2, '0');
  const mins = String(today.getMinutes()).padStart(2, '0');
  const secs = String(today.getSeconds()).padStart(2, '0');
  return `${days[today.getDay()]}, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()} Pukul ${hrs}:${mins}:${secs} WIB`;
}

function matchOptionIgnoreCase(value: string | undefined, options: string[]): string {
  if (!value) return '';
  const norm = value.trim().toUpperCase();
  const found = options.find(opt => opt.toUpperCase() === norm);
  return found || '';
}

function SearchableRadioField({
  question,
  value,
  onChange,
  error
}: {
  question: DTSENQuestion;
  value: string;
  onChange: (val: string) => void;
  error?: string;
}) {
  const [query, setQuery] = useState('');
  const options = question.options || [];

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(opt => opt.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div className="space-y-2.5">
      {value && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold truncate">{value}</span>
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] font-semibold text-teal-800 hover:text-rose-700 shrink-0 cursor-pointer"
          >
            Ubah
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={question.placeholder || 'Cari pilihan...'}
          className="w-full min-h-[44px] pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Hapus pencarian"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {filteredOptions.length === 0 ? (
          <p className="p-4 text-xs text-slate-500 text-center">
            Tidak ada pilihan yang cocok dengan &ldquo;{query}&rdquo;.
          </p>
        ) : (
          filteredOptions.map((opt) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center gap-3 text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                  selected
                    ? 'bg-teal-50 text-teal-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selected ? 'border-teal-700' : 'border-slate-300'
                  }`}
                >
                  {selected && <span className="w-2 h-2 rounded-full bg-teal-700" />}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })
        )}
      </div>
      <p className="text-[11px] text-slate-500 tabular-nums">
        Menampilkan {filteredOptions.length} dari {options.length} pilihan
      </p>
      {error && (
        <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

interface PhotoUploadCardProps {
  id: string;
  label: string;
  subtitle: string;
  required: boolean;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  error?: string;
  onCamera: () => void;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
}

function PhotoUploadCard({
  id,
  label,
  subtitle,
  required,
  value,
  icon: Icon,
  error,
  onCamera,
  onFileSelect,
  onRemove
}: PhotoUploadCardProps) {
  const previewSrc = useMemo(() => (value ? getSafeBase64Url(value) : ''), [value]);

  return (
    <div
      id={id}
      className={`rounded-2xl border p-4 bg-white transition-colors ${
        error ? 'border-rose-300 bg-rose-50/30' : value ? 'border-emerald-200' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            value ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
              {label} {required && <span className="text-rose-600">*</span>}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {subtitle} · {required ? 'Wajib' : 'Opsional'}
            </p>
          </div>
        </div>
        {value && (
          <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Siap
          </span>
        )}
      </div>

      {previewSrc ? (
        <div className="space-y-2.5">
          <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <img
              src={previewSrc}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCamera}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-teal-700" />
              Ganti via Kamera
            </button>
            <label className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              Ganti Berkas
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onFileSelect(file);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="w-full min-h-[36px] text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus Foto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCamera}
            className="min-h-[68px] px-3 py-3 rounded-xl border border-dashed border-emerald-400 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors active:scale-[0.98]"
          >
            <Camera className="w-4 h-4 text-emerald-700" />
            <span>Ambil &amp; Geotag</span>
          </button>
          <label className="min-h-[68px] px-3 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors text-center">
            <Upload className="w-4 h-4 text-slate-500" />
            <span>Unggah Galeri</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFileSelect(file);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5 mt-2.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export default function VerificationWizard({
  record,
  verifierSessionName,
  verifierSessionRole,
  initialNamaPendata,
  initialDate,
  initialNotes,
  initialFotoKkKtp,
  initialFotoDepanRumah,
  initialFotoKontrol,
  initialFotoRuangTamu = '',
  initialFotoKamarMandi = '',
  initialFotoRekeningListrik = '',
  initialLat,
  initialLng,
  photoResolutionMode,
  onChangeResolutionMode,
  onRefreshGPS,
  onOpenCamera,
  onUploadFile,
  onClose,
  onSubmit
}: VerificationWizardProps) {
  const draftKey = `${DRAFT_KEY_PREFIX}${record.id}`;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const lastAddMemberTsRef = useRef(0);

  const buildDefaultAnswers = (): Record<string, string> => {
    const existing = record.verificationForm?.answers || {};
    const q4Options = DTSEN_QUESTIONS.find(q => q.id === 'q4')?.options || [];
    const q5Options = DTSEN_QUESTIONS.find(q => q.id === 'q5')?.options || [];
    const coordsText =
      initialLat !== null && initialLng !== null
        ? `${initialLat.toFixed(6)}, ${initialLng.toFixed(6)}`
        : '';

    return {
      ...existing,
      q1: existing.q1 ?? (record.namaKlien || ''),
      q2: existing.q2 ?? (record.nik || ''),
      q4: existing.q4 ?? matchOptionIgnoreCase(record.kecamatan, q4Options),
      q5: existing.q5 ?? matchOptionIgnoreCase(record.kelurahan, q5Options),
      q8: existing.q8 ?? (record.alamatKlien || ''),
      q12: existing.q12 ?? coordsText,
      q63: existing.q63 ?? (initialNamaPendata || verifierSessionName || '')
    };
  };

  const buildDefaultFamilyMembers = (): DTSENFamilyMember[] => {
    const existingList = record.verificationForm?.familyMembers;
    if (existingList && existingList.length > 0) {
      return cloneFamilyMembers(existingList);
    }
    // Migrate legacy single Q51–Q62 answers if present on an older saved record
    const existingAnswers = record.verificationForm?.answers || {};
    const legacyAnggotaAnswers: Record<string, string> = {};
    ANGGOTA_QUESTIONS.forEach(q => {
      if (existingAnswers[q.id]) {
        legacyAnggotaAnswers[q.id] = existingAnswers[q.id];
      }
    });
    return [
      {
        id: createMemberId(),
        namaAnggota: '',
        answers: legacyAnggotaAnswers
      }
    ];
  };

  const [statusKeberadaan, setStatusKeberadaan] = useState<StatusKeberadaanKeluarga | ''>(() => {
    const raw = record.statusKeberadaan || record.verificationForm?.statusKeberadaan || '';
    const upper = String(raw).trim().toUpperCase();
    if (upper === 'DITEMUKAN' || upper === 'PINDAH' || upper === 'TIDAK DITEMUKAN' || upper === 'MENOLAK DIDATA') {
      return upper;
    }
    return '';
  });
  const [hasConfirmedStatus, setHasConfirmedStatus] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [visitId, setVisitId] = useState(
    () => record.verificationForm?.visitId || generateVisitId(record.id)
  );
  const [answers, setAnswers] = useState<Record<string, string>>(() => buildDefaultAnswers());
  const [familyMembers, setFamilyMembers] = useState<DTSENFamilyMember[]>(() => buildDefaultFamilyMembers());
  const [expandedMemberIds, setExpandedMemberIds] = useState<string[]>([]);
  const [pendingDeleteMemberId, setPendingDeleteMemberId] = useState<string | null>(null);
  const [namaPendata, setNamaPendata] = useState(initialNamaPendata || verifierSessionName || '');
  const [tanggalPemeriksaan, setTanggalPemeriksaan] = useState(initialDate || formatNowWIB());
  const [catatanPemeriksa, setCatatanPemeriksa] = useState(initialNotes || '');

  const [fotoKkKtp, setFotoKkKtp] = useState(initialFotoKkKtp || '');
  const [fotoDepanRumah, setFotoDepanRumah] = useState(initialFotoDepanRumah || '');
  const [fotoRuangTamu, setFotoRuangTamu] = useState(
    initialFotoRuangTamu || record.fotoRuangTamu || record.verificationForm?.fotoRuangTamu || ''
  );
  const [fotoKamarMandi, setFotoKamarMandi] = useState(
    initialFotoKamarMandi || record.fotoKamarMandi || record.verificationForm?.fotoKamarMandi || ''
  );
  const [fotoRekeningListrik, setFotoRekeningListrik] = useState(
    initialFotoRekeningListrik || record.fotoRekeningListrik || record.verificationForm?.fotoRekeningListrik || ''
  );
  const [fotoKontrol, setFotoKontrol] = useState(initialFotoKontrol || '');

  const [lat, setLat] = useState<number | null>(initialLat);
  const [lng, setLng] = useState<number | null>(initialLng);
  const [isRefreshingGps, setIsRefreshingGps] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableDraft, setAvailableDraft] = useState<DraftStoragePayload | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Ensure first member card starts expanded on initial mount
  useEffect(() => {
    if (expandedMemberIds.length === 0 && familyMembers.length > 0) {
      setExpandedMemberIds([familyMembers[0].id]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync live GPS prop updates into local state if user hasn't manually overwritten
  useEffect(() => {
    if (initialLat !== null) setLat(initialLat);
    if (initialLng !== null) setLng(initialLng);
  }, [initialLat, initialLng]);

  // Check if a saved draft exists for this record on open
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as DraftStoragePayload;
        if (parsed && parsed.answers) {
          setAvailableDraft(parsed);
        }
      }
    } catch {
      // ignore corrupted draft
    }
  }, [draftKey]);

  // Auto-hide toast after 3.5 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToastMessage({ type, text });
  };

  const setAnswer = (questionId: string, val: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
    if (questionId === 'q63') {
      setNamaPendata(val);
      if (errors.namaPendata) {
        setErrors(prev => {
          const next = { ...prev };
          delete next.namaPendata;
          return next;
        });
      }
    }
    if (errors[questionId]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    }
  };

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleAddFamilyMember = () => {
    const now = Date.now();
    if (now - lastAddMemberTsRef.current < 250) return;
    lastAddMemberTsRef.current = now;

    const newMember = createEmptyFamilyMember();
    setFamilyMembers(prev => [...prev, newMember]);
    setExpandedMemberIds([newMember.id]);
    showToast('success', `Anggota Keluarga ${familyMembers.length + 1} ditambahkan.`);
    setTimeout(() => {
      const el = document.getElementById(`dtsen-member-${newMember.id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleToggleMemberCard = (memberId: string) => {
    setExpandedMemberIds(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };

  const handleUpdateMemberName = (memberId: string, namaAnggota: string) => {
    setFamilyMembers(prev =>
      prev.map(m => (m.id === memberId ? { ...m, namaAnggota } : m))
    );
  };

  const handleUpdateMemberAnswer = (memberId: string, questionId: string, val: string) => {
    setFamilyMembers(prev =>
      prev.map(m =>
        m.id === memberId
          ? { ...m, answers: { ...m.answers, [questionId]: val } }
          : m
      )
    );
    clearError(`member_${memberId}_${questionId}`);
  };

  const handleConfirmDeleteMember = () => {
    if (!pendingDeleteMemberId) return;
    if (familyMembers.length <= 1) {
      setPendingDeleteMemberId(null);
      return;
    }
    const deletedIdx = familyMembers.findIndex(m => m.id === pendingDeleteMemberId);
    const updated = familyMembers.filter(m => m.id !== pendingDeleteMemberId);
    setFamilyMembers(updated);
    setExpandedMemberIds(prev => prev.filter(id => id !== pendingDeleteMemberId));
    setErrors(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (k.startsWith(`member_${pendingDeleteMemberId}_`)) {
          delete next[k];
        }
      });
      return next;
    });
    setPendingDeleteMemberId(null);
    showToast('info', `Anggota Keluarga ${deletedIdx >= 0 ? deletedIdx + 1 : ''} berhasil dihapus.`);
  };

  const isFoundFlow = statusKeberadaan === 'DITEMUKAN';
  const activeSteps = useMemo(() => (isFoundFlow ? WIZARD_STEPS : NON_FOUND_STEPS), [isFoundFlow]);
  const currentStatusMeta = useMemo(() => getStatusKeberadaanMeta(statusKeberadaan), [statusKeberadaan]);
  const docStepIndex = isFoundFlow ? 4 : 0;

  const handleConfirmStatusSelection = () => {
    if (!statusKeberadaan) {
      showToast('error', 'Silakan pilih salah satu status keberadaan keluarga terlebih dahulu.');
      return;
    }
    setErrors({});
    setStepIndex(0);
    setHasConfirmedStatus(true);
    scrollToTop();
  };

  const handleChangeStatus = () => {
    setHasConfirmedStatus(false);
    setStepIndex(0);
    setErrors({});
  };

  const handleRestoreDraft = () => {
    if (!availableDraft) return;
    setAnswers(prev => ({ ...prev, ...availableDraft.answers }));
    if (availableDraft.familyMembers && availableDraft.familyMembers.length > 0) {
      const restored = cloneFamilyMembers(availableDraft.familyMembers);
      setFamilyMembers(restored);
      setExpandedMemberIds([restored[0].id]);
    }
    if (availableDraft.visitId) setVisitId(availableDraft.visitId);
    if (availableDraft.namaPendata) setNamaPendata(availableDraft.namaPendata);
    if (availableDraft.tanggalPemeriksaan) setTanggalPemeriksaan(availableDraft.tanggalPemeriksaan);
    if (availableDraft.catatanPemeriksa !== undefined) setCatatanPemeriksa(availableDraft.catatanPemeriksa);

    const draftStatus = availableDraft.statusKeberadaan || '';
    if (draftStatus) {
      setStatusKeberadaan(draftStatus);
      setHasConfirmedStatus(true);
      const targetSteps = draftStatus === 'DITEMUKAN' ? WIZARD_STEPS : NON_FOUND_STEPS;
      if (typeof availableDraft.stepIndex === 'number' && availableDraft.stepIndex >= 0 && availableDraft.stepIndex < targetSteps.length) {
        setStepIndex(availableDraft.stepIndex);
      } else {
        setStepIndex(0);
      }
    } else if (typeof availableDraft.stepIndex === 'number' && availableDraft.stepIndex >= 0 && availableDraft.stepIndex < WIZARD_STEPS.length) {
      setStatusKeberadaan('DITEMUKAN');
      setHasConfirmedStatus(true);
      setStepIndex(availableDraft.stepIndex);
    }
    setAvailableDraft(null);
    showToast('success', 'Draf verifikasi berhasil dipulihkan.');
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
    setAvailableDraft(null);
    showToast('info', 'Draf lama dihapus.');
  };

  const handleSaveDraft = () => {
    const firstMemberAnswers = familyMembers[0]?.answers || {};
    const payload: DraftStoragePayload = {
      visitId,
      statusKeberadaan,
      stepIndex,
      answers: {
        ...answers,
        ...firstMemberAnswers,
        q63: namaPendata || answers.q63 || ''
      },
      familyMembers: cloneFamilyMembers(familyMembers),
      namaPendata,
      tanggalPemeriksaan,
      catatanPemeriksa,
      savedAt: formatNowWIB()
    };
    try {
      localStorage.setItem(draftKey, JSON.stringify(payload));
      showToast('success', isFoundFlow ? `Draf tersimpan (${familyMembers.length} anggota keluarga).` : 'Draf kunjungan berhasil disimpan.');
    } catch {
      showToast('error', 'Penyimpanan lokal penuh. Draf belum dapat disimpan.');
    }
  };

  const handleRefreshCoordinates = async () => {
    setIsRefreshingGps(true);
    try {
      const geo = await onRefreshGPS();
      setLat(geo.latitude);
      setLng(geo.longitude);
      setAnswer('q12', `${geo.latitude.toFixed(6)}, ${geo.longitude.toFixed(6)}`);
      showToast('success', 'Koordinat GPS lapangan berhasil diperbarui.');
    } catch {
      showToast('error', 'Gagal membaca GPS perangkat. Pastikan izin lokasi aktif.');
    } finally {
      setIsRefreshingGps(false);
    }
  };

  const validateStep = (idx: number): Record<string, string> => {
    const stepErrors: Record<string, string> = {};
    const step = activeSteps[idx];
    if (!step || step.id === 'ringkasan') return stepErrors;

    if (!isFoundFlow) {
      if (step.id === 'dokumentasi') {
        if (!namaPendata.trim()) {
          stepErrors.namaPendata = 'Nama petugas / pendata lapangan wajib diisi.';
          stepErrors.q63 = 'Nama petugas / pendata lapangan wajib diisi.';
        }
        if (!tanggalPemeriksaan.trim()) {
          stepErrors.tanggalPemeriksaan = 'Tanggal & waktu kunjungan wajib diisi.';
        }
        if (!fotoKontrol) {
          stepErrors.fotoKontrol = 'Foto kunjungan / kontrol lapangan wajib diambil atau diunggah.';
        }
        if (!catatanPemeriksa.trim()) {
          stepErrors.catatanPemeriksa = 'Catatan petugas lapangan wajib diisi.';
        }
      }
      return stepErrors;
    }

    if (step.id === 'anggota') {
      const requiredAnggotaQs = ANGGOTA_QUESTIONS.filter(q => q.required);
      familyMembers.forEach((member, mIdx) => {
        requiredAnggotaQs.forEach(q => {
          if (!(member.answers[q.id] || '').trim()) {
            stepErrors[`member_${member.id}_${q.id}`] = `Data Anggota Keluarga ${mIdx + 1} belum lengkap. Silakan lengkapi pertanyaan wajib.`;
          }
        });
      });
      return stepErrors;
    }

    const sectionQuestions = DTSEN_QUESTIONS.filter(q => q.sectionId === step.id && q.required);
    for (const q of sectionQuestions) {
      if (q.type === 'file') {
        if (q.photoSlot === 'fotoDepanRumah' && !fotoDepanRumah) {
          stepErrors[q.id] = 'Foto rumah tampak depan wajib diambil atau diunggah.';
        } else if (q.photoSlot === 'fotoRuangTamu' && !fotoRuangTamu) {
          stepErrors[q.id] = 'Foto ruang tamu wajib diambil atau diunggah.';
        } else if (q.photoSlot === 'fotoKamarMandi' && !fotoKamarMandi) {
          stepErrors[q.id] = 'Foto kamar mandi wajib diambil atau diunggah.';
        } else if (q.photoSlot === 'fotoRekeningListrik' && !fotoRekeningListrik) {
          stepErrors[q.id] = 'Foto rekening listrik wajib diambil atau diunggah.';
        }
      } else if (q.id === 'q63') {
        if (!(namaPendata || answers.q63 || '').trim()) {
          stepErrors.q63 = 'Nama fasilitator / pendata lapangan wajib diisi.';
          stepErrors.namaPendata = 'Nama pendata lapangan wajib diisi.';
        }
      } else if (!(answers[q.id] || '').trim()) {
        stepErrors[q.id] = `Pertanyaan no. ${q.number} wajib diisi.`;
      }
    }

    if (step.id === 'dokumentasi') {
      if (!namaPendata.trim()) {
        stepErrors.namaPendata = 'Nama pendata lapangan wajib diisi.';
        stepErrors.q63 = 'Nama fasilitator wajib diisi.';
      }
      if (!tanggalPemeriksaan.trim()) {
        stepErrors.tanggalPemeriksaan = 'Tanggal & waktu pemeriksaan wajib diisi.';
      }
      if (!fotoKkKtp) {
        stepErrors.fotoKkKtp = 'Foto KK / KTP wajib diambil atau diunggah.';
      }
      if (!catatanPemeriksa.trim()) {
        stepErrors.catatanPemeriksa = 'Catatan petugas lapangan wajib diisi.';
      }
    }

    return stepErrors;
  };

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToFirstError = (errMap: Record<string, string>) => {
    const firstKey = Object.keys(errMap)[0];
    if (!firstKey) return;
    if (firstKey.startsWith('member_')) {
      const memberIdMatch = firstKey.match(/^member_(.+)_q\d+$/);
      if (memberIdMatch && memberIdMatch[1]) {
        const badMemberId = memberIdMatch[1];
        setExpandedMemberIds(prev => (prev.includes(badMemberId) ? prev : [...prev, badMemberId]));
      }
    }
    setTimeout(() => {
      const el = document.getElementById(`dtsen-field-${firstKey}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  };

  const handleNext = () => {
    const stepErr = validateStep(stepIndex);
    if (Object.keys(stepErr).length > 0) {
      setErrors(prev => ({ ...prev, ...stepErr }));
      const firstErrMsg = Object.values(stepErr)[0];
      showToast(
        'error',
        activeSteps[stepIndex]?.id === 'anggota'
          ? firstErrMsg
          : `Lengkapi ${Object.keys(stepErr).length} kolom wajib pada tahap ini terlebih dahulu.`
      );
      scrollToFirstError(stepErr);
      return;
    }
    const nextIdx = Math.min(stepIndex + 1, activeSteps.length - 1);
    setStepIndex(nextIdx);
    scrollToTop();
  };

  const handlePrev = () => {
    const prevIdx = Math.max(stepIndex - 1, 0);
    setStepIndex(prevIdx);
    scrollToTop();
  };

  const jumpToStep = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(targetIdx, activeSteps.length - 1));
    setStepIndex(clamped);
    scrollToTop();
  };

  const handleFinalSubmit = async () => {
    if (submittingRef.current || isSubmitting) return;
    if (!statusKeberadaan) {
      setHasConfirmedStatus(false);
      showToast('error', 'Status keberadaan keluarga wajib dipilih.');
      return;
    }

    const allErrors: Record<string, string> = {};
    let firstInvalidStep = -1;
    const stepsToValidate = activeSteps.length - 1;
    for (let i = 0; i < stepsToValidate; i++) {
      const se = validateStep(i);
      if (Object.keys(se).length > 0) {
        if (firstInvalidStep === -1) firstInvalidStep = i;
        Object.assign(allErrors, se);
      }
    }

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (firstInvalidStep !== -1) {
        setStepIndex(firstInvalidStep);
        scrollToFirstError(allErrors);
      }
      showToast('error', 'Masih ada kolom wajib atau foto dokumentasi yang belum lengkap.');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const nowWIB = formatNowWIB();
      const verifiedAtValue = tanggalPemeriksaan.trim() || nowWIB;
      const cleanPendata = namaPendata.trim();

      let finalAnswers: Record<string, string>;
      let finalMembers: DTSENFamilyMember[];
      let payloadFotoKk = fotoKkKtp;
      let payloadFotoRumah = fotoDepanRumah;
      let payloadFotoRuangTamu = fotoRuangTamu;
      let payloadFotoKamarMandi = fotoKamarMandi;
      let payloadFotoRekening = fotoRekeningListrik;

      if (isFoundFlow) {
        // Preserve non-member answers + mirror Member 1 Q51–Q62 for backward compatibility
        const nonMemberAnswers: Record<string, string> = {};
        Object.entries(answers).forEach(([k, v]) => {
          if (!ANGGOTA_QUESTION_IDS.has(k)) {
            nonMemberAnswers[k] = typeof v === 'string' ? v : String(v ?? '');
          }
        });
        finalMembers = cloneFamilyMembers(familyMembers);
        finalAnswers = {
          ...nonMemberAnswers,
          ...(finalMembers[0]?.answers || {}),
          q63: cleanPendata
        };
      } else {
        // Non-DITEMUKAN: do not store empty social-economic, asset, or family member form data
        finalMembers = [];
        finalAnswers = {
          q63: cleanPendata
        };
        if (lat !== null && lng !== null) {
          finalAnswers.q12 = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        }
        payloadFotoKk = fotoKkKtp || '';
        payloadFotoRumah = fotoDepanRumah || '';
        payloadFotoRuangTamu = fotoRuangTamu || '';
        payloadFotoKamarMandi = fotoKamarMandi || '';
        payloadFotoRekening = fotoRekeningListrik || '';
      }

      const verificationForm: DTSENVerificationData = {
        visitId,
        formTitle: DTSEN_FORM_TITLE,
        statusKeberadaan,
        verifierName: verifierSessionName || cleanPendata,
        verifierRole: verifierSessionRole,
        verifiedAt: verifiedAtValue,
        updatedAt: nowWIB,
        statusPengisian: 'Selesai',
        answers: finalAnswers,
        familyMembers: finalMembers,
        ...(isFoundFlow
          ? {
              fotoRuangTamu: payloadFotoRuangTamu,
              fotoKamarMandi: payloadFotoKamarMandi,
              fotoRekeningListrik: payloadFotoRekening
            }
          : {})
      };

      await onSubmit({
        visitId,
        statusKeberadaan,
        namaPendata: cleanPendata,
        tanggalPemeriksaan: verifiedAtValue,
        catatanPemeriksa: catatanPemeriksa.trim(),
        fotoKkKtp: payloadFotoKk,
        fotoDepanRumah: payloadFotoRumah,
        fotoRuangTamu: payloadFotoRuangTamu,
        fotoKamarMandi: payloadFotoKamarMandi,
        fotoRekeningListrik: payloadFotoRekening,
        dokumentasiBukti: fotoKontrol,
        latitude: lat,
        longitude: lng,
        verificationForm
      });

      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
    } catch {
      showToast('error', 'Terjadi kesalahan saat menyimpan hasil verifikasi. Silakan coba lagi.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Completion statistics for progress & summary
  const requiredStats = useMemo(() => {
    const items = isFoundFlow
      ? [
          { key: 'q9', label: 'No. 9 · Nama Jalan', done: Boolean((answers.q9 || '').trim()), step: 0 },
          { key: 'q10', label: 'No. 10 · Nomor Rumah', done: Boolean((answers.q10 || '').trim()), step: 0 },
          { key: 'q36', label: 'No. 36 · Pengeluaran Bukan Makanan (Bulanan)', done: Boolean((answers.q36 || '').trim()), step: 1 },
          { key: 'q40', label: 'No. 40 · Pendapatan Penerimaan Lain', done: Boolean((answers.q40 || '').trim()), step: 1 },
          { key: 'q63', label: 'No. 63 · Nama Fasilitator / Pendata', done: Boolean((namaPendata || answers.q63 || '').trim()), step: 4 },
          { key: 'tanggalPemeriksaan', label: 'Tanggal & Waktu Pemeriksaan', done: Boolean(tanggalPemeriksaan.trim()), step: 4 },
          { key: 'fotoKkKtp', label: 'Foto KK / KTP', done: Boolean(fotoKkKtp), step: 4 },
          { key: 'q64', label: 'No. 64 · Foto Rumah Tampak Depan', done: Boolean(fotoDepanRumah), step: 4 },
          { key: 'q65', label: 'No. 65 · Foto Ruang Tamu', done: Boolean(fotoRuangTamu), step: 4 },
          { key: 'q66', label: 'No. 66 · Foto Kamar Mandi', done: Boolean(fotoKamarMandi), step: 4 },
          { key: 'q67', label: 'No. 67 · Foto Rekening Listrik', done: Boolean(fotoRekeningListrik), step: 4 },
          { key: 'catatanPemeriksa', label: 'Catatan Petugas Lapangan', done: Boolean(catatanPemeriksa.trim()), step: 4 }
        ]
      : [
          { key: 'namaPendata', label: 'Nama Petugas / Verifikator', done: Boolean(namaPendata.trim()), step: 0 },
          { key: 'tanggalPemeriksaan', label: 'Tanggal & Waktu Kunjungan', done: Boolean(tanggalPemeriksaan.trim()), step: 0 },
          { key: 'fotoKontrol', label: 'Foto Kunjungan / Kontrol Lapangan', done: Boolean(fotoKontrol), step: 0 },
          { key: 'catatanPemeriksa', label: 'Catatan Petugas Lapangan', done: Boolean(catatanPemeriksa.trim()), step: 0 }
        ];
    const doneCount = items.filter(i => i.done).length;
    return { items, doneCount, total: items.length };
  }, [isFoundFlow, answers, namaPendata, tanggalPemeriksaan, fotoKkKtp, fotoDepanRumah, fotoRuangTamu, fotoKamarMandi, fotoRekeningListrik, fotoKontrol, catatanPemeriksa]);

  const anggotaStats = useMemo(() => {
    const total = familyMembers.length;
    const perMember = familyMembers.map(m => {
      const answered = countMemberAnswered(m);
      return { id: m.id, answered, isComplete: answered === ANGGOTA_QUESTIONS.length };
    });
    const completeCount = perMember.filter(p => p.isComplete).length;
    const incompleteCount = total - completeCount;
    const totalSlots = total * ANGGOTA_QUESTIONS.length;
    const totalAnswered = perMember.reduce((acc, p) => acc + p.answered, 0);
    const percent = totalSlots > 0 ? Math.round((totalAnswered / totalSlots) * 100) : 0;
    return { total, completeCount, incompleteCount, totalAnswered, totalSlots, percent, perMember };
  }, [familyMembers]);

  const safeStepIndex = Math.min(stepIndex, activeSteps.length - 1);
  const currentStep = activeSteps[safeStepIndex];
  const progressPercent = Math.round(((safeStepIndex + 1) / activeSteps.length) * 100);

  const sectionQuestions = useMemo(() => {
    if (currentStep.id === 'ringkasan' || currentStep.id === 'dokumentasi' || currentStep.id === 'anggota') return [];
    return DTSEN_QUESTIONS.filter(q => q.sectionId === currentStep.id);
  }, [currentStep.id]);

  // Group questions by subGroup preserving original order
  const groupedQuestions = useMemo(() => {
    const groups: { title: string; items: DTSENQuestion[] }[] = [];
    for (const q of sectionQuestions) {
      const groupTitle = q.subGroup || currentStep.title;
      const last = groups[groups.length - 1];
      if (!last || last.title !== groupTitle) {
        groups.push({ title: groupTitle, items: [q] });
      } else {
        last.items.push(q);
      }
    }
    return groups;
  }, [sectionQuestions, currentStep.title]);

  const renderMemberQuestion = (member: DTSENFamilyMember, q: DTSENQuestion) => {
    const val = member.answers[q.id] || '';
    const errKey = `member_${member.id}_${q.id}`;
    const err = errors[errKey];

    return (
      <div
        key={`${member.id}-${q.id}`}
        id={`dtsen-field-${errKey}`}
        className={`rounded-2xl border p-4 sm:p-5 bg-white transition-colors ${
          err ? 'border-rose-300 bg-rose-50/25' : 'border-slate-200/90'
        }`}
      >
        <label className="block text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed mb-3">
          <span className="text-teal-800 tabular-nums mr-1.5">{q.number}.</span>
          {q.label}
          {q.required && <span className="text-rose-600 ml-1">*</span>}
        </label>

        {q.helperText && (
          <p className="text-[11px] text-slate-500 -mt-2 mb-3">{q.helperText}</p>
        )}

        {q.type === 'text' && (
          <input
            type="text"
            value={val}
            onChange={(e) => handleUpdateMemberAnswer(member.id, q.id, e.target.value)}
            placeholder={q.placeholder || 'Jawaban singkat...'}
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
              err
                ? 'border-rose-400 bg-white focus:border-rose-500 focus:ring-rose-500/15'
                : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
        )}

        {q.type === 'radio' && q.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {q.options.map((opt) => {
              const selected = val === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleUpdateMemberAnswer(member.id, q.id, selected ? '' : opt)}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-[13px] flex items-center gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-teal-700 bg-teal-50 text-teal-950 font-semibold'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected ? 'border-teal-700' : 'border-slate-300'
                    }`}
                  >
                    {selected && <span className="w-2 h-2 rounded-full bg-teal-700" />}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'searchable-radio' && (
          <SearchableRadioField
            question={q}
            value={val}
            onChange={(next) => handleUpdateMemberAnswer(member.id, q.id, next)}
            error={err}
          />
        )}

        {q.type !== 'searchable-radio' && err && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5 mt-2.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {err}
          </p>
        )}
      </div>
    );
  };

  const renderQuestion = (q: DTSENQuestion) => {
    const val = answers[q.id] || '';
    const err = errors[q.id];

    return (
      <div
        key={q.id}
        id={`dtsen-field-${q.id}`}
        className={`rounded-2xl border p-4 sm:p-5 bg-white transition-colors ${
          err ? 'border-rose-300 bg-rose-50/25' : 'border-slate-200/90'
        }`}
      >
        <label className="block text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed mb-3">
          <span className="text-teal-800 tabular-nums mr-1.5">{q.number}.</span>
          {q.label}
          {q.required && <span className="text-rose-600 ml-1">*</span>}
        </label>

        {q.helperText && (
          <p className="text-[11px] text-slate-500 -mt-2 mb-3">{q.helperText}</p>
        )}

        {q.type === 'text' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={val}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                placeholder={q.placeholder || 'Jawaban singkat...'}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                  err
                    ? 'border-rose-400 bg-white focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
                }`}
              />
              {q.id === 'q12' && (
                <button
                  type="button"
                  onClick={handleRefreshCoordinates}
                  disabled={isRefreshingGps}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#0f2440] hover:bg-[#17345a] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <MapPin className="w-4 h-4 text-teal-300" />
                  <span className="hidden sm:inline">{isRefreshingGps ? 'Membaca...' : 'Ambil GPS'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {q.type === 'textarea' && (
          <textarea
            rows={3}
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
            placeholder={q.placeholder || 'Tuliskan jawaban lengkap...'}
            className={`w-full px-3.5 py-3 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-y transition-colors ${
              err
                ? 'border-rose-400 bg-white focus:border-rose-500 focus:ring-rose-500/15'
                : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
        )}

        {q.type === 'radio' && q.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {q.options.map((opt) => {
              const selected = val === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswer(q.id, selected ? '' : opt)}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-[13px] flex items-center gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-teal-700 bg-teal-50 text-teal-950 font-semibold'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected ? 'border-teal-700' : 'border-slate-300'
                    }`}
                  >
                    {selected && <span className="w-2 h-2 rounded-full bg-teal-700" />}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}

            {q.allowOther && (
              <div
                className={`sm:col-span-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                  val === 'Yang lain:'
                    ? 'border-teal-700 bg-teal-50'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setAnswer(q.id, val === 'Yang lain:' ? '' : 'Yang lain:')}
                  className="w-full min-h-[32px] flex items-center gap-2.5 text-left text-xs sm:text-[13px] font-medium text-slate-800 cursor-pointer"
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      val === 'Yang lain:' ? 'border-teal-700' : 'border-slate-300'
                    }`}
                  >
                    {val === 'Yang lain:' && <span className="w-2 h-2 rounded-full bg-teal-700" />}
                  </span>
                  <span>Yang lain:</span>
                </button>
                {val === 'Yang lain:' && (
                  <input
                    type="text"
                    value={answers[`${q.id}_other`] || ''}
                    onChange={(e) => setAnswer(`${q.id}_other`, e.target.value)}
                    placeholder="Sebutkan jenis lantai lainnya..."
                    className="mt-2.5 w-full min-h-[42px] px-3 py-2 rounded-lg border border-teal-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {q.type === 'searchable-radio' && (
          <SearchableRadioField
            question={q}
            value={val}
            onChange={(next) => setAnswer(q.id, next)}
            error={err}
          />
        )}

        {q.type !== 'searchable-radio' && err && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5 mt-2.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {err}
          </p>
        )}
      </div>
    );
  };

  if (!hasConfirmedStatus) {
    return (
      <div
        id="verifier-modal"
        className="fixed inset-0 z-50 flex flex-col bg-[#eef3f8] md:bg-slate-950/60 md:backdrop-blur-xs md:items-center md:justify-center md:p-5 animate-fadeIn font-sans"
      >
        <div className="w-full h-full md:h-auto md:max-h-[92vh] md:max-w-3xl bg-[#f4f7fb] md:rounded-3xl md:shadow-2xl md:border md:border-slate-200/80 flex flex-col overflow-hidden">
          <header className="shrink-0 bg-gradient-to-r from-[#0c213d] via-[#11365c] to-[#0f6b69] text-white px-5 py-4 sm:px-6 sm:py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-teal-200/95 leading-none">
                  Verifikasi Kunjungan Fisik Lapangan · STEMPEL KITO
                </p>
                <h2 className="text-base sm:text-xl font-bold tracking-tight text-white mt-1.5 leading-snug">
                  VERIFIKASI STATUS KEBERADAAN KELUARGA
                </h2>
                <p className="text-xs text-slate-200/90 mt-1 tabular-nums">
                  ID Kunjungan: {visitId} · Kel. {record.kelurahan}, Kec. {record.kecamatan}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                aria-label="Tutup verifikasi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6 space-y-5">
            {availableDraft && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-950">
                  <p className="font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-700" />
                    Draf pengisian ditemukan
                  </p>
                  <p className="text-amber-800 mt-0.5 tabular-nums">
                    Terakhir disimpan: {availableDraft.savedAt}
                    {availableDraft.statusKeberadaan ? ` · Status: ${availableDraft.statusKeberadaan}` : ''}
                    {` · Tahap ${availableDraft.stepIndex + 1}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    Abaikan
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreDraft}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Pulihkan Draf
                  </button>
                </div>
              </div>
            )}

            {/* Identitas Singkat Klien */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
              <div>
                <span className="text-[11px] text-slate-500 block">Nama Kepala Keluarga</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">{record.namaKlien || '-'}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Alamat Kunjungan</span>
                <span className="font-semibold text-slate-800 mt-0.5 block leading-snug">{record.alamatKlien || '-'}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Petugas / Verifikator</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{verifierSessionName || namaPendata || '-'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Status Keberadaan Keluarga di Lapangan <span className="text-rose-600">*</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Alur formulir berikutnya akan menyesuaikan otomatis dengan status yang Anda pilih.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STATUS_KEBERADAAN_OPTIONS.map((opt) => {
                  const Icon = getStatusIcon(opt.value);
                  const selected = statusKeberadaan === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusKeberadaan(opt.value)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3.5 active:scale-[0.99] ${
                        selected
                          ? opt.cardActiveClass
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${opt.iconBgClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{opt.label}</span>
                          <span
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected ? 'border-[#0f2440] bg-[#0f2440]' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3 text-white" />}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {opt.description}
                        </p>
                        <p className="text-[11px] font-semibold text-teal-800 mt-2">
                          {opt.value === 'DITEMUKAN'
                            ? 'Alur lengkap (6 tahap formulir DTSEN + foto)'
                            : 'Alur ringkas (Foto kunjungan + catatan petugas)'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {toastMessage && (
              <div
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  toastMessage.type === 'error'
                    ? 'bg-rose-700 text-white'
                    : toastMessage.type === 'success'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#0f2440] text-white'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{toastMessage.text}</span>
              </div>
            )}
          </div>

          <footer className="shrink-0 bg-white border-t border-slate-200 px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmStatusSelection}
              disabled={!statusKeberadaan}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
            >
              <span>Lanjutkan Verifikasi</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div
      id="verifier-modal"
      className="fixed inset-0 z-50 flex flex-col bg-[#eef3f8] md:bg-slate-950/60 md:backdrop-blur-xs md:items-center md:justify-center md:p-5 animate-fadeIn font-sans"
    >
      {/* Full-screen on mobile, spacious centered workspace on desktop */}
      <div className="w-full h-full md:h-[94vh] md:max-w-5xl bg-[#f4f7fb] md:rounded-3xl md:shadow-2xl md:border md:border-slate-200/80 flex flex-col overflow-hidden">
        {/* TOP HEADER + PROGRESS */}
        <header className="shrink-0 bg-gradient-to-r from-[#0c213d] via-[#11365c] to-[#0f6b69] text-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-teal-200/95 leading-none">
                Audit Lapangan · {DTSEN_FORM_TITLE}
              </p>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white mt-1 leading-snug truncate">
                Verifikasi Kunjungan Fisik — {record.namaKlien}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <p className="text-[11px] text-slate-200/90 truncate tabular-nums">
                  ID Kunjungan: {visitId} · Kel. {record.kelurahan}, Kec. {record.kecamatan}
                </p>
                {currentStatusMeta && (
                  <button
                    type="button"
                    onClick={handleChangeStatus}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold text-white cursor-pointer transition-colors"
                    title="Klik untuk mengubah status keberadaan keluarga"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${currentStatusMeta.dotClass}`} />
                    <span>{currentStatusMeta.label}</span>
                    <span className="text-teal-200 font-medium underline ml-0.5">Ubah</span>
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCancelConfirm(true)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              aria-label="Tutup formulir verifikasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-3.5">
            <div className="flex items-center justify-between text-[11px] text-teal-100 mb-1.5 tabular-nums">
              <span className="font-semibold">
                Tahap {safeStepIndex + 1} dari {activeSteps.length}: {currentStep.shortTitle}
              </span>
              <span>
                Wajib selesai: {requiredStats.doneCount}/{requiredStats.total} · {progressPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-emerald-300 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Desktop clickable step rail */}
          <nav
            className={`hidden md:grid gap-2 mt-3.5 ${isFoundFlow ? 'grid-cols-6' : 'grid-cols-2 max-w-md'}`}
            aria-label="Tahapan verifikasi"
          >
            {activeSteps.map((step, idx) => {
              const isActive = idx === safeStepIndex;
              const isPast = idx < safeStepIndex;
              const stepHasErrors = requiredStats.items.some(i => i.step === idx && errors[i.key]);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={`px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                    isActive
                      ? 'bg-white text-[#0c213d] font-bold shadow-xs'
                      : stepHasErrors
                        ? 'bg-rose-500/25 text-rose-100 hover:bg-rose-500/35'
                        : isPast
                          ? 'bg-white/15 text-white hover:bg-white/25'
                          : 'bg-white/8 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      isActive
                        ? 'bg-[#0f6b69] text-white'
                        : stepHasErrors
                          ? 'bg-rose-400 text-slate-950'
                          : isPast
                            ? 'bg-emerald-300 text-[#0c213d]'
                            : 'bg-white/15 text-white'
                    }`}
                  >
                    {isPast && !stepHasErrors ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span className="truncate">{step.shortTitle}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* SCROLLABLE FORM BODY */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Restore Draft Notice */}
            {availableDraft && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-950">
                  <p className="font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-700" />
                    Draf pengisian ditemukan
                  </p>
                  <p className="text-amber-800 mt-0.5 tabular-nums">
                    Terakhir disimpan: {availableDraft.savedAt} · Tahap {availableDraft.stepIndex + 1}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    Abaikan
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreDraft}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Pulihkan Draf
                  </button>
                </div>
              </div>
            )}

            {/* Mobile horizontal compact step jump strip */}
            <div className="flex md:hidden gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {activeSteps.map((step, idx) => {
                const isActive = idx === safeStepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    className={`min-h-[36px] px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#0f2440] text-white'
                        : idx < safeStepIndex
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {idx + 1}. {step.shortTitle}
                  </button>
                );
              })}
            </div>

            {/* Section Title Header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
              <p className="text-[11px] font-semibold text-teal-700 tabular-nums">
                {currentStep.rangeLabel}
              </p>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                {currentStep.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {currentStep.description}
              </p>
            </div>

            {/* Auto-populated Client & Verifier Context Card on Step 1 */}
            {stepIndex === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <p className="text-xs font-bold text-slate-900">Data Klien &amp; Verifikator Terdeteksi Otomatis</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <span className="text-[11px] text-slate-500 block">Nama Klien</span>
                    <span className="font-bold text-slate-900 mt-0.5 block">{record.namaKlien}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <span className="text-[11px] text-slate-500 block">NIK Terdaftar</span>
                    <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                      {record.nik || '-'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <span className="text-[11px] text-slate-500 block">Verifikator Login</span>
                    <span className="font-bold text-slate-900 mt-0.5 block">
                      {verifierSessionName || namaPendata || '-'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <span className="text-[11px] text-slate-500 block">Waktu Kunjungan</span>
                    <span className="font-semibold text-slate-900 mt-0.5 block tabular-nums leading-snug">
                      {tanggalPemeriksaan}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tanda <span className="text-rose-600 font-bold">*</span> menunjukkan pertanyaan wajib diisi. Seluruh data disimpan secara aman di database internal STEMPEL KITO.
                </p>
              </div>
            )}

            {/* STEPS 1–3: DYNAMIC VERBATIM GOOGLE FORM SECTIONS */}
            {currentStep.id !== 'dokumentasi' && currentStep.id !== 'ringkasan' && currentStep.id !== 'anggota' && (
              <div className="space-y-6">
                {groupedQuestions.map((group) => (
                  <div key={group.title} className="space-y-3.5">
                    {groupedQuestions.length > 1 && (
                      <h4 className="text-xs font-bold text-slate-700 px-1 pt-1">
                        {group.title}
                      </h4>
                    )}
                    <div className={`grid gap-3.5 ${currentStep.id === 'aset' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                      {group.items.map(renderQuestion)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STEP 4: REPEATABLE ANGGOTA KELUARGA (Q51–Q62) */}
            {currentStep.id === 'anggota' && (
              <div className="space-y-4">
                {/* Dynamic Summary Counter Bar + Top Add Button */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                          Anggota Keluarga ({anggotaStats.total} orang)
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {anggotaStats.totalAnswered} dari {anggotaStats.totalSlots} isian pertanyaan 51–62 terisi
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddFamilyMember}
                      className="min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.98] shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Anggota Keluarga</span>
                    </button>
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                      <span className="text-[11px] text-slate-500 block">Total Anggota</span>
                      <span className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
                        {anggotaStats.total} orang
                      </span>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2.5">
                      <span className="text-[11px] text-emerald-700 block">Lengkap</span>
                      <span className="text-sm sm:text-base font-bold text-emerald-800 mt-0.5 block">
                        {anggotaStats.completeCount} orang
                      </span>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-2.5">
                      <span className="text-[11px] text-amber-800 block">Belum Lengkap</span>
                      <span className="text-sm sm:text-base font-bold text-amber-900 mt-0.5 block">
                        {anggotaStats.incompleteCount} orang
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-600 mb-1.5 tabular-nums">
                      <span className="font-medium">Persentase penyelesaian tahap anggota keluarga</span>
                      <span className="font-bold text-teal-800">{anggotaStats.percent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${anggotaStats.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Accordion List of Family Members */}
                <div className="space-y-3.5">
                  {familyMembers.map((member, mIdx) => {
                    const isExpanded = expandedMemberIds.includes(member.id);
                    const answeredCount = countMemberAnswered(member);
                    const isComplete = answeredCount === ANGGOTA_QUESTIONS.length;
                    const relation = member.answers.q54 || '';
                    const memberHasErr = Object.keys(errors).some(k => k.startsWith(`member_${member.id}_`));

                    // Group Q51–Q62 by subGroup preserving original order
                    const memberGroups: { title: string; items: DTSENQuestion[] }[] = [];
                    for (const q of ANGGOTA_QUESTIONS) {
                      const title = q.subGroup || 'Keterangan Anggota Keluarga';
                      const last = memberGroups[memberGroups.length - 1];
                      if (!last || last.title !== title) {
                        memberGroups.push({ title, items: [q] });
                      } else {
                        last.items.push(q);
                      }
                    }

                    return (
                      <div
                        key={member.id}
                        id={`dtsen-member-${member.id}`}
                        className={`bg-white rounded-2xl border overflow-hidden transition-colors ${
                          memberHasErr
                            ? 'border-rose-300'
                            : isExpanded
                              ? 'border-teal-300 shadow-xs'
                              : 'border-slate-200'
                        }`}
                      >
                        {/* Accordion Card Header */}
                        <div className="p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
                          <button
                            type="button"
                            onClick={() => handleToggleMemberCard(member.id)}
                            className="flex items-start sm:items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <div
                              className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                                isComplete
                                  ? 'bg-emerald-600 text-white'
                                  : memberHasErr
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-[#0f2440] text-white'
                              }`}
                            >
                              {isComplete ? <Check className="w-4 h-4" /> : mIdx + 1}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-slate-900 leading-snug break-words">
                                Anggota Keluarga {mIdx + 1}
                                {relation ? ` — ${relation}` : ''}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600 mt-0.5 tabular-nums">
                                <span>{member.namaAnggota.trim() || 'Nama belum diisi'}</span>
                                <span aria-hidden="true">·</span>
                                <span className={isComplete ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                                  {isComplete ? 'Lengkap' : 'Belum lengkap'} ({answeredCount}/{ANGGOTA_QUESTIONS.length})
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0 justify-end">
                            <button
                              type="button"
                              onClick={() => handleToggleMemberCard(member.id)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              <span>{isExpanded ? 'Tutup Detail' : 'Buka Detail'}</span>
                            </button>
                            {familyMembers.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteMemberId(member.id)}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                aria-label={`Hapus Anggota Keluarga ${mIdx + 1}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Hapus</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Accordion Card Body */}
                        {isExpanded && (
                          <div className="p-4 sm:p-5 border-t border-slate-200 space-y-5 bg-[#f8fafc]">
                            {/* Supporting identity field (does not alter Q51–Q62 numbering) */}
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <label className="block text-xs font-bold text-slate-900 mb-1.5">
                                Nama Anggota Keluarga
                                <span className="font-normal text-slate-500 ml-1.5">
                                  (Identitas pendukung · tidak mengubah penomoran 51–62)
                                </span>
                              </label>
                              <input
                                type="text"
                                value={member.namaAnggota}
                                onChange={(e) => handleUpdateMemberName(member.id, e.target.value)}
                                placeholder={`Contoh: Nama lengkap anggota keluarga ke-${mIdx + 1}`}
                                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 text-sm text-slate-900"
                              />
                              <p className="text-[11px] text-slate-500 mt-1.5">
                                ID Anggota: <span className="font-mono">{member.id}</span> · Jawaban setiap anggota tersimpan terpisah.
                              </p>
                            </div>

                            {memberGroups.map(group => (
                              <div key={`${member.id}-${group.title}`} className="space-y-3">
                                <h5 className="text-xs font-bold text-slate-700 px-1">
                                  {group.title}
                                </h5>
                                <div className="grid grid-cols-1 gap-3">
                                  {group.items.map(q => renderMemberQuestion(member, q))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Add Family Member Button */}
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="min-h-[48px] w-full rounded-2xl border-2 border-dashed border-teal-400 bg-teal-50/70 hover:bg-teal-100/70 text-teal-900 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Anggota Keluarga</span>
                </button>
              </div>
            )}

            {/* STEP 5: DOKUMENTASI, GPS, KAMERA & FIELD REPORT */}
            {currentStep.id === 'dokumentasi' && (
              <div className="space-y-5">
                {/* 63. Nama Fasilitator / Pendata & Tanggal Pemeriksaan */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div id="dtsen-field-q63">
                    <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                      <UserCheck className="w-4 h-4 text-teal-700" />
                      <span>63. NAMA FASILITATOR / Pendata Lapangan <span className="text-rose-600">*</span></span>
                    </label>
                    <input
                      type="text"
                      value={namaPendata}
                      onChange={(e) => {
                        setNamaPendata(e.target.value);
                        setAnswer('q63', e.target.value);
                        clearError('namaPendata');
                      }}
                      placeholder="Nama lengkap fasilitator lapangan"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                        errors.namaPendata || errors.q63
                          ? 'border-rose-400 bg-rose-50/30 focus:ring-rose-500/15'
                          : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
                      }`}
                    />
                    {(errors.namaPendata || errors.q63) && (
                      <p className="text-xs font-medium text-rose-600 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.namaPendata || errors.q63}
                      </p>
                    )}
                  </div>

                  <div id="dtsen-field-tanggalPemeriksaan">
                    <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                      <Calendar className="w-4 h-4 text-teal-700" />
                      <span>Tanggal &amp; Waktu Pemeriksaan Fisik <span className="text-rose-600">*</span></span>
                    </label>
                    <input
                      type="text"
                      value={tanggalPemeriksaan}
                      onChange={(e) => {
                        setTanggalPemeriksaan(e.target.value);
                        clearError('tanggalPemeriksaan');
                      }}
                      placeholder="Hari, Tanggal Bulan Tahun Pukul HH:MM WIB"
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                        errors.tanggalPemeriksaan
                          ? 'border-rose-400 bg-rose-50/30 focus:ring-rose-500/15'
                          : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
                      }`}
                    />
                    {errors.tanggalPemeriksaan && (
                      <p className="text-xs font-medium text-rose-600 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.tanggalPemeriksaan}
                      </p>
                    )}
                  </div>
                </div>

                {/* Camera & Compression Settings */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-teal-700" />
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">Konfigurasi Kamera &amp; Kompresi Foto</h4>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                      Mode: {photoResolutionMode === 'high' ? 'HD' : 'Standar'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onChangeResolutionMode('standard')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        photoResolutionMode === 'standard'
                          ? 'border-teal-700 bg-teal-50 text-teal-950'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <p className="text-xs font-bold">Kualitas Standar (~28 KB/foto)</p>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        Resolusi 480px, sangat ringan untuk area minim sinyal.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeResolutionMode('high')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        photoResolutionMode === 'high'
                          ? 'border-teal-700 bg-teal-50 text-teal-950'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <p className="text-xs font-bold">Klaritas Tinggi / HD (~33–45 KB/foto)</p>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        Resolusi lebih tinggi agar teks KTP/KK dan rekening listrik jelas.
                      </p>
                    </button>
                  </div>
                  <div className="pt-1">
                    <div className="flex justify-between text-[11px] text-slate-600 mb-1 tabular-nums">
                      <span>Estimasi beban penyimpanan per foto</span>
                      <span className={`font-semibold ${photoResolutionMode === 'high' ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {photoResolutionMode === 'high' ? 'Sedang (~33–45 KB)' : 'Sangat Ringan (~28 KB)'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          photoResolutionMode === 'high' ? 'w-[65%] bg-amber-500' : 'w-[25%] bg-emerald-600'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* All Required & Optional Field Photos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {isFoundFlow && (
                    <>
                  <PhotoUploadCard
                    id="dtsen-field-fotoKkKtp"
                    label="Foto KK / KTP"
                    subtitle="Dokumen kependudukan asli klien"
                    required
                    value={fotoKkKtp}
                    icon={FileText}
                    error={errors.fotoKkKtp}
                    onCamera={() =>
                      onOpenCamera('Foto Kartu Keluarga / KTP', (url) => {
                        setFotoKkKtp(url);
                        clearError('fotoKkKtp');
                      })
                    }
                    onFileSelect={(file) =>
                      onUploadFile(file, (url) => {
                        setFotoKkKtp(url);
                        clearError('fotoKkKtp');
                      })
                    }
                    onRemove={() => setFotoKkKtp('')}
                  />

                  <PhotoUploadCard
                    id="dtsen-field-q64"
                    label="64. FOTO RUMAH TAMPAK DEPAN"
                    subtitle="Tampak keseluruhan bagian depan hunian"
                    required
                    value={fotoDepanRumah}
                    icon={Home}
                    error={errors.q64}
                    onCamera={() =>
                      onOpenCamera('Foto Rumah Tampak Depan', (url) => {
                        setFotoDepanRumah(url);
                        clearError('q64');
                      })
                    }
                    onFileSelect={(file) =>
                      onUploadFile(file, (url) => {
                        setFotoDepanRumah(url);
                        clearError('q64');
                      })
                    }
                    onRemove={() => setFotoDepanRumah('')}
                  />

                  <PhotoUploadCard
                    id="dtsen-field-q65"
                    label="65. FOTO RUANG TAMU"
                    subtitle="Kondisi lantai, dinding, dan isi ruang tamu"
                    required
                    value={fotoRuangTamu}
                    icon={Sofa}
                    error={errors.q65}
                    onCamera={() =>
                      onOpenCamera('Foto Ruang Tamu', (url) => {
                        setFotoRuangTamu(url);
                        clearError('q65');
                      })
                    }
                    onFileSelect={(file) =>
                      onUploadFile(file, (url) => {
                        setFotoRuangTamu(url);
                        clearError('q65');
                      })
                    }
                    onRemove={() => setFotoRuangTamu('')}
                  />

                  <PhotoUploadCard
                    id="dtsen-field-q66"
                    label="66. FOTO KAMAR MANDI"
                    subtitle="Kondisi fasilitas MCK dan sanitasi rumah"
                    required
                    value={fotoKamarMandi}
                    icon={Droplets}
                    error={errors.q66}
                    onCamera={() =>
                      onOpenCamera('Foto Kamar Mandi', (url) => {
                        setFotoKamarMandi(url);
                        clearError('q66');
                      })
                    }
                    onFileSelect={(file) =>
                      onUploadFile(file, (url) => {
                        setFotoKamarMandi(url);
                        clearError('q66');
                      })
                    }
                    onRemove={() => setFotoKamarMandi('')}
                  />

                  <PhotoUploadCard
                    id="dtsen-field-q67"
                    label="67. FOTO REKENING LISTRIK"
                    subtitle="Struk tagihan atau token/meteran PLN terakhir"
                    required
                    value={fotoRekeningListrik}
                    icon={Zap}
                    error={errors.q67}
                    onCamera={() =>
                      onOpenCamera('Foto Rekening Listrik', (url) => {
                        setFotoRekeningListrik(url);
                        clearError('q67');
                      })
                    }
                    onFileSelect={(file) =>
                      onUploadFile(file, (url) => {
                        setFotoRekeningListrik(url);
                        clearError('q67');
                      })
                    }
                    onRemove={() => setFotoRekeningListrik('')}
                  />
                    </>
                  )}

                  <div className={isFoundFlow ? '' : 'md:col-span-2'}>
                    <PhotoUploadCard
                      id="dtsen-field-fotoKontrol"
                      label={isFoundFlow ? 'Foto Kunjungan / Kontrol Lapangan' : 'Foto Kunjungan / Kontrol Lapangan'}
                      subtitle={
                        isFoundFlow
                          ? 'Bukti tambahan pertemuan/aktivitas verifikasi di lokasi'
                          : `Bukti wajib petugas sudah mendatangi alamat untuk status ${statusKeberadaan}`
                      }
                      required={!isFoundFlow}
                      value={fotoKontrol}
                      icon={Camera}
                      error={errors.fotoKontrol}
                      onCamera={() =>
                        onOpenCamera('Foto Kunjungan / Kontrol Lapangan', (url) => {
                          setFotoKontrol(url);
                          clearError('fotoKontrol');
                        })
                      }
                      onFileSelect={(file) =>
                        onUploadFile(file, (url) => {
                          setFotoKontrol(url);
                          clearError('fotoKontrol');
                        })
                      }
                      onRemove={() => setFotoKontrol('')}
                    />
                  </div>
                </div>

                {/* GPS Location Card */}
                <div className="bg-[#0f2440] text-white rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-teal-300" />
                      <h4 className="text-xs sm:text-sm font-bold">Koordinat Lokasi Geotagging GPS</h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshCoordinates}
                      disabled={isRefreshingGps}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingGps ? 'animate-spin' : ''}`} />
                      {isRefreshingGps ? 'Memperbarui...' : 'Segarkan GPS'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <span className="text-[11px] text-slate-300 block">Latitude</span>
                      <span className="font-mono text-sm font-bold text-white mt-0.5 block">
                        {lat !== null ? lat.toFixed(6) : 'Belum terdeteksi'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <span className="text-[11px] text-slate-300 block">Longitude</span>
                      <span className="font-mono text-sm font-bold text-white mt-0.5 block">
                        {lng !== null ? lng.toFixed(6) : 'Belum terdeteksi'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Koordinat GPS direkam saat Anda memberikan izin lokasi di browser agar posisi fisik rumah tercatat akurat.
                  </p>
                </div>

                {/* Catatan Petugas Lapangan */}
                <div
                  id="dtsen-field-catatanPemeriksa"
                  className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-3 ${
                    errors.catatanPemeriksa ? 'border-rose-300 bg-rose-50/25' : 'border-slate-200'
                  }`}
                >
                  <label className="text-xs sm:text-sm font-bold text-slate-900 block">
                    Catatan Petugas Lapangan <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={catatanPemeriksa}
                    onChange={(e) => {
                      setCatatanPemeriksa(e.target.value);
                      clearError('catatanPemeriksa');
                    }}
                    placeholder={
                      currentStatusMeta?.notePlaceholder ||
                      'Tuliskan ringkasan hasil kunjungan serta temuan penting di lapangan...'
                    }
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 text-sm text-slate-900 resize-y leading-relaxed"
                  />
                  <div className="flex flex-wrap gap-2">
                    {(currentStatusMeta?.templates || []).map((snippet, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setCatatanPemeriksa(snippet);
                          clearError('catatanPemeriksa');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium text-left cursor-pointer transition-colors"
                      >
                        + Template {idx + 1}
                      </button>
                    ))}
                  </div>
                  {errors.catatanPemeriksa && (
                    <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.catatanPemeriksa}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: SUMMARY & CONFIRMATION */}
            {currentStep.id === 'ringkasan' && (
              <div className="space-y-5">
                {/* Completion Checklist */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-teal-700" />
                      Pemeriksaan Kelengkapan Wajib
                    </h4>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        requiredStats.doneCount === requiredStats.total ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {requiredStats.doneCount} / {requiredStats.total} lengkap
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {requiredStats.items.map(item => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => jumpToStep(item.step)}
                        className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          item.done
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {item.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span className="truncate font-medium">{item.label}</span>
                        </span>
                        {!item.done && (
                          <span className="text-[11px] font-bold underline shrink-0">Lengkapi</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visit Metadata Summary */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-900">Ringkasan Identitas Kunjungan</span>
                    {currentStatusMeta && (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${currentStatusMeta.badgeClass}`}>
                        <span className={`w-2 h-2 rounded-full ${currentStatusMeta.dotClass}`} />
                        {currentStatusMeta.label}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <span className="text-slate-500 block">Nama Kepala Keluarga</span>
                      <span className="font-bold text-slate-900 mt-0.5 block">{record.namaKlien}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">ID Kunjungan</span>
                      <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">{visitId}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Status Keberadaan Keluarga</span>
                      <span className="font-bold text-slate-900 mt-0.5 block">{statusKeberadaan || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Alamat Keluarga</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block leading-snug">
                        {record.alamatKlien || '-'} (Kel. {record.kelurahan}, Kec. {record.kecamatan})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Nama Petugas / Verifikator</span>
                      <span className="font-bold text-slate-900 mt-0.5 block">{namaPendata || verifierSessionName || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Tanggal &amp; Waktu Kunjungan</span>
                      <span className="font-semibold text-slate-900 mt-0.5 block tabular-nums">{tanggalPemeriksaan || '-'}</span>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <span className="text-slate-500 block">Koordinat GPS</span>
                      <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                        {lat !== null && lng !== null ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Belum tersedia'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Editable CATATAN PETUGAS LAPANGAN on Ringkasan */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                      <MessageSquareText className="w-4 h-4 text-teal-700" />
                      CATATAN PETUGAS LAPANGAN
                    </h4>
                    <span className="text-[11px] font-medium text-slate-500">
                      Dapat diedit langsung sebelum disimpan
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={catatanPemeriksa}
                    onChange={(e) => {
                      setCatatanPemeriksa(e.target.value);
                      clearError('catatanPemeriksa');
                    }}
                    placeholder={
                      currentStatusMeta?.notePlaceholder ||
                      'Tuliskan keterangan tambahan mengenai hasil kunjungan lapangan...'
                    }
                    className={`w-full px-3.5 py-3 rounded-xl border text-sm text-slate-900 resize-y leading-relaxed focus:outline-none focus:ring-2 ${
                      errors.catatanPemeriksa
                        ? 'border-rose-400 bg-rose-50/25 focus:ring-rose-500/15'
                        : 'border-slate-300 bg-slate-50/70 focus:bg-white focus:border-teal-700 focus:ring-teal-700/15'
                    }`}
                  />
                  {errors.catatanPemeriksa && (
                    <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.catatanPemeriksa}
                    </p>
                  )}
                </div>

                {/* Photo Summary Grid */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900">Ringkasan Dokumentasi Foto</h4>
                    <button
                      type="button"
                      onClick={() => jumpToStep(docStepIndex)}
                      className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Ubah Foto
                    </button>
                  </div>
                  <div className={`grid gap-3 ${isFoundFlow ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 max-w-lg'}`}>
                    {(isFoundFlow
                      ? [
                          { label: 'Foto KK / KTP', src: fotoKkKtp },
                          { label: '64. Rumah Depan', src: fotoDepanRumah },
                          { label: '65. Ruang Tamu', src: fotoRuangTamu },
                          { label: '66. Kamar Mandi', src: fotoKamarMandi },
                          { label: '67. Rekening Listrik', src: fotoRekeningListrik },
                          { label: 'Foto Kunjungan / Kontrol', src: fotoKontrol }
                        ]
                      : [
                          { label: 'Foto Kunjungan / Kontrol Lapangan (Wajib)', src: fotoKontrol }
                        ]
                    ).map(p => {
                      const resolved = p.src ? getSafeBase64Url(p.src) : '';
                      return (
                        <div key={p.label} className="space-y-1.5">
                          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                            {resolved ? (
                              <img src={resolved} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">Kosong</span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700 truncate">{p.label}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section-by-Section Answer Review (Sections 1–3) — Only for DITEMUKAN */}
                {isFoundFlow && DTSEN_SECTIONS.slice(0, 3).map((sec, sIdx) => {
                  const secQs = DTSEN_QUESTIONS.filter(q => q.sectionId === sec.id);
                  const answeredCount = secQs.filter(q => (answers[q.id] || '').trim()).length;
                  return (
                    <div key={sec.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{sec.title}</h4>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {answeredCount} dari {secQs.length} pertanyaan terjawab
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => jumpToStep(sIdx)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-teal-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                      </div>
                      <dl className="divide-y divide-slate-100 text-xs">
                        {secQs.map(q => {
                          let displayVal = answers[q.id] || '';
                          if (q.allowOther && displayVal === 'Yang lain:' && answers[`${q.id}_other`]) {
                            displayVal = `Yang lain: ${answers[`${q.id}_other`]}`;
                          }
                          return (
                            <div key={q.id} className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                              <dt className="sm:col-span-6 text-slate-600 leading-snug">
                                <span className="tabular-nums font-semibold text-slate-500 mr-1">{q.number}.</span>
                                {q.label}
                                {q.required && <span className="text-rose-600 ml-0.5">*</span>}
                              </dt>
                              <dd className={`sm:col-span-6 sm:text-right leading-snug break-words ${
                                displayVal ? 'font-semibold text-slate-900' : 'text-slate-400 italic'
                              }`}>
                                {displayVal || (q.required ? 'Belum diisi (Wajib)' : 'Belum diisi')}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </div>
                  );
                })}

                {/* Data Anggota Keluarga Review (All Members Sequentially) — Only for DITEMUKAN */}
                {isFoundFlow && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Data Anggota Keluarga</h4>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Jumlah anggota keluarga: {familyMembers.length} orang · Lengkap: {anggotaStats.completeCount} · Belum lengkap: {anggotaStats.incompleteCount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => jumpToStep(3)}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-teal-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Ubah
                    </button>
                  </div>

                  <div className="space-y-4">
                    {familyMembers.map((member, mIdx) => {
                      const answeredCount = countMemberAnswered(member);
                      const isComplete = answeredCount === ANGGOTA_QUESTIONS.length;
                      const relation = member.answers.q54 || '';
                      return (
                        <div key={member.id} className="rounded-xl border border-slate-200 overflow-hidden">
                          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-slate-900">
                                Anggota Keluarga {mIdx + 1}
                                {relation ? ` — ${relation}` : ''}
                              </p>
                              <p className="text-[11px] text-slate-600 tabular-nums">
                                {member.namaAnggota.trim() || 'Nama belum diisi'} · ID: {member.id}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[11px] font-semibold tabular-nums ${isComplete ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {isComplete ? 'Lengkap' : 'Belum lengkap'} ({answeredCount}/{ANGGOTA_QUESTIONS.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedMemberIds([member.id]);
                                  jumpToStep(3);
                                }}
                                className="text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                          </div>
                          <dl className="divide-y divide-slate-100 text-xs px-4">
                            {ANGGOTA_QUESTIONS.map(q => {
                              const displayVal = member.answers[q.id] || '';
                              return (
                                <div key={`${member.id}-${q.id}`} className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                                  <dt className="sm:col-span-6 text-slate-600 leading-snug">
                                    <span className="tabular-nums font-semibold text-slate-500 mr-1">{q.number}.</span>
                                    {q.label}
                                  </dt>
                                  <dd className={`sm:col-span-6 sm:text-right leading-snug break-words ${
                                    displayVal ? 'font-semibold text-slate-900' : 'text-slate-400 italic'
                                  }`}>
                                    {displayVal || 'Belum diisi'}
                                  </dd>
                                </div>
                              );
                            })}
                          </dl>
                        </div>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* Privacy reassurance */}
                <p className="text-[11px] text-slate-500 text-center leading-relaxed px-2">
                  Data pribadi dan foto dokumentasi hanya disimpan di database aplikasi STEMPEL KITO sesuai hak akses petugas dan tidak dikirimkan ke Google Form eksternal.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* TOAST FEEDBACK */}
        {toastMessage && (
          <div className="px-4 pb-2 shrink-0">
            <div
              className={`max-w-4xl mx-auto px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm ${
                toastMessage.type === 'success'
                  ? 'bg-emerald-700 text-white'
                  : toastMessage.type === 'error'
                    ? 'bg-rose-700 text-white'
                    : 'bg-[#0f2440] text-white'
              }`}
            >
              {toastMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{toastMessage.text}</span>
            </div>
          </div>
        )}

        {/* STICKY BOTTOM WIZARD ACTION BAR */}
        <footer className="shrink-0 bg-white border-t border-slate-200 px-4 py-3 pb-safe sm:px-6">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4 text-slate-500" />
                <span className="hidden sm:inline">Simpan Draf</span>
                <span className="sm:hidden">Draf</span>
              </button>
              {safeStepIndex > 0 ? (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Kembali</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleChangeStatus}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Ubah Status</span>
                  <span className="sm:hidden">Status</span>
                </button>
              )}
            </div>

            {safeStepIndex < activeSteps.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
              >
                <span>{safeStepIndex === activeSteps.length - 2 ? 'Lihat Ringkasan' : 'Selanjutnya'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-65 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors active:scale-[0.98] disabled:cursor-not-allowed shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simpan Hasil Verifikasi</span>
                  </>
                )}
              </button>
            )}
          </div>
        </footer>
      </div>

      {/* Exit confirmation modal (avoids window.confirm) */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Tutup Formulir Verifikasi?</h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Simpan sebagai draf agar jawaban yang sudah Anda isi tidak hilang saat dibuka kembali.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Lanjutkan Mengisi
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveDraft();
                  setShowCancelConfirm(false);
                  onClose();
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0f2440] hover:bg-[#17345a] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Draf &amp; Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelConfirm(false);
                  onClose();
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                Tutup Tanpa Draf
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Family Member Confirmation Modal */}
      {pendingDeleteMemberId && (() => {
        const idx = familyMembers.findIndex(m => m.id === pendingDeleteMemberId);
        const target = idx >= 0 ? familyMembers[idx] : null;
        if (!target) return null;
        return (
          <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Hapus Anggota Keluarga {idx + 1}?
                </h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Seluruh jawaban pertanyaan 51–62 untuk{' '}
                  <strong className="text-slate-900">
                    {target.namaAnggota.trim() || `Anggota Keluarga ${idx + 1}`}
                  </strong>{' '}
                  akan dihapus dari formulir ini. Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteMemberId(null)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteMember}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Ya, Hapus Anggota
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
