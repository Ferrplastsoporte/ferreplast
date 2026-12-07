import { Link, Outlet } from "react-router-dom";
import { useDisponibilidadCompras } from "../../hooks/useDisponibilidadCompras";
import "./RutaCarritoDisponible.css";

function RutaCarritoDisponible() {
  const { estado, comprasDisponibles, actualizar } = useDisponibilidadCompras();

  // No montar el carrito evita sincronizar o alterar productos mientras esté pausado.
  if (comprasDisponibles) return <Outlet />;

  const cargando = estado === "cargando";
  const error = estado === "error";
  return (
    <main className="carrito-disponibilidad" aria-busy={cargando}>
      <section className="carrito-disponibilidad__panel" aria-labelledby="carrito-disponibilidad-titulo">
        <h1 id="carrito-disponibilidad-titulo">
          {cargando ? "Comprobando disponibilidad…" : error ? "No pudimos comprobar la disponibilidad" : "Compras online no disponibles"}
        </h1>
        <p role={error ? "alert" : "status"}>
          {cargando ? "Espera un momento mientras consultamos las opciones de compra."
            : error ? "Inténtalo nuevamente. También puedes seguir consultando el catálogo o solicitar una cotización."
              : "Por ahora puedes consultar nuestros productos y solicitar una cotización. Tu carrito guardado se conservará para cuando las compras vuelvan a estar disponibles."}
        </p>
        {!cargando && (
          <div className="carrito-disponibilidad__acciones">
            {error && <button type="button" onClick={actualizar}>Reintentar</button>}
            <Link to="/catalogo">Ver catálogo</Link>
            <Link to="/cotizacion">Solicitar cotización</Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default RutaCarritoDisponible;
