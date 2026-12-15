import { useEffect } from 'react';
import type { ThemePreference } from '../types/dachsh';

export function useThemeEffect(theme: ThemePreference) {
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      try {
        localStorage.setItem('dachsh-theme', theme);
      } catch {
        // Ignore storage errors in restricted environments
      }
      const shouldBeDark =
        theme === 'dark' || (theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldBeDark);

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', shouldBeDark ? '#17120F' : '#FAF6F0');
      }
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
