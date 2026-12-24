/**
 * photoStorage.ts
 * 
 * Modul Manajemen Penyimpanan Offline Foto SLRT menggunakan IndexedDB (Vanilla Browser API).
 * Membantu menyimpan berkas Base64 berukuran besar di perangkat tanpa membebani kuota 5MB LocalStorage.
 * Menyediakan sinkronisasi ramah waktu muat cepat dengan sinkronisasi memori (in-memory caching).
 */

export interface ArchivePhotoData {
  fotoKkKtp?: string;
  fotoDepanRumah?: string;
  dokumentasiBukti?: string;
  fotoRuangTamu?: string;
  fotoKamarMandi?: string;
  fotoRekeningListrik?: string;
  updatedAt?: number; // Sesuai untuk fungsi pembersihan kedaluwarsa (cleanUpArchive)
}

const DB_NAME = 'slrt_photos_db';
const STORE_NAME = 'photos';
const CACHE_STORE_NAME = 'app_cache';
const DB_VERSION = 2;

// Penyimpanan cache dalam memori untuk operasi sinkron yang sangat cepat (seperti pengubahan item list grid)
export const photosArchiveCache: Record<string, ArchivePhotoData> = {};

let dbInstancePromise: Promise<IDBDatabase> | null = null;
let pendingWrites: Record<string, ArchivePhotoData> = {};
let flushTimeoutId: ReturnType<typeof setTimeout> | null = null;
let recordsSaveTimeoutId: ReturnType<typeof setTimeout> | null = null;

/**
 * Membuka koneksi ke IndexedDB secara mandiri (singleton) dengan toleransi kegagalan.
 */
export function openPhotosDB(): Promise<IDBDatabase> {
  if (dbInstancePromise) return dbInstancePromise;

  dbInstancePromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbInstancePromise = null;
      reject(new Error('IndexedDB tidak didukung oleh browser Anda.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(CACHE_STORE_NAME)) {
        db.createObjectStore(CACHE_STORE_NAME, { keyPath: 'key' });
      }
    };
    
    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.onclose = () => { dbInstancePromise = null; };
      db.onversionchange = () => {
        db.close();
        dbInstancePromise = null;
      };
      resolve(db);
    };
    
    request.onerror = (event) => {
      dbInstancePromise = null;
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbInstancePromise;
}

/**
 * Mengisi in-memory cache dengan seluruh foto dari IndexedDB saat aplikasi pertama kali dimuat.
 */
export async function loadPhotosToCache(): Promise<void> {
  try {
    const db = await openPhotosDB();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.openCursor();
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          const val = cursor.value;
          if (val && val.id) {
            photosArchiveCache[val.id] = {
              fotoKkKtp: val.fotoKkKtp || '',
              fotoDepanRumah: val.fotoDepanRumah || '',
              dokumentasiBukti: val.dokumentasiBukti || '',
              fotoRuangTamu: val.fotoRuangTamu || '',
              fotoKamarMandi: val.fotoKamarMandi || '',
              fotoRekeningListrik: val.fotoRekeningListrik || '',
              updatedAt: val.updatedAt || Date.now()
            };
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      
      request.onerror = (event) => {
        reject((event.target as IDBRequest).error);
      };
    });
  } catch (err) {
    console.error("Gagal memuat arsip foto dari IndexedDB ke in-memory cache:", err);
  }
}

/**
 * Menyimpan atau memperbarui data foto lokal klien ke dalam arsip IndexedDB.
 * Otomatis memperbarui in-memory cache secara sinkron.
 * 
 * @param id ID unik milik record klien
 * @param photoData Objek parsial berisi foto KTP, Rumah, atau Bukti Dokumen
 */
