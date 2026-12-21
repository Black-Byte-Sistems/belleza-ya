import { useRef, useState, type FormEvent } from 'react';
import { BRAND_NAME } from '../config/brand.js';

const WHATSAPP = (import.meta.env.VITE_WHATSAPP_NUMERO ?? '').replace(/\D/g, '');

type Campo = 'nombre' | 'negocio' | 'cel';
type Errores = Partial<Record<Campo | 'acepto', string>>;

const CAMPOS: readonly { id: Campo; etiqueta: string; ejemplo: string; tipo: string; auto: string }[] = [
  { id: 'nombre', etiqueta: 'Tu nombre', ejemplo: 'Andrés o Valentina', tipo: 'text', auto: 'given-name' },
  { id: 'negocio', etiqueta: 'Tu barbería o estudio', ejemplo: 'Barbería La Esquina / Atelier Luna', tipo: 'text', auto: 'organization' },
  { id: 'cel', etiqueta: 'Tu WhatsApp', ejemplo: '300 123 4567', tipo: 'tel', auto: 'tel-national' },
];

function validar(datos: Record<Campo, string>, acepto: boolean): Errores {
  const e: Errores = {};
  if (!acepto) e.acepto = 'Para seguir, acepta el uso de tus datos.';
  if (datos.nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.';
  if (datos.negocio.trim().length < 2) e.negocio = 'Escribe el nombre de tu negocio.';
  if (datos.cel.replace(/\D/g, '').length !== 10) e.cel = 'Escribe un celular de 10 dígitos.';
  return e;
}

export function Formulario() {
  const [datos, setDatos] = useState<Record<Campo, string>>({ nombre: '', negocio: '', cel: '' });
  const [errores, setErrores] = useState<Errores>({});
  const [acepto, setAcepto] = useState(false);
  const [trampa, setTrampa] = useState('');
  const [exito, setExito] = useState<{ titulo: string; texto: string; url: string } | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  const enviar = (ev: FormEvent<HTMLFormElement>): void => {
    ev.preventDefault();
    const e = validar(datos, acepto);
    setErrores(e);
    const primero = CAMPOS.find((c) => e[c.id]);
    if (primero || e.acepto) {
      document.getElementById(primero ? `f-${primero.id}` : 'f-acepto')?.focus();
      return;
    }
    const nombre = datos.nombre.trim();
    let url = '';
    let titulo = 'Todavía no abrimos el registro.';
    let texto = 'Tus datos no se enviaron ni se guardaron. Mientras abrimos, puedes recorrer los demos.';
    if (WHATSAPP && !trampa) {
      const msj = `Hola, soy ${nombre} de ${datos.negocio.trim()}. Quiero activar ${BRAND_NAME}. Mi WhatsApp es ${datos.cel.replace(/\D/g, '')}.`;
      url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msj)}`;
      window.open(url, '_blank', 'noopener');
      titulo = `Listo, ${nombre}.`;
      texto = 'Se abrió WhatsApp con tu mensaje listo. Solo dale enviar.';
    }
    setExito({ titulo, texto, url });
    requestAnimationFrame(() => caja.current?.focus());
  };

  return (
    <>
      <form className="forma" noValidate onSubmit={enviar} hidden={exito !== null}>
        {CAMPOS.map((c) => (
          <div className={`campo${errores[c.id] ? ' mal' : ''}`} key={c.id}>
            <label htmlFor={`f-${c.id}`}>{c.etiqueta}</label>
            <input
              id={`f-${c.id}`}
              name={c.id}
              type={c.tipo}
              autoComplete={c.auto}
              inputMode={c.id === 'cel' ? 'numeric' : undefined}
              placeholder={c.ejemplo}
              aria-describedby={`e-${c.id}`}
              aria-invalid={errores[c.id] ? true : undefined}
              value={datos[c.id]}
              onChange={(e) => {
                setDatos((d) => ({ ...d, [c.id]: e.target.value }));
                if (errores[c.id]) setErrores((er) => ({ ...er, [c.id]: '' }));
              }}
            />
            <p className="err" id={`e-${c.id}`} role="alert">
              {errores[c.id] ?? ''}
            </p>
          </div>
        ))}
        <div className={`acepto${errores.acepto ? ' mal' : ''}`}>
          <input
            id="f-acepto"
            type="checkbox"
            checked={acepto}
            aria-describedby="e-acepto"
            aria-invalid={errores.acepto ? true : undefined}
            onChange={(e) => {
              setAcepto(e.target.checked);
              if (errores.acepto) setErrores((er) => ({ ...er, acepto: '' }));
            }}
          />
          <label htmlFor="f-acepto">
            Acepto que {BRAND_NAME} use estos datos solo para escribirme sobre el lanzamiento (Ley 1581 de 2012).
          </label>
          <p className="err" id="e-acepto" role="alert">
            {errores.acepto ?? ''}
          </p>
        </div>
        <button className="hs-btn hs-btn--brass" type="submit">
          Quiero probar {BRAND_NAME}
        </button>
        <div className="trampa" aria-hidden="true">
          <label htmlFor="f-hp">No llenes este campo</label>
          <input
            id="f-hp"
            name="_hp_website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={trampa}
            onChange={(e) => setTrampa(e.target.value)}
          />
        </div>
      </form>

      <div className="exito" ref={caja} tabIndex={-1} hidden={exito === null}>
        <strong>{exito?.titulo}</strong>
        <p>{exito?.texto}</p>
        {exito?.url ? (
          <a className="hs-btn hs-btn--brass" href={exito.url} target="_blank" rel="noreferrer">
            Abrir WhatsApp →
          </a>
        ) : null}
      </div>
    </>
  );
}
