import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Fakta, SoalLatihan } from '../types';
import {
  buatKalimatApresiasi,
  getJurusFakta,
} from '../utils/mathEngine';
import { mainkanNada } from '../utils/sound';
import { KeypadAngka } from './KeypadAngka';
import { GambarStorybook, getMakhlukUntukFakta } from './StorybookArtwork';

/* ============================================================================
 * LAYAR 3: TES KILAT (20 soal, batas 5 detik/soal, tanpa umpan balik selama tes)
 * ============================================================================ */
interface LayarTesKilatProps {
  soalList: SoalLatihan[];
  suaraAktif: boolean;
  getarAktif: boolean;
  onSelesaiTesKilat: (
    hasilRekaman: { faktaId: string; benar: boolean; waktuMs: number }[]
  ) => void;
}

export function LayarTesKilat({
  soalList,
  suaraAktif,
  getarAktif,
  onSelesaiTesKilat,
}: LayarTesKilatProps) {
  const [indeks, setIndeks] = useState(0);
  const [jawaban, setJawaban] = useState('');
  const [sisaMs, setSisaMs] = useState(5000);
  const mulaiSoalRef = useRef<number>( performance.now() );
  const rekamanRef = useRef<{ faktaId: string; benar: boolean; waktuMs: number }[]>([]);

  const soalSekarang = soalList[indeks];

  const lanjutSoalBerikutnya = (inputJawaban: string) => {
    if (!soalSekarang) return;
    const waktuMs = Math.max(250, Math.min(5000, Math.round(performance.now() - mulaiSoalRef.current)));
    const angka = parseInt(inputJawaban, 10);
    const benar = !Number.isNaN(angka) && angka === soalSekarang.hasil;

    mainkanNada('ketuk', suaraAktif, getarAktif);

    const daftarBaru = [
      ...rekamanRef.current,
      { faktaId: soalSekarang.faktaId, benar, waktuMs },
    ];
    rekamanRef.current = daftarBaru;

    if (indeks + 1 >= soalList.length) {
      onSelesaiTesKilat(daftarBaru);
    } else {
      setIndeks(indeks + 1);
      setJawaban('');
      setSisaMs(5000);
      mulaiSoalRef.current = performance.now();
    }
  };

  useEffect(() => {
    mulaiSoalRef.current = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - mulaiSoalRef.current;
      const remaining = Math.max(0, 5000 - elapsed);
      setSisaMs(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        lanjutSoalBerikutnya('');
      }
    }, 80);

    return () => window.clearInterval(timer);
  }, [indeks]);

  if (!soalSekarang) return null;

  const persenWaktu = Math.max(0, Math.min(100, (sisaMs / 5000) * 100));

  return (
    <div className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-5">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="font-display text-base flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-[#FFC94A]" />
          <span>Tes Kilat Pemetaan Peta</span>
        </span>
        <span className="font-display tabular-nums text-[#0E4A6B] dark:text-[#4FC3F7]">
          Soal {indeks + 1} / {soalList.length}
        </span>
      </div>

      {/* Progress bar waktu 5 detik */}
      <div className="w-full h-2.5 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] overflow-hidden">
        <div
          className="h-full bg-[#4FC3F7] transition-all duration-75"
          style={{ width: `${persenWaktu}%` }}
        />
      </div>

      <p className="text-xs text-center text-[#0E4A6B] dark:text-[#F7EBD2]/80">
        Jawab sebisamu dalam 5 detik. Peta akan terisi otomatis setelah 20 soal selesai!
      </p>

      {/* Angka Soal 64px tabular-nums */}
      <div className="py-4 text-center">
        <div className="font-display text-[64px] leading-none font-extrabold tabular-nums tracking-tight text-[#06283D] dark:text-[#F7EBD2]">
          {soalSekarang.tampilA} × {soalSekarang.tampilB} ={' '}
          <span className="inline-block min-w-[84px] border-b-4 border-[#4FC3F7] text-[#FF6B57]">
            {jawaban || '?'}
          </span>
        </div>
      </div>

      <KeypadAngka
        nilai={jawaban}
        onChange={setJawaban}
        onSubmit={() => lanjutSoalBerikutnya(jawaban)}
        labelSubmit="Lanjut"
      />
    </div>
  );
}

