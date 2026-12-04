/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Clock, Compass, Moon, Sun } from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase';
import { Fakta, KelasSD, LayarApp, ModeTema, Profil, Sesi, SoalLatihan } from './types';
import { mainkanNada } from './utils/sound';
import {
  ambilBatasMenitSiswaTerbaru,
  masukSebagaiSiswaDenganKode,
  pastikanProfilGuru,
  sinkronkanProgresSiswaKeCloud,
} from './utils/cloudSync';
import {
  buatProfilBaru,
  buatSoalLatihanInti,
  buatSoalPemanasan,
  buatSoalTesKilat,
  getTodayIso,
  hitungJumlahLancar,
  hitungStreakSesiTuntas,
  pilihFaktaJurus,
  pilihFaktaMakhlukBandel,
  prosesJawabanFakta,
} from './utils/mathEngine';
import {
  bacaBatasMenitGuruLokal,
  bacaDataLokal,
  bacaTemaLokal,
  commitProfilKeLokal,
  hapusProfilDariLokal,
  resetProfilLokal,
  simpanTemaLokal,
} from './utils/storage';
import { LayarDashboardGuru } from './components/LayarDashboardGuru';
import { LayarPanelOrangTua, LayarPengaturan } from './components/LayarOrtuDanPengaturan';
import { LayarPeta10x10 } from './components/LayarPeta10x10';
import {
  LayarMasukSiswa,
  LayarOnboarding,
  LayarPilihProfil,
} from './components/LayarProfilDanOnboarding';
import {
  LayarJurus,
  LayarLatihanInti,
  LayarMakhlukBandel,
  LayarPemanasan,
  LayarRingkasanSesi,
  LayarTesKilat,
} from './components/LayarSesiLatihan';

interface DraftSesiHarian {
  mulaiIso: string;
  mulaiMs: number;
  petaFaktaDraft: Record<string, Fakta>;
  soalPemanasan: SoalLatihan[];
  faktaJurus: Fakta;
  soalLatihanInti: SoalLatihan[];
  faktaMakhlukBandel: Fakta;
  totalSoalDijawab: number;
  totalBenarDijawab: number;
  totalWaktuMs: number;
  faktaBaruLancarCount: number;
  keliruIds: string[];
  pakaiTokenBebas: boolean;
  streakAkhir: number;
  waktuHabis: boolean;
}

