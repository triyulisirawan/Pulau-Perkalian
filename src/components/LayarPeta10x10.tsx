import React, { useState } from 'react';
import {
  Flame,
  Info,
  Lock,
  Play,
  Settings,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { Fakta, Profil } from '../types';
import {
  FAKTA_INTI_LIST,
  getJurusFakta,
  getTodayIso,
  hitungJumlahLancar,
  isFaktaJatuhTempo,
} from '../utils/mathEngine';
import {
  getLabelStatusFakta,
  getWarnaSelStatus,
  IkonStatusFakta,
} from './StatusBadge';

interface LayarPeta10x10Props {
  profil: Profil;
  onMulaiSesi: () => void;
  onBukaPanelOrtu: () => void;
  onBukaPengaturan: () => void;
  onGantiProfil: () => void;
}

export function LayarPeta10x10({
  profil,
  onMulaiSesi,
  onBukaPanelOrtu,
  onBukaPengaturan,
  onGantiProfil,
}: LayarPeta10x10Props) {
  const [faktaTerpilih, setFaktaTerpilih] = useState<Fakta | null>(null);
  const today = getTodayIso();
  const jumlahLancar = hitungJumlahLancar(profil.fakta);

  const angka1Sampai10 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  const cariFaktaInti = (baris: number, kolom: number): Fakta | null => {
    const id = `${baris}x${kolom}`;
    return profil.fakta[id] || null;
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Bar Atas Ringkasan Streak, x/15 Lancar, & Tombol Mulai Sesi Hari Ini */}
      <div className="rounded-[20px] p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0E4A6B] dark:text-[#4FC3F7]">
              Halo, {profil.nama} (Kelas {profil.kelas})
              {profil.akunSiswa ? ` · Rombel ${profil.akunSiswa.rombel}` : ''}
            </div>
            <h1 className="font-display text-2xl font-extrabold">Peta Pulau Angka 10×10</h1>
          </div>

          <div className="flex items-center gap-4 text-sm font-bold">
            <div className="flex items-center gap-1.5" title="Hari berturut-turut sesi tuntas">
              <Flame className="w-5 h-5 text-[#FF6B57]" />
              <span className="font-display text-base tabular-nums">{profil.streak} hari</span>
            </div>
            <span aria-hidden="true" className="text-[#8FA3B0]">·</span>
            <div className="flex items-center gap-1.5" title="Fakta inti berstatus lancar">
              <Sparkles className="w-5 h-5 text-[#2FBF71]" />
              <span className="font-display text-base tabular-nums">{jumlahLancar}/15 lancar</span>
            </div>
          </div>
        </div>

        {/* Bar Progres 15 Fakta Inti */}
        <div className="w-full h-3 rounded-full bg-[#F7EBD2] dark:bg-[#06283D] overflow-hidden">
          <div
            className="h-full bg-[#2FBF71] transition-all duration-200 rounded-full"
            style={{ width: `${Math.round((jumlahLancar / 15) * 100)}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/80 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#4FC3F7] shrink-0" />
            <span>
              Token bebas minggu ini: <strong className="tabular-nums">{profil.tokenBebas}/1</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onMulaiSesi}
            className="min-h-[56px] px-6 py-3 rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-transform whitespace-nowrap shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Mulai sesi hari ini</span>
          </button>
        </div>
      </div>

      {/* Grid Peta 10x10 (Sel 34px, hanya segitiga atas aktif, segitiga bawah diredupkan & non-interaktif) */}
      <div className="rounded-[20px] p-4 sm:p-5 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">
            Peta 15 Fakta Inti (Segitiga Atas)
          </h2>
          <span className="text-xs text-[#0E4A6B] dark:text-[#F7EBD2]/75">
            Ketuk sel fakta inti untuk melihat jurus
          </span>
        </div>

        {/* Legenda Status dengan Ikon + Warna */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-md bg-[#2FBF71] text-[#06283D] inline-flex items-center justify-center">
              <IkonStatusFakta status="lancar" className="w-3.5 h-3.5" />
            </span>
            <span>Lancar</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-md bg-[#FFC94A] text-[#06283D] inline-flex items-center justify-center">
              <IkonStatusFakta status="lambat" className="w-3.5 h-3.5" />
            </span>
            <span>Lambat</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-md bg-[#8FA3B0] text-[#06283D] inline-flex items-center justify-center">
              <IkonStatusFakta status="salah" className="w-3.5 h-3.5" />
            </span>
            <span>Perlu Ulang</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-md bg-[#0E4A6B] text-[#F7EBD2] border border-[#4FC3F7]/40 inline-flex items-center justify-center">
              <IkonStatusFakta status="belum" className="w-3.5 h-3.5" />
            </span>
            <span>Belum</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-md ring-2 ring-[#FFC94A] inline-block" />
            <span>Jatuh Tempo</span>
          </span>
        </div>

        {/* Wadah Grid 10x10 dengan sel tepat 34px */}
        <div className="overflow-x-auto pb-1 flex justify-center">
          <div className="inline-block">
            {/* Header Kolom 1..10 */}
            <div className="flex items-center gap-1 mb-1">
              <div className="w-[28px] h-[28px] flex items-center justify-center font-display text-xs font-bold text-[#0E4A6B] dark:text-[#4FC3F7]">
                ×
              </div>
              {angka1Sampai10.map((kol) => (
                <div
                  key={`hdr-col-${kol}`}
                  className="w-[34px] h-[28px] flex items-center justify-center font-display text-xs font-bold tabular-nums text-[#0E4A6B] dark:text-[#F7EBD2]/80"
                >
                  {kol}
                </div>
              ))}
            </div>

            {/* Baris 1..10 */}
            <div className="space-y-1">
              {angka1Sampai10.map((baris) => (
                <div key={`row-${baris}`} className="flex items-center gap-1">
                  {/* Label Baris */}
                  <div className="w-[28px] h-[34px] flex items-center justify-center font-display text-xs font-bold tabular-nums text-[#0E4A6B] dark:text-[#F7EBD2]/80">
                    {baris}
                  </div>

                  {angka1Sampai10.map((kolom) => {
                    const segitigaAtas = baris <= kolom;
                    const faktaInti = segitigaAtas ? cariFaktaInti(baris, kolom) : null;

                    // Segitiga bawah (baris > kolom): diredupkan dan tidak bisa diketuk
                    if (!segitigaAtas) {
                      return (
                        <div
                          key={`cell-${baris}-${kolom}`}
                          aria-hidden="true"
                          className="w-[34px] h-[34px] rounded-lg bg-[#EAD6B3]/25 dark:bg-[#06283D]/35 opacity-30 pointer-events-none select-none flex items-center justify-center text-[10px] tabular-nums text-[#8FA3B0]"
                        >
                          ·
                        </div>
                      );
                    }

                    // Segitiga atas tapi bukan 15 fakta inti (misal perkalian 1x, 2x, 3x, 5x, 10x yang sudah mudah)
                    if (!faktaInti) {
                      return (
                        <div
                          key={`cell-${baris}-${kolom}`}
                          title={`${baris}×${kolom} = ${baris * kolom} (Fakta dasar)`}
                          className="w-[34px] h-[34px] rounded-lg bg-[#F7EBD2]/70 dark:bg-[#06283D]/70 border border-[#EAD6B3]/70 dark:border-[#165D85]/60 text-[#0E4A6B]/65 dark:text-[#F7EBD2]/55 font-display text-[11px] font-semibold tabular-nums flex items-center justify-center select-none"
                        >
                          {baris * kolom}
                        </div>
                      );
                    }

                    // Sel 15 Fakta Inti (Aktif & Bisa Diketuk)
                    const jatuhTempo = isFaktaJatuhTempo(faktaInti, today);
                    const kelasWarna = getWarnaSelStatus(faktaInti.status);

                    return (
                      <button
                        key={`cell-${baris}-${kolom}`}
                        type="button"
                        onClick={() => setFaktaTerpilih(faktaInti)}
                        title={`${faktaInti.a}×${faktaInti.b} = ${faktaInti.hasil} (${faktaInti.status})`}
                        aria-label={`Fakta ${faktaInti.a} kali ${faktaInti.b} sama dengan ${faktaInti.hasil}, status ${faktaInti.status}${jatuhTempo ? ', jatuh tempo hari ini' : ''}`}
                        className={`w-[34px] h-[34px] rounded-lg ${kelasWarna} ${
                          jatuhTempo ? 'ring-2 ring-[#FFC94A] ring-offset-1 ring-offset-white dark:ring-offset-[#0E4A6B]' : ''
                        } flex flex-col items-center justify-center leading-none shadow-xs hover:scale-105 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#4FC3F7]`}
                      >
                        <span className="font-display text-[11px] tabular-nums">
                          {faktaInti.hasil}
                        </span>
                        <IkonStatusFakta status={faktaInti.status} className="w-2.5 h-2.5 mt-0.5" />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Navigasi Bawah Beranda: Panel Orang Tua, Pengaturan, Ganti Profil */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onBukaPanelOrtu}
          className="min-h-[56px] px-3 rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center justify-center gap-1.5 hover:border-[#4FC3F7] transition-colors whitespace-nowrap shrink-0"
        >
          <Lock className="w-4 h-4 text-[#0E4A6B] dark:text-[#FFC94A]" />
          <span>Orang Tua</span>
        </button>

        <button
          type="button"
          onClick={onBukaPengaturan}
          className="min-h-[56px] px-3 rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center justify-center gap-1.5 hover:border-[#4FC3F7] transition-colors whitespace-nowrap shrink-0"
        >
          <Settings className="w-4 h-4 text-[#0E4A6B] dark:text-[#4FC3F7]" />
          <span>Pengaturan</span>
        </button>

        <button
          type="button"
          onClick={onGantiProfil}
          className="min-h-[56px] px-3 rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] font-display font-bold text-sm flex items-center justify-center gap-1.5 hover:border-[#4FC3F7] transition-colors whitespace-nowrap shrink-0"
        >
          <span>Ganti Profil</span>
        </button>
      </div>

      {/* Modal Kartu Detail Fakta */}
      {faktaTerpilih && (
        <ModalDetailFakta
          fakta={profil.fakta[faktaTerpilih.id] || faktaTerpilih}
          onTutup={() => setFaktaTerpilih(null)}
        />
      )}
    </div>
  );
}

interface ModalDetailFaktaProps {
  fakta: Fakta;
  onTutup: () => void;
}

function ModalDetailFakta({ fakta, onTutup }: ModalDetailFaktaProps) {
  const jurus = getJurusFakta(fakta.id);
  const today = getTodayIso();
  const jatuhTempo = isFaktaJatuhTempo(fakta, today);
  const detikRata =
    fakta.totalCoba > 0 ? `${(fakta.rataWaktuMs / 1000).toFixed(1).replace('.', ',')} detik` : 'Belum ada';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06283D]/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-detail-fakta"
    >
      <div className="w-full max-w-[480px] rounded-[20px] p-5 sm:p-6 bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold">
              <span className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 ${getWarnaSelStatus(fakta.status)}`}>
                <IkonStatusFakta status={fakta.status} className="w-3.5 h-3.5" />
                <span>{getLabelStatusFakta(fakta.status)}</span>
              </span>
              {jatuhTempo && (
                <span className="text-[#06283D] dark:text-[#FFC94A] font-bold">
                  · Jatuh tempo hari ini
                </span>
              )}
            </div>
            <h3 id="judul-detail-fakta" className="font-display text-4xl font-extrabold tabular-nums mt-2">
              {fakta.a} × {fakta.b} = {fakta.hasil}
            </h3>
          </div>

          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup kartu detail fakta"
            className="min-w-[48px] min-h-[48px] rounded-full bg-[#F7EBD2]/70 dark:bg-[#06283D] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Statistik Fakta */}
        <div className="grid grid-cols-3 gap-2.5 text-center p-3.5 rounded-[16px] bg-[#F7EBD2]/50 dark:bg-[#06283D]/70">
          <div>
            <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Hari Lancar</div>
            <div className="font-display text-lg font-extrabold tabular-nums">
              {fakta.hariLancar.length}/3 hari
            </div>
          </div>
          <div>
            <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Rata Waktu</div>
            <div className="font-display text-lg font-extrabold tabular-nums">{detikRata}</div>
          </div>
          <div>
            <div className="text-xs text-[#0E4A6B] dark:text-[#8FA3B0]">Interval Ulang</div>
            <div className="font-display text-lg font-extrabold tabular-nums">
              {fakta.intervalHari} hari
            </div>
          </div>
        </div>

        {/* Penjelasan Jurus Fakta */}
        <div className="p-4 rounded-[16px] bg-[#4FC3F7]/15 border border-[#4FC3F7]/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-base text-[#06283D] dark:text-[#4FC3F7]">
              {jurus.judul}
            </span>
            <span className="font-display font-bold text-sm tabular-nums text-[#0E4A6B] dark:text-[#FFC94A]">
              {jurus.contohVisual}
            </span>
          </div>
          <p className="text-sm">{jurus.ringkasan}</p>
          <ol className="list-decimal list-inside text-xs space-y-1 text-[#0E4A6B] dark:text-[#F7EBD2]/90">
            {jurus.langkah.map((l, idx) => (
              <li key={idx}>{l}</li>
            ))}
          </ol>
        </div>

        <button
          type="button"
          onClick={onTutup}
          className="w-full min-h-[56px] rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-base shadow-sm"
        >
          Tutup Kartu
        </button>
      </div>
    </div>
  );
}
