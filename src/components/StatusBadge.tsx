import React from 'react';
import { Check, Clock, CircleDot, RotateCcw } from 'lucide-react';
import { StatusFakta } from '../types';

interface IkonStatusFaktaProps {
  status: StatusFakta;
  className?: string;
}

export function IkonStatusFakta({ status, className = 'w-3.5 h-3.5' }: IkonStatusFaktaProps) {
  if (status === 'lancar') {
    return <Check className={className} aria-label="Lancar" strokeWidth={3} />;
  }
  if (status === 'lambat') {
    return <Clock className={className} aria-label="Lambat" strokeWidth={2.5} />;
  }
  if (status === 'salah') {
    return <RotateCcw className={className} aria-label="Perlu Ulang" strokeWidth={2.5} />;
  }
  return <CircleDot className={className} aria-label="Belum Dicoba" strokeWidth={2.2} />;
}

export function getLabelStatusFakta(status: StatusFakta): string {
  switch (status) {
    case 'lancar':
      return 'Lancar (≤3 detik di 3 hari)';
    case 'lambat':
      return 'Masih Lambat / Menuju Lancar';
    case 'salah':
      return 'Perlu Diulang';
    case 'belum':
    default:
      return 'Belum Dicoba';
  }
}

export function getWarnaSelStatus(status: StatusFakta): string {
  switch (status) {
    case 'lancar':
      return 'bg-[#2FBF71] text-[#06283D] font-bold';
    case 'lambat':
      return 'bg-[#FFC94A] text-[#06283D] font-bold';
    case 'salah':
      return 'bg-[#8FA3B0] text-[#06283D] font-bold';
    case 'belum':
    default:
      return 'bg-[#0E4A6B] text-[#F7EBD2] font-semibold';
  }
}
