import { BusinessVertical } from '@belleza-ya/shared';

export type PromptStyleVariant = 'primary' | 'editorial';

export interface StaffPromptInput {
  readonly vertical: BusinessVertical;
  readonly businessName: string;
  readonly fullName: string;
  readonly specialty?: string | null | undefined;
  readonly styleVariant: PromptStyleVariant;
}

export interface SelfieGuideStep {
  readonly step: string;
  readonly title: string;
  readonly detail: string;
}

export const SELFIE_GUIDE_STEPS: readonly SelfieGuideStep[] = [
  {
    step: '01',
    title: 'Luz de frente, sin sombras duras',
    detail: 'Párate frente a una ventana o aro de luz suave. Evita focos fuertes justo detrás o gorras que tapen la frente.',
  },
  {
    step: '02',
    title: 'Encuadre al pecho y postura natural',
    detail: 'Cámara a la altura de los ojos, sin lentes oscuros ni filtros. Una expresión serena o sonrisa ligera luce más profesional.',
  },
  {
    step: '03',
    title: 'Sube selfie + prompt y guarda aquí',
    detail: 'Adjunta tu selfie en Gemini, Nano Banana o ChatGPT, pega el prompt copiado, descarga tu retrato 3:4 y súbelo en un toque.',
  },
];

export function buildStaffPortraitPrompt(input: StaffPromptInput): string {
  const firstName = input.fullName.trim() || 'el especialista';
  const roleLabel = input.vertical === BusinessVertical.BARBER ? 'barbero profesional' : 'especialista de belleza y estética';
  const craftNote = input.specialty?.trim() ? `Especialidad visible en actitud y cuidado: ${input.specialty.trim()}.` : '';

  const sceneSpec =
    input.vertical === BusinessVertical.BARBER
      ? input.styleVariant === 'primary'
        ? 'Fondo desenfocado de barbería nocturna contemporánea en negro carbón y madera oscura, bombillos cálidos ámbar y sutil destello neón lejano. Vestuario: camiseta negra limpia y delantal oscuro de lona o cuero.'
        : 'Fondo oscuro minimalista en gris pizarra con luz lateral editorial cálida y sombra limpia. Vestuario: sobrecamisa negra mate impeccablemente planchada.'
      : input.styleVariant === 'primary'
        ? 'Fondo desenfocado de atelier luminoso en tonos crema marfil, mármol travertino y espejo con marco dorado sutil bajo luz natural suave de ventana. Vestuario: blusa de seda crema o uniforme minimalista en lino beige, manos y piel cuidadas.'
        : 'Fondo minimalista champagne suave con luz de día envolvente estilo revista editorial de belleza, sin saturación artificial. Vestuario limpio en tono borgoña oscuro o neutro elegante.';

  return [
    `Usa la selfie que te adjunto como referencia estricta de identidad para ${firstName} (${roleLabel} en ${input.businessName}).`,
    'Conserva exactamente los mismos rasgos faciales, tono de piel, expresión, cabello y barba/cejas reales de la persona sin rejuvenecer ni cambiar su rostro.',
    craftNote,
    `Retrato editorial vertical proporción 3:4 (de pecho hacia arriba), enfoque nítido en los ojos con lente 85mm f/1.8 y bokeh suave.`,
    sceneSpec,
    'Fotografía realista con textura natural de piel, encuadre centrado y limpio. Cero texto, cero logotipos y cero marcas de agua.',
  ]
    .filter(Boolean)
    .join(' ');
}

export async function compressPortraitFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona una imagen JPG, PNG o WebP válida.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const targetW = 540;
    const targetH = 720;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No fue posible procesar la imagen en este navegador.');

    const srcRatio = img.width / img.height;
    const dstRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (srcRatio > dstRatio) {
      sw = Math.round(img.height * dstRatio);
      sx = Math.round((img.width - sw) / 2);
    } else {
      sh = Math.round(img.width / dstRatio);
      sy = Math.round(Math.max(0, (img.height - sh) * 0.22));
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    const primary = canvas.toDataURL('image/jpeg', 0.84);
    if (primary.length <= 165_000) return primary;
    const compact = canvas.toDataURL('image/jpeg', 0.68);
    if (compact.length <= 175_000) return compact;
    throw new Error('La imagen comprimida supera el límite permitido. Prueba una foto más ligera.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer el archivo de imagen seleccionado.'));
    img.src = src;
  });
}
