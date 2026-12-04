import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Download,
  Lock,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  Vibrate,
} from 'lucide-react';
import { ModeTema, Profil, SkalaTeks } from '../types';
import {
  FAKTA_INTI_LIST,
  getTodayIso,
  hitungJumlahLancar,
  hitungMenit7Hari,
} from '../utils/mathEngine';
import { KeypadAngka } from './KeypadAngka';
import { getWarnaSelStatus, IkonStatusFakta } from './StatusBadge';

/* ============================================================================
 * LAYAR 10: PANEL ORANG TUA
 * - Gerbang soal 13x4 (= 52)
 * - Grafik fakta lancar per hari
 * - Tabel 15 fakta
 * - Total menit 7 hari
 * - Ekspor JSON
 * - Reset dengan konfirmasi ketik "HAPUS"
 * ============================================================================ */
interface LayarPanelOrangTuaProps {
  profil: Profil;
  onKembali: () => void;
  onResetProfil: () => void;
}

export function LayarPanelOrangTua({
  profil,
  onKembali,
  onResetProfil,
}: LayarPanelOrangTuaProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [jawabanGerbang, setJawabanGerbang] = useState('');
  const [pesanGerbang, setPesanGerbang] = useState<string | null>(null);
  const [teksKonfirmasiHapus, setTeksKonfirmasiHapus] = useState('');
  const [pesanSuksesReset, setPesanSuksesReset] = useState(false);

  const cekGerbang = () => {
    if (parseInt(jawabanGerbang, 10) === 52) {
      setTerbuka(true);
      setPesanGerbang(null);
    } else {
      setPesanGerbang('Jawaban belum tepat. Silakan hitung 13 × 4 untuk membuka panel.');
      setJawabanGerbang('');
    }
  };

  const handleEksporJson = () => {
    const dataStr = JSON.stringify(profil, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulau-angka-${profil.nama.toLowerCase().replace(/\s+/g, '-')}-${getTodayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (teksKonfirmasiHapus !== 'HAPUS') return;
    onResetProfil();
    setTeksKonfirmasiHapus('');
    setPesanSuksesReset(true);
  };

  if (!terbuka) {
    return (
      <div className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#FF6B57]" />
            <h1 className="font-display text-2xl font-extrabold">Gerbang Orang Tua</h1>
          </div>
          <button
            type="button"
            onClick={onKembali}
            className="min-h-[48px] px-4 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm"
          >
            Kembali
          </button>
        </div>

        <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80">
          Untuk masuk ke Panel Orang Tua, jawab soal pengaman berikut:
        </p>

        <div className="py-4 text-center">
          <div className="font-display text-[56px] leading-none font-extrabold tabular-nums">
            13 × 4 ={' '}
            <span className="inline-block min-w-[76px] border-b-4 border-[#4FC3F7] text-[#FF6B57]">
              {jawabanGerbang || '?'}
            </span>
          </div>
        </div>

        {pesanGerbang && (
          <div className="p-3 rounded-[14px] bg-[#FFC94A]/25 border border-[#FFC94A] text-xs font-semibold text-center">
            {pesanGerbang}
          </div>
        )}

        <KeypadAngka
          nilai={jawabanGerbang}
          onChange={setJawabanGerbang}
          onSubmit={cekGerbang}
          labelSubmit="Buka"
        />
      </div>
    );
  }

  const today = getTodayIso();
  const totalMenit7 = hitungMenit7Hari(profil.sesi, today);
  const totalLancarSekarang = hitungJumlahLancar(profil.fakta);

  // Susun data grafik fakta lancar per hari (7 titik sesi terakhir atau hari unik)
  const mapHariKeLancar = new Map<string, number>();
  let kumulatif = 0;
  for (const s of profil.sesi) {
    kumulatif = typeof s.lancarTotal === 'number' ? s.lancarTotal : totalLancarSekarang;
    mapHariKeLancar.set(s.tanggal, kumulatif);
  }
  if (mapHariKeLancar.size === 0) {
    mapHariKeLancar.set(today, totalLancarSekarang);
  }
  const dataGrafik = Array.from(mapHariKeLancar.entries()).slice(-7);

  return (
    <div className="space-y-5 pb-8">
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Panel Orang Tua</h1>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Laporan belajar {profil.nama} (Kelas {profil.kelas} SD)
          </p>
        </div>
        <button
          type="button"
          onClick={onKembali}
          className="min-h-[48px] px-4 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Ke Peta</span>
        </button>
      </div>

      {/* Ringkasan Total Menit 7 Hari & Fakta Lancar */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Menit (7 Hari)</div>
          <div className="font-display text-2xl font-extrabold tabular-nums mt-1">
            {totalMenit7} mnt
          </div>
        </div>
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Fakta Lancar</div>
          <div className="font-display text-2xl font-extrabold tabular-nums text-[#2FBF71] mt-1">
            {totalLancarSekarang} / 15
          </div>
        </div>
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Total Sesi</div>
          <div className="font-display text-2xl font-extrabold tabular-nums mt-1">
            {profil.sesi.length} sesi
          </div>
        </div>
      </div>

      {/* Grafik Fakta Lancar per Hari */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Grafik Fakta Lancar per Hari</h2>
          <span className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0] tabular-nums">
            Target: 15 Fakta
          </span>
        </div>

        <div className="h-40 flex items-end justify-between gap-2 pt-6 px-2 border-b border-[#EAD6B3] dark:border-[#165D85]">
          {dataGrafik.map(([tgl, jml]) => {
            const tinggiPersen = Math.max(8, Math.round((jml / 15) * 100));
            return (
              <div key={tgl} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-display text-xs font-bold tabular-nums">{jml}</span>
                <div
                  className="w-full max-w-[36px] rounded-t-lg bg-[#2FBF71] transition-all duration-200"
                  style={{ height: `${tinggiPersen}%` }}
                  title={`${tgl}: ${jml}/15 fakta lancar`}
                />
                <span className="text-[11px] tabular-nums text-[#0E4A6B] dark:text-[#F7EBD2]/75 pb-1">
                  {tgl.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabel 15 Fakta Inti */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3">
        <h2 className="font-display text-lg font-bold">Tabel 15 Fakta Inti</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#EAD6B3] dark:border-[#165D85] text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
                <th className="py-2.5 pr-2">Fakta</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">Hari Lancar</th>
                <th className="py-2.5 px-2">Akurasi</th>
                <th className="py-2.5 pl-2 text-right">Rata Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAD6B3]/50 dark:divide-[#165D85]/60">
              {FAKTA_INTI_LIST.map((def) => {
                const f = profil.fakta[def.id];
                const akurasi =
                  f && f.totalCoba > 0 ? `${Math.round((f.totalBenar / f.totalCoba) * 100)}%` : '-';
                const detik =
                  f && f.totalCoba > 0
                    ? `${(f.rataWaktuMs / 1000).toFixed(1).replace('.', ',')}s`
                    : '-';
                return (
                  <tr key={def.id} className="tabular-nums">
                    <td className="py-2.5 pr-2 font-display font-bold">
                      {def.a} × {def.b} = {def.hasil}
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${getWarnaSelStatus(
                          f?.status || 'belum'
                        )}`}
                      >
                        <IkonStatusFakta status={f?.status || 'belum'} className="w-3 h-3" />
                        <span className="capitalize">{f?.status || 'belum'}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2">{f?.hariLancar.length || 0}/3 hari</td>
                    <td className="py-2.5 px-2">{akurasi}</td>
                    <td className="py-2.5 pl-2 text-right">{detik}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ekspor JSON & Reset dengan Konfirmasi Ketik "HAPUS" */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Cadangan Data (JSON)</h2>
            <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/75">
              Unduh seluruh riwayat sesi dan status 15 fakta profil ini.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEksporJson}
            className="min-h-[56px] px-5 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor JSON</span>
          </button>
        </div>

        <hr className="border-[#EAD6B3] dark:border-[#165D85]" />

        <form onSubmit={handleReset} className="space-y-3">
          <h3 className="font-display text-base font-bold">Reset Kemajuan Profil</h3>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Untuk mengulang seluruh peta dan riwayat sesi dari awal, ketik kata{' '}
            <strong>HAPUS</strong> dengan huruf besar di bawah ini:
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={teksKonfirmasiHapus}
              onChange={(e) => {
                setTeksKonfirmasiHapus(e.target.value);
                setPesanSuksesReset(false);
              }}
              placeholder='Ketik "HAPUS" di sini'
              className="flex-1 min-h-[56px] px-4 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-base"
            />
            <button
              type="submit"
              disabled={teksKonfirmasiHapus !== 'HAPUS'}
              className="min-h-[56px] px-6 rounded-full bg-[#FF6B57] text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Data</span>
            </button>
          </div>
          {pesanSuksesReset && (
            <p className="text-xs font-bold text-[#2FBF71]">
              Kemajuan profil telah direset kembali ke awal.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYAR 11: PENGATURAN
 * - Suara (aktif/nonaktif)
 * - Getar (aktif/nonaktif)
 * - Skala teks 1.0 / 1.15 / 1.3
 * - Mode Tema (Sistem / Terang / Gelap)
 * - Kelola profil (ganti, tambah, hapus)
 * ============================================================================ */
interface LayarPengaturanProps {
  profil: Profil;
  semuaProfil: Profil[];
  modeTema: ModeTema;
  onUbahPengaturan: (baru: Partial<Profil['pengaturan']>) => void;
  onUbahModeTema: (tema: ModeTema) => void;
  onPilihProfilLain: (profil: Profil) => void;
  onTambahProfil: () => void;
  onHapusProfil: (profilId: string) => void;
  onKembali: () => void;
}

export function LayarPengaturan({
  profil,
  semuaProfil,
  modeTema,
  onUbahPengaturan,
  onUbahModeTema,
  onPilihProfilLain,
  onTambahProfil,
  onHapusProfil,
  onKembali,
}: LayarPengaturanProps) {
  const daftarSkala: { nilai: SkalaTeks; label: string }[] = [
    { nilai: 1.0, label: '1.0× (Standar)' },
    { nilai: 1.15, label: '1.15× (Sedang)' },
    { nilai: 1.3, label: '1.3× (Besar)' },
  ];

  const menitTersimpan = profil.pengaturan.batasMenitSesi || 10;
  const [inputMenit, setInputMenit] = useState<string>(String(menitTersimpan));
  const [pesanBatasWaktu, setPesanBatasWaktu] = useState<{
    tipe: 'sukses' | 'peringatan';
    teks: string;
  } | null>(null);

  useEffect(() => {
    setInputMenit(String(profil.pengaturan.batasMenitSesi || 10));
  }, [profil.id, profil.pengaturan.batasMenitSesi]);

  useEffect(() => {
    setPesanBatasWaktu(null);
  }, [profil.id]);

  const handleSimpanBatasWaktu = (e: React.FormEvent) => {
    e.preventDefault();
    const angka = parseInt(inputMenit.trim(), 10);
    if (!Number.isFinite(angka) || angka < 1 || angka > 180) {
      setPesanBatasWaktu({
        tipe: 'peringatan',
        teks: 'Masukkan angka antara 1 sampai 180 menit.',
      });
      return;
    }
    onUbahPengaturan({ batasMenitSesi: angka });
    setInputMenit(String(angka));
    setPesanBatasWaktu({
      tipe: 'sukses',
      teks: `Batas waktu sesi disimpan: ${angka} menit.`,
    });
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Pengaturan</h1>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Atur suara, ukuran tulisan, tema layar, dan profil kamu
          </p>
        </div>
        <button
          type="button"
          onClick={onKembali}
          className="min-h-[48px] px-4 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Ke Peta</span>
        </button>
      </div>

      {/* Suara & Getar */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold">Suara & Umpan Balik</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onUbahPengaturan({ suara: !profil.pengaturan.suara })}
            className={`min-h-[56px] px-4 rounded-full font-display font-bold text-base flex items-center justify-between border transition-colors ${
              profil.pengaturan.suara
                ? 'bg-[#2FBF71]/20 border-[#2FBF71] text-[#06283D] dark:text-[#F7EBD2]'
                : 'bg-[#F7EBD2]/40 dark:bg-[#06283D] border-[#EAD6B3] dark:border-[#165D85]'
            }`}
          >
            <span className="flex items-center gap-2">
              {profil.pengaturan.suara ? (
                <Volume2 className="w-5 h-5 text-[#2FBF71]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#8FA3B0]" />
              )}
              <span>Efek Suara</span>
            </span>
            <span className="text-sm">{profil.pengaturan.suara ? 'Aktif' : 'Mati'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUbahPengaturan({ getar: !profil.pengaturan.getar })}
            className={`min-h-[56px] px-4 rounded-full font-display font-bold text-base flex items-center justify-between border transition-colors ${
              profil.pengaturan.getar
                ? 'bg-[#2FBF71]/20 border-[#2FBF71] text-[#06283D] dark:text-[#F7EBD2]'
                : 'bg-[#F7EBD2]/40 dark:bg-[#06283D] border-[#EAD6B3] dark:border-[#165D85]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Vibrate className="w-5 h-5 text-[#4FC3F7]" />
              <span>Getar Sentuh</span>
            </span>
            <span className="text-sm">{profil.pengaturan.getar ? 'Aktif' : 'Mati'}</span>
          </button>
        </div>
      </div>

      {/* Skala Teks 1.0 / 1.15 / 1.3 */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3">
        <h2 className="font-display text-lg font-bold">Skala Ukuran Teks</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {daftarSkala.map((item) => {
            const aktif = profil.pengaturan.skalaTeks === item.nilai;
            return (
              <button
                key={item.nilai}
                type="button"
                onClick={() => onUbahPengaturan({ skalaTeks: item.nilai })}
                className={`min-h-[56px] px-3 rounded-full font-display font-bold text-sm tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  aktif
                    ? 'bg-[#FF6B57] text-white shadow-sm'
                    : 'bg-[#F7EBD2]/50 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Batas Waktu Sesi (form bebas diisi angka dalam menit) */}
      <form
        onSubmit={handleSimpanBatasWaktu}
        className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3"
      >
        <div>
          <label
            htmlFor="input-batas-menit-sesi"
            className="font-display text-lg font-bold flex items-center gap-2"
          >
            <Clock className="w-5 h-5 text-[#FFC94A]" />
            <span>Batas Waktu per Sesi</span>
          </label>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80 mt-0.5">
            Isi durasi pengerjaan dalam menit. Jika waktu habis, sesi langsung disimpan dan ditutup agar bisa bergantian dengan anak lain.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex-1 flex items-center gap-2.5 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] px-4 min-h-[56px] focus-within:border-[#4FC3F7]">
            <input
              id="input-batas-menit-sesi"
              type="number"
              inputMode="numeric"
              min={1}
              max={180}
              step={1}
              value={inputMenit}
              onChange={(e) => {
                setInputMenit(e.target.value);
                setPesanBatasWaktu(null);
              }}
              placeholder="Contoh: 10"
              className="w-full bg-transparent font-display font-extrabold text-xl tabular-nums outline-none"
            />
            <span className="font-display font-bold text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80 shrink-0">
              menit
            </span>
          </div>
          <button
            type="submit"
            className="min-h-[56px] px-6 rounded-full bg-[#FF6B57] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Simpan</span>
          </button>
        </div>
        {pesanBatasWaktu && (
          <p
            className={`text-xs font-bold flex items-center gap-1.5 ${
              pesanBatasWaktu.tipe === 'sukses'
                ? 'text-[#2FBF71]'
                : 'text-[#06283D] dark:text-[#FFC94A]'
            }`}
          >
            {pesanBatasWaktu.tipe === 'sukses' ? (
              <Check className="w-4 h-4 text-[#2FBF71] shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-[#FFC94A] shrink-0" />
            )}
            <span>{pesanBatasWaktu.teks}</span>
          </p>
        )}
      </form>

      {/* Mode Tema Layar */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3">
        <h2 className="font-display text-lg font-bold">Tema Tampilan</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'sistem', label: 'Ikuti Sistem' },
              { id: 'terang', label: 'Terang' },
              { id: 'gelap', label: 'Gelap' },
            ] as { id: ModeTema; label: string }[]
          ).map((t) => {
            const aktif = modeTema === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUbahModeTema(t.id)}
                className={`min-h-[56px] px-3 rounded-full font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  aktif
                    ? 'bg-[#06283D] dark:bg-[#F7EBD2] text-[#F7EBD2] dark:text-[#06283D]'
                    : 'bg-[#F7EBD2]/50 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85]'
                }`}
              >
                {t.id === 'terang' && <Sun className="w-4 h-4" />}
                {t.id === 'gelap' && <Moon className="w-4 h-4" />}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kelola Profil */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Kelola Profil</h2>
          <button
            type="button"
            onClick={onTambahProfil}
            className="min-h-[44px] px-4 rounded-full bg-[#FF6B57] text-white font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Profil</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {semuaProfil.map((p) => {
            const sedangDipakai = p.id === profil.id;
            return (
              <div
                key={p.id}
                className="p-3.5 rounded-[16px] bg-[#F7EBD2]/45 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-display font-bold text-base truncate">
                    {p.nama} {sedangDipakai ? '(Aktif)' : ''}
                  </div>
                  <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0] tabular-nums">
                    Kelas {p.kelas} · {hitungJumlahLancar(p.fakta)}/15 lancar
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!sedangDipakai && (
                    <button
                      type="button"
                      onClick={() => onPilihProfilLain(p)}
                      className="min-h-[44px] px-3.5 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-xs"
                    >
                      Pakai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onHapusProfil(p.id)}
                    aria-label={`Hapus profil ${p.nama}`}
                    className="min-w-[44px] min-h-[44px] rounded-full bg-[#8FA3B0]/25 hover:bg-[#FF6B57]/20 text-[#06283D] dark:text-[#F7EBD2] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
