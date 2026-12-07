import { useSyncExternalStore } from "react";
import { disponibilidadCompras } from "../services/disponibilidadComprasService";

export function useDisponibilidadCompras() {
  const estado = useSyncExternalStore(disponibilidadCompras.suscribir, disponibilidadCompras.leer);
  return {
    ...estado,
    comprasDisponibles: estado.estado === "disponible",
    actualizar: disponibilidadCompras.actualizar,
  };
}
