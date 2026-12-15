import { WifiOff } from 'lucide-react';
import { usePwaStatus } from '../hooks/usePwaStatus';

export function OfflineBanner() {
  const { isOnline } = usePwaStatus();

  if (isOnline) return null;

  return (
    <div
      className="no-print mb-4 px-4 py-2.5 rounded-2xl border flex items-center gap-2.5 text-xs font-medium animate-enter"
      style={{
        backgroundColor: 'var(--accent-caramel-soft)',
        borderColor: 'var(--accent-caramel)',
        color: 'var(--text-primary)',
      }}
      role="status"
      aria-live="polite"
    >
      <WifiOff
        className="w-4 h-4 shrink-0"
        style={{ color: 'var(--accent-terracotta-strong)' }}
      />
      <span>
        Modo offline ativo — todos os registros do seu salsicha continuam
        funcionando e salvos no aparelho.
      </span>
    </div>
  );
}
