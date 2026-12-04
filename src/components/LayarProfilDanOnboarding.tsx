import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  GraduationCap,
  KeyRound,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { KelasSD, Profil } from '../types';
import { muatDaftarNamaSiswa, StudentDirectoryDoc } from '../utils/cloudSync';
import { hitungJumlahLancar } from '../utils/mathEngine';
import { GambarStorybook, STORYBOOK_IMAGES } from './StorybookArtwork';
import { KeypadAngka } from './KeypadAngka';

interface LayarPilihProfilProps {
  profiles: Profil[];
  onPilihProfil: (profil: Profil) => void;
  onTambahProfilBaru: () => void;
  onBukaMasukSiswa: () => void;
  onMasukGuruGoogle: () => void;
  sedangLoginGuru: boolean;
  pesanLoginGuru?: string | null;
  guruAktifEmail?: string | null;
  onBukaDashboardGuru: () => void;
}

export function LayarPilihProfil({
  profiles,
  onPilihProfil,
  onTambahProfilBaru,
  onBukaMasukSiswa,
  onMasukGuruGoogle,
  sedangLoginGuru,
  pesanLoginGuru,
  guruAktifEmail,
  onBukaDashboardGuru,
}: LayarPilihProfilProps) {
  return (
    <div className="space-y-6 pb-8">
      {/* Banner Ilustrasi Pulau Angka */}
      <div className="rounded-[20px] overflow-hidden border border-[#EAD6B3] dark:border-[#165D85] bg-white dark:bg-[#0E4A6B] shadow-sm">
        <div className="relative h-44 w-full">
          <GambarStorybook
            src={STORYBOOK_IMAGES.islandHero}
            alt="Ilustrasi Pulau Angka"
            jenisFallback="pulau"
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06283D]/90 via-[#06283D]/35 to-transparent flex flex-col justify-end p-5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F7EBD2] tracking-wide">
              Selamat Datang di Pulau Angka!
            </h1>
            <p className="text-sm text-[#F7EBD2]/90">
              Petualangan 10 menit sehari menaklukkan 15 fakta inti perkalian.
            </p>
          </div>
        </div>

        {/* Pilihan Masuk Akun Siswa (Kode Guru) & Akun Guru (Google) */}
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#EAD6B3]/60 dark:border-[#165D85]">
          <button
            type="button"
            onClick={onBukaMasukSiswa}
            className="min-h-[56px] px-5 py-3 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-5 h-5 shrink-0" />
            <span>Masuk Akun Siswa</span>
          </button>

          {guruAktifEmail ? (
            <button
              type="button"
              onClick={onBukaDashboardGuru}
              className="min-h-[56px] px-5 py-3 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] hover:opacity-95 text-[#F7EBD2] font-display font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-5 h-5 text-[#FFC94A] shrink-0" />
              <span>Buka Dashboard Guru</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={sedangLoginGuru}
              onClick={onMasukGuruGoogle}
              className="min-h-[56px] px-5 py-3 rounded-full bg-[#06283D] dark:bg-[#F7EBD2] text-[#F7EBD2] dark:text-[#06283D] font-display font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-5 h-5 shrink-0" />
              <span>{sedangLoginGuru ? 'Menghubungkan...' : 'Masuk Guru (Google)'}</span>
            </button>
          )}
        </div>

        {pesanLoginGuru && (
          <div
            role="status"
            className="mx-4 sm:mx-5 mb-4 sm:mb-5 p-3.5 rounded-[16px] bg-[#FFC94A]/20 border border-[#FFC94A] text-xs sm:text-sm font-semibold leading-relaxed"
          >
            {pesanLoginGuru}
          </div>
        )}
      </div>

      {/* Daftar Kartu Profil di Perangkat Ini */}
      <section className="space-y-3" aria-labelledby="heading-pilih-profil">
        <div className="flex items-center justify-between">
          <h2 id="heading-pilih-profil" className="font-display text-xl font-bold">
            Pilih Profil Kamu
          </h2>
          <span className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
            {profiles.length} profil tersimpan
          </span>
        </div>

        {profiles.length === 0 ? (
          <div className="rounded-[20px] p-6 bg-white/80 dark:bg-[#0E4A6B]/80 border border-[#EAD6B3] dark:border-[#165D85] text-center space-y-2">
            <p className="font-semibold text-base">
              Belum ada profil di perangkat ini.
            </p>
            <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80">
              Kamu bisa masuk memakai Kode Siswa dari gurumu, atau membuat profil baru di bawah ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {profiles.map((p) => {
              const jmlLancar = hitungJumlahLancar(p.fakta);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPilihProfil(p)}
                  className="w-full min-h-[76px] p-4 rounded-[20px] bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] hover:border-[#4FC3F7] flex items-center justify-between gap-4 text-left shadow-sm transition-colors duration-150"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#0E4A6B] dark:bg-[#06283D] text-[#FFC94A] font-display text-xl font-extrabold flex items-center justify-center shrink-0">
                      {p.nama.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold truncate">
                        {p.nama}
                      </div>
                      <div className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80 flex flex-wrap items-center gap-1.5">
                        <span>Kelas {p.kelas} SD</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{jmlLancar}/15 lancar</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Streak {p.streak} hari</span>
                        {p.akunSiswa && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Kode {p.akunSiswa.kodeSiswa}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="px-4 py-2 rounded-full bg-[#2FBF71]/20 text-[#06283D] dark:text-[#F7EBD2] font-display font-bold text-sm whitespace-nowrap shrink-0">
                    Mulai
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onTambahProfilBaru}
          className="w-full min-h-[56px] px-5 py-3 rounded-full bg-white dark:bg-[#0E4A6B] border-2 border-dashed border-[#0E4A6B]/40 dark:border-[#4FC3F7]/50 hover:border-[#FF6B57] font-display font-bold text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5 text-[#FF6B57]" />
          <span>Tambah Profil Mandiri</span>
        </button>
      </section>
    </div>
  );
}

interface LayarOnboardingProps {
  onSimpanProfilBaru: (nama: string, kelas: KelasSD) => void;
  onBatal: () => void;
}

export function LayarOnboarding({ onSimpanProfilBaru, onBatal }: LayarOnboardingProps) {
  const [kelas, setKelas] = useState<KelasSD>(4);
  const [nama, setNama] = useState('');
  const [izinOrtu, setIzinOrtu] = useState(false);

  const valid = nama.trim().length >= 2 && izinOrtu;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSimpanProfilBaru(nama.trim(), kelas);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] space-y-6 shadow-sm"
    >
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-extrabold">Kenalan Dulu, Yuk!</h1>
        <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80">
          Isi nama panggilan dan kelasmu supaya petualangan Pulau Angka pas untuk kamu.
        </p>
      </div>

      {/* Pilihan Kelas 3-6 */}
      <div className="space-y-2">
        <label className="block font-display font-bold text-base">
          Kamu sekarang kelas berapa?
        </label>
        <div className="grid grid-cols-4 gap-2.5">
          {([3, 4, 5, 6] as KelasSD[]).map((k) => {
            const aktif = kelas === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKelas(k)}
                className={`min-h-[56px] rounded-full font-display text-lg font-bold transition-colors whitespace-nowrap shrink-0 ${
                  aktif
                    ? 'bg-[#FF6B57] text-white shadow-sm'
                    : 'bg-[#F7EBD2]/60 dark:bg-[#06283D] text-[#06283D] dark:text-[#F7EBD2] border border-[#EAD6B3] dark:border-[#165D85]'
                }`}
              >
                Kelas {k}
              </button>
            );
          })}
        </div>
      </div>

      {/* Nama Panggilan */}
      <div className="space-y-2">
        <label htmlFor="input-nama-panggilan" className="block font-display font-bold text-base">
          Tulis nama panggilan kamu
        </label>
        <input
          id="input-nama-panggilan"
          type="text"
          maxLength={32}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Contoh: Bima atau Rani"
          className="w-full min-h-[56px] px-4 rounded-[20px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display text-lg font-bold focus:outline-2 focus:outline-[#4FC3F7]"
        />
      </div>

      {/* Centang Izin Orang Tua */}
      <label className="flex items-start gap-3 p-4 rounded-[20px] bg-[#F7EBD2]/50 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85] cursor-pointer min-h-[56px]">
        <input
          type="checkbox"
          checked={izinOrtu}
          onChange={(e) => setIzinOrtu(e.target.checked)}
          className="mt-1 w-6 h-6 accent-[#2FBF71] rounded shrink-0"
        />
        <span className="text-sm leading-relaxed">
          <strong>Izin Orang Tua / Wali:</strong> Orang tuaku mengizinkan aku berlatih 10 menit sehari di Pulau Angka. Semua data belajar disimpan aman.
        </span>
      </label>

      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={onBatal}
          className="min-h-[56px] px-6 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-base whitespace-nowrap shrink-0"
        >
          Kembali
        </button>
        <button
          type="submit"
          disabled={!valid}
          className="flex-1 min-h-[56px] px-6 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg shadow-sm disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          Mulai Tes Kilat
        </button>
      </div>
    </form>
  );
}

interface LayarMasukSiswaProps {
  onBerhasilMasuk: (kodeSiswa: string, pin: string) => Promise<boolean>;
  onBatal: () => void;
}

export function LayarMasukSiswa({ onBerhasilMasuk, onBatal }: LayarMasukSiswaProps) {
  const [daftarSiswa, setDaftarSiswa] = useState<StudentDirectoryDoc[]>([]);
  const [memuatDaftar, setMemuatDaftar] = useState(true);
  const [kodeSiswaTerpilih, setKodeSiswaTerpilih] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);

  const ambilDaftarNama = async () => {
    setMemuatDaftar(true);
    setPesanGagal(null);
    try {
      const hasil = await muatDaftarNamaSiswa();
      setDaftarSiswa(hasil);
      if (hasil.length > 0 && !hasil.some((s) => s.kodeSiswa === kodeSiswaTerpilih)) {
        setKodeSiswaTerpilih(hasil[0].kodeSiswa);
      }
    } catch {
      setPesanGagal('Gagal memuat daftar nama siswa dari database. Coba segarkan lagi ya.');
    } finally {
      setMemuatDaftar(false);
    }
  };

  useEffect(() => {
    ambilDaftarNama();
  }, []);

  // Cek apakah ada nama yang sama untuk disambiguasi ringan
  const hitungNamaSama = daftarSiswa.reduce<Record<string, number>>((acc, s) => {
    const kunci = s.nama.trim().toLowerCase();
    acc[kunci] = (acc[kunci] || 0) + 1;
    return acc;
  }, {});

  const handleKirim = async () => {
    if (!kodeSiswaTerpilih) {
      setPesanGagal('Pilih nama kamu dulu dari daftar ya.');
      return;
    }
    if (pin.length !== 4) {
      setPesanGagal('Ketik 4 angka PIN kamu dengan lengkap ya.');
      return;
    }
    setLoading(true);
    setPesanGagal(null);
    try {
      const ok = await onBerhasilMasuk(kodeSiswaTerpilih, pin);
      if (!ok) {
        setPesanGagal('PIN yang kamu ketik belum cocok. Coba periksa lagi dengan gurumu ya.');
        setPin('');
      }
    } catch {
      setPesanGagal('Tidak dapat terhubung ke server kelas. Coba sebentar lagi ya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] space-y-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Masuk Akun Siswa</h1>
          <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Pilih namamu dari daftar, lalu ketik 4 angka PIN dari gurumu.
          </p>
        </div>
        <button
          type="button"
          onClick={onBatal}
          className="min-h-[48px] px-4 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm whitespace-nowrap shrink-0"
        >
          Kembali
        </button>
      </div>

      {/* 1. Dropdown Nama Siswa dari Database */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="select-nama-siswa" className="block font-display font-bold text-base">
            1. Pilih Nama Kamu
          </label>
          <button
            type="button"
            onClick={ambilDaftarNama}
            disabled={memuatDaftar}
            className="text-xs font-bold text-[#0E4A6B] dark:text-[#4FC3F7] inline-flex items-center gap-1 hover:underline disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${memuatDaftar ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {memuatDaftar ? (
          <div className="w-full min-h-[56px] px-4 rounded-[20px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] flex items-center text-sm font-semibold text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Memuat daftar nama siswa...
          </div>
        ) : daftarSiswa.length === 0 ? (
          <div className="p-4 rounded-[20px] bg-[#F7EBD2]/50 dark:bg-[#06283D]/80 border border-[#EAD6B3] dark:border-[#165D85] text-sm space-y-1">
            <div className="font-display font-bold">Belum ada akun siswa di database.</div>
            <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
              Minta gurumu masuk ke Dashboard Guru untuk membuat akun siswa terlebih dahulu.
            </p>
          </div>
        ) : (
          <div className="relative">
            <select
              id="select-nama-siswa"
              value={kodeSiswaTerpilih}
              onChange={(e) => {
                setKodeSiswaTerpilih(e.target.value);
                setPesanGagal(null);
                e.currentTarget.blur();
              }}
              className="w-full min-h-[56px] pl-4 pr-12 rounded-[20px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display text-lg font-bold text-[#06283D] dark:text-[#F7EBD2] appearance-none focus:outline-2 focus:outline-[#4FC3F7]"
            >
              {daftarSiswa.map((s) => {
                const duplikat = hitungNamaSama[s.nama.trim().toLowerCase()] > 1;
                const label = duplikat ? `${s.nama} (${s.rombel})` : s.nama;
                return (
                  <option
                    key={s.studentId}
                    value={s.kodeSiswa}
                    className="bg-white dark:bg-[#06283D] text-[#06283D] dark:text-[#F7EBD2]"
                  >
                    {label}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-5 h-5 pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#0E4A6B] dark:text-[#4FC3F7]"
            />
          </div>
        )}
      </div>

      {/* 2. Ketik PIN Manual + Keypad */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-base">2. Ketik 4 Angka PIN</span>
          <span className="font-display text-2xl font-extrabold tracking-[0.25em] tabular-nums text-[#0E4A6B] dark:text-[#FFC94A]">
            {pin.padEnd(4, '•')}
          </span>
        </div>

        <KeypadAngka
          nilai={pin}
          maxDigits={4}
          disabled={loading || memuatDaftar || daftarSiswa.length === 0}
          labelSubmit={loading ? 'Memeriksa...' : 'Masuk'}
          onChange={(val) => {
            setPin(val);
            setPesanGagal(null);
          }}
          onSubmit={handleKirim}
        />
      </div>

      {pesanGagal && (
        <div className="p-3.5 rounded-[16px] bg-[#FFC94A]/25 border border-[#FFC94A] text-sm font-semibold">
          {pesanGagal}
        </div>
      )}
    </div>
  );
}
