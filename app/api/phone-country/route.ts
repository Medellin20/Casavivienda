import { NextResponse, type NextRequest } from 'next/server';
import { isSupportedCountry, type CountryCode } from 'libphonenumber-js/max';

export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const region = request.geo?.country ?? request.headers.get('x-country');
  const country = region?.toUpperCase() as CountryCode | undefined;

  return NextResponse.json(
    { country: country && isSupportedCountry(country) ? country : null },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