/* ============================================================================
 * LAYAR 5: PEMANASAN (8 soal dari fakta jatuh tempo)
 * ============================================================================ */
interface LayarPemanasanProps {
  soalList: SoalLatihan[];
  suaraAktif: boolean;
  getarAktif: boolean;
  onCatatJawaban: (faktaId: string, benar: boolean, waktuMs: number) => void;
  onSelesaiPemanasan: () => void;
}

export function LayarPemanasan({
  soalList,
  suaraAktif,
  getarAktif,
  onCatatJawaban,
  onSelesaiPemanasan,
}: LayarPemanasanProps) {
  const [indeks, setIndeks] = useState(0);
  const [jawaban, setJawaban] = useState('');
  const [umpanBalik, setUmpanBalik] = useState<'cepat' | 'lambat' | 'keliru' | null>(null);
  const mulaiRef = useRef<number>(performance.now());

  const soal = soalList[indeks];

  useEffect(() => {
    mulaiRef.current = performance.now();
  }, [indeks]);

  if (!soal) return null;

  const kirimJawaban = () => {
    if (umpanBalik !== null || jawaban.length === 0) return;
    const waktuMs = Math.max(250, Math.round(performance.now() - mulaiRef.current));
    const benar = parseInt(jawaban, 10) === soal.hasil;

    onCatatJawaban(soal.faktaId, benar, waktuMs);

    if (benar && waktuMs <= 3000) {
      setUmpanBalik('cepat');
      mainkanNada('benar_cepat', suaraAktif, getarAktif);
    } else if (benar) {
      setUmpanBalik('lambat');
      mainkanNada('benar_lambat', suaraAktif, getarAktif);
    } else {
      setUmpanBalik('keliru');
      mainkanNada('ulang', suaraAktif, getarAktif);
    }

    const durasiTunggu = benar ? 550 : 1200;
    window.setTimeout(() => {
      setUmpanBalik(null);
      setJawaban('');
      if (indeks + 1 >= soalList.length) {
        onSelesaiPemanasan();
      } else {
        setIndeks(indeks + 1);
      }
    }, durasiTunggu);
  };

  return (
    <div
      className={`rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border-2 transition-colors duration-200 shadow-sm space-y-5 ${
        umpanBalik === 'cepat'
          ? 'border-[#2FBF71] ring-4 ring-[#2FBF71]/30'
          : umpanBalik === 'lambat'
          ? 'border-[#FFC94A] ring-4 ring-[#FFC94A]/30'
          : umpanBalik === 'keliru'
          ? 'border-[#8FA3B0] ring-4 ring-[#8FA3B0]/30'
          : 'border-[#EAD6B3] dark:border-[#165D85]'
      }`}
    >
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="font-display text-base text-[#0E4A6B] dark:text-[#4FC3F7]">
          Tahap 1 · Pemanasan Fakta Jatuh Tempo
        </span>
        <span className="font-display tabular-nums">
          {indeks + 1} / {soalList.length}
        </span>
      </div>

      {/* Area Soal 64px tabular-nums */}
      <div className="py-5 text-center space-y-2">
        <div className="font-display text-[64px] leading-none font-extrabold tabular-nums tracking-tight">
          {soal.tampilA} × {soal.tampilB} ={' '}
          <span className="inline-block min-w-[84px] border-b-4 border-[#4FC3F7] text-[#FF6B57]">
            {umpanBalik === 'keliru' ? soal.hasil : jawaban || '?'}
          </span>
        </div>

        <div className="h-7 flex items-center justify-center">
          {umpanBalik === 'cepat' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2FBF71]">
              <Check className="w-4 h-4" /> Cepat & Tepat!
            </span>
          )}
          {umpanBalik === 'lambat' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#06283D] dark:text-[#FFC94A]">
              <Clock className="w-4 h-4" /> Benar! Terus latih kecepatannya.
            </span>
          )}
          {umpanBalik === 'keliru' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E4A6B] dark:text-[#F7EBD2]">
              <RotateCcw className="w-4 h-4" /> Ingat ya: {soal.tampilA} × {soal.tampilB} = {soal.hasil}
            </span>
          )}
        </div>
      </div>

      <KeypadAngka
        nilai={jawaban}
        onChange={setJawaban}
        onSubmit={kirimJawaban}
        disabled={umpanBalik !== null}
      />
    </div>
  );
}

