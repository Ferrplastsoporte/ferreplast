import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAutenticacion } from "../../hooks/useAutenticacion";
import { obtenerRutaTrasLogin } from "../../utils/auth/autorizacion";
import EstadoCargaRuta from "./EstadoCargaRuta";

function RutaSoloVisitantes() {
  const ubicacion = useLocation();
  const { initializing, isAuthenticated, isActive, role } =
    useAutenticacion();

  if (initializing) {
    return <EstadoCargaRuta />;
  }

  if (isAuthenticated && isActive) {
    return <Navigate to={obtenerRutaTrasLogin(role, ubicacion.state?.desde)} replace />;
  }

  return <Outlet />;
}

export default RutaSoloVisitantes;
