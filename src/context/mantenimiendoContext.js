import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import AuthContext from "./authContext";

import {
  findOrdenesByAgencyPend,
  findOrdenesJuanPabloPend,
  findOrdenesPendientes,
} from "../services/omService";

const MantenimientoContext = createContext();

// Hora de Colombia
const getColombiaTime = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Bogota",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const hour = Number(parts.find(p => p.type === "hour").value);
  const minute = Number(parts.find(p => p.type === "minute").value);

  return { hour, minute };
};

const isAfterSixAM = () => {
  const { hour } = getColombiaTime();
  return hour >= 6;
};

export const MantenimientoProvider = ({ children }) => {
  const { user } = useContext(AuthContext);

  const [mantenPend, setMantePend] = useState([]);
  const [loadingPendientes, setLoadingPendientes] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) {
      setMantePend([]);
      setReady(false);
      return;
    }

    let mounted = true;

    const loadPendientes = async () => {

      try {
        if (mounted) setLoadingPendientes(true);

        let pends = [];

        if (user.role === "admin" && user.username !== 'JUAN.PARRA') {
          const { data } = await findOrdenesPendientes();
          pends = data || [];
        } else if (user.role === "admin" && user.username === 'JUAN.PARRA') {
          const { data } = await findOrdenesJuanPabloPend();
          pends = data || [];
        } else if (user.role === "jefe") {
          const { data } = await findOrdenesByAgencyPend(user.co);
          pends = data || [];
        }

        if (mounted) {
          setMantePend(pends);
          setReady(true);
        }

      } catch (error) {
        console.error("Error cargando pendientes:", error);
      } finally {
        if (mounted) setLoadingPendientes(false);
      }
    };

    // Primera consulta
    loadPendientes();

    // Revisar cada minuto si ya son las 9 AM.
    // Una vez habilitado, actualizar cada 5 minutos.
    const interval = setInterval(() => {
      loadPendientes();
    }, isAfterSixAM() ? 5 * 60 * 1000 : 60 * 1000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };

  }, [user?.id, user?.role, user?.co]);

  return (
    <MantenimientoContext.Provider
      value={{
        mantenPend,
        setMantePend,
        loadingPendientes,
        ready
      }}
    >
      {children}
    </MantenimientoContext.Provider>
  );
};

export const useMantePend = () => {
  return useContext(MantenimientoContext);
};
