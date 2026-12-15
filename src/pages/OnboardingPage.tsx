import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Sparkles, ArrowRight, ShieldCheck, Upload } from 'lucide-react';
import {
  DACHSHUND_COAT_LABELS,
  DACHSHUND_SIZE_PRESETS,
  type DachshundCoat,
  type DachshundSize,
} from '../types/dachsh';
import { createPetWithInitialWeight } from '../db/database';
import {
  parseAndValidateBackupJson,
  restoreDachshBackup,
} from '../db/backupRepo';
import { loadDemoDachshundData } from '../db/seedDemoData';
import { compressImageFileToDataUrl } from '../utils/petHelpers';
import {
  DachshundHeroIllustration,
  DachshundMark,
} from '../components/DachshundIllustrations';

interface OnboardingPageProps {
  onComplete: () => void;
}

export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const [name, setName] = useState('');
  const [size, setSize] = useState<DachshundSize>('miniatura');
  const [coat, setCoat] = useState<DachshundCoat>('pelo-curto');
  const [birthDate, setBirthDate] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const selectedPreset = DACHSHUND_SIZE_PRESETS[size];

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 520, 0.84);
      setPhotoDataUrl(compressed);
      setError(null);
    } catch {
      setError('Não foi possível processar essa foto. Tente outra imagem.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Coloque o nome do seu salsicha para continuar.');
      return;
    }

    const parsedWeight = weightInput
      ? Number(weightInput.replace(',', '.'))
      : undefined;

    if (
      parsedWeight !== undefined &&
      (Number.isNaN(parsedWeight) || parsedWeight <= 0 || parsedWeight > 30)
    ) {
      setError('Informe um peso válido em kg (ex.: 4,5).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await createPetWithInitialWeight(
        {
          name: trimmed,
          size,
          coat,
          birthDate: birthDate || undefined,
          photoDataUrl,
          idealWeightMinKg: selectedPreset.idealMinKg,
          idealWeightMaxKg: selectedPreset.idealMaxKg,
          dailyFoodGoalGrams: selectedPreset.defaultFoodGrams,
        },
        parsedWeight
      );
      onComplete();
    } catch {
      setError('Erro ao salvar no banco local. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setError(null);
    try {
      await loadDemoDachshundData();
      onComplete();
    } catch {
      setError('Não foi possível carregar os dados de exemplo.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleRestoreFromOnboarding = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setRestoringBackup(true);
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackupJson(text);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      await restoreDachshBackup(parsed.backup);
      onComplete();
    } catch {
      setError('Não foi possível restaurar o arquivo de backup.');
    } finally {
      setRestoringBackup(false);
    }
  };

  return (
    <div className="min-h-dvh px-4 py-8 sm:py-12 flex items-center justify-center">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start animate-enter">
        {/* Left Editorial Column */}
        <section className="lg:col-span-5 flex flex-col justify-between space-y-6 lg:sticky lg:top-10">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-terracotta)',
                  color: '#FAF6F0',
                }}
              >
                <DachshundMark className="w-8 h-4" />
              </div>
              <span className="font-editorial text-2xl font-semibold tracking-tight">
                Dachsh
              </span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-[1.12]">
              O diário de saúde pensado para o seu salsicha.
            </h1>

            <p
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Acompanhe peso ideal, porções de ração, cuidados com a coluna
              (IVDD), vacinas, gastos e documentos — tudo salvo no seu aparelho,
              sem precisar criar conta.
            </p>
          </div>

          <div className="card-dachsh-warm p-5 flex flex-col items-center text-center gap-3">
            <DachshundHeroIllustration className="w-56 sm:w-64 h-auto" />
            <div
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full"
              style={{
                backgroundColor: 'var(--accent-sage-soft)',
                color: 'var(--accent-sage)',
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% local e offline-first</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={loadingDemo || submitting || restoringBackup}
              className="w-full btn-secondary rounded-2xl px-4 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles
                className="w-4 h-4"
                style={{ color: 'var(--accent-terracotta)' }}
              />
              <span>
                {loadingDemo
                  ? 'Preparando dados do Bento...'
                  : 'Testar com dados de exemplo (Bento)'}
              </span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFromOnboarding}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              disabled={loadingDemo || submitting || restoringBackup}
              className="w-full btn-secondary rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {restoringBackup
                  ? 'Restaurando backup...'
                  : 'Já tem backup? Restaurar arquivo (.json)'}
              </span>
            </button>
          </div>
        </section>

        {/* Right Form Column */}
        <section className="lg:col-span-7 card-dachsh p-5 sm:p-7">
          <div className="mb-6">
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--accent-terracotta)' }}
            >
              Primeiro acesso · 1 minuto
            </span>
            <h2 className="font-editorial text-2xl font-semibold mt-1">
              Quem é o dono da casa?
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Photo + Name */}
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-20 h-20 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center overflow-hidden transition-colors cursor-pointer group"
                  style={{
                    borderColor: photoDataUrl
                      ? 'var(--accent-terracotta)'
                      : 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-muted)',
                  }}
                  aria-label="Adicionar foto do salsicha"
                >
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt="Foto do salsicha"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <Camera
                        className="w-5 h-5 mb-1"
                        style={{ color: 'var(--accent-terracotta)' }}
                      />
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Foto
                      </span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1">
                <label
                  htmlFor="pet-name"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Nome do salsicha *
                </label>
                <input
                  id="pet-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Bento, Mel, Chico, Amora..."
                  className="input-dachsh"
                  autoFocus
                  required
                />
              </div>
            </div>

            {/* Size selector */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Porte do Dachshund
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(Object.keys(DACHSHUND_SIZE_PRESETS) as DachshundSize[]).map(
                  (key) => {
                    const preset = DACHSHUND_SIZE_PRESETS[key];
                    const selected = size === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSize(key)}
                        className="text-left p-3.5 rounded-2xl border transition-all cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-terracotta-soft)'
                            : 'var(--bg-surface-muted)',
                          borderColor: selected
                            ? 'var(--accent-terracotta)'
                            : 'var(--border-subtle)',
                        }}
                      >
                        <div className="font-semibold text-sm">
                          {preset.label}
                        </div>
                        <div
                          className="text-[11px] mt-0.5 leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {preset.idealMinKg.toFixed(1).replace('.', ',')}–
                          {preset.idealMaxKg.toFixed(1).replace('.', ',')} kg
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
              <p
                className="text-xs mt-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                Faixa ideal sugerida:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {selectedPreset.idealMinKg.toFixed(1).replace('.', ',')} kg a{' '}
                  {selectedPreset.idealMaxKg.toFixed(1).replace('.', ',')} kg
                </strong>{' '}
                (você pode ajustar com o veterinário depois).
              </p>
            </div>

            {/* Coat selector */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Pelagem
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(DACHSHUND_COAT_LABELS) as DachshundCoat[]).map(
                  (coatKey) => {
                    const selected = coat === coatKey;
                    return (
                      <button
                        key={coatKey}
                        type="button"
                        onClick={() => setCoat(coatKey)}
                        className="py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-sage-soft)'
                            : 'var(--bg-surface-muted)',
                          borderColor: selected
                            ? 'var(--accent-sage)'
                            : 'var(--border-subtle)',
                          color: selected
                            ? 'var(--accent-sage)'
                            : 'var(--text-primary)',
                        }}
                      >
                        {DACHSHUND_COAT_LABELS[coatKey]}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Birthdate & Current weight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pet-birth"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Data de nascimento{' '}
                  <span
                    className="font-normal text-xs"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    (opcional)
                  </span>
                </label>
                <input
                  id="pet-birth"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="input-dachsh"
                />
              </div>

              <div>
                <label
                  htmlFor="pet-weight"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Peso atual (kg){' '}
                  <span
                    className="font-normal text-xs"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    (opcional)
                  </span>
                </label>
                <input
                  id="pet-weight"
                  type="text"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Ex.: 4,45"
                  className="input-dachsh tabular-nums"
                />
              </div>
            </div>

            {error && (
              <div
                className="text-sm px-4 py-3 rounded-xl font-medium"
                style={{
                  backgroundColor: 'var(--accent-terracotta-soft)',
                  color: 'var(--accent-terracotta-strong)',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loadingDemo}
              className="w-full btn-primary rounded-2xl px-5 py-3.5 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Salvando perfil...'
                  : name.trim()
                    ? `Começar com ${name.trim()}`
                    : 'Começar no Dachsh'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
