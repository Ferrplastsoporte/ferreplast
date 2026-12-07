import { obtenerMetodosPagoActivos } from "./metodoPagoService";
import { crearControlCompras } from "../utils/compras/disponibilidadCompras";

export const disponibilidadCompras = crearControlCompras(obtenerMetodosPagoActivos);
export const actualizarDisponibilidadCompras = disponibilidadCompras.actualizar;
