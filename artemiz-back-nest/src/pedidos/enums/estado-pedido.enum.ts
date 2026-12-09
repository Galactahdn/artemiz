export enum EstadoPedido {
  PENDIENTE = 'Pendiente',
  DISENO = 'Diseno',
  SUBLIMADO = 'Sublimado',
  COSTURA = 'Costura',
  LISTO_PARA_ENTREGA = 'Listo_para_entrega',
  ENTREGADO = 'Entregado',
}

export const FLUJO_ESTADOS_PEDIDO: EstadoPedido[] = [
  EstadoPedido.PENDIENTE,
  EstadoPedido.DISENO,
  EstadoPedido.SUBLIMADO,
  EstadoPedido.COSTURA,
  EstadoPedido.LISTO_PARA_ENTREGA,
  EstadoPedido.ENTREGADO,
];

export function obtenerSiguienteEstado(estado: EstadoPedido): EstadoPedido | null {
  const indice = FLUJO_ESTADOS_PEDIDO.indexOf(estado);
  if (indice === -1 || indice === FLUJO_ESTADOS_PEDIDO.length - 1) {
    return null;
  }
  return FLUJO_ESTADOS_PEDIDO[indice + 1];
}
