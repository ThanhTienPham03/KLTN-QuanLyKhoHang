import React, { useLayoutEffect, useRef } from 'react';

export function formatThousandDots(value: number | string | null | undefined, allowEmpty = false): string {
  if (value === null || value === undefined || value === '') {
    return allowEmpty ? '' : '0';
  }
  const digits =
    typeof value === 'number'
      ? String(Math.max(0, Math.round(value)))
      : String(value).replace(/\D/g, '');
  if (!digits) {
    return allowEmpty ? '' : '0';
  }
  const num = Number(digits);
  if (!Number.isFinite(num)) {
    return allowEmpty ? '' : '0';
  }
  return num.toLocaleString('vi-VN');
}

interface CurrencyInputProps {
  value: number | string;
  onValueChange: (rawDigits: string, numericValue: number) => void;
  allowEmpty?: boolean;
  showCurrencySymbol?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
}

/**
 * Formatted VND currency input displaying thousand separators (x.xxx.xxx) while preserving caret position.
 */
export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onValueChange,
  allowEmpty = false,
  showCurrencySymbol = true,
  placeholder,
  className = '',
  id,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretDigitsRef = useRef<number | null>(null);

  const displayValue = formatThousandDots(value, allowEmpty);

  useLayoutEffect(() => {
    const targetDigits = pendingCaretDigitsRef.current;
    const input = inputRef.current;
    if (targetDigits === null || !input) return;
    pendingCaretDigitsRef.current = null;

    let digitsSeen = 0;
    let nextPos = displayValue.length;
    for (let i = 0; i < displayValue.length; i++) {
      if (digitsSeen >= targetDigits) {
        nextPos = i;
        break;
      }
      if (/\d/.test(displayValue[i])) {
        digitsSeen++;
      }
    }
    if (digitsSeen >= targetDigits && targetDigits === 0) {
      nextPos = 0;
    } else if (digitsSeen < targetDigits) {
      nextPos = displayValue.length;
    }

    input.setSelectionRange(nextPos, nextPos);
  }, [displayValue]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const caretPos = e.target.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, caretPos).replace(/\D/g, '').length;
    pendingCaretDigitsRef.current = digitsBeforeCaret;

    const digitsOnly = raw.replace(/\D/g, '');
    if (!digitsOnly) {
      onValueChange('', 0);
      return;
    }
    const numeric = Number(digitsOnly);
    const normalizedDigits = String(Number.isFinite(numeric) ? numeric : 0);
    onValueChange(normalizedDigits, Number.isFinite(numeric) ? numeric : 0);
  };

  const inputElement = (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
    />
  );

  if (!showCurrencySymbol) {
    return inputElement;
  }

  return (
    <div className="relative">
      {inputElement}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold pointer-events-none">
        ₫
      </span>
    </div>
  );
};
