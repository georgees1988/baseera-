import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppScreen } from '../types/eyeAnalysis';

interface HeaderProps {
  activeScreen: AppScreen;
  onNavigateLanding: (sectionId?: string) => void;
  onStartScreening: () => void;
}

export function Header({
  activeScreen,
  onNavigateLanding,
  onStartScreening,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateLanding(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick()}
          className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          بصيرة
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
        >
          <button
            type="button"
            onClick={() => handleNavClick()}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-8 ${
              activeScreen === 'landing' ? 'text-slate-900' : ''
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('how-it-works')}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-8"
          >
            آلية الفحص
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('indicators')}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-8"
          >
            المؤشرات المرصودة
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('medical-notice')}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline hover:underline-offset-8"
          >
            التنويه الطبي
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onStartScreening();
            }}
            className="shrink-0 whitespace-nowrap rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            ابدأ الفحص
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="قائمة الجوال"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            <button
              type="button"
              onClick={() => handleNavClick()}
              className="rounded-lg px-3 py-2.5 text-right hover:bg-slate-100"
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('how-it-works')}
              className="rounded-lg px-3 py-2.5 text-right hover:bg-slate-100"
            >
              آلية الفحص
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('indicators')}
              className="rounded-lg px-3 py-2.5 text-right hover:bg-slate-100"
            >
              المؤشرات المرصودة
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('medical-notice')}
              className="rounded-lg px-3 py-2.5 text-right hover:bg-slate-100"
            >
              التنويه الطبي
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