/* ============================================================================
 * LAYAR 6: JURUS (Satu kartu animasi strategi + tombol "Coba sendiri")
 * ============================================================================ */
interface LayarJurusProps {
  faktaTarget: Fakta;
  onLanjutLatihanInti: () => void;
}

export function LayarJurus({ faktaTarget, onLanjutLatihanInti }: LayarJurusProps) {
  const jurus = getJurusFakta(faktaTarget.id);
  const [langkahAktif, setLangkahAktif] = useState(0);

  useEffect(() => {
    setLangkahAktif(0);
    const interval = window.setInterval(() => {
      setLangkahAktif((prev) => (prev + 1) % jurus.langkah.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, [faktaTarget.id, jurus.langkah.length]);

  return (
    <div className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
          Tahap 2 · Jurus Rahasia Hari Ini
        </span>
        <span className="font-display text-sm font-bold text-[#FF6B57]">
          {jurus.kategori}
        </span>
      </div>

      {/* Kartu Animasi Visual Jurus */}
      <div className="rounded-[20px] p-6 bg-gradient-to-br from-[#06283D] to-[#0E4A6B] text-[#F7EBD2] text-center space-y-4 border border-[#4FC3F7]/30">
        <div className="text-xs uppercase tracking-wider text-[#4FC3F7] font-bold">
          {jurus.judul}
        </div>
        <div className="font-display text-[56px] sm:text-[64px] leading-none font-extrabold tabular-nums text-[#FFC94A]">
          {faktaTarget.a} × {faktaTarget.b} = {faktaTarget.hasil}
        </div>
        <div className="inline-block px-4 py-2 rounded-2xl bg-white/10 font-display text-xl font-bold tabular-nums text-[#4FC3F7]">
          {jurus.contohVisual}
        </div>
        <p className="text-sm text-[#F7EBD2]/90 max-w-md mx-auto">
          {jurus.ringkasan}
        </p>
      </div>

      {/* Langkah Berurutan Interaktif */}
      <div className="space-y-2.5">
        {jurus.langkah.map((teks, idx) => {
          const sorot = idx === langkahAktif;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setLangkahAktif(idx)}
              className={`w-full p-4 rounded-[16px] text-left flex items-center gap-3.5 transition-all duration-200 ${
                sorot
                  ? 'bg-[#4FC3F7]/20 border-2 border-[#4FC3F7] scale-[1.01]'
                  : 'bg-[#F7EBD2]/50 dark:bg-[#06283D]/60 border border-[#EAD6B3] dark:border-[#165D85]'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full font-display font-bold text-sm flex items-center justify-center shrink-0 tabular-nums ${
                  sorot ? 'bg-[#4FC3F7] text-[#06283D]' : 'bg-[#0E4A6B] text-[#F7EBD2]'
                }`}
              >
                {idx + 1}
              </span>
              <span className="text-sm sm:text-base font-semibold">{teks}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onLanjutLatihanInti}
        className="w-full min-h-[56px] px-6 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform"
      >
        <span>Coba sendiri</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}

/* ============================================================================
 * LAYAR 7: LATIHAN INTI (12 soal, rasio 1:3, kilau hijau/amber, keliru 1,2d + antrean +3, tombol jeda)
 * ============================================================================ */
interface LayarLatihanIntiProps {
  soalAwal: SoalLatihan[];
  suaraAktif: boolean;
  getarAktif: boolean;
  onCatatJawaban: (faktaId: string, benar: boolean, waktuMs: number) => void;
  onSelesaiLatihanInti: () => void;
  onPerubahanJeda?: (dijeda: boolean) => void;
}

export function LayarLatihanInti({
  soalAwal,
  suaraAktif,
  getarAktif,
  onCatatJawaban,
  onSelesaiLatihanInti,
  onPerubahanJeda,
}: LayarLatihanIntiProps) {
  const [antrean, setAntrean] = useState<SoalLatihan[]>(soalAwal);
  const [indeks, setIndeks] = useState(0);
  const [jawaban, setJawaban] = useState('');
  const [dijeda, setDijeda] = useState(false);
  const [umpanBalik, setUmpanBalik] = useState<'hijau' | 'amber' | 'keliru' | null>(null);

  const mulaiSoalRef = useRef<number>(performance.now());
  const akumulasiWaktuSebelumJedaRef = useRef<number>(0);

  const soal = antrean[indeks];

  useEffect(() => {
    mulaiSoalRef.current = performance.now();
    akumulasiWaktuSebelumJedaRef.current = 0;
  }, [indeks]);

  useEffect(() => {
    return () => {
      onPerubahanJeda?.(false);
    };
  }, [onPerubahanJeda]);

  const toggleJeda = () => {
    if (!dijeda) {
      akumulasiWaktuSebelumJedaRef.current += performance.now() - mulaiSoalRef.current;
      setDijeda(true);
      onPerubahanJeda?.(true);
    } else {
      mulaiSoalRef.current = performance.now();
      setDijeda(false);
      onPerubahanJeda?.(false);
    }
  };

  if (!soal) return null;

  const kirimJawaban = () => {
    if (dijeda || umpanBalik !== null || jawaban.length === 0) return;
    const waktuMs = Math.max(
      250,
      Math.round(akumulasiWaktuSebelumJedaRef.current + (performance.now() - mulaiSoalRef.current))
    );
    const benar = parseInt(jawaban, 10) === soal.hasil;

    onCatatJawaban(soal.faktaId, benar, waktuMs);

    let antreanBerikutnya = antrean;
    if (benar && waktuMs <= 3000) {
      setUmpanBalik('hijau');
      mainkanNada('benar_cepat', suaraAktif, getarAktif);
    } else if (benar) {
      setUmpanBalik('amber');
      mainkanNada('benar_lambat', suaraAktif, getarAktif);
    } else {
      // Keliru: tampilkan jawaban benar 1,2 detik, soal masuk antrean ulang 3 soal kemudian
      setUmpanBalik('keliru');
      mainkanNada('ulang', suaraAktif, getarAktif);
      const salinan = [...antrean];
      const posisiSisip = Math.min(salinan.length, indeks + 3);
      salinan.splice(posisiSisip, 0, {
        ...soal,
        adalahUlangan: true,
      });
      antreanBerikutnya = salinan;
      setAntrean(salinan);
    }

    const durasi = benar ? 550 : 1200;
    window.setTimeout(() => {
      setUmpanBalik(null);
      setJawaban('');
      if (indeks + 1 >= antreanBerikutnya.length) {
        onSelesaiLatihanInti();
      } else {
        setIndeks(indeks + 1);
      }
    }, durasi);
  };

  return (
    <div
      className={`rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border-2 transition-all duration-200 shadow-sm space-y-5 ${
        umpanBalik === 'hijau'
          ? 'border-[#2FBF71] ring-4 ring-[#2FBF71]/35 bg-[#2FBF71]/5'
          : umpanBalik === 'amber'
          ? 'border-[#FFC94A] ring-4 ring-[#FFC94A]/35 bg-[#FFC94A]/5'
          : umpanBalik === 'keliru'
          ? 'border-[#8FA3B0] ring-4 ring-[#8FA3B0]/35'
          : 'border-[#EAD6B3] dark:border-[#165D85]'
      }`}
    >
      {/* Header Latihan Inti + Tombol Jeda */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-display text-base font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
            Tahap 3 · Latihan Inti
          </span>
          <div className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/75 tabular-nums">
            Soal {indeks + 1} dari {antrean.length}
            {soal.adalahBaru ? ' · Fakta Fokus' : ''}
            {soal.adalahUlangan ? ' · Ulangan Penguat' : ''}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleJeda}
          className="min-h-[48px] px-4 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {dijeda ? <Play className="w-4 h-4 text-[#2FBF71]" /> : <Pause className="w-4 h-4" />}
          <span>{dijeda ? 'Lanjut' : 'Jeda'}</span>
        </button>
      </div>

      {dijeda ? (
        <div className="py-12 text-center space-y-4">
          <div className="font-display text-2xl font-extrabold">Sesi Sedang Dijeda</div>
          <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/80">
            Tarik napas dulu. Pencatat waktu berhenti sampai kamu menekan tombol Lanjutkan.
          </p>
          <button
            type="button"
            onClick={toggleJeda}
            className="min-h-[56px] px-8 rounded-full bg-[#2FBF71] text-[#06283D] font-display font-bold text-lg shadow-sm"
          >
            Lanjutkan Latihan
          </button>
        </div>
      ) : (
        <>
          {/* Soal Besar 64px tabular-nums di tengah */}
          <div className="py-5 text-center space-y-2">
            <div className="font-display text-[64px] leading-none font-extrabold tabular-nums tracking-tight">
              {soal.tampilA} × {soal.tampilB} ={' '}
              <span
                className={`inline-block min-w-[84px] border-b-4 ${
                  umpanBalik === 'hijau'
                    ? 'border-[#2FBF71] text-[#2FBF71]'
                    : umpanBalik === 'amber'
                    ? 'border-[#FFC94A] text-[#06283D] dark:text-[#FFC94A]'
                    : 'border-[#4FC3F7] text-[#FF6B57]'
                }`}
              >
                {umpanBalik === 'keliru' ? soal.hasil : jawaban || '?'}
              </span>
            </div>

            {/* Keterangan Umpan Balik (Ikon + Teks, Tanpa Merah) */}
            <div className="h-8 flex items-center justify-center">
              {umpanBalik === 'hijau' && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2FBF71]">
                  <Sparkles className="w-4 h-4" /> Kilau Hijau! Benar ≤ 3 detik!
                </span>
              )}
              {umpanBalik === 'amber' && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#06283D] dark:text-[#FFC94A]">
                  <Clock className="w-4 h-4 text-[#FFC94A]" /> Kilau Amber! Tepat, makin lancar!
                </span>
              )}
              {umpanBalik === 'keliru' && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E4A6B] dark:text-[#F7EBD2]">
                  <RotateCcw className="w-4 h-4 text-[#4FC3F7]" /> Jawaban benar:{' '}
                  <strong className="tabular-nums">{soal.hasil}</strong> (diulang 3 soal lagi)
                </span>
              )}
            </div>
          </div>

          <KeypadAngka
            nilai={jawaban}
            onChange={setJawaban}
            onSubmit={kirimJawaban}
            disabled={umpanBalik !== null}
          />
        </>
      )}
    </div>
  );
}

/* ============================================================================
 * LAYAR 8: MAKHLUK BANDEL (3 hati untuk fakta tersulit, menang 3 benar berturut-turut,
 * hati TIDAK berkurang saat keliru)
 * ============================================================================ */
interface LayarMakhlukBandelProps {
  faktaSulit: Fakta;
  suaraAktif: boolean;
  getarAktif: boolean;
  onCatatJawaban: (faktaId: string, benar: boolean, waktuMs: number) => void;
  onMenangMakhluk: () => void;
}

export function LayarMakhlukBandel({
  faktaSulit,
  suaraAktif,
  getarAktif,
  onCatatJawaban,
  onMenangMakhluk,
}: LayarMakhlukBandelProps) {
  const [hatiTerkumpul, setHatiTerkumpul] = useState(0); // 0..3 berturut-turut, tapi tidak pernah berkurang saat keliru
  const [jawaban, setJawaban] = useState('');
  const [balikUrutan, setBalikUrutan] = useState(false);
  const [statusJawab, setStatusJawab] = useState<'benar' | 'ulang' | null>(null);
  const mulaiRef = useRef<number>(performance.now());

  const makhluk = getMakhlukUntukFakta(faktaSulit.id);
  const jurus = getJurusFakta(faktaSulit.id);

  const tampilA = balikUrutan ? faktaSulit.b : faktaSulit.a;
  const tampilB = balikUrutan ? faktaSulit.a : faktaSulit.b;

  const kirimJawaban = () => {
    if (statusJawab !== null || jawaban.length === 0) return;
    const waktuMs = Math.max(250, Math.round(performance.now() - mulaiRef.current));
    const benar = parseInt(jawaban, 10) === faktaSulit.hasil;

    onCatatJawaban(faktaSulit.id, benar, waktuMs);

    if (benar) {
      const hatiBaru = hatiTerkumpul + 1;
      setHatiTerkumpul(hatiBaru);
      setStatusJawab('benar');
      if (hatiBaru >= 3) {
        mainkanNada('menang', suaraAktif, getarAktif);
        window.setTimeout(() => {
          onMenangMakhluk();
        }, 900);
      } else {
        mainkanNada('benar_cepat', suaraAktif, getarAktif);
        window.setTimeout(() => {
          setStatusJawab(null);
          setJawaban('');
          setBalikUrutan((b) => (faktaSulit.a !== faktaSulit.b ? !b : b));
          mulaiRef.current = performance.now();
        }, 650);
      }
    } else {
      // Hati TIDAK berkurang saat keliru!
      setStatusJawab('ulang');
      mainkanNada('ulang', suaraAktif, getarAktif);
      window.setTimeout(() => {
        setStatusJawab(null);
        setJawaban('');
        mulaiRef.current = performance.now();
      }, 1200);
    }
  };

  return (
    <div className="rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-display text-base font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
          Tahap 4 · Tantangan Makhluk Bandel
        </span>
        {/* 3 Hati Persahabatan */}
        <div className="flex items-center gap-1.5" aria-label={`${hatiTerkumpul} dari 3 hati terisi`}>
          {[0, 1, 2].map((idx) => {
            const aktif = idx < hatiTerkumpul;
            return (
              <Heart
                key={idx}
                className={`w-7 h-7 transition-transform duration-200 ${
                  aktif
                    ? 'text-[#2FBF71] fill-[#2FBF71] scale-110'
                    : 'text-[#8FA3B0] dark:text-[#165D85]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Kartu Makhluk Buku Cerita */}
      <div className="flex items-center gap-4 p-3.5 rounded-[18px] bg-[#F7EBD2]/60 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85]">
        <GambarStorybook
          src={makhluk.gambar}
          alt={makhluk.nama}
          className="w-20 h-20 rounded-2xl shrink-0 border border-[#EAD6B3]"
        />
        <div className="space-y-1 min-w-0">
          <div className="font-display text-lg font-extrabold truncate">{makhluk.nama}</div>
          <p className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/85 leading-relaxed">
            Jawab benar <strong>3 kali</strong> untuk menaklukkan fakta ini. Tenang saja, hatimu tidak akan berkurang kalau keliru!
          </p>
        </div>
      </div>

      {/* Angka Soal 64px tabular-nums */}
      <div className="py-3 text-center space-y-2">
        <div className="font-display text-[64px] leading-none font-extrabold tabular-nums">
          {tampilA} × {tampilB} ={' '}
          <span className="inline-block min-w-[84px] border-b-4 border-[#4FC3F7] text-[#FF6B57]">
            {statusJawab === 'ulang' ? faktaSulit.hasil : jawaban || '?'}
          </span>
        </div>

        <div className="h-7 flex items-center justify-center">
          {statusJawab === 'benar' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2FBF71]">
              <Sparkles className="w-4 h-4" /> Hati bertambah! ({hatiTerkumpul}/3)
            </span>
          )}
          {statusJawab === 'ulang' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E4A6B] dark:text-[#F7EBD2]">
              <RotateCcw className="w-4 h-4 text-[#4FC3F7]" /> Petunjuk ({jurus.contohVisual}): hasilnya{' '}
              <strong className="tabular-nums">{faktaSulit.hasil}</strong>
            </span>
          )}
        </div>
      </div>

      <KeypadAngka
        nilai={jawaban}
        onChange={setJawaban}
        onSubmit={kirimJawaban}
        disabled={statusJawab !== null}
      />
    </div>
  );
}

/* ============================================================================
 * LAYAR 9: RINGKASAN SESI (Soal dijawab, akurasi, rata-rata waktu, fakta baru lancar,
 * satu kalimat apresiasi berbasis data)
 * ============================================================================ */
interface LayarRingkasanSesiProps {
  nama: string;
  soalDijawab: number;
  benarDijawab: number;
  rataWaktuMs: number;
  faktaBaruLancar: number;
  streak: number;
  pakaiTokenBebas: boolean;
  waktuHabis?: boolean;
  onKembaliKePeta: () => void;
  onGantiAnakBerikutnya: () => void;
}

export function LayarRingkasanSesi({
  nama,
  soalDijawab,
  benarDijawab,
  rataWaktuMs,
  faktaBaruLancar,
  streak,
  pakaiTokenBebas,
  waktuHabis = false,
  onKembaliKePeta,
  onGantiAnakBerikutnya,
}: LayarRingkasanSesiProps) {
  const akurasi = soalDijawab > 0 ? Math.round((benarDijawab / soalDijawab) * 100) : 0;
  const detikRata =
    soalDijawab > 0 ? (rataWaktuMs / 1000).toFixed(1).replace('.', ',') : '0,0';
  const kalimatApresiasi =
    soalDijawab > 0
      ? buatKalimatApresiasi(soalDijawab, benarDijawab, rataWaktuMs, faktaBaruLancar, nama)
      : `Terima kasih sudah mencoba hari ini, ${nama}! Yuk beri giliran kepada teman berikutnya dulu.`;

  return (
    <div className="rounded-[20px] p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-6 text-center">
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
          waktuHabis
            ? 'bg-[#FFC94A]/25 text-[#06283D] dark:text-[#FFC94A]'
            : 'bg-[#2FBF71]/20 text-[#2FBF71]'
        }`}
      >
        {waktuHabis ? <Clock className="w-9 h-9" /> : <Trophy className="w-9 h-9" />}
      </div>

      <div className="space-y-2">
        <h1 className="font-display text-3xl font-extrabold">
          {waktuHabis ? 'Waktu Sesi Habis!' : 'Sesi Hari Ini Tuntas!'}
        </h1>
        {waktuHabis && (
          <div className="p-3.5 rounded-[16px] bg-[#FFC94A]/20 border border-[#FFC94A] text-sm font-bold text-[#06283D] dark:text-[#F7EBD2]">
            Sesi ditutup otomatis agar bisa bergantian dengan anak lainnya. Semua progresmu sudah tersimpan aman!
          </div>
        )}
        <p className="text-sm text-[#0E4A6B] dark:text-[#F7EBD2]/85 max-w-md mx-auto leading-relaxed">
          {kalimatApresiasi}
        </p>
      </div>

      {/* 4 Metrik Utama Sesi */}
      <div className="grid grid-cols-2 gap-3 text-left">
        <div className="p-4 rounded-[18px] bg-[#F7EBD2]/55 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Soal Dijawab</div>
          <div className="font-display text-2xl font-extrabold tabular-nums">
            {soalDijawab} soal
          </div>
        </div>

        <div className="p-4 rounded-[18px] bg-[#F7EBD2]/55 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Akurasi</div>
          <div className="font-display text-2xl font-extrabold tabular-nums text-[#2FBF71]">
            {akurasi}%
          </div>
        </div>

        <div className="p-4 rounded-[18px] bg-[#F7EBD2]/55 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Rata-rata Waktu</div>
          <div className="font-display text-2xl font-extrabold tabular-nums">
            {detikRata} dtk
          </div>
        </div>

        <div className="p-4 rounded-[18px] bg-[#F7EBD2]/55 dark:bg-[#06283D]/70 border border-[#EAD6B3] dark:border-[#165D85]">
          <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Fakta Baru Lancar</div>
          <div className="font-display text-2xl font-extrabold tabular-nums text-[#FF6B57]">
            +{faktaBaruLancar} fakta
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-[16px] bg-[#4FC3F7]/15 border border-[#4FC3F7]/40 text-xs font-semibold">
        Streak belajar kamu sekarang <strong className="tabular-nums">{streak} hari</strong>{' '}
        berturut-turut!
        {pakaiTokenBebas ? ' (1 Token Bebas mingguan otomatis menjaga streakmu tetap utuh)' : ''}
      </div>

      <div className="space-y-2.5">
        {waktuHabis ? (
          <>
            <button
              type="button"
              onClick={onGantiAnakBerikutnya}
              className="w-full min-h-[56px] px-6 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg flex items-center justify-center gap-2 shadow-sm"
            >
              <Users className="w-5 h-5" />
              <span>Ganti Anak / Giliran Berikutnya</span>
            </button>
            <button
              type="button"
              onClick={onKembaliKePeta}
              className="w-full min-h-[56px] px-6 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-base"
            >
              Lihat Peta 10×10
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onKembaliKePeta}
              className="w-full min-h-[56px] px-6 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg shadow-sm"
            >
              Kembali ke Peta 10×10
            </button>
            <button
              type="button"
              onClick={onGantiAnakBerikutnya}
              className="w-full min-h-[56px] px-6 rounded-full border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-base flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>Ganti Anak / Giliran Berikutnya</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
