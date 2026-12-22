import type { BankSettings } from '../../types/database';

export function isDemoBankSettings(settings: BankSettings) {
  const iban = settings.iban.replace(/\s/g, '').toUpperCase();
  return !iban || iban === 'NL91ABNA0417164300' || iban.startsWith('NL00BANK') || iban.startsWith('NL00TEST');
}
