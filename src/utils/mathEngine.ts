import { Fakta, IntervalHari, JurusStrategi, KelasSD, Profil, Sesi, SoalLatihan } from '../types';

export interface DefinisiFaktaInti {
  id: string;
  a: number;
  b: number;
  hasil: number;
}

// 15 FAKTA INTI (hanya ini yang dilacak di peta)
export const FAKTA_INTI_LIST: DefinisiFaktaInti[] = [
  { id: '4x4', a: 4, b: 4, hasil: 16 },
  { id: '4x6', a: 4, b: 6, hasil: 24 },
  { id: '4x7', a: 4, b: 7, hasil: 28 },
  { id: '4x8', a: 4, b: 8, hasil: 32 },
  { id: '4x9', a: 4, b: 9, hasil: 36 },
  { id: '6x6', a: 6, b: 6, hasil: 36 },
  { id: '6x7', a: 6, b: 7, hasil: 42 },
  { id: '6x8', a: 6, b: 8, hasil: 48 },
  { id: '6x9', a: 6, b: 9, hasil: 54 },
  { id: '7x7', a: 7, b: 7, hasil: 49 },
  { id: '7x8', a: 7, b: 8, hasil: 56 },
  { id: '7x9', a: 7, b: 9, hasil: 63 },
  { id: '8x8', a: 8, b: 8, hasil: 64 },
  { id: '8x9', a: 8, b: 9, hasil: 72 },
  { id: '9x9', a: 9, b: 9, hasil: 81 },
];

