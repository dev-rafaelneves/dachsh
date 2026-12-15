import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  FileText,
  HeartPulse,
  MoreHorizontal,
  Printer,
  Scale,
  Settings,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import type { NavTab, PetProfile } from '../types/dachsh';
import { DACHSHUND_SIZE_PRESETS } from '../types/dachsh';
import { DachshundMark } from './DachshundIllustrations';
import { OfflineBanner } from './OfflineBanner';
import { formatPetAge } from '../utils/petHelpers';

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof Sun;
  phaseBadge?: string;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'hoje', label: 'Hoje', shortLabel: 'Hoje', icon: Sun },
  { id: 'peso', label: 'Peso & Ração', shortLabel: 'Peso', icon: Scale },
  { id: 'coluna', label: 'Coluna (IVDD)', shortLabel: 'Coluna', icon: Activity },
  { id: 'saude', label: 'Carteira de Saúde', shortLabel: 'Saúde', icon: HeartPulse },
  { id: 'gastos', label: 'Gastos do Pet', shortLabel: 'Gastos', icon: Wallet },
  { id: 'docs', label: 'Documentos & Fotos', shortLabel: 'Docs', icon: FileText },
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['hoje', 'peso', 'coluna', 'saude'];
const MOBILE_MORE_TABS: NavTab[] = ['gastos', 'docs', 'config'];

