import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { KelasSD } from '../types';
import {
  BarisCsvSiswa,
  buatAkunSiswaOlehGuru,
  hapusAkunSiswaOlehGuru,
  muatDataDashboardGuru,
  parseCsvDaftarSiswa,
  RosterStudentDoc,
  simpanBatasMenitSesiGuru,
  StudentPortalDoc,
} from '../utils/cloudSync';
import { FAKTA_INTI_LIST, hitungJumlahLancar, hitungMenit7Hari } from '../utils/mathEngine';
import { getWarnaSelStatus, IkonStatusFakta } from './StatusBadge';

interface LayarDashboardGuruProps {
  guruNama: string;
  guruEmail: string;
  onKembaliKeBeranda: () => void;
  onKeluarGuru: () => void;
}

export function LayarDashboardGuru({
  guruNama,
  guruEmail,
  onKembaliKeBeranda,
  onKeluarGuru,
}: LayarDashboardGuruProps) {
  const [roster, setRoster] = useState<RosterStudentDoc[]>([]);
  const [portals, setPortals] = useState<Record<string, StudentPortalDoc>>({});
  const [loading, setLoading] = useState(true);
  const [kataCari, setKataCari] = useState('');
  const [filterKelas, setFilterKelas] = useState<number | 'semua'>('semua');

  // Form tambah siswa satu per satu
  const [modalTambahTerbuka, setModalTambahTerbuka] = useState(false);
  const [namaBaru, setNamaBaru] = useState('');
  const [kelasBaru, setKelasBaru] = useState<KelasSD>(4);
  const [rombelBaru, setRombelBaru] = useState('4A');
  const [sedangSimpanSatuan, setSedangSimpanSatuan] = useState(false);

  // Modal import .csv
  const [modalCsvTerbuka, setModalCsvTerbuka] = useState(false);
  const [pratinjauCsv, setPratinjauCsv] = useState<BarisCsvSiswa[]>([]);
  const [sedangImporCsv, setSedangImporCsv] = useState(false);

  // Pengaturan batas waktu pengerjaan per sesi (khusus akun guru)
  const [batasMenitSesi, setBatasMenitSesi] = useState<number>(10);
  const [inputBatasMenit, setInputBatasMenit] = useState<string>('10');
  const [sedangSimpanBatas, setSedangSimpanBatas] = useState(false);
  const [pesanBatasWaktu, setPesanBatasWaktu] = useState<{
    tipe: 'sukses' | 'peringatan';
    teks: string;
  } | null>(null);

  // Siswa yang sedang diinspeksi detailnya
  const [siswaDetail, setSiswaDetail] = useState<RosterStudentDoc | null>(null);
  const [salinBerhasilId, setSalinBerhasilId] = useState<string | null>(null);

  const segarkanData = async () => {
    setLoading(true);
    try {
      const hasil = await muatDataDashboardGuru();
      setRoster(hasil.roster);
      setPortals(hasil.portals);
      setBatasMenitSesi(hasil.batasMenitSesi);
      setInputBatasMenit(String(hasil.batasMenitSesi));
    } finally {
      setLoading(false);
    }
  };

  const handleSimpanBatasWaktuGuru = async (e: React.FormEvent) => {
    e.preventDefault();
    const angka = parseInt(inputBatasMenit.trim(), 10);
    if (!Number.isFinite(angka) || angka < 1 || angka > 180) {
      setPesanBatasWaktu({
        tipe: 'peringatan',
        teks: 'Masukkan angka antara 1 sampai 180 menit.',
      });
      return;
    }
    setSedangSimpanBatas(true);
    setPesanBatasWaktu(null);
    try {
      const validMenit = await simpanBatasMenitSesiGuru(
        angka,
        roster.map((r) => r.portalHash)
      );
      setBatasMenitSesi(validMenit);
      setInputBatasMenit(String(validMenit));
      setPesanBatasWaktu({
        tipe: 'sukses',
        teks: `Batas waktu sesi disimpan: ${validMenit} menit (berlaku untuk semua akun siswa Anda).`,
      });
    } finally {
      setSedangSimpanBatas(false);
    }
  };

  useEffect(() => {
    segarkanData();
  }, []);

  const handleTambahSatuSiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (namaBaru.trim().length < 2) return;
    setSedangSimpanSatuan(true);
    try {
      const dibuat = await buatAkunSiswaOlehGuru({
        nama: namaBaru.trim(),
        kelas: kelasBaru,
        rombel: rombelBaru.trim() || `${kelasBaru}A`,
        urutan: roster.length + 1,
        batasMenitSesi,
      });
      setNamaBaru('');
      setModalTambahTerbuka(false);
      await segarkanData();
      setSiswaDetail(dibuat);
    } finally {
      setSedangSimpanSatuan(false);
    }
  };

  const handlePilihFileCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvDaftarSiswa(text);
    setPratinjauCsv(parsed);
  };

  const handleUnduhTemplatCsv = () => {
    const isi = [
      'nama,kelas,rombel',
      'Bima Pratama,4,4A',
      'Rani Putri,4,4A',
      'Daffa Nugraha,5,5B',
      'Siti Aisyah,3,3A',
    ].join('\n');
    const blob = new Blob([isi], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'templat-siswa-pulau-angka.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleProsesImporCsv = async () => {
    const barisValid = pratinjauCsv.filter((b) => b.valid);
    if (barisValid.length === 0) return;
    setSedangImporCsv(true);
    try {
      let urutan = roster.length + 1;
      for (const b of barisValid) {
        await buatAkunSiswaOlehGuru({
          nama: b.nama,
          kelas: b.kelas,
          rombel: b.rombel,
          kodeSiswa: b.kodeSiswa,
          pin: b.pin,
          urutan,
          batasMenitSesi,
        });
        urutan++;
      }
      setPratinjauCsv([]);
      setModalCsvTerbuka(false);
      await segarkanData();
    } finally {
      setSedangImporCsv(false);
    }
  };

  const handleUnduhDaftarKodePinCsv = () => {
    const header = 'Nama Siswa,Kelas,Rombel,Kode Siswa,PIN,Fakta Lancar,Streak Hari,Menit 7 Hari';
    const baris = roster.map((r) => {
      const p = portals[r.portalHash];
      const lancar = p ? hitungJumlahLancar(p.fakta) : 0;
      const streak = p?.streak ?? 0;
      const menit7 = p ? hitungMenit7Hari(p.sesi || []) : 0;
      return `"${r.nama}",${r.kelas},"${r.rombel}",${r.kodeSiswa},${r.pin},${lancar}/15,${streak},${menit7}`;
    });
    const csv = [header, ...baris].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'daftar-akun-siswa-pulau-angka.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSalinKredensial = (r: RosterStudentDoc) => {
    const teks = `Pulau Angka - ${r.nama} (Kelas ${r.kelas} / ${r.rombel}) | Kode Siswa: ${r.kodeSiswa} | PIN: ${r.pin}`;
    navigator.clipboard?.writeText(teks).catch(() => {});
    setSalinBerhasilId(r.studentId);
    window.setTimeout(() => setSalinBerhasilId(null), 1800);
  };

  const handleHapusSiswa = async (r: RosterStudentDoc) => {
    await hapusAkunSiswaOlehGuru(r);
    if (siswaDetail?.studentId === r.studentId) {
      setSiswaDetail(null);
    }
    await segarkanData();
  };

  const daftarTersaring = roster.filter((r) => {
    const cocokKelas = filterKelas === 'semua' || r.kelas === filterKelas;
    const cocokCari =
      kataCari.trim() === '' ||
      r.nama.toLowerCase().includes(kataCari.toLowerCase()) ||
      r.kodeSiswa.toLowerCase().includes(kataCari.toLowerCase()) ||
      r.rombel.toLowerCase().includes(kataCari.toLowerCase());
    return cocokKelas && cocokCari;
  });

  // Ringkasan KPI Kelas
  const totalSiswa = roster.length;
  const rataLancarKelas =
    totalSiswa > 0
      ? (
          roster.reduce((acc, r) => {
            const p = portals[r.portalHash];
            return acc + (p ? hitungJumlahLancar(p.fakta) : 0);
          }, 0) / totalSiswa
        )
          .toFixed(1)
          .replace('.', ',')
      : '0';

  const totalSesiKelas = roster.reduce((acc, r) => {
    const p = portals[r.portalHash];
    return acc + (p?.sesi?.length || 0);
  }, 0);

  return (
    <div className="space-y-6 pb-10">
      {/* Header Dashboard Guru */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
            Portal Guru · {guruNama} ({guruEmail})
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            Dashboard Kelas Pulau Angka
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onKembaliKeBeranda}
            className="min-h-[48px] px-4 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ruang Siswa</span>
          </button>

          <button
            type="button"
            onClick={segarkanData}
            aria-label="Segarkan data kelas"
            className="min-h-[48px] px-4 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>

          <button
            type="button"
            onClick={onKeluarGuru}
            className="min-h-[48px] px-4 rounded-full bg-[#8FA3B0]/25 font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Ringkasan KPI Kelas & Tombol Buat Akun Siswa (Satuan & Impor CSV) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Total Akun Siswa</div>
          <div className="font-display text-3xl font-extrabold tabular-nums mt-1">
            {totalSiswa} siswa
          </div>
        </div>
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Rata-rata Fakta Lancar</div>
          <div className="font-display text-3xl font-extrabold tabular-nums text-[#2FBF71] mt-1">
            {rataLancarKelas} / 15
          </div>
        </div>
        <div className="rounded-[20px] p-4 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Total Sesi Kelas</div>
          <div className="font-display text-3xl font-extrabold tabular-nums mt-1">
            {totalSesiKelas} sesi
          </div>
        </div>
      </div>

      {/* Bar Tindakan Guru: Buat Siswa 1 per 1, Impor .CSV, Unduh Daftar Kode & PIN */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-bold">Kelola & Generate Akun Siswa</h2>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Buat akun siswa satu per satu atau impor daftar kelas lewat file .csv.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModalTambahTerbuka(true)}
            className="min-h-[52px] px-5 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-sm flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Akun Siswa</span>
          </button>

          <button
            type="button"
            onClick={() => setModalCsvTerbuka(true)}
            className="min-h-[52px] px-5 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-sm flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FFC94A]" />
            <span>Import .CSV</span>
          </button>

          {roster.length > 0 && (
            <button
              type="button"
              onClick={handleUnduhDaftarKodePinCsv}
              className="min-h-[52px] px-4 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Kode & PIN (.csv)</span>
            </button>
          )}
        </div>
      </div>

      {/* Pengaturan Khusus Guru: Batas Waktu per Sesi (form bebas angka dalam menit) */}
      <form
        onSubmit={handleSimpanBatasWaktuGuru}
        className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <label
              htmlFor="guru-input-batas-menit"
              className="font-display text-lg font-bold flex items-center gap-2"
            >
              <Clock className="w-5 h-5 text-[#FFC94A]" />
              <span>Batas Waktu per Sesi (Khusus Guru)</span>
            </label>
            <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
              Tentukan durasi pengerjaan dalam menit. Jika waktu habis, sesi siswa langsung disimpan dan ditutup otomatis agar bisa bergantian perangkat.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2.5 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] px-4 min-h-[52px] sm:w-[190px] focus-within:border-[#4FC3F7]">
              <input
                id="guru-input-batas-menit"
                type="number"
                inputMode="numeric"
                min={1}
                max={180}
                step={1}
                value={inputBatasMenit}
                onChange={(e) => {
                  setInputBatasMenit(e.target.value);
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
              disabled={sedangSimpanBatas}
              className="min-h-[52px] px-6 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>{sedangSimpanBatas ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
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

      {/* Peta Penguasaan 15 Fakta Inti Seluruh Kelas */}
      {totalSiswa > 0 && (
        <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">
              Penguasaan 15 Fakta Inti di Kelas
            </h2>
            <span className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
              Jumlah siswa yang sudah Lancar per fakta
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {FAKTA_INTI_LIST.map((def) => {
              const jmlSiswaLancar = roster.filter((r) => {
                const p = portals[r.portalHash];
                return p?.fakta?.[def.id]?.status === 'lancar';
              }).length;
              return (
                <div
                  key={def.id}
                  className="p-2.5 rounded-[14px] bg-[#F7EBD2]/55 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85] flex items-center justify-between tabular-nums"
                >
                  <span className="font-display font-bold text-sm">
                    {def.a}×{def.b}
                  </span>
                  <span className="text-xs font-bold text-[#2FBF71]">
                    {jmlSiswaLancar}/{totalSiswa}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Daftar & Tabel Pemantauan Progres Siswa */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4FC3F7]" />
            <span>Pantau Progres Siswa ({daftarTersaring.length})</span>
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8FA3B0]" />
              <input
                type="text"
                value={kataCari}
                onChange={(e) => setKataCari(e.target.value)}
                placeholder="Cari nama / kode..."
                className="min-h-[44px] pl-9 pr-3 rounded-full bg-[#F7EBD2]/50 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] text-sm font-semibold"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[#F7EBD2]/60 dark:bg-[#06283D]">
              {(['semua', 3, 4, 5, 6] as const).map((k) => (
                <button
                  key={String(k)}
                  type="button"
                  onClick={() => setFilterKelas(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    filterKelas === k
                      ? 'bg-[#0E4A6B] text-[#F7EBD2] dark:bg-[#4FC3F7] dark:text-[#06283D]'
                      : 'text-[#06283D] dark:text-[#F7EBD2]/80'
                  }`}
                >
                  {k === 'semua' ? 'Semua' : `Kls ${k}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {daftarTersaring.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-display font-bold text-base">
              Belum ada akun siswa yang ditampilkan.
            </p>
            <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
              Gunakan tombol "Buat Akun Siswa" atau "Import .CSV" di atas untuk men-generate akun siswa.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#EAD6B3] dark:border-[#165D85] text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
                  <th className="py-3 pr-2">Nama Siswa</th>
                  <th className="py-3 px-2">Kelas / Rombel</th>
                  <th className="py-3 px-2">Kode Siswa & PIN</th>
                  <th className="py-3 px-2">Tes Kilat</th>
                  <th className="py-3 px-2">Fakta Lancar</th>
                  <th className="py-3 px-2">Streak & Menit (7hr)</th>
                  <th className="py-3 pl-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD6B3]/50 dark:divide-[#165D85]/60">
                {daftarTersaring.map((r) => {
                  const p = portals[r.portalHash];
                  const jmlLancar = p ? hitungJumlahLancar(p.fakta) : 0;
                  const menit7 = p ? hitungMenit7Hari(p.sesi || []) : 0;
                  const streak = p?.streak ?? 0;

                  return (
                    <tr key={r.studentId} className="tabular-nums">
                      <td className="py-3 pr-2 font-display font-bold text-base">
                        {r.nama}
                      </td>
                      <td className="py-3 px-2 text-xs">
                        Kelas {r.kelas} · {r.rombel}
                      </td>
                      <td className="py-3 px-2">
                        <div className="inline-flex items-center gap-2 font-display font-bold text-xs bg-[#F7EBD2]/70 dark:bg-[#06283D] px-2.5 py-1 rounded-lg border border-[#EAD6B3] dark:border-[#165D85]">
                          <span>Kode: {r.kodeSiswa}</span>
                          <span>·</span>
                          <span className="text-[#FF6B57]">PIN: {r.pin}</span>
                          <button
                            type="button"
                            onClick={() => handleSalinKredensial(r)}
                            title="Salin Kode & PIN"
                            className="p-1 hover:text-[#4FC3F7]"
                          >
                            {salinBerhasilId === r.studentId ? (
                              <Check className="w-3.5 h-3.5 text-[#2FBF71]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-xs font-semibold">
                        {p?.tesKilatSelesai ? (
                          <span className="text-[#2FBF71]">Selesai</span>
                        ) : (
                          <span className="text-[#8FA3B0]">Belum</span>
                        )}
                      </td>
                      <td className="py-3 px-2 font-display font-bold">
                        <span className="text-[#2FBF71]">{jmlLancar}</span> / 15
                      </td>
                      <td className="py-3 px-2 text-xs">
                        {streak} hr · {menit7} mnt
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSiswaDetail(r)}
                            className="min-h-[38px] px-3 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHapusSiswa(r)}
                            aria-label={`Hapus akun ${r.nama}`}
                            className="min-w-[38px] min-h-[38px] rounded-full bg-[#8FA3B0]/20 hover:bg-[#FF6B57]/20 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Tambah Siswa Satu per Satu */}
      {modalTambahTerbuka && (
        <div
          className="fixed inset-0 z-50 bg-[#06283D]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleTambahSatuSiswa}
            className="w-full max-w-[460px] rounded-[20px] p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">Buat Akun Siswa Baru</h3>
              <button
                type="button"
                onClick={() => setModalTambahTerbuka(false)}
                className="w-10 h-10 rounded-full bg-[#F7EBD2]/60 dark:bg-[#06283D] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold">Nama Siswa</label>
              <input
                type="text"
                required
                maxLength={60}
                value={namaBaru}
                onChange={(e) => setNamaBaru(e.target.value)}
                placeholder="Contoh: Bima Pratama"
                className="w-full min-h-[52px] px-4 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-bold">Kelas SD</label>
                <select
                  value={kelasBaru}
                  onChange={(e) => {
                    const k = Number(e.target.value) as KelasSD;
                    setKelasBaru(k);
                    setRombelBaru(`${k}A`);
                  }}
                  className="w-full min-h-[52px] px-3 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold"
                >
                  <option value={3}>Kelas 3</option>
                  <option value={4}>Kelas 4</option>
                  <option value={5}>Kelas 5</option>
                  <option value={6}>Kelas 6</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-bold">Rombel / Kelas</label>
                <input
                  type="text"
                  maxLength={24}
                  value={rombelBaru}
                  onChange={(e) => setRombelBaru(e.target.value)}
                  placeholder="Contoh: 4A"
                  className="w-full min-h-[52px] px-4 rounded-[16px] bg-[#F7EBD2]/40 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold"
                />
              </div>
            </div>

            <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80">
              Kode Siswa dan PIN 4 angka akan dibuat otomatis agar langsung siap diberikan kepada siswa.
            </p>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalTambahTerbuka(false)}
                className="min-h-[52px] px-5 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sedangSimpanSatuan || namaBaru.trim().length < 2}
                className="flex-1 min-h-[52px] px-5 rounded-full bg-[#FF6B57] text-white font-display font-bold text-base disabled:opacity-40"
              >
                {sedangSimpanSatuan ? 'Membuat Akun...' : 'Generate Akun Siswa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Import Akun Siswa dari File .CSV */}
      {modalCsvTerbuka && (
        <div
          className="fixed inset-0 z-50 bg-[#06283D]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[580px] rounded-[20px] p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">Import Daftar Siswa (.CSV)</h3>
              <button
                type="button"
                onClick={() => setModalCsvTerbuka(false)}
                className="w-10 h-10 rounded-full bg-[#F7EBD2]/60 dark:bg-[#06283D] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F7EBD2]/50 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs space-y-1">
                <div className="font-bold">Format Kolom CSV:</div>
                <code className="block font-mono">nama,kelas,rombel</code>
                <span className="text-[#0E4A6B] dark:text-[#8FA3B0]">
                  Contoh: <code>Bima Pratama,4,4A</code>
                </span>
              </div>
              <button
                type="button"
                onClick={handleUnduhTemplatCsv}
                className="min-h-[44px] px-4 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Templat .CSV</span>
              </button>
            </div>

            <label className="flex flex-col items-center justify-center p-6 rounded-[18px] border-2 border-dashed border-[#0E4A6B]/40 dark:border-[#4FC3F7]/50 hover:border-[#FF6B57] cursor-pointer text-center space-y-2">
              <Upload className="w-7 h-7 text-[#FF6B57]" />
              <span className="font-display font-bold text-sm">
                Pilih file .csv dari perangkat Anda
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handlePilihFileCsv}
                className="hidden"
              />
            </label>

            {pratinjauCsv.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Pratinjau Data CSV ({pratinjauCsv.length} baris)</span>
                  <span className="text-[#2FBF71]">
                    {pratinjauCsv.filter((b) => b.valid).length} siap dibuat
                  </span>
                </div>
                <div className="max-h-48 overflow-y-auto rounded-[14px] border border-[#EAD6B3] dark:border-[#165D85] divide-y divide-[#EAD6B3]/50 dark:divide-[#165D85]">
                  {pratinjauCsv.map((b) => (
                    <div
                      key={b.barisKe}
                      className="px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <strong>{b.nama}</strong> · Kelas {b.kelas} ({b.rombel})
                      </div>
                      {b.valid ? (
                        <span className="text-[#2FBF71] font-bold">Valid</span>
                      ) : (
                        <span className="text-[#FFC94A] font-bold">{b.catatan}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalCsvTerbuka(false)}
                className="min-h-[52px] px-5 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  sedangImporCsv || pratinjauCsv.filter((b) => b.valid).length === 0
                }
                onClick={handleProsesImporCsv}
                className="flex-1 min-h-[52px] px-5 rounded-full bg-[#FF6B57] text-white font-display font-bold text-base disabled:opacity-40"
              >
                {sedangImporCsv
                  ? 'Mengimpor Akun Siswa...'
                  : `Generate ${pratinjauCsv.filter((b) => b.valid).length} Akun Siswa`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Inspeksi Detail Progres Siswa */}
      {siswaDetail && (
        <div
          className="fixed inset-0 z-50 bg-[#06283D]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[540px] rounded-[20px] p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
                  Kelas {siswaDetail.kelas} · Rombel {siswaDetail.rombel}
                </div>
                <h3 className="font-display text-2xl font-extrabold">{siswaDetail.nama}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSiswaDetail(null)}
                className="w-10 h-10 rounded-full bg-[#F7EBD2]/60 dark:bg-[#06283D] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Kartu Kode Siswa & PIN */}
            <div className="p-4 rounded-[16px] bg-[#F7EBD2]/65 dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
                  Kredensial Login Siswa
                </div>
                <div className="font-display text-lg font-extrabold tabular-nums">
                  Kode: <span className="text-[#0E4A6B] dark:text-[#4FC3F7]">{siswaDetail.kodeSiswa}</span> · PIN:{' '}
                  <span className="text-[#FF6B57]">{siswaDetail.pin}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSalinKredensial(siswaDetail)}
                className="min-h-[44px] px-4 rounded-full bg-[#0E4A6B] dark:bg-[#165D85] text-[#F7EBD2] font-display font-bold text-xs flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {salinBerhasilId === siswaDetail.studentId ? 'Tersalin!' : 'Salin'}
                </span>
              </button>
            </div>

            {/* Status 15 Fakta Inti Siswa */}
            {(() => {
              const portal = portals[siswaDetail.portalHash];
              const petaFakta = portal?.fakta || {};
              const sesiList = portal?.sesi || [];
              return (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Peta 15 Fakta Inti Siswa</span>
                      <span className="tabular-nums text-[#2FBF71]">
                        {portal ? hitungJumlahLancar(petaFakta) : 0}/15 Lancar
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {FAKTA_INTI_LIST.map((def) => {
                        const f = petaFakta[def.id];
                        const status = f?.status || 'belum';
                        return (
                          <div
                            key={def.id}
                            className={`p-2 rounded-xl text-center tabular-nums ${getWarnaSelStatus(
                              status
                            )}`}
                          >
                            <div className="font-display text-xs font-extrabold">
                              {def.a}×{def.b}
                            </div>
                            <div className="flex items-center justify-center gap-1 text-[10px] mt-0.5">
                              <IkonStatusFakta status={status} className="w-3 h-3" />
                              <span>{f?.hariLancar?.length || 0}/3</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Riwayat Sesi Terakhir */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold">
                      Riwayat Sesi Belajar ({sesiList.length} sesi)
                    </div>
                    {sesiList.length === 0 ? (
                      <p className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">
                        Siswa belum menyelesaikan sesi latihan harian.
                      </p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto divide-y divide-[#EAD6B3]/50 dark:divide-[#165D85] border border-[#EAD6B3] dark:border-[#165D85] rounded-[14px]">
                        {[...sesiList].reverse().slice(0, 15).map((s, idx) => (
                          <div
                            key={idx}
                            className="px-3 py-2 text-xs flex items-center justify-between tabular-nums"
                          >
                            <span className="font-bold">{s.tanggal}</span>
                            <span>
                              {s.benar}/{s.soal} benar · {s.menit} menit · +{s.faktaBaru} lancar baru
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}

            <button
              type="button"
              onClick={() => setSiswaDetail(null)}
              className="w-full min-h-[52px] rounded-full bg-[#FF6B57] text-white font-display font-bold text-base"
            >
              Tutup Detail Siswa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