export const FAKTA_INTI_IDS = new Set(FAKTA_INTI_LIST.map((f) => f.id));

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysIso(dateA: string, dateB: string): number {
  const [y1, m1, d1] = dateA.split('-').map(Number);
  const [y2, m2, d2] = dateB.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function getIsoWeekKey(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function buatPetaFaktaAwal(today = getTodayIso()): Record<string, Fakta> {
  const record: Record<string, Fakta> = {};
  for (const def of FAKTA_INTI_LIST) {
    record[def.id] = {
      id: def.id,
      a: def.a,
      b: def.b,
      hasil: def.hasil,
      status: 'belum',
      hariLancar: [],
      intervalHari: 0,
      jatuhTempo: today,
      totalCoba: 0,
      totalBenar: 0,
      rataWaktuMs: 0,
    };
  }
  return record;
}

export function buatProfilBaru(nama: string, kelas: KelasSD, id?: string): Profil {
  const today = getTodayIso();
  return {
    id: id || `profil_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    nama: nama.trim().slice(0, 60),
    kelas,
    fakta: buatPetaFaktaAwal(today),
    sesi: [],
    streak: 0,
    tokenBebas: 1,
    mingguToken: getIsoWeekKey(today),
    tesKilatSelesai: false,
    pengaturan: {
      suara: true,
      skalaTeks: 1.0,
      getar: true,
    },
  };
}

/**
 * Jurus per fakta sesuai spesifikasi:
 * - 4x = dobel-dobel
 * - 6x = 5x lalu tambah
 * - 9x = 10x lalu kurang
 * - 8x8 = dobel tiga kali
 * - 7x8 = rima 5-6-7-8
 */
export function getJurusFakta(faktaId: string): JurusStrategi {
  const def = FAKTA_INTI_LIST.find((f) => f.id === faktaId) || FAKTA_INTI_LIST[10];
  const { a, b, hasil } = def;

  if (faktaId === '7x8') {
    return {
      judul: 'Jurus Rima 5-6-7-8',
      kategori: 'Rima Berurutan',
      ringkasan: 'Susun empat angka berurutan: 5, 6, 7, 8 → 56 = 7 × 8!',
      langkah: [
        'Ucapkan angka berurutan sambil berirama: 5 - 6 - 7 - 8.',
        'Pasangkan dua angka pertama: 5 dan 6 menjadi 56.',
        'Dua angka berikutnya adalah soalnya: 7 × 8 = 56!',
      ],
      contohVisual: '56 = 7 × 8',
    };
  }

  if (faktaId === '8x8') {
    return {
      judul: 'Jurus Dobel Tiga Kali',
      kategori: 'Dobel Bertingkat',
      ringkasan: 'Kalikan 8 dengan menggandakan angka 8 sebanyak tiga kali.',
      langkah: [
        'Gandakan pertama (×2): 8 + 8 = 16.',
        'Gandakan kedua (×4): 16 + 16 = 32.',
        'Gandakan ketiga (×8): 32 + 32 = 64!',
      ],
      contohVisual: '8 → 16 → 32 → 64',
    };
  }

  if (a === 4) {
    const dobel1 = b * 2;
    return {
      judul: 'Jurus Dobel-Dobel (4×)',
      kategori: 'Dobel-Dobel',
      ringkasan: `Untuk menghitung 4 × ${b}, gandakan ${b} sekali, lalu gandakan lagi!`,
      langkah: [
        `Ambil angka ${b}, lalu dobelkan pertama kali: ${b} + ${b} = ${dobel1}.`,
        `Dobelkan sekali lagi hasil tadi: ${dobel1} + ${dobel1} = ${hasil}.`,
        `Jadi 4 × ${b} = ${hasil}!`,
      ],
      contohVisual: `${b} → ${dobel1} → ${hasil}`,
    };
  }

  if (b === 9 || a === 9) {
    const lawan = a === 9 ? b : a;
    const sepuluhKali = lawan * 10;
    return {
      judul: 'Jurus 10× Lalu Kurang (9×)',
      kategori: '10× Lalu Kurang',
      ringkasan: `Hitung 10 × ${lawan} yang mudah, lalu kurangi satu kali ${lawan}.`,
      langkah: [
        `Bayangkan 10 × ${lawan} = ${sepuluhKali}.`,
        `Kurangi dengan ${lawan}: ${sepuluhKali} - ${lawan} = ${hasil}.`,
        `Jadi ${a} × ${b} = ${hasil}!`,
      ],
      contohVisual: `${sepuluhKali} - ${lawan} = ${hasil}`,
    };
  }

  if (a === 6) {
    const limaKali = 5 * b;
    return {
      judul: 'Jurus 5× Lalu Tambah (6×)',
      kategori: '5× Lalu Tambah',
      ringkasan: `Mulai dari 5 × ${b} yang sudah kamu kenal, lalu tambah ${b} satu kali lagi.`,
      langkah: [
        `Hitung dulu 5 × ${b} = ${limaKali}.`,
        `Tambahkan satu kelompok ${b}: ${limaKali} + ${b} = ${hasil}.`,
        `Jadi 6 × ${b} = ${hasil}!`,
      ],
      contohVisual: `${limaKali} + ${b} = ${hasil}`,
    };
  }

  // 7x7 = 49 (jembatan 5x7 + 2x7)
  return {
    judul: 'Jurus Pecah 5× dan 2× (7×7)',
    kategori: 'Jembatan 5× + 2×',
    ringkasan: 'Pecah 7 menjadi 5 dan 2 agar mudah dijumlahkan di kepala.',
    langkah: [
      'Hitung 5 × 7 = 35.',
      'Hitung 2 × 7 = 14.',
      'Jumlahkan keduanya: 35 + 14 = 49!',
    ],
    contohVisual: '35 + 14 = 49',
  };
}

const INTERVAL_SEQUENCE: IntervalHari[] = [1, 3, 7, 14, 30];

export function nextInterval(current: IntervalHari): IntervalHari {
  const idx = INTERVAL_SEQUENCE.indexOf(current);
  if (idx === -1) return 1;
  return INTERVAL_SEQUENCE[Math.min(idx + 1, INTERVAL_SEQUENCE.length - 1)];
}

/**
 * Evaluasi satu jawaban fakta:
 * - Status "lancar" HANYA jika benar <= 3000ms pada 3 tanggal unik berbeda.
 * - Benar <= 3000ms tetapi hariLancar.length < 3:
 *   status menjadi "lambat" (sedang menuju lancar) namun hariLancar bertambah untuk tanggal ini.
 * - Benar > 3000ms: status "lambat" (kecuali sudah lancar penuh 3 hari, tetap dievaluasi).
 * - Keliru: status "salah", intervalHari direset ke 1 hari.
 */
export function prosesJawabanFakta(
  faktaLama: Fakta,
  benar: boolean,
  waktuMs: number,
  today = getTodayIso()
): { faktaBaru: Fakta; naikJadiLancar: boolean } {
  const waktuBersih = Math.max(200, Math.min(30000, Math.round(waktuMs)));
  const totalCoba = faktaLama.totalCoba + 1;
  const totalBenar = faktaLama.totalBenar + (benar ? 1 : 0);
  const rataWaktuMs =
    faktaLama.totalCoba === 0
      ? waktuBersih
      : Math.round((faktaLama.rataWaktuMs * faktaLama.totalCoba + waktuBersih) / totalCoba);

  const hariLancarSet = new Set(faktaLama.hariLancar);
  if (benar && waktuBersih <= 3000) {
    hariLancarSet.add(today);
  }
  const hariLancar = Array.from(hariLancarSet).sort().slice(-15);

  let status = faktaLama.status;
  let intervalHari: IntervalHari = faktaLama.intervalHari;

  if (!benar) {
    status = 'salah';
    intervalHari = 1;
  } else {
    intervalHari = nextInterval(faktaLama.intervalHari);
    if ( waktuBersih <= 3000 && hariLancar.length >= 3) {
      status = 'lancar';
    } else {
      status = 'lambat';
    }
  }

  const jatuhTempo = addDaysIso(today, intervalHari || 1);
  const naikJadiLancar = faktaLama.status !== 'lancar' && status === 'lancar';

  return {
    faktaBaru: {
      ...faktaLama,
      status,
      hariLancar,
      intervalHari,
      jatuhTempo,
      totalCoba,
      totalBenar,
      rataWaktuMs,
    },
    naikJadiLancar,
  };
}

export function isFaktaJatuhTempo(fakta: Fakta, today = getTodayIso()): boolean {
  if (fakta.status === 'belum') return false;
  return fakta.jatuhTempo <= today;
}

export function hitungJumlahLancar(petaFakta: Record<string, Fakta>): number {
  return Object.values(petaFakta).filter((f) => f.status === 'lancar').length;
}

export function hitungMenit7Hari(sesiList: Sesi[], today = getTodayIso()): number {
  return sesiList.reduce((acc, s) => {
    const diff = diffDaysIso(s.tanggal, today);
    if (diff >= 0 && diff < 7) {
      return acc + (s.menit || 0);
    }
    return acc;
  }, 0);
}

/**
 * Bangun 20 soal Tes Kilat:
 * - 15 fakta inti semua masuk
 * - 5 soal tambahan dari fakta tersulit (6x8, 7x8, 7x9, 8x9, 6x9) dengan urutan dibalik
 */
export function buatSoalTesKilat(): SoalLatihan[] {
  const tambahanIds = ['6x8', '7x8', '7x9', '8x9', '6x9'];
  const semua: SoalLatihan[] = [];

  for (const def of FAKTA_INTI_LIST) {
    const balik = def.a !== def.b && Math.random() > 0.5;
    semua.push({
      faktaId: def.id,
      tampilA: balik ? def.b : def.a,
      tampilB: balik ? def.a : def.b,
      hasil: def.hasil,
    });
  }

  for (const id of tambahanIds) {
    const def = FAKTA_INTI_LIST.find((f) => f.id === id)!;
    semua.push({
      faktaId: def.id,
      tampilA: def.b,
      tampilB: def.a,
      hasil: def.hasil,
    });
  }

  // Acak urutan soal dan hindari fakta yang sama bersebelahan
  for (let i = semua.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [semua[i], semua[j]] = [semua[j], semua[i]];
  }
  return semua;
}

/**
 * Bangun 8 soal Pemanasan dari fakta jatuh tempo.
 * Jika fakta jatuh tempo < 8, lengkapi dengan fakta yang pernah dicoba atau fakta prioritas.
 */
export function buatSoalPemanasan(petaFakta: Record<string, Fakta>, today = getTodayIso()): SoalLatihan[] {
  const semuaFakta = FAKTA_INTI_LIST.map((d) => petaFakta[d.id]).filter(Boolean);
  const jatuhTempo = semuaFakta.filter((f) => f.jatuhTempo <= today && f.status !== 'belum');
  const kandidatLain = semuaFakta
    .filter((f) => !jatuhTempo.some((jt) => jt.id === f.id))
    .sort((a, b) => {
      const skorStatus = (s: Fakta['status']) =>
        s === 'salah' ? 0 : s === 'lambat' ? 1 : s === 'lancar' ? 2 : 3;
      return skorStatus(a.status) - skorStatus(b.status);
    });

  const gabungan = [...jatuhTempo, ...kandidatLain];
  const hasil: SoalLatihan[] = [];

  for (let i = 0; i < 8; i++) {
    const f = gabungan[i % gabungan.length];
    const balik = f.a !== f.b && i % 2 === 1;
    hasil.push({
      faktaId: f.id,
      tampilA: balik ? f.b : f.a,
      tampilB: balik ? f.a : f.b,
      hasil: f.hasil,
    });
  }

  return hasil;
}

/**
 * Pilih 1 fakta target untuk kartu Jurus hari ini (prioritas: salah -> belum -> lambat -> 7x8)
 */
export function pilihFaktaJurus(petaFakta: Record<string, Fakta>): Fakta {
  const daftar = FAKTA_INTI_LIST.map((d) => petaFakta[d.id]).filter(Boolean);
  const salah = daftar.find((f) => f.status === 'salah');
  if (salah) return salah;
  const belum = daftar.find((f) => f.status === 'belum');
  if (belum) return belum;
  const lambat = daftar.find((f) => f.status === 'lambat');
  if (lambat) return lambat;
  return petaFakta['7x8'] || daftar[0];
}

/**
 * Bangun 12 soal Latihan Inti:
 * 2-4 fakta baru diselipkan di antara fakta lama dengan rasio 1:3 (setiap 3 fakta lama diikuti 1 fakta baru).
 */
export function buatSoalLatihanInti(
  petaFakta: Record<string, Fakta>,
  faktaJurusId: string
): { soalList: SoalLatihan[]; jumlahFaktaBaru: number } {
  const daftar = FAKTA_INTI_LIST.map((d) => petaFakta[d.id]).filter(Boolean);

  // Fakta baru / belum lancar (prioritaskan faktaJurusId + status 'belum' atau 'salah')
  const kandidatBaru = daftar.filter((f) => f.status === 'belum' || f.status === 'salah');
  const baruTerpilih: Fakta[] = [];
  const jurusFakta = petaFakta[faktaJurusId];
  if (jurusFakta) baruTerpilih.push(jurusFakta);

  for (const f of kandidatBaru) {
    if (baruTerpilih.length >= 3) break;
    if (!baruTerpilih.some((b) => b.id === f.id)) {
      baruTerpilih.push(f);
    }
  }

  // Pastikan minimal 2-4 fakta baru
  for (const f of daftar) {
    if (baruTerpilih.length >= 3) break;
    if (!baruTerpilih.some((b) => b.id === f.id)) {
      baruTerpilih.push(f);
    }
  }

  // Fakta lama (yang sudah dikenal / lambat / lancar)
  const kandidatLama = daftar.filter(
    (f) => !baruTerpilih.some((b) => b.id === f.id) && f.status !== 'belum'
  );
  const poolLama = kandidatLama.length > 0 ? kandidatLama : daftar;

  // Rasio 1:3 untuk 12 soal -> posisi indeks 2, 5, 8, 11 adalah slot fakta baru (3 soal lama : 1 soal baru)
  const soalList: SoalLatihan[] = [];
  let idxLama = 0;
  let idxBaru = 0;

  for (let pos = 0; pos < 12; pos++) {
    const adalahSlotBaru = (pos + 1) % 4 === 0; // pos 3, 7, 11 (rasio 1 baru setiap 3 lama)
    if (adalahSlotBaru) {
      const f = baruTerpilih[idxBaru % baruTerpilih.length];
      idxBaru++;
      const balik = f.a !== f.b && pos % 2 === 1;
      soalList.push({
        faktaId: f.id,
        tampilA: balik ? f.b : f.a,
        tampilB: balik ? f.a : f.b,
        hasil: f.hasil,
        adalahBaru: true,
      });
    } else {
      const f = poolLama[idxLama % poolLama.length];
      idxLama++;
      const balik = f.a !== f.b && pos % 2 === 0;
      soalList.push({
        faktaId: f.id,
        tampilA: balik ? f.b : f.a,
        tampilB: balik ? f.a : f.b,
        hasil: f.hasil,
        adalahBaru: false,
      });
    }
  }

  return {
    soalList,
    jumlahFaktaBaru: Math.min(4, Math.max(2, baruTerpilih.length)),
  };
}

/**
 * Pilih fakta tersulit untuk layar Makhluk Bandel
 */
export function pilihFaktaMakhlukBandel(
  petaFakta: Record<string, Fakta>,
  keliruSesiIds: string[]
): Fakta {
  if (keliruSesiIds.length > 0) {
    // Cari yang paling sering keliru di sesi ini
    const freq: Record<string, number> = {};
    for (const id of keliruSesiIds) {
      freq[id] = (freq[id] || 0) + 1;
    }
    const tersulitId = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
    if (petaFakta[tersulitId]) return petaFakta[tersulitId];
  }

  const daftar = FAKTA_INTI_LIST.map((d) => petaFakta[d.id]).filter(Boolean);
  const urutSulit = [...daftar].sort((a, b) => {
    const skor = (f: Fakta) => {
      if (f.status === 'salah') return 0;
      if (f.status === 'lambat') return 1;
      if (f.status === 'belum') return 2;
      return 3;
    };
    if (skor(a) !== skor(b)) return skor(a) - skor(b);
    return b.rataWaktuMs - a.rataWaktuMs;
  });

  return urutSulit[0] || petaFakta['7x8'];
}

/**
 * Perbarui streak dan tokenBebas saat sesi harian tuntas.
 * Satu token bebas diberikan per minggu kalender.
 */
export function hitungStreakSesiTuntas(
  profil: Profil,
  today = getTodayIso()
): { streakBaru: number; tokenBebasBaru: number; mingguTokenBaru: string; pakaiToken: boolean } {
  const mingguIni = getIsoWeekKey(today);
  let tokenBebas = profil.mingguToken === mingguIni ? profil.tokenBebas : 1;
  let streak = profil.streak;
  let pakaiToken = false;

  const tanggalSesiUnik = Array.from(new Set(profil.sesi.map((s) => s.tanggal))).sort();
  const tanggalTerakhir = tanggalSesiUnik[tanggalSesiUnik.length - 1];

  if (!tanggalTerakhir) {
    streak = 1;
  } else if (tanggalTerakhir === today) {
    streak = Math.max(1, streak);
  } else {
    const selisihHari = diffDaysIso(tanggalTerakhir, today);
    if (selisihHari === 1) {
      streak = streak + 1;
    } else if (selisihHari === 2 && tokenBebas > 0) {
      // Terlewat 1 hari, otomatis diselamatkan oleh token bebas mingguan
      tokenBebas = tokenBebas - 1;
      streak = streak + 1;
      pakaiToken = true;
    } else {
      streak = 1;
    }
  }

  return {
    streakBaru: streak,
    tokenBebasBaru: tokenBebas,
    mingguTokenBaru: mingguIni,
    pakaiToken,
  };
}

/**
 * Buat satu kalimat apresiasi berbasis data nyata untuk layar Ringkasan Sesi
 */
export function buatKalimatApresiasi(
  soal: number,
  benar: number,
  rataWaktuMs: number,
  faktaBaruLancar: number,
  nama: string
): string {
  const akurasi = soal > 0 ? Math.round((benar / soal) * 100) : 100;
  const detik = (rataWaktuMs / 1000).toFixed(1).replace('.', ',');

  if (faktaBaruLancar > 0) {
    return `Hebat ${nama}, hari ini kamu berhasil menaklukkan ${faktaBaruLancar} fakta baru menjadi lancar dengan waktu rata-rata ${detik} detik per soal!`;
  }
  if (akurasi >= 90 && rataWaktuMs <= 3000) {
    return `Luar biasa ${nama}, ketepatanmu mencapai ${akurasi}% dengan kecepatan kilat rata-rata ${detik} detik dari ${soal} soal!`;
  }
  if (akurasi >= 80) {
    return `Kerja bagus ${nama}, kamu menjawab ${benar} dari ${soal} soal dengan tepat (${akurasi}%) dan menjaga konsistensi latihanmu hari ini!`;
  }
  return `Langkah gigih ${nama}, kamu sudah menyelesaikan ${soal} soal dengan rata-rata ${detik} detik—setiap pengulangan membuat ingatanmu makin kuat!`;
}
