import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Fakta, KelasSD, Profil, Sesi } from '../types';
import {
  buatPetaFaktaAwal,
  getIsoWeekKey,
  getTodayIso,
  hitungJumlahLancar,
  hitungMenit7Hari,
} from './mathEngine';
import { simpanBatasMenitGuruLokal } from './storage';

export interface RosterStudentDoc {
  studentId: string;
  teacherUid: string;
  nama: string;
  kelas: KelasSD;
  rombel: string;
  kodeSiswa: string;
  pin: string;
  portalHash: string;
  aktif: boolean;
}

export interface StudentDirectoryDoc {
  studentId: string;
  teacherUid: string;
  nama: string;
  kelas: KelasSD;
  rombel: string;
  kodeSiswa: string;
  aktif: boolean;
}

export interface StudentPortalDoc {
  portalHash: string;
  studentId: string;
  teacherUid: string;
  kodeSiswa: string;
  nama: string;
  kelas: KelasSD;
  rombel: string;
  aktif: boolean;
  tesKilatSelesai: boolean;
  streak: number;
  tokenBebas: number;
  mingguToken: string;
  faktaCountLancar: number;
  totalMenit7Hari: number;
  fakta: Record<string, Fakta>;
  sesi: Sesi[];
  pengaturan: {
    suara: boolean;
    skalaTeks: 1.0 | 1.15 | 1.3;
    getar: boolean;
  };
  batasMenitSesi?: number;
}

function normalisasiBatasMenit(nilai: unknown): number {
  const n = Number(nilai);
  if (Number.isFinite(n) && n >= 1) {
    return Math.min(180, Math.round(n));
  }
  return 10;
}

export async function hitungPortalHash(kodeSiswa: string, pin: string): Promise<string> {
  const normalized = `${kodeSiswa.trim().toUpperCase()}:${pin.trim()}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateKodeSiswa(kelas: KelasSD, urutan: number): string {
  const suffix = Math.random().toString(36).substring(2, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'A');
  const num = String(urutan).padStart(2, '0');
  return `PA${kelas}${num}${suffix}`.slice(0, 10);
}

export function generatePin4Digit(): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  return String(n);
}

export async function pastikanProfilGuru(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `teachers/${user.uid}`;
  try {
    const ref = doc(db, 'teachers', user.uid);
    const snap = await getDoc(ref);
    const nama = (user.displayName || user.email?.split('@')[0] || 'Guru Pulau Angka').slice(0, 80);
    const email = (user.email || 'guru@pulauangka.id').slice(0, 120);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        nama,
        email,
        batasMenitSesi: 10,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function buatAkunSiswaOlehGuru(input: {
  nama: string;
  kelas: KelasSD;
  rombel: string;
  kodeSiswa?: string;
  pin?: string;
  urutan?: number;
  batasMenitSesi?: number;
}): Promise<RosterStudentDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Guru belum masuk.');

  const nama = input.nama.trim().slice(0, 60);
  const kelas: KelasSD = [3, 4, 5, 6].includes(Number(input.kelas))
    ? (Number(input.kelas) as KelasSD)
    : 4;
  const rombel = (input.rombel.trim() || `${kelas}A`).slice(0, 24);
  const kodeSiswa = (
    input.kodeSiswa?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') ||
    generateKodeSiswa(kelas, input.urutan || 1)
  ).slice(0, 16);
  const pin =
    input.pin && /^[0-9]{4}$/.test(input.pin.trim()) ? input.pin.trim() : generatePin4Digit();
  const portalHash = await hitungPortalHash(kodeSiswa, pin);
  const studentId = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const today = getTodayIso();

  const rosterData: RosterStudentDoc = {
    studentId,
    teacherUid: user.uid,
    nama,
    kelas,
    rombel,
    kodeSiswa,
    pin,
    portalHash,
    aktif: true,
  };

  const portalData: StudentPortalDoc = {
    portalHash,
    studentId,
    teacherUid: user.uid,
    kodeSiswa,
    nama,
    kelas,
    rombel,
    aktif: true,
    tesKilatSelesai: false,
    streak: 0,
    tokenBebas: 1,
    mingguToken: getIsoWeekKey(today),
    faktaCountLancar: 0,
    totalMenit7Hari: 0,
    fakta: buatPetaFaktaAwal(today),
    sesi: [],
    pengaturan: {
      suara: true,
      skalaTeks: 1.0,
      getar: true,
    },
    batasMenitSesi: normalisasiBatasMenit(input.batasMenitSesi),
  };

  const directoryData: StudentDirectoryDoc = {
    studentId,
    teacherUid: user.uid,
    nama,
    kelas,
    rombel,
    kodeSiswa,
    aktif: true,
  };

  const rosterPath = `teachers/${user.uid}/roster/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'teachers', user.uid, 'roster', studentId), {
      ...rosterData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'studentPortals', portalHash), {
      ...portalData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'studentDirectory', studentId), {
      ...directoryData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return rosterData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, rosterPath);
  }
}

