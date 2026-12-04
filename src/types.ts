export type StatusFakta = 'lancar' | 'lambat' | 'salah' | 'belum';
export type IntervalHari = 0 | 1 | 3 | 7 | 14 | 30;
export type KelasSD = 3 | 4 | 5 | 6;
export type SkalaTeks = 1.0 | 1.15 | 1.3;
export type ModeTema = 'sistem' | 'terang' | 'gelap';

export interface Fakta {
  id: string; // e.g. "7x8"
  a: number;
  b: number;
  hasil: number;
  status: StatusFakta;
  hariLancar: string[]; // array tanggal unik YYYY-MM-DD saat benar <= 3 detik
  intervalHari: IntervalHari;
  jatuhTempo: string; // ISO date YYYY-MM-DD
  totalCoba: number;
  totalBenar: number;
  rataWaktuMs: number;
}

export interface Sesi {
  tanggal: string; // YYYY-MM-DD
  mulai: string; // ISO datetime
  selesai: string; // ISO datetime
  soal: number;
  benar: number;
  faktaBaru: number;
  menit: number;
  lancarTotal?: number; // jumlah fakta lancar pada akhir sesi untuk grafik
}

export interface PengaturanProfil {
  suara: boolean;
  skalaTeks: SkalaTeks;
  getar: boolean;
  batasMenitSesi?: number;
}

export interface Profil {
  id: string;
  nama: string;
  kelas: KelasSD;
  fakta: Record<string, Fakta>;
  sesi: Sesi[];
  streak: number;
  tokenBebas: number; // 0 atau 1 per minggu
  mingguToken?: string;
  tesKilatSelesai?: boolean;
  pengaturan: PengaturanProfil;
  // Metadata opsional jika terhubung dengan Akun Siswa buatan Guru
  akunSiswa?: {
    portalHash: string;
    studentId: string;
    teacherUid: string;
    kodeSiswa: string;
    rombel: string;
  };
}

export interface JurusStrategi {
  judul: string;
  kategori: string;
  ringkasan: string;
  langkah: string[];
  contohVisual: string;
}

export interface SoalLatihan {
  faktaId: string;
  tampilA: number;
  tampilB: number;
  hasil: number;
  adalahBaru?: boolean;
  adalahUlangan?: boolean;
}

export type LayarApp =
  | 'pilih_profil'
  | 'masuk_siswa'
  | 'onboarding'
  | 'tes_kilat'
  | 'peta'
  | 'pemanasan'
  | 'jurus'
  | 'latihan_inti'
  | 'makhluk_bandel'
  | 'ringkasan_sesi'
  | 'panel_ortu'
  | 'pengaturan'
  | 'dashboard_guru';
