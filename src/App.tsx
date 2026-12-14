import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_APP_SETTINGS,
  db,
  ensureAppSettings,
} from './db/database';
import type { NavTab } from './types/dachsh';
import { useThemeEffect } from './hooks/useTheme';
import { OnboardingPage } from './pages/OnboardingPage';
import { AppShell } from './components/AppShell';
import { TodayPage } from './pages/TodayPage';
import { WeightNutritionPage } from './pages/WeightNutritionPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { SettingsPage } from './pages/SettingsPage';
import { DachshundMark } from './components/DachshundIllustrations';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('hoje');
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    ensureAppSettings().finally(() => setInitialized(true));
  }, []);

  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const pets = useLiveQuery(() => db.pets.orderBy('createdAt').toArray(), []);

  const theme = settings?.theme ?? DEFAULT_APP_SETTINGS.theme;
  useThemeEffect(theme);

  if (!initialized || pets === undefined || settings === undefined) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center animate-pulse"
          style={{
            backgroundColor: 'var(--accent-terracotta)',
            color: '#FAF6F0',
          }}
        >
          <DachshundMark className="w-11 h-5" />
        </div>
        <span
          className="font-editorial text-lg font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Abrindo Dachsh...
        </span>
      </div>
    );
  }

  const activePet =
    pets.find((p) => p.id === settings.activePetId) ?? pets[0] ?? null;

  if (!activePet || !settings.onboardingCompleted) {
    return <OnboardingPage onComplete={() => setActiveTab('hoje')} />;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      pet={activePet}
      petCount={pets.length}
    >
      {activeTab === 'hoje' && (
        <TodayPage pet={activePet} onNavigate={setActiveTab} />
      )}
      {activeTab === 'peso' && <WeightNutritionPage pet={activePet} />}
      {activeTab === 'config' && (
        <SettingsPage
          key={activePet.id}
          activePet={activePet}
          allPets={pets}
          theme={theme}
        />
      )}
      {activeTab !== 'hoje' &&
        activeTab !== 'peso' &&
        activeTab !== 'config' && (
          <ModulePlaceholderPage
            tab={activeTab}
            pet={activePet}
            onBackHome={() => setActiveTab('hoje')}
          />
        )}
    </AppShell>
  );
}

export default App;
