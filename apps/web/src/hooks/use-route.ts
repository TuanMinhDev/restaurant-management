import { usePathname, useSearchParams } from 'next/navigation';

const NO_PARAMS = new URLSearchParams();

export const useCurrentPath = () => usePathname() ?? '/';

export const useQueryParams = (): Pick<URLSearchParams, 'get' | 'toString'> => useSearchParams() ?? NO_PARAMS;
