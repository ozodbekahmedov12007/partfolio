import { Link } from 'react-router-dom';
import { ChevronLeft, Terminal } from 'lucide-react';
import { siteName } from '../../lib/localized';

/** Fixed top bar shared by the project and article detail pages. */
export default function DetailHeader({
  settings,
  backLabel,
}: {
  settings: Record<string, string>;
  backLabel: string;
}) {
  return (
    <header className="fixed w-full top-0 z-50 bg-white/80 dark:bg-[#030712]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
        <Link
          to="/"
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium"
        >
          <ChevronLeft size={20} /> {backLabel}
        </Link>
        <SiteWordmark settings={settings} />
      </div>
    </header>
  );
}

export function SiteWordmark({ settings }: { settings: Record<string, string> }) {
  return (
    <div className="flex items-center gap-2 text-gray-900 dark:text-white font-bold tracking-tighter">
      <Terminal size={16} className="text-cyan-600 dark:text-cyan-400" /> {siteName(settings)}
    </div>
  );
}
