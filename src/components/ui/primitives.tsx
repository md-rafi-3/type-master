import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'text-white shadow-sm hover:brightness-110 active:scale-[0.98]',
        secondary:
          'border text-[var(--km-text)] hover:brightness-110 active:scale-[0.98]',
        ghost:
          'text-[var(--km-text-muted)] hover:text-[var(--km-text)] hover:bg-white/5',
        danger:
          'bg-rose-600 text-white hover:bg-rose-500 active:scale-[0.98]',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-md',
        md: 'h-10 px-4 text-sm rounded-lg',
        lg: 'h-11 px-6 text-sm rounded-lg',
        icon: 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, style, ...props }, ref) => {
    const computedStyle: React.CSSProperties =
      variant === 'primary' || !variant
        ? { backgroundColor: 'var(--km-btn)', ...style }
        : variant === 'secondary'
        ? {
            backgroundColor: 'var(--km-surface-alt)',
            borderColor: 'var(--km-border)',
            ...style,
          }
        : style || {};

    return (
      <button
        ref={ref}
        style={computedStyle}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export function Card({
  className,
  style,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      style={{
        backgroundColor: 'var(--km-surface)',
        borderColor: 'var(--km-border)',
        borderRadius: 'var(--km-radius)',
        ...style,
      }}
      className={cn('border transition-colors', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, style, ...props }, ref) => (
  <input
    ref={ref}
    style={{
      backgroundColor: 'var(--km-surface-alt)',
      borderColor: 'var(--km-border)',
      color: 'var(--km-text)',
      ...style,
    }}
    className={cn(
      'flex h-10 w-full rounded-lg border px-3 py-2 text-sm placeholder:text-[var(--km-text-muted)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, style, ...props }, ref) => (
  <textarea
    ref={ref}
    style={{
      backgroundColor: 'var(--km-surface-alt)',
      borderColor: 'var(--km-border)',
      color: 'var(--km-text)',
      ...style,
    }}
    className={cn(
      'flex min-h-[84px] w-full rounded-lg border px-3 py-2 text-sm placeholder:text-[var(--km-text-muted)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function Select({
  className,
  style,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      style={{
        backgroundColor: 'var(--km-surface-alt)',
        borderColor: 'var(--km-border)',
        color: 'var(--km-text)',
        ...style,
      }}
      className={cn(
        'h-10 rounded-lg border px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70',
        checked ? 'border-transparent' : 'border-[var(--km-border)]'
      )}
      style={{
        backgroundColor: checked ? 'var(--km-primary)' : 'var(--km-surface-alt)',
      }}
    >
      <span
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1'
        )}
      />
    </button>
  );
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  unit = '',
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  label?: string;
  unit?: string;
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--km-text-muted)]">{label}</span>
          <span className="font-mono-km text-[var(--km-text)]">
            {value}
            {unit}
          </span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-cyan-400 bg-slate-700/60"
      />
    </div>
  );
}

export function Progress({ value, className }: { value: number; className?: string }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full', className)}
      style={{ backgroundColor: 'var(--km-surface-alt)' }}
    >
      <div
        className="h-full transition-all duration-300 rounded-full"
        style={{
          width: `${clamped}%`,
          backgroundColor: 'var(--km-primary)',
        }}
      />
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          backgroundColor: 'var(--km-surface)',
          borderColor: 'var(--km-border)',
          color: 'var(--km-text)',
        }}
        className={cn(
          'w-full rounded-xl border shadow-2xl p-6 max-h-[90vh] overflow-y-auto',
          maxWidth
        )}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              {title && (
                <h2 className="font-display text-lg font-semibold tracking-tight">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-sm text-[var(--km-text-muted)] mt-1">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-[var(--km-text-muted)] hover:text-[var(--km-text)] hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
