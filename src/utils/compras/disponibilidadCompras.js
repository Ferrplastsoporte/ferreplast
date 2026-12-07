// Un estado compartido para navegación, botones y acceso a la vista del carrito.
export function crearControlCompras(consultarMetodos, entorno = globalThis) {
  let estado = { estado: "cargando", metodos: [] };
  let solicitud = null;
  let intervalo = null;
  const suscriptores = new Set();

  function publicar(siguiente) {
    estado = siguiente;
    for (const avisar of [...suscriptores]) avisar();
  }

  function actualizar() {
    if (solicitud) return solicitud;
    if (estado.estado === "error") publicar({ estado: "cargando", metodos: [] });
    solicitud = Promise.resolve().then(consultarMetodos).then((datos) => {
      if (!Array.isArray(datos)) throw new Error("Respuesta de métodos inválida");
      const metodos = datos.filter((metodo) => metodo?.activo === true);
      publicar({ estado: metodos.length ? "disponible" : "pausado", metodos });
      return estado;
    }).catch(() => {
      publicar({ estado: "error", metodos: [] });
      return estado;
    }).finally(() => { solicitud = null; });
    return solicitud;
  }

  function actualizarSiVisible() {
    if (entorno.document?.visibilityState !== "hidden") void actualizar();
  }

  function iniciar() {
    void actualizar();
    intervalo = entorno.setInterval(actualizarSiVisible, 30_000);
    entorno.window?.addEventListener("focus", actualizarSiVisible);
    entorno.window?.addEventListener("pageshow", actualizarSiVisible);
    entorno.document?.addEventListener("visibilitychange", actualizarSiVisible);
  }

  function detener() {
    entorno.clearInterval(intervalo);
    intervalo = null;
    entorno.window?.removeEventListener("focus", actualizarSiVisible);
    entorno.window?.removeEventListener("pageshow", actualizarSiVisible);
    entorno.document?.removeEventListener("visibilitychange", actualizarSiVisible);
  }

  return {
    leer: () => estado,
    actualizar,
    suscribir(avisar) {
      suscriptores.add(avisar);
      if (suscriptores.size === 1) iniciar();
      return () => {
        suscriptores.delete(avisar);
        if (!suscriptores.size) detener();
      };
    },
  };
}
