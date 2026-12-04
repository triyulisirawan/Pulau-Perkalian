import React, { useEffect } from 'react';
import { Check, Delete } from 'lucide-react';

interface KeypadAngkaProps {
  nilai: string;
  onChange: (nilaiBaru: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  maxDigits?: number;
  labelSubmit?: string;
}

export function KeypadAngka({
  nilai,
  onChange,
  onSubmit,
  disabled = false,
  maxDigits = 3,
  labelSubmit = 'Jawab',
}: KeypadAngkaProps) {
  const tekanAngka = (digit: string) => {
    if (disabled) return;
    if (nilai.length >= maxDigits) return;
    onChange(nilai + digit);
  };

  const tekanHapus = () => {
    if (disabled) return;
    onChange(nilai.slice(0, -1));
  };

  const tekanJawab = () => {
    if (disabled || nilai.length === 0) return;
    onSubmit();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (nilai.length < maxDigits) {
          onChange(nilai + e.key);
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onChange(nilai.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (nilai.length > 0) {
          onSubmit();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, nilai, maxDigits, onChange, onSubmit]);

  const tombolAngka = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="w-full select-none" aria-label="Keypad Angka">
      <div className="grid grid-cols-3 gap-2.5">
        {tombolAngka.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => tekanAngka(digit)}
            className="min-h-[58px] rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] text-[#06283D] dark:text-[#F7EBD2] font-display text-2xl font-bold tabular-nums shadow-sm active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#4FC3F7] disabled:opacity-50"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || nilai.length === 0}
          onClick={tekanHapus}
          aria-label="Hapus angka"
          className="min-h-[58px] rounded-full bg-[#EAD6B3]/60 dark:bg-[#0A3854] border border-[#EAD6B3] dark:border-[#165D85] text-[#06283D] dark:text-[#F7EBD2] font-semibold text-base flex items-center justify-center gap-1.5 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#4FC3F7] disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Delete className="w-5 h-5" />
          <span>Hapus</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => tekanAngka('0')}
          className="min-h-[58px] rounded-full bg-white dark:bg-[#0E4A6B] border border-[#EAD6B3] dark:border-[#165D85] text-[#06283D] dark:text-[#F7EBD2] font-display text-2xl font-bold tabular-nums shadow-sm active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#4FC3F7] disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled || nilai.length === 0}
          onClick={tekanJawab}
          className="min-h-[58px] rounded-full bg-[#FF6B57] hover:bg-[#E85844] text-white font-display font-bold text-lg flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#4FC3F7] disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Check className="w-5 h-5" />
          <span>{labelSubmit}</span>
        </button>
      </div>
    </div>
  );
}
