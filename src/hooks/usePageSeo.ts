import { useEffect } from 'react';

const DEFAULT_TITLE = 'MEGA TOOLS — All-in-One Telegram Mini App';
const DEFAULT_DESCRIPTION =
  'All-in-one productivity suite for resumes, PDF editing, image tools, media downloading, time tools, Indian festival calendar, and scientific calculators.';

/**
 * Sets document title and meta description for the active route and restores defaults on unmount.
 */
export function usePageSeo(title: string, description: string): void {
  useEffect(() => {
    document.title = title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

    return () => {
      document.title = DEFAULT_TITLE;
      metaDesc?.setAttribute('content', DEFAULT_DESCRIPTION);
    };
  }, [title, description]);
}