export default function App() {
  const [daftarProfil, setDaftarProfil] = useState<Profil[]>([]);
  const [profilAktif, setProfilAktif] = useState<Profil | null>(null);
  const [layar, setLayar] = useState<LayarApp>('pilih_profil');
  const [modeTema, setModeTema] = useState<ModeTema>(() => bacaTemaLokal());

  // State Auth Guru (Firebase Google Sign-In)
  const [guruUser, setGuruUser] = useState<User | null>(null);
  const [sedangLoginGuru, setSedangLoginGuru] = useState(false);
  const [pesanLoginGuru, setPesanLoginGuru] = useState<string | null>(null);

  // State Soal Tes Kilat & Draft Sesi Harian (disimpan di memori selama sesi, commit ke localStorage hanya di akhir)
  const [soalTesKilat, setSoalTesKilat] = useState<SoalLatihan[]>([]);
  const [draftSesi, setDraftSesi] = useState<DraftSesiHarian | null>(null);
  const draftSesiRef = useRef<DraftSesiHarian | null>(null);

  // State Batas Waktu Sesi Harian (default 10 menit = 600 detik)
  const [totalDetikSesi, setTotalDetikSesi] = useState<number>(600);
  const [sisaDetikSesi, setSisaDetikSesi] = useState<number>(600);
  const [sesiDijeda, setSesiDijeda] = useState<boolean>(false);
  const sudahMenutupSesiRef = useRef<boolean>(false);
  const sedangMemulaiSesiRef = useRef<boolean>(false);

  // 1. Uji koneksi Firestore & muat data localStorage saat awal aplikasi dibuka
  useEffect(() => {
    testConnection();
    const { profiles, activeProfileId } = bacaDataLokal();
    setDaftarProfil(profiles);
    if (activeProfileId) {
      const ditemukan = profiles.find((p) => p.id === activeProfileId) || null;
      if (ditemukan) {
        setProfilAktif(ditemukan);
        setLayar(ditemukan.tesKilatSelesai ? 'peta' : 'tes_kilat');
        if (!ditemukan.tesKilatSelesai) {
          setSoalTesKilat(buatSoalTesKilat());
        }
      }
    }
  }, []);

  // 2. Pantau status login Google untuk Akun Guru
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setGuruUser(u);
      if (u) {
        await pastikanProfilGuru();
      }
    });
    return () => unsub();
  }, []);

  // 3. Terapkan Mode Gelap / Terang (Ikuti Sistem / Terang / Gelap) pada <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const terapkanTema = () => {
      const pakaiGelap =
        modeTema === 'gelap' || (modeTema === 'sistem' && mediaQuery.matches);
      if (pakaiGelap) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    terapkanTema();
    mediaQuery.addEventListener('change', terapkanTema);
    return () => mediaQuery.removeEventListener('change', terapkanTema);
  }, [modeTema]);

  // 4. Terapkan Skala Teks (1.0 / 1.15 / 1.3) dari profil aktif
  useEffect(() => {
    const skala = profilAktif?.pengaturan?.skalaTeks || 1.0;
    document.documentElement.style.setProperty('--text-scale', String(skala));
  }, [profilAktif?.pengaturan?.skalaTeks]);

  const handleUbahModeTema = (temaBaru: ModeTema) => {
    setModeTema(temaBaru);
    simpanTemaLokal(temaBaru);
  };

  const toggleTemaCepat = () => {
    const urutan: ModeTema[] = ['sistem', 'terang', 'gelap'];
    const berikutnya = urutan[(urutan.indexOf(modeTema) + 1) % urutan.length];
    handleUbahModeTema(berikutnya);
  };

  /* ============================================================================
   * HANDLER PROFIL, ONBOARDING, DAN LOGIN GURU / SISWA
   * ============================================================================ */
  const handlePilihProfil = (p: Profil) => {
    setProfilAktif(p);
    if (!p.tesKilatSelesai) {
      setSoalTesKilat(buatSoalTesKilat());
      setLayar('tes_kilat');
    } else {
      setLayar('peta');
    }
  };

  const handleSimpanProfilOnboarding = (nama: string, kelas: KelasSD) => {
    const baru = buatProfilBaru(nama, kelas);
    setProfilAktif(baru);
    setSoalTesKilat(buatSoalTesKilat());
    setLayar('tes_kilat');
  };

  const handleMasukSiswaKode = async (kodeSiswa: string, pin: string): Promise<boolean> => {
    const profilDariCloud = await masukSebagaiSiswaDenganKode(kodeSiswa, pin);
    if (!profilDariCloud) return false;
    const daftarBaru = commitProfilKeLokal(profilDariCloud);
    setDaftarProfil(daftarBaru);
    setProfilAktif(profilDariCloud);
    if (!profilDariCloud.tesKilatSelesai) {
      setSoalTesKilat(buatSoalTesKilat());
      setLayar('tes_kilat');
    } else {
      setLayar('peta');
    }
    return true;
  };

  const handleMasukGuruGoogle = async () => {
    if (sedangLoginGuru) return;
    setSedangLoginGuru(true);
    setPesanLoginGuru(null);
    try {
      await signInWithPopup(auth, googleProvider);
      await pastikanProfilGuru();
      setLayar('dashboard_guru');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setPesanLoginGuru(
          'Jendela masuk Google ditutup sebelum selesai. Klik tombol "Masuk Guru (Google)" lagi untuk mencoba.'
        );
      } else if (code === 'auth/popup-blocked') {
        setPesanLoginGuru(
          'Jendela pop-up diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba masuk lagi.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setPesanLoginGuru(
          `Domain "${window.location.hostname}" belum terdaftar di Firebase Console (Authentication → Settings → Authorized domains).`
        );
      } else {
        setPesanLoginGuru(
          'Belum berhasil masuk dengan akun Google. Periksa koneksi internet lalu coba kembali.'
        );
      }
    } finally {
      setSedangLoginGuru(false);
    }
  };

  const handleKeluarGuru = async () => {
    await signOut(auth);
    setLayar('pilih_profil');
  };

  /* ============================================================================
   * HANDLER AKHIR TES KILAT (Tulis ke localStorage & Cloud tepat di akhir tes kilat)
   * ============================================================================ */
  const handleSelesaiTesKilat = async (
    hasilRekaman: { faktaId: string; benar: boolean; waktuMs: number }[]
  ) => {
    if (!profilAktif) return;
    const today = getTodayIso();
    const petaBaru: Record<string, Fakta> = { ...profilAktif.fakta };

    for (const item of hasilRekaman) {
      const lama = petaBaru[item.faktaId];
      if (!lama) continue;
      const { faktaBaru } = prosesJawabanFakta(lama, item.benar, item.waktuMs, today);
      petaBaru[item.faktaId] = faktaBaru;
    }

    const profilTerbaru: Profil = {
      ...profilAktif,
      fakta: petaBaru,
      tesKilatSelesai: true,
    };

    // Tulis localStorage hanya di akhir tes kilat
    const daftarBaru = commitProfilKeLokal(profilTerbaru);
    setDaftarProfil(daftarBaru);
    setProfilAktif(profilTerbaru);
    setLayar('peta');

    if (profilTerbaru.akunSiswa) {
      await sinkronkanProgresSiswaKeCloud(profilTerbaru).catch(() => {});
    }
  };

  /* ============================================================================
   * HANDLER ALUR SESI HARIAN (Pemanasan -> Jurus -> Latihan Inti -> Makhluk Bandel -> Ringkasan)
   * ============================================================================ */
  const handleMulaiSesiHariIni = async () => {
    if (!profilAktif || sedangMemulaiSesiRef.current) return;
    sedangMemulaiSesiRef.current = true;
    try {
      const today = getTodayIso();
      const salinanFakta: Record<string, Fakta> = JSON.parse(JSON.stringify(profilAktif.fakta));
      const soalPemanasan = buatSoalPemanasan(salinanFakta, today);
      const faktaJurus = pilihFaktaJurus(salinanFakta);
      const { soalList: soalLatihanInti } = buatSoalLatihanInti(salinanFakta, faktaJurus.id);
      const faktaMakhlukBandel = pilihFaktaMakhlukBandel(salinanFakta, []);

      let batasMenitSumber: number | null = null;
      if (profilAktif.akunSiswa?.portalHash) {
        batasMenitSumber = await ambilBatasMenitSiswaTerbaru(profilAktif.akunSiswa.portalHash);
        if (batasMenitSumber === null && typeof profilAktif.pengaturan.batasMenitSesi === 'number') {
          batasMenitSumber = profilAktif.pengaturan.batasMenitSesi;
        }
      }
      if (batasMenitSumber === null) {
        batasMenitSumber = bacaBatasMenitGuruLokal();
      }

      const rawMenit = Number(batasMenitSumber);
      const batasMenit =
        Number.isFinite(rawMenit) && rawMenit >= 1
          ? Math.min(180, Math.round(rawMenit))
          : 10;
      const detikBatas = batasMenit * 60;

      const draftAwal: DraftSesiHarian = {
        mulaiIso: new Date().toISOString(),
        mulaiMs: Date.now(),
        petaFaktaDraft: salinanFakta,
        soalPemanasan,
        faktaJurus,
        soalLatihanInti,
        faktaMakhlukBandel,
        totalSoalDijawab: 0,
        totalBenarDijawab: 0,
        totalWaktuMs: 0,
        faktaBaruLancarCount: 0,
        keliruIds: [],
        pakaiTokenBebas: false,
        streakAkhir: profilAktif.streak,
        waktuHabis: false,
      };

      sudahMenutupSesiRef.current = false;
      draftSesiRef.current = draftAwal;
      setDraftSesi(draftAwal);
      setTotalDetikSesi(detikBatas);
      setSisaDetikSesi(detikBatas);
      setSesiDijeda(false);
      setLayar('pemanasan');
    } finally {
      sedangMemulaiSesiRef.current = false;
    }
  };

  const catatJawabanKeDraftSesi = (faktaId: string, benar: boolean, waktuMs: number) => {
    const prev = draftSesiRef.current;
    if (!prev) return;
    const faktaLama = prev.petaFaktaDraft[faktaId];
    if (!faktaLama) return;

    const { faktaBaru, naikJadiLancar } = prosesJawabanFakta(
      faktaLama,
      benar,
      waktuMs,
      getTodayIso()
    );

    const petaFaktaDraft = {
      ...prev.petaFaktaDraft,
      [faktaId]: faktaBaru,
    };

    const keliruIds = benar ? prev.keliruIds : [...prev.keliruIds, faktaId];

    const nextDraft: DraftSesiHarian = {
      ...prev,
      petaFaktaDraft,
      totalSoalDijawab: prev.totalSoalDijawab + 1,
      totalBenarDijawab: prev.totalBenarDijawab + (benar ? 1 : 0),
      totalWaktuMs: prev.totalWaktuMs + waktuMs,
      faktaBaruLancarCount: prev.faktaBaruLancarCount + (naikJadiLancar ? 1 : 0),
      keliruIds,
    };

    draftSesiRef.current = nextDraft;
    setDraftSesi(nextDraft);
  };

  const handleSelesaiLatihanInti = () => {
    const cur = draftSesiRef.current;
    if (!cur) return;
    const makhlukTerpilih = pilihFaktaMakhlukBandel(cur.petaFaktaDraft, cur.keliruIds);
    const updated: DraftSesiHarian = {
      ...cur,
      faktaMakhlukBandel: makhlukTerpilih,
    };
    draftSesiRef.current = updated;
    setDraftSesi(updated);
    setLayar('makhluk_bandel');
  };

  /**
   * Akhir Sesi Harian (baik selesai tuntas maupun ditutup otomatis saat batas waktu habis):
   * - Hitung streak & token bebas
   * - Tambahkan entri Sesi
   * - Commit satu kali ke localStorage (dan sinkronkan ke Firestore jika Akun Siswa)
   */
  const tuntaskanSesiHarian = useCallback(
    async (karenaWaktuHabis: boolean) => {
      if (sudahMenutupSesiRef.current) return;
      const cur = draftSesiRef.current;
      if (!cur || !profilAktif) return;
      sudahMenutupSesiRef.current = true;
      setSesiDijeda(false);

      if (karenaWaktuHabis) {
        mainkanNada(
          'benar_lambat',
          profilAktif.pengaturan.suara,
          profilAktif.pengaturan.getar
        );
      }

      const today = getTodayIso();
      const selesaiIso = new Date().toISOString();
      const durasiMenit = Math.max(1, Math.round((Date.now() - cur.mulaiMs) / 60000));

      const { streakBaru, tokenBebasBaru, mingguTokenBaru, pakaiToken } =
        hitungStreakSesiTuntas(profilAktif, today);

      const sesiBaru: Sesi = {
        tanggal: today,
        mulai: cur.mulaiIso,
        selesai: selesaiIso,
        soal: cur.totalSoalDijawab,
        benar: cur.totalBenarDijawab,
        faktaBaru: cur.faktaBaruLancarCount,
        menit: durasiMenit,
        lancarTotal: hitungJumlahLancar(cur.petaFaktaDraft),
      };

      const profilTuntas: Profil = {
        ...profilAktif,
        fakta: cur.petaFaktaDraft,
        sesi: [...profilAktif.sesi, sesiBaru],
        streak: streakBaru,
        tokenBebas: tokenBebasBaru,
        mingguToken: mingguTokenBaru,
      };

      const finalDraft: DraftSesiHarian = {
        ...cur,
        pakaiTokenBebas: pakaiToken,
        streakAkhir: streakBaru,
        waktuHabis: karenaWaktuHabis,
      };
      draftSesiRef.current = finalDraft;
      setDraftSesi(finalDraft);

      // Tulis localStorage HANYA di akhir sesi
      const daftarBaru = commitProfilKeLokal(profilTuntas);
      setDaftarProfil(daftarBaru);
      setProfilAktif(profilTuntas);
      setLayar('ringkasan_sesi');

      if (profilTuntas.akunSiswa) {
        await sinkronkanProgresSiswaKeCloud(profilTuntas).catch(() => {});
      }
    },
    [profilAktif]
  );

  // Timer hitung mundur selama sesi aktif; jika 0 detik, tutup & simpan sesi otomatis
  const adalahLayarSesiAktif =
    layar === 'pemanasan' ||
    layar === 'jurus' ||
    layar === 'latihan_inti' ||
    layar === 'makhluk_bandel';

  useEffect(() => {
    if (!adalahLayarSesiAktif || sesiDijeda) return;

    const interval = window.setInterval(() => {
      setSisaDetikSesi((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [adalahLayarSesiAktif, sesiDijeda]);

  useEffect(() => {
    if (adalahLayarSesiAktif && sisaDetikSesi === 0) {
      tuntaskanSesiHarian(true);
    }
  }, [adalahLayarSesiAktif, sisaDetikSesi, tuntaskanSesiHarian]);

  const handleSelesaiMakhlukBandel = () => {
    tuntaskanSesiHarian(false);
  };

  /* ============================================================================
   * HANDLER PENGATURAN & PANEL ORANG TUA
   * ============================================================================ */
  const handleUbahPengaturanProfil = (perubahan: Partial<Profil['pengaturan']>) => {
    if (!profilAktif) return;
    const { batasMenitSesi: _diabaikan, ...perubahanSiswa } = perubahan;
    void _diabaikan;
    const diperbarui: Profil = {
      ...profilAktif,
      pengaturan: {
        ...profilAktif.pengaturan,
        ...perubahanSiswa,
      },
    };
    const daftarBaru = commitProfilKeLokal(diperbarui);
    setDaftarProfil(daftarBaru);
    setProfilAktif(diperbarui);
  };

  const handleResetProfilAktif = async () => {
    if (!profilAktif) return;
    const segar = resetProfilLokal(profilAktif);
    const { profiles } = bacaDataLokal();
    setDaftarProfil(profiles);
    setProfilAktif(segar);
    if (segar.akunSiswa) {
      await sinkronkanProgresSiswaKeCloud(segar).catch(() => {});
    }
  };

  const handleHapusProfil = (profilId: string) => {
    const { profiles, activeProfileId } = hapusProfilDariLokal(profilId);
    setDaftarProfil(profiles);
    if (profilAktif?.id === profilId) {
      const pengganti = profiles.find((p) => p.id === activeProfileId) || null;
      setProfilAktif(pengganti);
      setLayar(pengganti ? 'peta' : 'pilih_profil');
    }
  };

  const adalahLayarDashboardGuru = layar === 'dashboard_guru';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar Contract (3 Zona Bersih) */}
      <header className="sticky top-0 z-30 bg-[#F7EBD2]/90 dark:bg-[#06283D]/90 backdrop-blur-md border-b border-[#EAD6B3] dark:border-[#165D85]">
        <div
          className={`mx-auto px-4 py-3 flex items-center justify-between gap-4 ${
            adalahLayarDashboardGuru ? 'max-w-[980px]' : 'max-w-[560px]'
          }`}
        >
          {/* Zona 1: Brand Title */}
          <button
            type="button"
            onClick={() => {
              if (profilAktif && profilAktif.tesKilatSelesai) {
                setLayar('peta');
              } else {
                setLayar('pilih_profil');
              }
            }}
            className="font-display text-xl font-extrabold tracking-tight text-[#06283D] dark:text-[#F7EBD2] flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Compass className="w-6 h-6 text-[#FF6B57]" />
            <span>Pulau Angka</span>
          </button>

          {/* Zona 2: Nav Links Ringkas */}
          <nav className="hidden sm:flex items-center gap-5 text-sm font-bold text-[#0E4A6B] dark:text-[#F7EBD2]/85">
            {profilAktif && profilAktif.tesKilatSelesai && (
              <>
                <button
                  type="button"
                  onClick={() => setLayar('peta')}
                  className="hover:underline whitespace-nowrap shrink-0"
                >
                  Peta 10×10
                </button>
                <button
                  type="button"
                  onClick={() => setLayar('panel_ortu')}
                  className="hover:underline whitespace-nowrap shrink-0"
                >
                  Orang Tua
                </button>
                <button
                  type="button"
                  onClick={() => setLayar('pengaturan')}
                  className="hover:underline whitespace-nowrap shrink-0"
                >
                  Pengaturan
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setLayar('pilih_profil')}
              className="hover:underline whitespace-nowrap shrink-0"
            >
              Profil
            </button>
          </nav>

          {/* Zona 3: Tombol Tema Cepat */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTemaCepat}
              title={`Tema saat ini: ${modeTema}. Ketuk untuk mengganti.`}
              className="min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {modeTema === 'gelap' ? (
                <Moon className="w-4 h-4 text-[#FFC94A]" />
              ) : (
                <Sun className="w-4 h-4 text-[#FF6B57]" />
              )}
              <span className="capitalize">{modeTema}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama: max-width 560px di tengah untuk siswa, atau lebih lega untuk Dashboard Guru */}
      <main
        className={`w-full mx-auto px-4 pt-5 flex-1 ${
          adalahLayarDashboardGuru ? 'max-w-[980px]' : 'max-w-[560px]'
        }`}
      >
        {layar === 'pilih_profil' && (
          <LayarPilihProfil
            profiles={daftarProfil}
            onPilihProfil={handlePilihProfil}
            onTambahProfilBaru={() => setLayar('onboarding')}
            onBukaMasukSiswa={() => setLayar('masuk_siswa')}
            onMasukGuruGoogle={handleMasukGuruGoogle}
            sedangLoginGuru={sedangLoginGuru}
            pesanLoginGuru={pesanLoginGuru}
            guruAktifEmail={guruUser?.email}
            onBukaDashboardGuru={() => setLayar('dashboard_guru')}
          />
        )}

        {layar === 'masuk_siswa' && (
          <LayarMasukSiswa
            onBerhasilMasuk={handleMasukSiswaKode}
            onBatal={() => setLayar('pilih_profil')}
          />
        )}

        {layar === 'onboarding' && (
          <LayarOnboarding
            onSimpanProfilBaru={handleSimpanProfilOnboarding}
            onBatal={() => setLayar('pilih_profil')}
          />
        )}

        {layar === 'tes_kilat' && profilAktif && (
          <LayarTesKilat
            soalList={soalTesKilat}
            suaraAktif={profilAktif.pengaturan.suara}
            getarAktif={profilAktif.pengaturan.getar}
            onSelesaiTesKilat={handleSelesaiTesKilat}
          />
        )}

        {layar === 'peta' && profilAktif && (
          <LayarPeta10x10
            profil={profilAktif}
            onMulaiSesi={handleMulaiSesiHariIni}
            onBukaPanelOrtu={() => setLayar('panel_ortu')}
            onBukaPengaturan={() => setLayar('pengaturan')}
            onGantiProfil={() => setLayar('pilih_profil')}
          />
        )}

        {/* Bilah Hitung Mundur Batas Waktu Sesi */}
        {adalahLayarSesiAktif && draftSesi && (
          <div className="mb-4 rounded-[18px] px-4 py-3 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#0E4A6B] dark:text-[#F7EBD2]">
                <Clock
                  className={`w-4 h-4 ${
                    sisaDetikSesi <= 120 ? 'text-[#FFC94A]' : 'text-[#4FC3F7]'
                  }`}
                />
                <span>
                  {sesiDijeda ? 'Waktu sesi dijeda' : 'Sisa waktu sesi'}
                </span>
              </span>
              <span
                className={`font-display text-base font-extrabold tabular-nums ${
                  sisaDetikSesi <= 120
                    ? 'text-[#06283D] dark:text-[#FFC94A]'
                    : 'text-[#06283D] dark:text-[#F7EBD2]'
                }`}
              >
                {String(Math.floor(sisaDetikSesi / 60)).padStart(2, '0')}:
                {String(sisaDetikSesi % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  sisaDetikSesi <= 120 ? 'bg-[#FFC94A]' : 'bg-[#4FC3F7]'
                }`}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Math.round((sisaDetikSesi / Math.max(1, totalDetikSesi)) * 100))
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {layar === 'pemanasan' && profilAktif && draftSesi && (
          <LayarPemanasan
            soalList={draftSesi.soalPemanasan}
            suaraAktif={profilAktif.pengaturan.suara}
            getarAktif={profilAktif.pengaturan.getar}
            onCatatJawaban={catatJawabanKeDraftSesi}
            onSelesaiPemanasan={() => setLayar('jurus')}
          />
        )}

        {layar === 'jurus' && draftSesi && (
          <LayarJurus
            faktaTarget={draftSesi.faktaJurus}
            onLanjutLatihanInti={() => setLayar('latihan_inti')}
          />
        )}

        {layar === 'latihan_inti' && profilAktif && draftSesi && (
          <LayarLatihanInti
            soalAwal={draftSesi.soalLatihanInti}
            suaraAktif={profilAktif.pengaturan.suara}
            getarAktif={profilAktif.pengaturan.getar}
            onCatatJawaban={catatJawabanKeDraftSesi}
            onSelesaiLatihanInti={handleSelesaiLatihanInti}
            onPerubahanJeda={setSesiDijeda}
          />
        )}

        {layar === 'makhluk_bandel' && profilAktif && draftSesi && (
          <LayarMakhlukBandel
            faktaSulit={draftSesi.faktaMakhlukBandel}
            suaraAktif={profilAktif.pengaturan.suara}
            getarAktif={profilAktif.pengaturan.getar}
            onCatatJawaban={catatJawabanKeDraftSesi}
            onMenangMakhluk={handleSelesaiMakhlukBandel}
          />
        )}

        {layar === 'ringkasan_sesi' && profilAktif && draftSesi && (
          <LayarRingkasanSesi
            nama={profilAktif.nama}
            soalDijawab={draftSesi.totalSoalDijawab}
            benarDijawab={draftSesi.totalBenarDijawab}
            rataWaktuMs={
              draftSesi.totalSoalDijawab > 0
                ? Math.round(draftSesi.totalWaktuMs / draftSesi.totalSoalDijawab)
                : 0
            }
            faktaBaruLancar={draftSesi.faktaBaruLancarCount}
            streak={draftSesi.streakAkhir}
            pakaiTokenBebas={draftSesi.pakaiTokenBebas}
            waktuHabis={draftSesi.waktuHabis}
            onKembaliKePeta={() => setLayar('peta')}
            onGantiAnakBerikutnya={() =>
              setLayar(profilAktif.akunSiswa ? 'masuk_siswa' : 'pilih_profil')
            }
          />
        )}

        {layar === 'panel_ortu' && profilAktif && (
          <LayarPanelOrangTua
            profil={profilAktif}
            onKembali={() => setLayar('peta')}
            onResetProfil={handleResetProfilAktif}
          />
        )}

        {layar === 'pengaturan' && profilAktif && (
          <LayarPengaturan
            profil={profilAktif}
            semuaProfil={daftarProfil}
            modeTema={modeTema}
            onUbahPengaturan={handleUbahPengaturanProfil}
            onUbahModeTema={handleUbahModeTema}
            onPilihProfilLain={(p) => {
              handlePilihProfil(p);
            }}
            onTambahProfil={() => setLayar('onboarding')}
            onHapusProfil={handleHapusProfil}
            onKembali={() => setLayar('peta')}
          />
        )}

        {layar === 'dashboard_guru' && (
          <LayarDashboardGuru
            guruNama={guruUser?.displayName || 'Guru Pulau Angka'}
            guruEmail={guruUser?.email || ''}
            onKembaliKeBeranda={() =>
              setLayar(profilAktif?.tesKilatSelesai ? 'peta' : 'pilih_profil')
            }
            onKeluarGuru={handleKeluarGuru}
          />
        )}
      </main>
    </div>
  );
}
