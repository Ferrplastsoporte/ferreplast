import { useRef, useState } from "react";
import DetalleFormateado from "../../../components/productos/DetalleFormateado";
import { aplicarFormatoDetalle, MAX_CARACTERES_DETALLE } from "../../../utils/productos/formatoDetalle";

export default function EditorDetalleProducto({ valor, onChange, disabled }) {
  const campo = useRef(null);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [aviso, setAviso] = useState("");

  function aplicar(formato) {
    const input = campo.current;
    const cambio = aplicarFormatoDetalle(valor, input.selectionStart, input.selectionEnd, formato);
    if (cambio.valor.length > MAX_CARACTERES_DETALLE) {
      setAviso("No queda espacio para agregar ese formato. El máximo es de 2.000 caracteres.");
      return;
    }
    setAviso("");
    onChange(cambio.valor);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(cambio.inicio, cambio.fin);
    });
  }

  return (
    <div className="editor-detalle-producto">
      <div className="editor-detalle-producto__barra" role="group" aria-label="Formato del detalle">
        {[
          ["negrita", "Negrita"], ["vinetas", "Viñetas"], ["numerada", "Lista numerada"],
        ].map(([formato, titulo]) => (
          <button key={formato} type="button" disabled={disabled}
            onMouseDown={(evento) => evento.preventDefault()} onClick={() => aplicar(formato)}>
            {titulo}
          </button>
        ))}
        <button type="button" aria-expanded={vistaPrevia} aria-controls="detalleProductoVistaPrevia"
          onClick={() => setVistaPrevia((actual) => !actual)}>
          {vistaPrevia ? "Ocultar vista previa" : "Vista previa"}
        </button>
      </div>
      <textarea ref={campo} id="detalleProducto" value={valor}
        onChange={(evento) => { setAviso(""); onChange(evento.target.value); }}
        onKeyDown={(evento) => {
          if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "b" && !disabled) {
            evento.preventDefault(); aplicar("negrita");
          }
        }}
        maxLength={MAX_CARACTERES_DETALLE} rows={12} disabled={disabled}
        aria-describedby="detalleProductoAyuda detalleProductoContador"
        placeholder="Características, recomendaciones de uso o información técnica adicional."
      />
      <div className="editor-detalle-producto__ayuda">
        <small id="detalleProductoAyuda">Selecciona texto para aplicar formato. Las marcas también cuentan en el límite.</small>
        <small id="detalleProductoContador">{valor.length.toLocaleString("es-CL")} / 2.000 caracteres</small>
      </div>
      {aviso && <small role="status">{aviso}</small>}
      {vistaPrevia && (
        <section id="detalleProductoVistaPrevia" className="editor-detalle-producto__previa" aria-label="Vista previa del detalle">
          <h3>Vista previa</h3>
          {valor.trim() ? <DetalleFormateado texto={valor} /> : <p>El detalle aparecerá aquí.</p>}
        </section>
      )}
    </div>
  );
}
