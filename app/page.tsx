import { getSiteSettings } from '@/lib/settings';
import AnnouncementBanner from './AnnouncementBanner';
import LogframeAssistant from './LogframeAssistant';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const settings = await getSiteSettings();
  return (
    <>
      <AnnouncementBanner enabled={settings.announcementEnabled} text={settings.announcementText} />
      <LogframeAssistant siteTitle={settings.siteTitle} siteSubtitle={settings.siteSubtitle} />
    </>
  );
}
