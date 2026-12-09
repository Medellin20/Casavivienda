'use client';

import { useEffect, useId, useRef, useState, type ElementType } from 'react';
import { ChevronDown } from 'lucide-react';
import PhoneInput, {
  getCountryCallingCode,
  isSupportedCountry,
  type Country,
  type Value,
} from 'react-phone-number-input/max';
import flags from 'react-phone-number-input/flags';
import labels from 'react-phone-number-input/locale/es';
import { Input } from '@/components/ui/input';

type CountryOption = { value?: Country; label: string };

function searchable(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function CountrySelect({ value, options, onChange, iconComponent: Icon }: {
  value?: Country;
  options: CountryOption[];
  onChange: (country?: Country) => void;
  iconComponent: ElementType;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value);
  const matches = options.filter((option) => {
    const code = option.value ? getCountryCallingCode(option.value) : '';
    return searchable(`${option.label} ${option.value ?? ''} +${code}`).includes(searchable(query.trim()));
  });

  useEffect(() => {
    if (open) search.current?.focus();
  }, [open]);

  return (
    <div
      className="shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`País del teléfono: ${selected?.label ?? labels.ZZ}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="flex h-11 items-center gap-2 rounded-l-xl border border-r-0 border-ink-200 bg-sand-50 px-3 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-700"
        onClick={() => {
          setQuery('');
          setOpen(!open);
        }}
      >
        <span aria-hidden="true" className="block h-4 w-6 overflow-hidden rounded-sm [&_svg]:h-full [&_svg]:w-full">
          <Icon country={value} />
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="absolute inset-x-0 top-full z-30 mt-1 rounded-xl border border-ink-200 bg-white p-2 shadow-lg">
          <Input
            ref={search}
            type="search"
            aria-label="Buscar país o prefijo"
            placeholder="Buscar país o prefijo"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
              if (event.key === 'ArrowDown' || event.key === 'Enter') {
                event.currentTarget.nextElementSibling?.querySelector('button')?.focus();
              }
            }}
            autoComplete="off"
          />
          <ul aria-label="Países y prefijos" className="mt-2 max-h-56 overflow-y-auto overscroll-contain">
            {matches.map((option) => (
              <li key={option.value ?? 'international'}>
                <button
                  type="button"
                  aria-pressed={option.value === value}
                  onClick={() => {
                    setOpen(false);
                    trigger.current?.focus();
                    onChange(option.value);
                  }}
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sand-100 focus-visible:bg-sand-100 aria-pressed:bg-sand-100"
                >
                  <span aria-hidden="true" className="block h-4 w-6 shrink-0 overflow-hidden rounded-sm [&_svg]:h-full [&_svg]:w-full">
                    <Icon country={option.value} />
                  </span>
                  <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  {option.value && <span className="shrink-0 tabular-nums">+{getCountryCallingCode(option.value)}</span>}
                </button>
              </li>
            ))}
          </ul>
          {!matches.length && <p role="status" className="px-2 py-2 text-sm">No se encontraron países.</p>}
        </div>
      )}
    </div>
  );
}

export function InternationalPhoneField({ value, onChange, onBlur, invalid, inputRef }: {
  value?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  invalid: boolean;
  inputRef: (input: unknown) => void;
}) {
  const [country, setCountry] = useState<Country>('ES');
  const interacted = useRef(Boolean(value));

  useEffect(() => {
    if (interacted.current) return;

    const region = new Intl.Locale(navigator.language || 'es-ES').region as Country | undefined;
    if (region && isSupportedCountry(region)) setCountry(region);

    const controller = new AbortController();
    fetch('/api/phone-country', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!controller.signal.aborted && !interacted.current && data?.country && isSupportedCountry(data.country)) {
          setCountry(data.country);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div onFocusCapture={() => { interacted.current = true; }}>
      <PhoneInput
        id="phone"
        name="phone"
        ref={inputRef}
        value={(value || undefined) as Value | undefined}
        onChange={(number) => onChange(number ?? '')}
        onBlur={onBlur}
        defaultCountry={country}
        international
        labels={labels}
        flags={flags}
        countrySelectComponent={CountrySelect}
        inputComponent={Input}
        inputMode="tel"
        autoComplete="tel"
        aria-invalid={invalid}
        numberInputProps={{ className: 'min-w-0 rounded-l-none aria-[invalid=true]:border-brick-500' }}
        className="relative flex w-full"
      />
    </div>
  );
}