export async function muatDataDashboardGuru(): Promise<{
  roster: RosterStudentDoc[];
  portals: Record<string, StudentPortalDoc>;
  batasMenitSesi: number;
}> {
  const user = auth.currentUser;
  if (!user) return { roster: [], portals: {}, batasMenitSesi: 10 };

  const rosterPath = `teachers/${user.uid}/roster`;
  const portalsPath = 'studentPortals';

  try {
    const teacherRef = doc(db, 'teachers', user.uid);
    const rosterQ = query(
      collection(db, 'teachers', user.uid, 'roster'),
      where('teacherUid', '==', user.uid),
      limit(150)
    );
    const portalsQ = query(
      collection(db, 'studentPortals'),
      where('teacherUid', '==', user.uid),
      limit(150)
    );

    const dirQ = query(
      collection(db, 'studentDirectory'),
      where('teacherUid', '==', user.uid),
      limit(150)
    );

    const [teacherSnap, rosterSnap, portalsSnap, dirSnap] = await Promise.all([
      getDoc(teacherRef),
      getDocs(rosterQ),
      getDocs(portalsQ),
      getDocs(dirQ),
    ]);

    const batasMenitSesi = normalisasiBatasMenit(
      teacherSnap.exists() ? teacherSnap.data()?.batasMenitSesi : 10
    );
    simpanBatasMenitGuruLokal(batasMenitSesi);

    const roster: RosterStudentDoc[] = [];
    rosterSnap.forEach((d) => {
      roster.push(d.data() as RosterStudentDoc);
    });

    const portals: Record<string, StudentPortalDoc> = {};
    portalsSnap.forEach((d) => {
      const data = d.data() as StudentPortalDoc;
      portals[data.portalHash] = data;
    });

    // Pastikan akun siswa yang dibuat sebelum pembaruan direktori ikut tersinkron ke dropdown login
    const existingDirIds = new Set<string>();
    dirSnap.forEach((d) => existingDirIds.add(d.id));
    const missingDir = roster.filter((r) => !existingDirIds.has(r.studentId));
    if (missingDir.length > 0) {
      const syncBatch = writeBatch(db);
      for (const r of missingDir) {
        syncBatch.set(doc(db, 'studentDirectory', r.studentId), {
          studentId: r.studentId,
          teacherUid: user.uid,
          nama: r.nama,
          kelas: r.kelas,
          rombel: r.rombel,
          kodeSiswa: r.kodeSiswa,
          aktif: r.aktif,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await syncBatch.commit().catch(() => {});
    }

    return { roster, portals, batasMenitSesi };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${rosterPath} & ${portalsPath}`);
  }
}

export async function simpanBatasMenitSesiGuru(
  menitBaru: number,
  portalHashes: string[]
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Guru belum masuk.');
  const validMenit = normalisasiBatasMenit(menitBaru);
  const path = `teachers/${user.uid}`;

  try {
    await updateDoc(doc(db, 'teachers', user.uid), {
      batasMenitSesi: validMenit,
      updatedAt: serverTimestamp(),
    });

    const uniqueHashes = Array.from(new Set(portalHashes.filter(Boolean)));
    const chunkSize = 400;
    for (let i = 0; i < uniqueHashes.length; i += chunkSize) {
      const chunk = uniqueHashes.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const portalHash of chunk) {
        batch.update(doc(db, 'studentPortals', portalHash), {
          batasMenitSesi: validMenit,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    simpanBatasMenitGuruLokal(validMenit);
    return validMenit;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function ambilBatasMenitSiswaTerbaru(portalHash: string): Promise<number | null> {
  if (!portalHash) return null;
  try {
    const snap = await getDoc(doc(db, 'studentPortals', portalHash));
    if (!snap.exists()) return null;
    const data = snap.data() as StudentPortalDoc;
    if (typeof data.batasMenitSesi === 'number') {
      return normalisasiBatasMenit(data.batasMenitSesi);
    }
    return null;
  } catch {
    return null;
  }
}

export async function muatDaftarNamaSiswa(): Promise<StudentDirectoryDoc[]> {
  const path = 'studentDirectory';
  try {
    const q = query(
      collection(db, path),
      where('aktif', '==', true),
      limit(200)
    );
    const snap = await getDocs(q);
    const list: StudentDirectoryDoc[] = [];
    snap.forEach((d) => {
      list.push(d.data() as StudentDirectoryDoc);
    });
    return list.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function hapusAkunSiswaOlehGuru(item: RosterStudentDoc): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `teachers/${user.uid}/roster/${item.studentId}`;
  try {
    await deleteDoc(doc(db, 'teachers', user.uid, 'roster', item.studentId));
    await deleteDoc(doc(db, 'studentPortals', item.portalHash));
    await deleteDoc(doc(db, 'studentDirectory', item.studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function masukSebagaiSiswaDenganKode(
  kodeSiswaRaw: string,
  pinRaw: string
): Promise<Profil | null> {
  const kodeSiswa = kodeSiswaRaw.trim().toUpperCase();
  const pin = pinRaw.trim();
  if (kodeSiswa.length < 4 || !/^[0-9]{4}$/.test(pin)) {
    return null;
  }

  const portalHash = await hitungPortalHash(kodeSiswa, pin);
  const path = `studentPortals/${portalHash}`;

  try {
    const snap = await getDoc(doc(db, 'studentPortals', portalHash));
    if (!snap.exists()) return null;
    const data = snap.data() as StudentPortalDoc;
    if (!data.aktif) return null;

    return {
      id: `siswa_${data.studentId}`,
      nama: data.nama,
      kelas: data.kelas,
      fakta: data.fakta || buatPetaFaktaAwal(),
      sesi: Array.isArray(data.sesi) ? data.sesi : [],
      streak: data.streak || 0,
      tokenBebas: typeof data.tokenBebas === 'number' ? data.tokenBebas : 1,
      mingguToken: data.mingguToken || getIsoWeekKey(getTodayIso()),
      tesKilatSelesai: Boolean(data.tesKilatSelesai),
      pengaturan: {
        ...(data.pengaturan || { suara: true, skalaTeks: 1.0, getar: true }),
        batasMenitSesi: normalisasiBatasMenit(data.batasMenitSesi),
      },
      akunSiswa: {
        portalHash: data.portalHash,
        studentId: data.studentId,
        teacherUid: data.teacherUid,
        kodeSiswa: data.kodeSiswa,
        rombel: data.rombel,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Sinkronkan progres siswa ke Firestore (hanya dipanggil di akhir Tes Kilat atau akhir Sesi Harian).
 */
export async function sinkronkanProgresSiswaKeCloud(profil: Profil): Promise<void> {
  if (!profil.akunSiswa?.portalHash) return;
  const portalHash = profil.akunSiswa.portalHash;
  const path = `studentPortals/${portalHash}`;
  const today = getTodayIso();

  try {
    const ref = doc(db, 'studentPortals', portalHash);
    await updateDoc(ref, {
      tesKilatSelesai: Boolean(profil.tesKilatSelesai),
      streak: Math.max(0, Math.min(3650, Math.round(profil.streak))),
      tokenBebas: profil.tokenBebas > 0 ? 1 : 0,
      mingguToken: (profil.mingguToken || getIsoWeekKey(today)).slice(0, 16),
      faktaCountLancar: hitungJumlahLancar(profil.fakta),
      totalMenit7Hari: Math.min(10080, Math.max(0, hitungMenit7Hari(profil.sesi, today))),
      fakta: profil.fakta,
      sesi: profil.sesi.slice(-60),
      pengaturan: {
        suara: Boolean(profil.pengaturan.suara),
        skalaTeks: profil.pengaturan.skalaTeks,
        getar: Boolean(profil.pengaturan.getar),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface BarisCsvSiswa {
  barisKe: number;
  nama: string;
  kelas: KelasSD;
  rombel: string;
  kodeSiswa?: string;
  pin?: string;
  valid: boolean;
  catatan?: string;
}

export function parseCsvDaftarSiswa(csvText: string): BarisCsvSiswa[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const hasil: BarisCsvSiswa[] = [];
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const cols = rawLine
      .split(/[,;]/)
      .map((c) => c.replace(/^["']|["']$/g, '').trim());

    // Lewati baris header jika terdeteksi
    if (
      i === 0 &&
      (cols[0].toLowerCase() === 'nama' ||
        cols[0].toLowerCase() === 'nama siswa' ||
        cols[1]?.toLowerCase() === 'kelas')
    ) {
      continue;
    }

    const nama = cols[0] || '';
    const kelasNum = parseInt(cols[1] || '4', 10);
    const rombel = cols[2] || `${[3, 4, 5, 6].includes(kelasNum) ? kelasNum : 4}A`;
    const kodeOpsional = cols[3] ? cols[3].toUpperCase().replace(/[^A-Z0-9-]/g, '') : undefined;
    const pinOpsional = cols[4] ? cols[4].trim() : undefined;

    if (!nama || nama.length < 1) {
      hasil.push({
        barisKe: i + 1,
        nama: '(Kosong)',
        kelas: 4,
        rombel,
        valid: false,
        catatan: 'Nama siswa wajib diisi',
      });
      continue;
    }

    if (![3, 4, 5, 6].includes(kelasNum)) {
      hasil.push({
        barisKe: i + 1,
        nama: nama.slice(0, 60),
        kelas: 4,
        rombel: rombel.slice(0, 24),
        valid: false,
        catatan: 'Kelas harus angka 3, 4, 5, atau 6',
      });
      continue;
    }

    if (pinOpsional && !/^[0-9]{4}$/.test(pinOpsional)) {
      hasil.push({
        barisKe: i + 1,
        nama: nama.slice(0, 60),
        kelas: kelasNum as KelasSD,
        rombel: rombel.slice(0, 24),
        valid: false,
        catatan: 'PIN opsional harus 4 angka (0-9)',
      });
      continue;
    }

    hasil.push({
      barisKe: i + 1,
      nama: nama.slice(0, 60),
      kelas: kelasNum as KelasSD,
      rombel: rombel.slice(0, 24),
      kodeSiswa: kodeOpsional,
      pin: pinOpsional,
      valid: true,
    });
  }

  return hasil;
}