export async function saveToArchive(id: string, photoData: Partial<ArchivePhotoData>): Promise<void> {
  if (!id) return;

  const current = photosArchiveCache[id] || {
    fotoKkKtp: '',
    fotoDepanRumah: '',
    dokumentasiBukti: '',
    fotoRuangTamu: '',
    fotoKamarMandi: '',
    fotoRekeningListrik: '',
  };

  const updated: ArchivePhotoData = {
    fotoKkKtp: photoData.fotoKkKtp !== undefined ? photoData.fotoKkKtp : current.fotoKkKtp,
    fotoDepanRumah: photoData.fotoDepanRumah !== undefined ? photoData.fotoDepanRumah : current.fotoDepanRumah,
    dokumentasiBukti: photoData.dokumentasiBukti !== undefined ? photoData.dokumentasiBukti : current.dokumentasiBukti,
    fotoRuangTamu: photoData.fotoRuangTamu !== undefined ? photoData.fotoRuangTamu : current.fotoRuangTamu,
    fotoKamarMandi: photoData.fotoKamarMandi !== undefined ? photoData.fotoKamarMandi : current.fotoKamarMandi,
    fotoRekeningListrik: photoData.fotoRekeningListrik !== undefined ? photoData.fotoRekeningListrik : current.fotoRekeningListrik,
    updatedAt: Date.now() // Perbarui timestamp waktu perekaman terbaru
  };

  // Simpan ke in-memory cache instan
  photosArchiveCache[id] = updated;
  pendingWrites[id] = updated;

  if (flushTimeoutId) {
    clearTimeout(flushTimeoutId);
  }

  flushTimeoutId = setTimeout(async () => {
    const batch = { ...pendingWrites };
    pendingWrites = {};
    flushTimeoutId = null;

    const ids = Object.keys(batch);
    if (ids.length === 0) return;

    try {
      const db = await openPhotosDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const recId of ids) {
        store.put({
          id: recId,
          ...batch[recId]
        });
      }
    } catch (err) {
      console.error('Gagal menyimpan batch foto ke dalam IndexedDB:', err);
    }
  }, 150);
}

/**
 * Mengambil data foto lengkap klien dari IndexedDB berdasarkan ID.
 * Mengutamakan in-memory cache untuk performa maksimal.
 * 
 * @param id ID unik milik record klien
 */
export async function getFromArchive(id: string): Promise<ArchivePhotoData | null> {
  if (!id) return null;
  
  // Ambil langsung dari memori jika tersedia
  if (photosArchiveCache[id]) {
    return photosArchiveCache[id];
  }

  // Jika tidak, lakukan pencarian asinkron ke database
  try {
    const db = await openPhotosDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);
      
      request.onsuccess = () => {
        const val = request.result;
        if (val) {
          // Sinkronisasikan kembali ke cache memori lokal
          photosArchiveCache[id] = {
            fotoKkKtp: val.fotoKkKtp || '',
            fotoDepanRumah: val.fotoDepanRumah || '',
            dokumentasiBukti: val.dokumentasiBukti || '',
            fotoRuangTamu: val.fotoRuangTamu || '',
            fotoKamarMandi: val.fotoKamarMandi || '',
            fotoRekeningListrik: val.fotoRekeningListrik || '',
            updatedAt: val.updatedAt || Date.now()
          };
          resolve(photosArchiveCache[id]);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (err) {
    console.error(`Gagal mengambil foto ID ${id} dari IndexedDB:`, err);
    return null;
  }
}

/**
 * Melakukan pembersihan berkala pada IndexedDB untuk item yang sudah lampau (eksperimental).
 * Membantu menjaga agar memori penyimpanan HP pengguna tetap sehat.
 * 
 * @param maxAgeDays Masa kedaluwarsa berkas offline (default: 45 hari)
 */
export async function cleanUpArchive(maxAgeDays: number = 45): Promise<void> {
  try {
    const db = await openPhotosDB();
    const msLimit = maxAgeDays * 24 * 60 * 60 * 1000;
    const now = Date.now();

    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.openCursor();

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          const val = cursor.value;
          const valAge = val.updatedAt || 0;
          if (valAge && (now - valAge > msLimit)) {
            console.log(`Membersihkan berkas usang ID: ${val.id} (Umur > ${maxAgeDays} hari)`);
            cursor.delete();
            delete photosArchiveCache[val.id];
          }
          cursor.continue();
        } else {
          resolve();
        }
      };

      request.onerror = (event) => {
        reject((event.target as IDBRequest).error);
      };
    });
  } catch (err) {
    console.error("Gagal menjalankan rutin pembersihan database IndexedDB:", err);
  }
}

