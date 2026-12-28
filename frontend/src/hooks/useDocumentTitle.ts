import { useEffect } from 'react';
import { env } from '@/lib/env';

export function useDocumentTitle(pageTitle?: string) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} - ${env.appName}` : `${env.appName} - Catatan Harian`;
  }, [pageTitle]);
}
