import { interpretarDetalle, separarNegritas } from "../../utils/productos/formatoDetalle";
import "./DetalleFormateado.css";

function contenido(texto) {
  return separarNegritas(texto).map((parte, indice) => parte.negrita
    ? <strong key={indice}>{parte.texto}</strong> : parte.texto);
}

export default function DetalleFormateado({ texto }) {
  return (
    <div className="detalle-formateado">
      {interpretarDetalle(texto).map((bloque, indice) => {
        if (bloque.tipo === "p") {
          return <p key={indice}>{contenido(bloque.lineas.join("\n"))}</p>;
        }
        const Lista = bloque.tipo;
        return (
          <Lista key={indice} start={bloque.tipo === "ol" ? bloque.inicio : undefined}>
            {bloque.lineas.map((linea, item) => <li key={item}>{contenido(linea)}</li>)}
          </Lista>
        );
      })}
    </div>
  );
}
