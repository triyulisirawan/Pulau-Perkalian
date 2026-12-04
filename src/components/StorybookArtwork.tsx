import React, { useState } from 'react';
import { Compass, Fish, Shell, Sparkles } from 'lucide-react';

export const STORYBOOK_IMAGES = {
  islandHero: '/src/assets/images/island_hero_storybook_1796422802409.jpg',
  octopus: '/src/assets/images/creature_octopus_storybook_1796422802535.jpg',
  crab: '/src/assets/images/creature_crab_storybook_1796422803055.jpg',
  turtle: '/src/assets/images/creature_turtle_storybook_1796422804121.jpg',
};

export interface InfoMakhlukBandel {
  nama: string;
  julukan: string;
  gambar: string;
  cerita: string;
}

export function getMakhlukUntukFakta(faktaId: string): InfoMakhlukBandel {
  if (faktaId.includes('8') || faktaId.includes('9')) {
    return {
      nama: 'Kapten Gurita Hitung',
      julukan: 'Penjaga Palung Delapan Lengan',
      gambar: STORYBOOK_IMAGES.octopus,
      cerita: 'Gurita ramah ini suka menyembunyikan angka besar di balik gelembung lautnya.',
    };
  }
  if (faktaId.includes('7') || faktaId.includes('6')) {
    return {
      nama: 'Penyu Karang Bijak',
      julukan: 'Penjelajah Arus Tropis',
      gambar: STORYBOOK_IMAGES.turtle,
      cerita: 'Tempurungnya penuh pola geometri. Jawab tenang tiga kali berturut-turut untuk bersahabat!',
    };
  }
  return {
    nama: 'Kepiting Pasir Gesit',
    julukan: 'Penjaga Pantai Kerang',
    gambar: STORYBOOK_IMAGES.crab,
    cerita: 'Kepiting mungil yang senang bermain tebak cepat di tepi pantai.',
  };
}

interface GambarStorybookProps {
  src: string;
  alt: string;
  className?: string;
  jenisFallback?: 'pulau' | 'makhluk';
}

export function GambarStorybook({
  src,
  alt,
  className = '',
  jenisFallback = 'makhluk',
}: GambarStorybookProps) {
  const [gagal, setGagal] = useState(false);

  if (gagal) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0E4A6B] to-[#06283D] text-[#F7EBD2] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        {jenisFallback === 'pulau' ? (
          <Compass className="w-10 h-10 text-[#FFC94A] mb-1.5" />
        ) : (
          <div className="flex items-center gap-2">
            <Shell className="w-8 h-8 text-[#FFC94A]" />
            <Fish className="w-8 h-8 text-[#4FC3F7]" />
          </div>
        )}
        <span className="font-display text-sm font-bold text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setGagal(true)}
      className={`object-cover ${className}`}
    />
  );
}
