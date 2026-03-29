import React, { useState, useEffect } from 'react';
import { readMoney, formatCurrency } from '../utils/currency';

interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  className?: string;
}

const MoneyInput: React.FC<MoneyInputProps> = ({ 
  value, 
  onChange, 
  label, 
  placeholder, 
  required = false, 
  className = ""
}) => {
  // Internal state to manage display value, allowing user to type freely (including dots)
  // initialized with the formatted value of the prop
  const [displayValue, setDisplayValue] = useState(value === 0 ? '' : formatCurrency(value));

  // Sync internal state when parent value changes externally
  useEffect(() => {
    // We clean the current display value to number to compare
    const rawString = displayValue.replace(/\./g, '');
    const currentNumber = rawString === '' ? 0 : Number(rawString);

    // Only update display value if the numeric value actually changed from outside
    // This prevents re-formatting (and cursor jumping) when user is typing valid equivalents (e.g. typing "5." for 5)
    if (currentNumber !== value) {
        setDisplayValue(value === 0 ? '' : formatCurrency(value));
    }
    // We specifically omit displayValue from deps to avoid re-running on local typing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    
    // Allow digits and dots (for custom thousand separators)
    const validChars = input.replace(/[^0-9.]/g, '');
    
    setDisplayValue(validChars);

    // Parse to number for the parent component (remove dots)
    const rawNumber = validChars === '' ? 0 : Number(validChars.replace(/\./g, ''));
    onChange(rawNumber);
  };

  const handleBlur = () => {
    // On blur, strictly format the value to look clean (e.g. clean up trailing dots)
    if (value !== 0) {
        setDisplayValue(formatCurrency(value));
    } else {
        setDisplayValue('');
    }
  };

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
           <span className="text-slate-400 font-bold">₫</span>
        </div>
        <input 
          type="text"
          required={required}
          className="w-full border border-slate-300 rounded-lg pl-8 pr-12 py-2.5 focus:ring-2 focus:ring-accent focus:border-accent font-mono font-bold text-slate-700"
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder || "0"}
        />
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <span className="text-slate-400 text-sm">VND</span>
        </div>
      </div>
      {value > 0 && (
        <div className="mt-1.5 text-sm text-emerald-600 font-medium italic animate-fadeIn flex items-start gap-1.5">
           <span className="text-xs mt-1">📝</span>
           {readMoney(value)}
        </div>
      )}
    </div>
  );
};

export default MoneyInput;