import { ArrowLeft, Calendar, Sparkles } from 'lucide-react';
import type { NavTab, PetProfile } from '../types/dachsh';
import { DachshundHeroIllustration } from '../components/DachshundIllustrations';

interface ModulePlaceholderPageProps {
  tab: Exclude<NavTab, 'hoje' | 'peso' | 'config'>;
  pet: PetProfile;
  onBackHome: () => void;
}

const MODULE_META: Record<
  Exclude<NavTab, 'hoje' | 'peso' | 'config'>,
  {
    phase: string;
    title: string;
    description: string;
    highlights: string[];
  }
> = {
  coluna: {
    phase: 'Fase 3 do Roadmap',
    title: 'Saúde da Coluna (IVDD)',
    description:
      'Prevenção e monitoramento sob medida para a coluna longa do Dachshund, com check-in diário e guia de sinais de alerta.',
    highlights: [
      'Check-in de mobilidade (Normal / Rígido / Desconforto / Alerta)',
      'Registro de sinais específicos e checklist preventivo de rampas/pulos',
      'Guia rápido de emergência e botão "Resumo pro Vet" (PDF)',
    ],
  },
  saude: {
    phase: 'Fase 3 do Roadmap',
    title: 'Carteira de Saúde & Lembretes',
    description:
      'Centralize vacinas, vermífugo, antipulgas/carrapatos, medicações e consultas veterinárias com avisos de vencimento.',
    highlights: [
      'Alertas destacados para itens vencendo ou atrasados',
      'Exportação .ics ("Adicionar à Agenda") para Google e Apple Agenda',
      'Histórico completo organizado por categoria',
    ],
  },
  gastos: {
    phase: 'Fase 4 do Roadmap',
    title: 'Gastos do Pet',
    description:
      'Visualize quanto você investe por mês em ração, veterinário, remédios, banho/tosa e acessórios.',
    highlights: [
      'Lançamento rápido por categoria',
      'Totalizador mensal e distribuição visual',
      'Histórico pesquisável salvo offline',
    ],
  },
  docs: {
    phase: 'Fase 4 do Roadmap',
    title: 'Documentos & Fotos',
    description:
      'Guarde fotos da carteirinha de vacinação, exames, receitas e a evolução do seu salsicha sempre à mão, mesmo sem internet.',
    highlights: [
      'Armazenamento local no IndexedDB com compressão automática',
      'Filtros por Carteirinha, Exames, Receitas e Evolução',
      'Visualizador rápido para mostrar ao veterinário',
    ],
  },
};

export function ModulePlaceholderPage({
  tab,
  pet,
  onBackHome,
}: ModulePlaceholderPageProps) {
  const meta = MODULE_META[tab];

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="btn-secondary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
          aria-label="Voltar para Hoje"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            <Calendar className="w-3 h-3" />
            {meta.phase}
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold">
            {meta.title}
          </h1>
        </div>
      </div>

      <section className="card-dachsh-warm p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
        <DachshundHeroIllustration className="w-52 h-auto" />

        <div className="max-w-lg space-y-2">
          <h2 className="font-editorial text-xl font-semibold">
            Chegando para {pet.name} na {meta.phase.toLowerCase()}
          </h2>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {meta.description}
          </p>
        </div>

        <ul className="w-full max-w-md space-y-2 text-left">
          {meta.highlights.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-sm px-4 py-2.5 rounded-xl"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Sparkles
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--accent-terracotta)' }}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
