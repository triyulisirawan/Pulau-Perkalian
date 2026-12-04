import { ModeTema, Profil } from '../types';
import { buatProfilBaru } from './mathEngine';

const STORAGE_KEY_PROFILES = 'pulau_angka_profiles_v1';
const STORAGE_KEY_ACTIVE_ID = 'pulau_angka_active_profile_id_v1';
const STORAGE_KEY_THEME = 'pulau_angka_theme_mode_v1';

export interface DataPenyimpananLokal {
  profiles: Profil[];
  activeProfileId: string | null;
}

export function bacaDataLokal(): DataPenyimpananLokal {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    const activeId = localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
    if (!raw) {
      return { profiles: [], activeProfileId: null };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { profiles: [], activeProfileId: null };
    }
    return {
      profiles: parsed,
      activeProfileId: activeId || null,
    };
  } catch {
    return { profiles: [], activeProfileId: null };
  }
}

/**
 * Penulisan ke localStorage dilakukan secara terkontrol:
 * - Di akhir Tes Kilat
 * - Di akhir Sesi Harian (Ringkasan Sesi)
 * - Saat manajemen profil / pengaturan / reset
 */
export function simpanDaftarProfilLokal(profiles: Profil[], activeProfileId: string | null): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(profiles));
    if (activeProfileId) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, activeProfileId);
    } else {
      localStorage.removeItem(STORAGE_KEY_ACTIVE_ID);
    }
  } catch (err) {
    console.error('Gagal menyimpan ke localStorage:', err);
  }
}

export function commitProfilKeLokal(profilTerbaru: Profil): Profil[] {
  const { profiles } = bacaDataLokal();
  const idx = profiles.findIndex((p) => p.id === profilTerbaru.id);
  let next: Profil[];
  if (idx >= 0) {
    next = [...profiles];
    next[idx] = profilTerbaru;
  } else {
    next = [...profiles, profilTerbaru];
  }
  simpanDaftarProfilLokal(next, profilTerbaru.id);
  return next;
}

export function hapusProfilDariLokal(profilId: string): DataPenyimpananLokal {
  const { profiles, activeProfileId } = bacaDataLokal();
  const next = profiles.filter((p) => p.id !== profilId);
  const nextActive = activeProfileId === profilId ? (next[0]?.id ?? null) : activeProfileId;
  simpanDaftarProfilLokal(next, nextActive);
  return { profiles: next, activeProfileId: nextActive };
}

export function resetProfilLokal(profilLama: Profil): Profil {
  const segar = buatProfilBaru(profilLama.nama, profilLama.kelas, profilLama.id);
  segar.pengaturan = { ...profilLama.pengaturan };
  if (profilLama.akunSiswa) {
    segar.akunSiswa = { ...profilLama.akunSiswa };
  }
  commitProfilKeLokal(segar);
  return segar;
}

export function bacaTemaLokal(): ModeTema {
  try {
    const val = localStorage.getItem(STORAGE_KEY_THEME);
    if (val === 'terang' || val === 'gelap' || val === 'sistem') return val;
    return 'sistem';
  } catch {
    return 'sistem';
  }
}

const STORAGE_KEY_TEACHER_LIMIT = 'pulau_angka_teacher_batas_menit_v1';

export function bacaBatasMenitGuruLokal(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEACHER_LIMIT);
    const angka = raw ? parseInt(raw, 10) : NaN;
    if (Number.isFinite(angka) && angka >= 1 && angka <= 180) {
      return angka;
    }
    return 10;
  } catch {
    return 10;
  }
}

export function simpanBatasMenitGuruLokal(menit: number): void {
  try {
    const valid = Math.max(1, Math.min(180, Math.round(menit)));
    localStorage.setItem(STORAGE_KEY_TEACHER_LIMIT, String(valid));
  } catch {
    // ignore
  }
}

export function simpanTemaLokal(tema: ModeTema): void {
  try {
    localStorage.setItem(STORAGE_KEY_THEME, tema);
  } catch {
    // ignore
  }
}
