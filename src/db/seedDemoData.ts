import { db, ensureAppSettings } from './database';
import type { PetProfile } from '../types/dachsh';

function daysAgoIso(daysAgo: number, hour = 9, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateOffsetYmd(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function loadDemoDachshundData(): Promise<PetProfile> {
  const petId = crypto.randomUUID();
  const now = new Date().toISOString();

  const demoPet: PetProfile = {
    id: petId,
    name: 'Bento',
    size: 'miniatura',
    coat: 'pelo-curto',
    birthDate: '2023-08-14',
    idealWeightMinKg: 3.8,
    idealWeightMaxKg: 4.8,
    dailyFoodGoalGrams: 110,
    vetName: 'Dra. Camila Duarte (Clínica Patas & Coluna)',
    vetPhone: '(11) 98765-4321',
    emergencyClinic: 'Hospital Vet 24h Jardim Paulista',
    createdAt: now,
  };

  await db.transaction(
    'rw',
    [
      db.pets,
      db.weightLogs,
      db.dailyLogs,
      db.spineLogs,
      db.healthRecords,
      db.expenses,
      db.settings,
    ],
    async () => {
      await db.pets.add(demoPet);

      await db.weightLogs.bulkAdd([
        {
          id: crypto.randomUUID(),
          petId,
          weightKg: 5.05,
          recordedAt: daysAgoIso(75, 10, 0),
          notes: 'Pós-férias, vet sugeriu reduzir petiscos para proteger a coluna',
        },
        {
          id: crypto.randomUUID(),
          petId,
          weightKg: 4.85,
          recordedAt: daysAgoIso(52, 9, 30),
          notes: 'Passamos a pesar a ração na balança',
        },
        {
          id: crypto.randomUUID(),
          petId,
          weightKg: 4.7,
          recordedAt: daysAgoIso(32, 9, 45),
          notes: 'Passeios curtos 2x ao dia no plano',
        },
        {
          id: crypto.randomUUID(),
          petId,
          weightKg: 4.55,
          recordedAt: daysAgoIso(14, 9, 10),
          notes: 'Cintura mais visível!',
        },
        {
          id: crypto.randomUUID(),
          petId,
          weightKg: 4.45,
          recordedAt: daysAgoIso(1, 9, 20),
          notes: 'Dentro da faixa ideal para a coluna',
        },
      ]);

      await db.dailyLogs.bulkAdd([
        // Recent history for 7-day nutrition chart
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 110,
          label: 'Ração do dia',
          recordedAt: daysAgoIso(5, 19, 0),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 115,
          label: 'Ração do dia',
          recordedAt: daysAgoIso(4, 19, 10),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'treat',
          value: 8,
          label: 'Petisco natural de maçã',
          recordedAt: daysAgoIso(4, 15, 0),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 105,
          label: 'Ração do dia',
          recordedAt: daysAgoIso(3, 19, 0),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 110,
          label: 'Ração do dia',
          recordedAt: daysAgoIso(2, 19, 5),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 55,
          label: 'Café da manhã',
          recordedAt: daysAgoIso(1, 8, 15),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 55,
          label: 'Jantar',
          recordedAt: daysAgoIso(1, 18, 45),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'walk',
          value: 25,
          label: 'Passeio no parque',
          recordedAt: daysAgoIso(1, 17, 30),
        },
        // Today's routine
        {
          id: crypto.randomUUID(),
          petId,
          type: 'meal',
          value: 55,
          label: 'Café da manhã',
          recordedAt: daysAgoIso(0, 8, 10),
          notes: 'Ração super premium grão pequeno',
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'walk',
          value: 20,
          label: 'Passeio matinal',
          recordedAt: daysAgoIso(0, 8, 45),
          notes: 'Caminhada calma no plano, sem escadas',
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'water',
          label: 'Água fresca',
          recordedAt: daysAgoIso(0, 9, 15),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'pee',
          label: 'Xixi',
          recordedAt: daysAgoIso(0, 9, 20),
        },
        {
          id: crypto.randomUUID(),
          petId,
          type: 'mood',
          label: 'Animado',
          recordedAt: daysAgoIso(0, 10, 0),
        },
      ]);

      await db.spineLogs.bulkAdd([
        {
          id: crypto.randomUUID(),
          petId,
          status: 'normal',
          symptoms: [],
          recordedAt: daysAgoIso(0, 9, 30),
          notes: 'Usou a rampa do sofá sozinho e caminhou super solto.',
        },
        {
          id: crypto.randomUUID(),
          petId,
          status: 'normal',
          symptoms: [],
          recordedAt: daysAgoIso(4, 18, 0),
          notes: 'Sem sinais de rigidez após passeio.',
        },
      ]);

      await db.healthRecords.bulkAdd([
        {
          id: crypto.randomUUID(),
          petId,
          category: 'flea_tick',
          title: 'Antipulgas e Carrapatos (Simparic)',
          date: dateOffsetYmd(-26),
          nextDueDate: dateOffsetYmd(4),
          dosageOrBrand: 'Simparic 2,6–5 kg',
          notes: 'Administrar após refeição',
        },
        {
          id: crypto.randomUUID(),
          petId,
          category: 'vaccine',
          title: 'Vacina V10 (Polivalente)',
          date: dateOffsetYmd(-330),
          nextDueDate: dateOffsetYmd(35),
          dosageOrBrand: 'Reforço anual',
        },
        {
          id: crypto.randomUUID(),
          petId,
          category: 'dewormer',
          title: 'Vermífugo Drontal Plus',
          date: dateOffsetYmd(-40),
          nextDueDate: dateOffsetYmd(50),
          dosageOrBrand: '1/2 comprimido',
        },
      ]);

      await db.expenses.bulkAdd([
        {
          id: crypto.randomUUID(),
          petId,
          category: 'food',
          title: 'Ração Dachshund 2,5 kg',
          amount: 149.9,
          date: dateOffsetYmd(-10),
        },
        {
          id: crypto.randomUUID(),
          petId,
          category: 'grooming',
          title: 'Banho hidratante + corte de unhas',
          amount: 75.0,
          date: dateOffsetYmd(-5),
        },
      ]);

      const settings = await ensureAppSettings();
      await db.settings.put({
        ...settings,
        activePetId: petId,
        onboardingCompleted: true,
      });
    }
  );

  return demoPet;
}
