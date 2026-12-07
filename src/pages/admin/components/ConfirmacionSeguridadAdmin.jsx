import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../../../lib/supabase";
import "../Css/ConfirmacionSeguridadAdmin.css";

async function gestionarCodigo(cuerpo) {
  const { data, error } = await supabase.functions.invoke("verificacion-admin", { body: cuerpo });
  if (error) {
    let mensaje = "No fue posible completar la verificación. Inténtalo nuevamente.";
    try { mensaje = (await error.context?.json?.())?.error || mensaje; } catch { /* Conservar mensaje genérico. */ }
    throw new Error(mensaje);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export default function ConfirmacionSeguridadAdmin({ operacion, datos, alCancelar, alConfirmar }) {
  const [datosConfirmados] = useState(() => structuredClone(datos));
  const [verificacion, setVerificacion] = useState(null);
  const [resumen, setResumen] = useState("");
  const [consultado, setConsultado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(true);
  const [accionPendiente, setAccionPendiente] = useState("consultar");
  const [reenviarDesde, setReenviarDesde] = useState(0);
  const [ahora, setAhora] = useState(() => Date.now());
  const bloqueo = useRef(true);
  const modal = useRef(null);
  const campo = useRef(null);
  const consultaInicial = useRef(null);
  const titulo = useId();
  const descripcion = useId();
  const campoCodigo = useId();
  const vigenciaCodigo = useId();
  const resumenVisible = resumen.replace(/^Solicitaste\s+/, "").replace(/^./, (letra) => letra.toLocaleUpperCase("es-CL"));
  const reenvioEn = Math.max(0, Math.ceil((reenviarDesde - ahora) / 1000));
  const segundosRestantes = verificacion ? Math.max(0, Math.ceil((Date.parse(verificacion.vence_en) - ahora) / 1000)) : 0;
  const vencido = Boolean(verificacion && segundosRestantes === 0);

  const recibirConsulta = useCallback((respuesta) => {
    if (typeof respuesta?.vigente !== "boolean") throw new Error("No se pudo comprobar la solicitud pendiente.");
    if (respuesta.vigente && (!respuesta.id || !respuesta.vence_en)) throw new Error("La solicitud pendiente no es válida.");
    setConsultado(true);
    setResumen(respuesta.resumen || "");
    setVerificacion(respuesta.vigente ? respuesta : null);
    setReenviarDesde(respuesta.vigente ? Date.parse(respuesta.reenviar_desde) || 0 : 0);
    setAhora(Date.now());
  }, []);

  useEffect(() => {
    const anterior = document.activeElement;
    const pagina = document.querySelector(".usuarios-page, .crear-usuario-page, .configuracion-page");
    const eraInerte = pagina?.inert;
    const desplazamiento = document.body.style.overflow;
    if (pagina) pagina.inert = true;
    document.body.style.overflow = "hidden";
    modal.current?.focus();
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => {
      clearInterval(reloj);
      if (pagina) pagina.inert = eraInerte;
      document.body.style.overflow = desplazamiento;
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  useEffect(() => {
    let vigente = true;
    // Abrir consulta metadatos; nunca solicita ni envía un correo.
    consultaInicial.current ??= gestionarCodigo({ accion: "consultar", operacion, datos: datosConfirmados });
    consultaInicial.current.then((respuesta) => {
      if (vigente) recibirConsulta(respuesta);
    }).catch((fallo) => { if (vigente) setError(fallo.message); })
      .finally(() => { if (vigente) { bloqueo.current = false; setOcupado(false); } });
    return () => { vigente = false; };
  }, [operacion, datosConfirmados, recibirConsulta]);

  useEffect(() => { if (verificacion && !ocupado) campo.current?.focus(); }, [verificacion, ocupado]);

  function cerrar() {
    if (!bloqueo.current) alCancelar();
  }

  async function consultarOtraVez() {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setOcupado(true);
    setAccionPendiente("consultar");
    setError("");
    try {
      recibirConsulta(await gestionarCodigo({ accion: "consultar", operacion, datos: datosConfirmados }));
    } catch (fallo) { setError(fallo.message); }
    finally { bloqueo.current = false; setOcupado(false); }
  }

  async function solicitar(renovar = false) {
    if (bloqueo.current || !consultado || reenvioEn > 0) return;
    bloqueo.current = true;
    setOcupado(true);
    setAccionPendiente("solicitar");
    setError("");
    setCodigo("");
    setVerificacion(null);
    setReenviarDesde(Date.now() + 60_000);
    try {
      const respuesta = await gestionarCodigo({ accion: "solicitar", operacion, datos: datosConfirmados, renovar });
      if (!respuesta?.id || !respuesta?.vence_en) throw new Error("No se pudo confirmar el envío del código.");
      setVerificacion(respuesta);
      setResumen(respuesta.resumen || "");
      setReenviarDesde(Date.parse(respuesta.reenviar_desde) || Date.now() + 60_000);
      setAhora(Date.now());
    } catch (fallo) { setError(fallo.message); }
    finally { bloqueo.current = false; setOcupado(false); }
  }

  async function confirmar(evento) {
    evento.preventDefault();
    if (bloqueo.current || !verificacion || !/^\d{6}$/.test(codigo) || vencido) return;
    bloqueo.current = true;
    setOcupado(true);
    setAccionPendiente("confirmar");
    setError("");
    let codigoConfirmado = false;
    try {
      const respuesta = await gestionarCodigo({ accion: "confirmar", id: verificacion.id, codigo });
      if (respuesta?.confirmado !== true) throw new Error("No se pudo confirmar el código.");
      codigoConfirmado = true;
      if (!(await alConfirmar(verificacion.id))) throw new Error("La operación no se completó. Solicita otro código para reintentar.");
    } catch (fallo) {
      setError(fallo.message);
      if (codigoConfirmado) {
        void gestionarCodigo({ accion: "cancelar", id: verificacion.id }).catch(() => {});
        setVerificacion(null);
        setCodigo("");
      }
    } finally { bloqueo.current = false; setOcupado(false); }
  }

  function manejarTeclado(evento) {
    if (evento.key === "Escape") { evento.preventDefault(); cerrar(); }
    if (evento.key !== "Tab") return;
    const controles = [...modal.current.querySelectorAll("button:not(:disabled), input:not(:disabled)")];
    if (!controles.length) { evento.preventDefault(); return; }
    const primero = controles[0], ultimo = controles.at(-1);
    if (evento.shiftKey && (document.activeElement === primero || document.activeElement === modal.current)) {
      evento.preventDefault(); ultimo.focus();
    } else if (!evento.shiftKey && (document.activeElement === ultimo || document.activeElement === modal.current)) {
      evento.preventDefault(); primero.focus();
    }
  }

  return createPortal(
    <div className="confirmacion-seguridad-admin">
      <section className="confirmacion-seguridad-admin__contenido" role="dialog" aria-modal="true"
        aria-labelledby={titulo} aria-describedby={descripcion} tabIndex={-1} ref={modal} onKeyDown={manejarTeclado}>
        <h2 id={titulo}>Confirma el cambio</h2>
        {resumenVisible && <p className="confirmacion-seguridad-admin__resumen">{resumenVisible}</p>}
        <p id={descripcion} className="confirmacion-seguridad-admin__estado" role="status">
          {ocupado && accionPendiente === "consultar" ? "Comprobando código…"
            : ocupado && accionPendiente === "solicitar" ? "Enviando código…"
              : verificacion ? `Código enviado a ${verificacion.correo}.`
                : consultado ? "Se enviará un código a tu correo." : "No pudimos comprobar el código vigente."}
        </p>
        {error && <p className="confirmacion-seguridad-admin__error" role="alert">{error}</p>}
        {verificacion ? (
          <form onSubmit={confirmar}>
            <label htmlFor={campoCodigo}>Código de seguridad</label>
            <input id={campoCodigo} ref={campo} type="text" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} value={codigo} disabled={ocupado || vencido}
              onChange={(evento) => setCodigo(evento.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6 dígitos" aria-describedby={vigenciaCodigo} />
            <p id={vigenciaCodigo} className="confirmacion-seguridad-admin__vigencia" aria-live="off">{vencido ? "Código vencido. Solicita otro."
              : `Vence en ${Math.floor(segundosRestantes / 60)}:${String(segundosRestantes % 60).padStart(2, "0")}`}</p>
            <div className="confirmacion-seguridad-admin__acciones">
              <button type="button" onClick={cerrar} disabled={ocupado} title="Cerrar sin cancelar la solicitud">Cerrar</button>
              <button className="confirmacion-seguridad-admin__confirmar" type="submit"
                disabled={ocupado || codigo.length !== 6 || vencido}>
                {ocupado && accionPendiente === "confirmar" ? "Confirmando…" : "Confirmar"}
              </button>
            </div>
            <div className="confirmacion-seguridad-admin__secundarias">
            <button className="confirmacion-seguridad-admin__reenviar" type="button" onClick={() => solicitar(true)} disabled={ocupado || reenvioEn > 0}>
              {reenvioEn > 0 ? `Reenviar en ${reenvioEn} s` : "Reenviar código"}
            </button>
            </div>
          </form>
        ) : (
          <div className="confirmacion-seguridad-admin__acciones">
            <button type="button" onClick={cerrar} disabled={ocupado} title="Cerrar sin cancelar la solicitud">Cerrar</button>
            {consultado ? (
              <button className="confirmacion-seguridad-admin__confirmar" type="button" onClick={() => solicitar(false)} disabled={ocupado || reenvioEn > 0}>
                {reenvioEn > 0 && !ocupado ? `Enviar código en ${reenvioEn} s` : "Enviar código"}
              </button>
            ) : <button type="button" onClick={consultarOtraVez} disabled={ocupado}>Volver a comprobar</button>}
          </div>
        )}
      </section>
    </div>, document.body,
  );
}
