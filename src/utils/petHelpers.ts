import type { PetProfile } from '../types/dachsh';

export function formatPetAge(birthDate?: string): string {
  if (!birthDate) return 'Idade não informada';
  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return 'Idade não informada';

  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();

  if (now.getDate() < birth.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) return 'Recém-chegado';
  if (years === 0 && months === 0) return 'Menos de 1 mês';
  if (years === 0) return `${months} ${months === 1 ? 'mês' : 'meses'}`;
  if (months === 0) return `${years} ${years === 1 ? 'ano' : 'anos'}`;
  return `${years}a ${months}m`;
}

export function getWeightStatus(
  currentKg: number | undefined,
  pet: PetProfile
): {
  label: string;
  tone: 'sage' | 'caramel' | 'terracotta' | 'neutral';
  helper: string;
} {
  const minText = pet.idealWeightMinKg.toFixed(1).replace('.', ',');
  const maxText = pet.idealWeightMaxKg.toFixed(1).replace('.', ',');

  if (currentKg === undefined) {
    return {
      label: 'Sem pesagem',
      tone: 'neutral',
      helper: `Meta ideal: ${minText}–${maxText} kg`,
    };
  }

  if (currentKg < pet.idealWeightMinKg) {
    const diff = (pet.idealWeightMinKg - currentKg).toFixed(2).replace('.', ',');
    return {
      label: 'Abaixo da faixa',
      tone: 'caramel',
      helper: `${diff} kg abaixo do mínimo (${minText} kg)`,
    };
  }

  if (currentKg > pet.idealWeightMaxKg) {
    const diff = (currentKg - pet.idealWeightMaxKg).toFixed(2).replace('.', ',');
    return {
      label: 'Acima da faixa',
      tone: 'terracotta',
      helper: `+${diff} kg acima — atenção extra à coluna`,
    };
  }

  return {
    label: 'Peso ideal',
    tone: 'sage',
    helper: `Dentro da faixa (${minText}–${maxText} kg)`,
  };
}

export async function compressImageFileToDataUrl(
  file: File,
  maxSizePx = 640,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const scale = Math.min(1, maxSizePx / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function formatKg(val: number): string {
  return `${val.toFixed(2).replace('.', ',')} kg`;
}