/**
 * Fungsi migrasi dari penyimpanan berbasis localStorage lama ke IndexedDB.
 */
export async function migrateLocalStorageToIndexedDB(): Promise<void> {
  try {
    const oldArchiveStr = localStorage.getItem('slrt_local_photos_archive');
    if (oldArchiveStr) {
      const oldArchive = JSON.parse(oldArchiveStr);
      console.log("[Pembersihan] Mendeteksi arsip foto lama di LocalStorage, mengeksekusi migrasi...");
      for (const [id, value] of Object.entries(oldArchive)) {
        if (id && value) {
          const valObj = value as any;
          await saveToArchive(id, {
            fotoKkKtp: valObj.fotoKkKtp || '',
            fotoDepanRumah: valObj.fotoDepanRumah || '',
            dokumentasiBukti: valObj.dokumentasiBukti || ''
          });
        }
      }
      localStorage.removeItem('slrt_local_photos_archive');
      console.log("[Sukses] Migrasi arsip foto selesai! LocalStorage lama dibebaskan.");
    }

    const oldRecordsStr = localStorage.getItem('slrt_records');
    if (oldRecordsStr) {
      try {
        const parsed = JSON.parse(oldRecordsStr);
        if (Array.isArray(parsed) && parsed.length > 0) {
          await saveRecordsCacheImmediate(parsed);
        }
      } catch (parseErr) {
        console.warn("Gagal mem-parse slrt_records lama saat migrasi:", parseErr);
      }
      localStorage.removeItem('slrt_records');
      console.log("[Sukses] Migrasi slrt_records ke IndexedDB selesai! Kuota LocalStorage 5MB dibebaskan.");
    }
  } catch (err) {
    console.warn("Gagal melakukan migrasi dari LocalStorage ke IndexedDB:", err);
  }
}

async function saveRecordsCacheImmediate(records: any[]): Promise<void> {
  try {
    const db = await openPhotosDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      store.put({
        key: 'slrt_records',
        data: records,
        updatedAt: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    try {
      localStorage.removeItem('slrt_records');
    } catch (e) {}
  } catch (err) {
    console.warn("Gagal menyimpan cache records ke IndexedDB:", err);
  }
}

/**
 * Menyimpan daftar records ke IndexedDB secara debounced (bebas batas 5MB LocalStorage).
 */
export function saveRecordsCache(records: any[]): void {
  if (recordsSaveTimeoutId) {
    clearTimeout(recordsSaveTimeoutId);
  }
  recordsSaveTimeoutId = setTimeout(() => {
    recordsSaveTimeoutId = null;
    saveRecordsCacheImmediate(records);
  }, 250);
}

/**
 * Mengambil daftar records dari IndexedDB (dengan fallback ke legacy localStorage jika ada).
 */
export async function loadRecordsCache(): Promise<any[] | null> {
  try {
    const db = await openPhotosDB();
    const cached = await new Promise<any[] | null>((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readonly');
      const store = tx.objectStore(CACHE_STORE_NAME);
      const req = store.get('slrt_records');
      req.onsuccess = () => {
        const val = req.result;
        if (val && Array.isArray(val.data)) {
          resolve(val.data);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => reject(req.error);
    });
    if (cached && cached.length > 0) {
      return cached;
    }
  } catch (err) {
    console.warn("Gagal membaca cache records dari IndexedDB:", err);
  }

  try {
    const legacy = localStorage.getItem('slrt_records');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {}
  return null;
}

/**
 * Menghapus cache records dari IndexedDB dan LocalStorage.
 */
export async function clearRecordsCache(): Promise<void> {
  try {
    localStorage.removeItem('slrt_records');
  } catch (e) {}
  try {
    const db = await openPhotosDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      store.delete('slrt_records');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("Gagal membersihkan cache records di IndexedDB:", err);
  }
}
