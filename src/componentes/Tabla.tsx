import { type ReactNode } from 'react';

export interface ColumnaTabla<T> {
  encabezado: string;
  render: (fila: T) => ReactNode;
}

interface TablaProps<T> {
  columnas: ColumnaTabla<T>[];
  datos: T[];
  obtenerLlave: (fila: T) => string | number;
  mensajeVacio?: string;
}

export function Tabla<T>({ columnas, datos, obtenerLlave, mensajeVacio }: TablaProps<T>) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="artemiz-tabla">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna.encabezado}>{columna.encabezado}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {datos.length === 0 && (
            <tr>
              <td colSpan={columnas.length} className="text-center text-muted py-3">
                {mensajeVacio ?? 'No hay registros para mostrar'}
              </td>
            </tr>
          )}
          {datos.map((fila) => (
            <tr key={obtenerLlave(fila)}>
              {columnas.map((columna) => (
                <td key={columna.encabezado}>{columna.render(fila)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
