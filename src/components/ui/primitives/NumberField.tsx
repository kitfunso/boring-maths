import type { InputHTMLAttributes, RefObject } from 'react';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { cleanNumberText, readNumber } from '../../../lib/readNumber';

export interface NumberFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputRef?: RefObject<HTMLInputElement>;
}

const nativeValue = () => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
const typedText = (el: HTMLInputElement): string => nativeValue().get!.call(el);
const writeText = (el: HTMLInputElement, text: string): void => nativeValue().set!.call(el, text);

/** Text for a value from the state, without float noise such as 7.000000000000001. */
function toText(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  return typeof value === 'number' ? String(Number(number.toPrecision(12))) : String(value);
}

/** True when the calculator cut the typed number down to a maximum, not when it only rounded it. */
function isCutDown(typed: string, next: string): boolean {
  if (typed === '' || next === '') return false;
  const number = Number(typed);
  return Number(next) < Math.min(Math.floor(number), number * 0.99);
}

/**
 * Preact writes the state back on each keystroke: "4." became "4" with the cursor in front, so 4.25 read 254.
 * So the text stays as typed until the box loses the focus, and `value` gives the number to the calculator.
 */
function holdTypedText(el: HTMLInputElement): void {
  Object.defineProperty(el, 'value', {
    configurable: true,
    get: () => readNumber(typedText(el)),
    set: (next: unknown) => {
      const text = toText(next);
      const typed = typedText(el);
      const isTyping = el === document.activeElement;
      if (isTyping && !/^-?0\d/.test(typed) && !isCutDown(readNumber(typed), text)) return;
      writeText(el, text);
    },
  });
}

/** Moves the number by one step and stays inside min and max. */
export function stepNumber(el: HTMLInputElement, by: number, min?: number, max?: number): void {
  const next = (parseFloat(el.value) || 0) + by;
  if (by > 0 ? max !== undefined && next > max : min !== undefined && next < min) return;
  writeText(el, toText(next));
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

const toNumber = (value: unknown): number | undefined =>
  value === undefined || value === '' || Number.isNaN(Number(value)) ? undefined : Number(value);

/**
 * The number box of every calculator. It is a text box, because a browser drops the comma of "12,5"
 * from type="number" before the page can see it.
 */
export function NumberField({
  inputRef,
  value,
  min,
  max,
  step,
  onKeyDown,
  onBlur,
  ...props
}: NumberFieldProps) {
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  const [low, high] = [toNumber(min), toNumber(max)];
  const isNeverNegative = low !== undefined && low >= 0;

  useLayoutEffect(() => {
    if (ref.current) holdTypedText(ref.current);
  }, []);

  /** Drops letters, and a minus where the number cannot be below 0, and keeps the cursor in place. */
  const clean = (e: { currentTarget: HTMLInputElement }) => {
    const el = e.currentTarget;
    const tidy = (text: string) =>
      isNeverNegative ? cleanNumberText(text).replace('-', '') : cleanNumberText(text);
    const typed = typedText(el);
    if (tidy(typed) === typed) return;
    const cursor = tidy(typed.slice(0, el.selectionStart ?? typed.length)).length;
    writeText(el, tidy(typed));
    if (el === document.activeElement) el.setSelectionRange(cursor, cursor);
  };

  return (
    <input
      {...props}
      ref={ref}
      type="text"
      role="spinbutton"
      inputMode="decimal"
      value={value === undefined ? undefined : toText(value)}
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuenow={toNumber(value)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === '-' && isNeverNegative) e.preventDefault();
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const by = toNumber(step) ?? 1;
        stepNumber(e.currentTarget, e.key === 'ArrowUp' ? by : -by, low, high);
      }}
      onInputCapture={clean}
      onBlur={(e) => {
        onBlur?.(e);
        if (value !== undefined) writeText(e.currentTarget, toText(value));
      }}
    />
  );
}
