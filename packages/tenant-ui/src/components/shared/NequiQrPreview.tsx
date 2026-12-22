import { useState } from 'react';

interface NequiQrPreviewProps {
  readonly phone: string | null;
  readonly businessName: string;
  readonly specialistLabel: string;
}

export function NequiQrPreview({ phone, businessName, specialistLabel }: NequiQrPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone.replace(/\s+/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neon-azul/50 bg-neon-azul/10 p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-etiqueta text-xs tracking-wider text-neon-azul uppercase">
          Nequi · {businessName}
        </p>
        <p className="text-base font-semibold text-crema">
          {phone ?? 'Pide el número en el local'}
        </p>
        <p className="text-xs text-suave">
          Transfiere al Nequi del local; {specialistLabel.toLowerCase()} confirma el pago al atenderte.
        </p>
      </div>
      {phone && (
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-neon-azul/60 bg-panel px-3.5 font-etiqueta text-xs text-crema uppercase transition-colors hover:bg-neon-azul/20"
        >
          {copied ? 'Copiado' : 'Copiar Nequi'}
        </button>
      )}
    </div>
  );
}
