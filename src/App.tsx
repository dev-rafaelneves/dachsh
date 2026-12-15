import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_APP_SETTINGS,
  db,
  ensureAppSettings,
} from './db/database';
import type { NavTab } from './types/dachsh';
import { useThemeEffect } from './hooks/useTheme';
import { getUrgentHealthAlerts } from './utils/healthHelpers';
import { OnboardingPage } from './pages/OnboardingPage';
import { AppShell } from './components/AppShell';
import { TodayPage } from './pages/TodayPage';
import { WeightNutritionPage } from './pages/WeightNutritionPage';
import { SpineCarePage } from './pages/SpineCarePage';
import { HealthWalletPage } from './pages/HealthWalletPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VetSummaryModal } from './components/VetSummaryModal';
import { DachshundMark } from './components/DachshundIllustrations';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('hoje');
  const [vetSummaryOpen, setVetSummaryOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    ensureAppSettings().finally(() => setInitialized(true));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const pets = useLiveQuery(() => db.pets.orderBy('createdAt').toArray(), []);

  const activePet =
    pets && settings
      ? pets.find((p) => p.id === settings.activePetId) ?? pets[0] ?? null
      : null;

  const activeHealthRecords = useLiveQuery(async () => {
    if (!activePet) return [];
    return db.healthRecords.where('petId').equals(activePet.id).toArray();
  }, [activePet?.id]);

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

  if (!activePet || !settings.onboardingCompleted) {
    return <OnboardingPage onComplete={() => setActiveTab('hoje')} />;
  }

  const urgentHealthCount = getUrgentHealthAlerts(
    activeHealthRecords ?? []
  ).length;

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        pet={activePet}
        petCount={pets.length}
        urgentHealthCount={urgentHealthCount}
        onOpenVetSummary={() => setVetSummaryOpen(true)}
      >
        {activeTab === 'hoje' && (
          <TodayPage pet={activePet} onNavigate={setActiveTab} />
        )}
        {activeTab === 'peso' && <WeightNutritionPage pet={activePet} />}
        {activeTab === 'coluna' && (
          <SpineCarePage
            pet={activePet}
            onNavigate={setActiveTab}
            onOpenVetSummary={() => setVetSummaryOpen(true)}
          />
        )}
        {activeTab === 'saude' && (
          <HealthWalletPage
            pet={activePet}
            onOpenVetSummary={() => setVetSummaryOpen(true)}
          />
        )}
        {activeTab === 'gastos' && <ExpensesPage pet={activePet} />}
        {activeTab === 'docs' && (
          <DocumentsPage
            pet={activePet}
            onOpenVetSummary={() => setVetSummaryOpen(true)}
          />
        )}
        {activeTab === 'config' && (
          <SettingsPage
            key={activePet.id}
            activePet={activePet}
            allPets={pets}
            theme={theme}
          />
        )}
      </AppShell>

      {vetSummaryOpen && (
        <VetSummaryModal
          pet={activePet}
          onClose={() => setVetSummaryOpen(false)}
        />
      )}
    </>
  );
}

export default App;
