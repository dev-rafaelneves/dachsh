import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Check,
  Monitor,
  Moon,
  Plus,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  createPetWithInitialWeight,
  db,
  deletePetAndRelatedData,
  setActivePet,
  updateThemePreference,
} from '../db/database';
import {
  DACHSHUND_COAT_LABELS,
  DACHSHUND_SIZE_PRESETS,
  type DachshundCoat,
  type DachshundSize,
  type PetProfile,
  type ThemePreference,
} from '../types/dachsh';
import { compressImageFileToDataUrl, formatPetAge } from '../utils/petHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';

interface SettingsPageProps {
  activePet: PetProfile;
  allPets: PetProfile[];
  theme: ThemePreference;
}

export function SettingsPage({
  activePet,
  allPets,
  theme,
}: SettingsPageProps) {
  const [name, setName] = useState(activePet.name);
  const [size, setSize] = useState<DachshundSize>(activePet.size);
  const [coat, setCoat] = useState<DachshundCoat>(activePet.coat);
  const [birthDate, setBirthDate] = useState(activePet.birthDate ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState(activePet.photoDataUrl);
  const [idealMin, setIdealMin] = useState(String(activePet.idealWeightMinKg));
  const [idealMax, setIdealMax] = useState(String(activePet.idealWeightMaxKg));
  const [foodGoal, setFoodGoal] = useState(String(activePet.dailyFoodGoalGrams));
  const [vetName, setVetName] = useState(activePet.vetName ?? '');
  const [vetPhone, setVetPhone] = useState(activePet.vetPhone ?? '');
  const [emergencyClinic, setEmergencyClinic] = useState(
    activePet.emergencyClinic ?? ''
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // Add another pet inline state
  const [showAddPet, setShowAddPet] = useState(false);
  const [newPetName, setNewPetName] = useState('');
  const [newPetSize, setNewPetSize] = useState<DachshundSize>('miniatura');
  const [newPetWeight, setNewPetWeight] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFileToDataUrl(file, 520, 0.84);
    setPhotoDataUrl(compressed);
  };

  const handleSizeChange = (nextSize: DachshundSize) => {
    setSize(nextSize);
    const preset = DACHSHUND_SIZE_PRESETS[nextSize];
    setIdealMin(String(preset.idealMinKg));
    setIdealMax(String(preset.idealMaxKg));
    setFoodGoal(String(preset.defaultFoodGrams));
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const minVal = Number(idealMin.replace(',', '.'));
    const maxVal = Number(idealMax.replace(',', '.'));
    const foodVal = Number(foodGoal);

    if (!name.trim()) return;

    await db.pets.update(activePet.id, {
      name: name.trim(),
      size,
      coat,
      birthDate: birthDate || undefined,
      photoDataUrl,
      idealWeightMinKg: Number.isFinite(minVal) && minVal > 0 ? minVal : activePet.idealWeightMinKg,
      idealWeightMaxKg: Number.isFinite(maxVal) && maxVal > 0 ? maxVal : activePet.idealWeightMaxKg,
      dailyFoodGoalGrams: Number.isFinite(foodVal) && foodVal > 0 ? Math.round(foodVal) : activePet.dailyFoodGoalGrams,
      vetName: vetName.trim() || undefined,
      vetPhone: vetPhone.trim() || undefined,
      emergencyClinic: emergencyClinic.trim() || undefined,
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleAddAnotherPet = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPetName.trim()) return;
    const preset = DACHSHUND_SIZE_PRESETS[newPetSize];
    const parsedWeight = newPetWeight
      ? Number(newPetWeight.replace(',', '.'))
      : undefined;

    await createPetWithInitialWeight(
      {
        name: newPetName.trim(),
        size: newPetSize,
        coat: 'pelo-curto',
        idealWeightMinKg: preset.idealMinKg,
        idealWeightMaxKg: preset.idealMaxKg,
        dailyFoodGoalGrams: preset.defaultFoodGrams,
      },
      parsedWeight && Number.isFinite(parsedWeight) ? parsedWeight : undefined
    );

    setNewPetName('');
    setNewPetWeight('');
    setShowAddPet(false);
  };

  const handleDeletePet = async (pet: PetProfile) => {
    const confirmed = window.confirm(
      `Remover ${pet.name} e todo o histórico salvo localmente? Essa ação não pode ser desfeita.`
    );
    if (!confirmed) return;
    await deletePetAndRelatedData(pet.id);
  };

  return (
    <div className="space-y-6 animate-enter">
      <div>
        <span
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--accent-terracotta)' }}
        >
          Configurações
        </span>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
          Perfil de {activePet.name} & Preferências
        </h1>
      </div>

      {/* Pet Profile Form */}
      <form onSubmit={handleSaveProfile} className="card-dachsh p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl font-semibold">
            Dados do salsicha
          </h2>
          {savedNotice && (
            <span
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full"
              style={{
                backgroundColor: 'var(--accent-sage-soft)',
                color: 'var(--accent-sage)',
              }}
            >
              <Check className="w-3.5 h-3.5" />
              Salvo
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-20 h-20 rounded-3xl border overflow-hidden flex flex-col items-center justify-center shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
            aria-label="Trocar foto"
          >
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt={name}
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <Camera
                  className="w-5 h-5 mb-1"
                  style={{ color: 'var(--accent-terracotta)' }}
                />
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Foto
                </span>
              </>
            )}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Nome</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-dachsh"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Nascimento
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="input-dachsh"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Porte</label>
            <select
              value={size}
              onChange={(e) => handleSizeChange(e.target.value as DachshundSize)}
              className="input-dachsh"
            >
              {(Object.keys(DACHSHUND_SIZE_PRESETS) as DachshundSize[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {DACHSHUND_SIZE_PRESETS[key].label}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Pelagem
            </label>
            <select
              value={coat}
              onChange={(e) => setCoat(e.target.value as DachshundCoat)}
              className="input-dachsh"
            >
              {(Object.keys(DACHSHUND_COAT_LABELS) as DachshundCoat[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {DACHSHUND_COAT_LABELS[key]}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {/* Vet-adjustable targets */}
        <div
          className="pt-4 border-t space-y-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h3 className="font-editorial text-base font-semibold">
            Metas recomendadas pelo veterinário
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Peso ideal mín. (kg)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={idealMin}
                onChange={(e) => setIdealMin(e.target.value)}
                className="input-dachsh tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Peso ideal máx. (kg)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={idealMax}
                onChange={(e) => setIdealMax(e.target.value)}
                className="input-dachsh tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Meta de ração (g/dia)
              </label>
              <input
                type="number"
                min={20}
                max={600}
                value={foodGoal}
                onChange={(e) => setFoodGoal(e.target.value)}
                className="input-dachsh tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Vet & Emergency info */}
        <div
          className="pt-4 border-t space-y-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h3 className="font-editorial text-base font-semibold">
            Veterinário & Emergência 24h
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Veterinário / Clínica
              </label>
              <input
                type="text"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
                placeholder="Ex.: Dra. Camila — Clínica Patas"
                className="input-dachsh"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Telefone / WhatsApp
              </label>
              <input
                type="tel"
                value={vetPhone}
                onChange={(e) => setVetPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="input-dachsh"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Hospital veterinário 24h de referência (para emergências de coluna)
            </label>
            <input
              type="text"
              value={emergencyClinic}
              onChange={(e) => setEmergencyClinic(e.target.value)}
              placeholder="Nome e endereço do plantão 24h mais próximo"
              className="input-dachsh"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="btn-primary rounded-2xl px-6 py-3 text-sm font-semibold cursor-pointer"
          >
            Salvar alterações
          </button>
        </div>
      </form>

      {/* Theme Appearance */}
      <section className="card-dachsh p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold">Aparência</h2>
          <p
            className="text-xs mt-0.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Escolha entre o modo claro creme aconchegante ou escuro espresso.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'light' as ThemePreference, label: 'Claro', icon: Sun },
            { id: 'dark' as ThemePreference, label: 'Escuro', icon: Moon },
            { id: 'system' as ThemePreference, label: 'Sistema', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const selected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateThemePreference(opt.id)}
                className="p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: selected
                    ? 'var(--accent-terracotta-soft)'
                    : 'var(--bg-surface-muted)',
                  borderColor: selected
                    ? 'var(--accent-terracotta)'
                    : 'var(--border-subtle)',
                  color: selected
                    ? 'var(--accent-terracotta-strong)'
                    : 'var(--text-primary)',
                }}
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Discreet Multi-pet Management */}
      <section className="card-dachsh p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Meus pets
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              O app fica focado no salsicha ativo, mas você pode adicionar
              outros pets quando quiser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddPet((v) => !v)}
            className="btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Adicionar pet</span>
          </button>
        </div>

        <div className="space-y-2">
          {allPets.map((pet) => {
            const isCurrent = pet.id === activePet.id;
            return (
              <div
                key={pet.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl border"
                style={{
                  backgroundColor: isCurrent
                    ? 'var(--accent-terracotta-soft)'
                    : 'var(--bg-surface-muted)',
                  borderColor: isCurrent
                    ? 'var(--accent-terracotta)'
                    : 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActivePet(pet.id)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                >
                  {pet.photoDataUrl ? (
                    <img
                      src={pet.photoDataUrl}
                      alt={pet.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--accent-terracotta)',
                      }}
                    >
                      <DachshundMark className="w-7 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm flex items-center gap-2">
                      <span className="truncate">{pet.name}</span>
                      {isCurrent && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--accent-terracotta)',
                            color: '#FAF6F0',
                          }}
                        >
                          Ativo
                        </span>
                      )}
                    </div>
                    <div
                      className="text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {DACHSHUND_SIZE_PRESETS[pet.size].label} ·{' '}
                      {formatPetAge(pet.birthDate)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeletePet(pet)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                  title={`Remover ${pet.name}`}
                  aria-label={`Remover ${pet.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {showAddPet && (
          <form
            onSubmit={handleAddAnotherPet}
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="text-sm font-semibold">Novo salsicha</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newPetName}
                onChange={(e) => setNewPetName(e.target.value)}
                placeholder="Nome"
                className="input-dachsh"
                required
              />
              <select
                value={newPetSize}
                onChange={(e) =>
                  setNewPetSize(e.target.value as DachshundSize)
                }
                className="input-dachsh"
              >
                {(Object.keys(DACHSHUND_SIZE_PRESETS) as DachshundSize[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {DACHSHUND_SIZE_PRESETS[key].label}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                inputMode="decimal"
                value={newPetWeight}
                onChange={(e) => setNewPetWeight(e.target.value)}
                placeholder="Peso (kg, opcional)"
                className="input-dachsh tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddPet(false)}
                className="btn-secondary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar e ativar</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
