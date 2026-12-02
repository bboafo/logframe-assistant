import { Megaphone } from 'lucide-react';

export default function AnnouncementBanner({ enabled, text }: { enabled: boolean; text: string }) {
  if (!enabled || !text) return null;
  return (
    <div className="bg-blue-600 text-white text-sm font-medium px-4 py-2.5 flex items-center justify-center gap-2 text-center">
      <Megaphone size={16} className="shrink-0" />
      <span>{text}</span>
    </div>
  );
}
