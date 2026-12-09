import { type ReactNode } from 'react';

interface ModalProps {
  titulo: string;
  visible: boolean;
  onCerrar: () => void;
  children: ReactNode;
}

export function Modal({ titulo, visible, onCerrar, children }: ModalProps) {
  if (!visible) {
    return null;
  }

  return (
    <div className="artemiz-modal-overlay" onClick={onCerrar}>
      <div className="artemiz-modal-contenido" onClick={(evento) => evento.stopPropagation()}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="artemiz-titulo-seccion m-0">{titulo}</h5>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={onCerrar}
          />
        </div>
        {children}
      </div>
    </div>
  );
}