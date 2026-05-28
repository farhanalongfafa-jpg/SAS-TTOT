import type { ChangeEvent, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface BaseFieldProps<T> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  helperText?: string;
  error?: string | null;
  required?: boolean;
  className?: string;
  placeholder?: string;
  hideLabel?: boolean;
  disabled?: boolean;
}

const FieldWrapper = ({
  label,
  children,
  helperText,
  error,
  required,
  className,
  hideLabel,
}: {
  label: string;
  children: ReactNode;
  helperText?: string;
  error?: string | null;
  required?: boolean;
  className?: string;
  hideLabel?: boolean;
}) => (
  <label className={cn('flex flex-col text-sm text-text', className)}>
    {!hideLabel && (
      <span className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
        {required ? ' *' : ''}
      </span>
    )}
    {children}
    {error ? <span className="mt-1 text-xs text-danger">{error}</span> : null}
    {helperText && !error ? <span className="mt-1 text-xs text-muted">{helperText}</span> : null}
  </label>
);

const baseInputClasses =
  'w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm text-text focus:border-emerald-primary focus:outline-none';

export function TextInput({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  placeholder,
  hideLabel,
  disabled,
}: BaseFieldProps<string>) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className} hideLabel={hideLabel}>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={baseInputClasses}
        disabled={disabled}
      />
    </FieldWrapper>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  placeholder,
  disabled,
}: BaseFieldProps<string>) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(baseInputClasses, 'min-h-[96px] resize-vertical')}
        disabled={disabled}
      />
    </FieldWrapper>
  );
}

interface NumberFieldProps extends BaseFieldProps<number | ''> {
  min?: number;
  max?: number;
  step?: number;
}

export function NumberInput({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  placeholder,
  min,
  max,
  step,
  disabled,
}: NumberFieldProps) {
  const normalized = value ?? '';
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    onChange(next === '' ? '' : Number(next));
  };
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <input
        type="number"
        value={normalized}
        onChange={handleChange}
        placeholder={placeholder}
        className={baseInputClasses}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
      />
    </FieldWrapper>
  );
}

interface SelectOption {
  label: string;
  value: string;
}

interface SelectFieldProps extends BaseFieldProps<string> {
  options: SelectOption[];
}

export function SelectField({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  options,
  disabled,
}: SelectFieldProps) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={baseInputClasses}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

export function DateTimeInput({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  disabled,
}: BaseFieldProps<string>) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <input
        type="datetime-local"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={baseInputClasses}
        disabled={disabled}
      />
    </FieldWrapper>
  );
}

export function DateInput({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  disabled,
}: BaseFieldProps<string>) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={baseInputClasses}
        disabled={disabled}
      />
    </FieldWrapper>
  );
}

interface ToggleProps extends BaseFieldProps<boolean> {
  onLabel?: string;
  offLabel?: string;
}

export function ToggleField({
  label,
  value,
  onChange,
  helperText,
  error,
  required,
  className,
  onLabel = 'On',
  offLabel = 'Off',
  disabled,
}: ToggleProps) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} required={required} className={className}>
      <button
        type="button"
        className={cn(
          'flex items-center justify-between rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-wide transition',
          value ? 'border-emerald-primary bg-emerald-primary/10 text-emerald-hover' : 'border-border bg-background text-muted',
        )}
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
      >
        <span>{value ? onLabel : offLabel}</span>
        <span
          className={cn(
            'h-5 w-10 rounded-full bg-border transition',
            value ? 'bg-emerald-primary/80' : 'bg-border',
          )}
        >
          <span
            className={cn(
              'block h-5 w-5 rounded-full bg-white shadow transition-transform',
              value ? 'translate-x-5' : 'translate-x-0',
            )}
          />
        </span>
      </button>
    </FieldWrapper>
  );
}
