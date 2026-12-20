import type { AppView } from '../types/wrapped';

interface TopBarProps {
  activeView: AppView;
  isUnlocked: boolean;
  onNavigate: (view: AppView) => void;
  onOpenWrapped: () => void;
}

export function TopBar({ activeView, isUnlocked, onNavigate, onOpenWrapped }: TopBarProps) {
  const navItems: Array<{ view: AppView; label: string }> = [
    { view: 'vault', label: 'Cuenta regresiva' },
    { view: 'album', label: 'Álbum' },
    { view: 'studio', label: 'Personalizar' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0c0a0b]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('vault')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-[#f7f1eb] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0a0b]"
        >
          Nuestro Wrapped
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Navegación principal" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`shrink-0 whitespace-nowrap border-b pb-0.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] ${
                  isActive
                    ? 'border-[#e14d6a] text-[#f7f1eb]'
                    : 'border-transparent text-[#b9a9a4] hover:border-white/30 hover:text-[#f7f1eb]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenWrapped}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0a0b] ${
              isUnlocked
                ? 'bg-[#e14d6a] text-[#f7f1eb] hover:bg-[#eb5c78]'
                : 'border border-[#dfb479]/50 bg-[#1d171a] text-[#f7f1eb] hover:border-[#dfb479] hover:bg-[#271e22]'
            }`}
          >
            {isUnlocked ? 'Abrir Wrapped' : 'Ver candado'}
          </button>
        </div>
      </div>

      {/* Compact mobile nav links row keeping total chrome light */}
      <nav
        aria-label="Navegación móvil"
        className="flex items-center justify-around border-t border-white/5 px-2 py-1.5 md:hidden"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                isActive ? 'text-[#f7f1eb] underline decoration-[#e14d6a] underline-offset-4' : 'text-[#b9a9a4]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
