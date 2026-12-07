import { supabase } from "../lib/supabase";

/**
 * Obtiene todos los métodos de pago.
 */
export async function obtenerMetodosPago() {
  const { data, error } = await supabase
    .from("metodo_pago")
    .select("*")
    .order("orden", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

/**
 * Obtiene solamente los métodos de pago activos.
 */
export async function obtenerMetodosPagoActivos() {
  const { data, error } = await supabase
    .from("metodo_pago")
    .select("*")
    .eq("activo", true)
    .order("orden", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

/**
 * Actualiza el estado de un método de pago.
 */
/**
 * Actualiza el estado de un método de pago.
 */
export async function actualizarEstadoMetodoPago(
  idMetodoPago,
  activo,
  verificacion
) {
  if (typeof verificacion !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(verificacion)) {
    throw new Error("Debes confirmar el cambio con un código de seguridad válido.");
  }
  const { data, error } = await supabase.rpc(
    "cambiar_estado_metodo_pago",
    {
      p_id_metodo_pago: idMetodoPago,
      p_activo: activo,
      p_verificacion: verificacion,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}