interface AppShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  pet: PetProfile;
  petCount: number;
  urgentHealthCount?: number;
  onOpenVetSummary?: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onChangeTab,
  pet,
  petCount,
  urgentHealthCount = 0,
  onOpenVetSummary,
  children,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const sizePreset = DACHSHUND_SIZE_PRESETS[pet.size];
  const isMoreActive = MOBILE_MORE_TABS.includes(activeTab);

  const handleSelectTab = (tab: NavTab) => {
    onChangeTab(tab);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Desktop Editorial Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r px-5 py-6 justify-between"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="space-y-7">
          {/* Brand */}
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-terracotta)',
                  color: '#FAF6F0',
                }}
              >
                <DachshundMark className="w-8 h-4" />
              </div>
              <div>
                <div className="font-editorial text-xl font-semibold leading-none tracking-tight">
                  Dachsh
                </div>
                <div
                  className="text-[11px] font-medium mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cuidado sob medida
                </div>
              </div>
            </div>
          </div>

          {/* Active Pet Card */}
          <button
            type="button"
            onClick={() => handleSelectTab('config')}
            className="w-full text-left p-3.5 rounded-2xl border transition-colors flex items-center gap-3 group cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
            title="Editar perfil do salsicha"
          >
            {pet.photoDataUrl ? (
              <img
                src={pet.photoDataUrl}
                alt={pet.name}
                className="w-12 h-12 rounded-2xl object-cover shrink-0 border"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-terracotta-soft)',
                  color: 'var(--accent-terracotta)',
                }}
              >
                <DachshundMark className="w-9 h-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-editorial font-semibold text-base truncate">
                  {pet.name}
                </span>
                {petCount > 1 && (
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--accent-caramel-soft)',
                      color: 'var(--accent-terracotta-strong)',
                    }}
                  >
                    +{petCount - 1}
                  </span>
                )}
              </div>
              <div
                className="text-xs truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                {sizePreset.label} · {formatPetAge(pet.birthDate)}
              </div>
            </div>
          </button>

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Navegação principal">
            {ALL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--accent-terracotta-soft)'
                      : 'transparent',
                    color: isActive
                      ? 'var(--accent-terracotta-strong)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === 'saude' && urgentHealthCount > 0 && (
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-terracotta)',
                        color: '#FAF6F0',
                      }}
                    >
                      {urgentHealthCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Settings & Vet Summary */}
        <div
          className="pt-4 border-t space-y-1"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {onOpenVetSummary && (
            <button
              type="button"
              onClick={onOpenVetSummary}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer"
              style={{ color: 'var(--accent-terracotta)' }}
            >
              <Printer className="w-4.5 h-4.5 shrink-0" />
              <span>Resumo pro Vet</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSelectTab('config')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor:
                activeTab === 'config'
                  ? 'var(--accent-terracotta-soft)'
                  : 'transparent',
              color:
                activeTab === 'config'
                  ? 'var(--accent-terracotta-strong)'
                  : 'var(--text-secondary)',
            }}
          >
            <Settings className="w-4.5 h-4.5 shrink-0" />
            <span>Configurações</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header
          className="lg:hidden sticky top-0 z-30 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between"
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--bg-canvas) 86%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => handleSelectTab('hoje')}
            className="flex items-center gap-2.5 text-left"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-terracotta)',
                color: '#FAF6F0',
              }}
            >
              <DachshundMark className="w-7 h-3.5" />
            </div>
            <div>
              <div className="font-editorial text-lg font-semibold leading-none">
                Dachsh
              </div>
              <div
                className="text-[11px] font-medium mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                {pet.name} · {sizePreset.label}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('config')}
            className="flex items-center gap-2 rounded-full p-1 pr-2.5 border transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            aria-label="Abrir perfil e configurações"
          >
            {pet.photoDataUrl ? (
              <img
                src={pet.photoDataUrl}
                alt={pet.name}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-terracotta-soft)',
                  color: 'var(--accent-terracotta)',
                }}
              >
                {pet.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <Settings
              className="w-4 h-4"
              style={{ color: 'var(--text-secondary)' }}
            />
          </button>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-28 lg:pb-12">
          <OfflineBanner />
          {children}
        </main>
      </div>

      {/* Mobile "Mais" Drawer */}
      {moreOpen &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-50 flex items-end"
            role="dialog"
            aria-modal="true"
            aria-label="Mais módulos"
          >
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
              onClick={() => setMoreOpen(false)}
            />
            <div
              className="relative w-full rounded-t-3xl p-5 pb-safe border-t animate-enter"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-editorial text-lg font-semibold">
                    Mais no Dachsh
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Outros módulos e preferências de {pet.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="w-9 h-9 rounded-full flex items-center justify-center btn-secondary"
                  aria-label="Fechar menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    id: 'gastos' as NavTab,
                    label: 'Gastos do Pet',
                    desc: 'Ração, vet, banho e resumo mensal',
                    icon: Wallet,
                  },
                  {
                    id: 'docs' as NavTab,
                    label: 'Documentos & Fotos',
                    desc: 'Carteirinha, exames e evolução',
                    icon: FileText,
                  },
                  {
                    id: 'config' as NavTab,
                    label: 'Configurações & Perfil',
                    desc: 'Dados do salsicha, tema e outros pets',
                    icon: Settings,
                  },
                ].map((entry) => {
                  const Icon = entry.icon;
                  const active = activeTab === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelectTab(entry.id)}
                      className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--accent-terracotta-soft)'
                          : 'var(--bg-surface-muted)',
                        borderColor: active
                          ? 'var(--accent-terracotta)'
                          : 'var(--border-subtle)',
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--accent-terracotta)',
                        }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{entry.label}</div>
                        <div
                          className="text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {entry.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {onOpenVetSummary && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenVetSummary();
                    }}
                    className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-sage-soft)',
                      borderColor: 'var(--accent-sage)',
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--accent-sage)',
                      }}
                    >
                      <Printer className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm">
                        Resumo pro Vet (PDF)
                      </div>
                      <div
                        className="text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Imprimir ou copiar ficha completa para a consulta
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-lg pb-safe"
        style={{
          backgroundColor:
            'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
        aria-label="Navegação inferior"
      >
        <div className="grid grid-cols-5 max-w-lg mx-auto px-2 pt-2">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = ALL_NAV_ITEMS.find((i) => i.id === tabId)!;
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors"
                style={{
                  color: isActive
                    ? 'var(--accent-terracotta)'
                    : 'var(--text-secondary)',
                }}
              >
                <div
                  className="relative px-3 py-1 rounded-full transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--accent-terracotta-soft)'
                      : 'transparent',
                  }}
                >
                  <Icon className="w-5 h-5" />
                  {item.id === 'saude' && urgentHealthCount > 0 && (
                    <span
                      className="absolute -top-0.5 right-1 w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-terracotta)' }}
                      aria-label={`${urgentHealthCount} lembretes urgentes`}
                    />
                  )}
                </div>
                <span className="text-[11px] font-semibold">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors"
            style={{
              color:
                isMoreActive || moreOpen
                  ? 'var(--accent-terracotta)'
                  : 'var(--text-secondary)',
            }}
          >
            <div
              className="px-3 py-1 rounded-full transition-colors"
              style={{
                backgroundColor:
                  isMoreActive || moreOpen
                    ? 'var(--accent-terracotta-soft)'
                    : 'transparent',
              }}
            >
              <MoreHorizontal className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold">Mais</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
