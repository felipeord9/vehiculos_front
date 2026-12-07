
import { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FaArrowLeft,
  FaTruck,
  FaUser,
  FaCalendarAlt,
  FaBuilding,
  FaClipboardList,
  FaCheckCircle,
  FaClock,
  FaTools
} from "react-icons/fa";
import AuthContext from "../../context/authContext";
import { findOneOrden } from "../../services/omService";
import { CiEdit } from "react-icons/ci";
import { updateFalla } from "../../services/fallasOmService";
import Chulo from '../../assets/chulo-verde.png'
import { FaStar } from "react-icons/fa";
import Swal from "sweetalert2";
import "./styles.css";

const getProgress = (fallas = []) => {
  const total = fallas.length;

  const solucionadas = fallas.filter(
    f => String(f.estado || "").trim().toUpperCase() === "SOLUCIONADO"
  ).length;

  const porcentaje = total > 0
    ? Math.round((solucionadas / total) * 100)
    : 0;

  let color = "#F0C419";
  let background = "linear-gradient(120deg, #F0C419, #D9A900)";

  if (porcentaje === 0) {
    color = "#9E9E9E";
    background = "linear-gradient(120deg, #9E9E9E, #616161)";
  } else if (porcentaje >= 75 && porcentaje < 100) {
    color = "#F28C28";
    background = "linear-gradient(120deg, #F28C28, #D96A00)";
  } else if (porcentaje === 100) {
    color = "#28A745";
    background = "linear-gradient(120deg, #28A745, #176B2C)";
  }

  return {
    total,
    solucionadas,
    porcentaje,
    color,
    background
  };
};

const getEstado = (estado) => {
  const value = String(estado || "").trim().toUpperCase();

  const estados = {
    SOLUCIONADO: {
      label: "Solucionado",
      className: "estado-solucionado",
      icon: <FaCheckCircle />
    },
    RESUELTO: {
      label: "Resuelto",
      className: "estado-resuelto",
      icon: <FaTools />
    },
    "PENDIENTE FACTURA": {
      label: "Pendiente de factura",
      className: "estado-pendiente",
      icon: <FaClock />
    }
  };

  return estados[value] || {
    label: estado || "Sin estado",
    className: "estado-default",
    icon: <FaClock />
  };
};

const formatDate = (date) => {
  if (!date) return "No registrada";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "No registrada"
    : parsed.toLocaleString("es-CO");
};

export default function DetalleOrdenOperacion() {
  const { user } = useContext(AuthContext);
  const { id } = useParams();
  const navigate = useNavigate();

  const [orden, setOrden] = useState(null);
  const [fallas, setFallas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Determinar qué tipo de calificación corresponde al usuario
  const esAdmin = user?.role === "admin";
  const esJefe = user?.role === "jefe";
  const esConductor = user?.role === "usuario";

    //logica para saber si es celular
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900); // Establecer a true si la ventana es menor o igual a 768px
    };

    // Llama a handleResize al cargar y al cambiar el tamaño de la ventana
    window.addEventListener('resize', handleResize);
    handleResize(); // Llama a handleResize inicialmente para establecer el estado correcto

    // Elimina el event listener cuando el componente se desmonta
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if(user && (user.role === 'admin' || user.role === 'jefe' || user.role === 'usuario')){
      const obtenerOrden = async () => {
        try {
          setLoading(true);
          setError("");
          findOneOrden(id)
            .then(({data})=>{
              setLoading(false);
              if(user.role === 'admin' && user.username !== 'JUAN.PARRA'){
                setOrden(data);
                setFallas(data.fallas)
              } else if(user.role === 'admin' && user.username === 'JUAN.PARRA'){
                const info = Array.from(data.fallas)
                const fallaAsociada = info.filter((falla)=>falla.responsable === 'JUAN PABLO')
                setOrden(data);
                setFallas(fallaAsociada);
              } else if(user.role === 'jefe'){
                const info = Array.from(data.fallas)
                const fallaAsociada = info.filter((falla)=>falla.responsable === 'AGENCIA')
                setOrden(data);
                setFallas(fallaAsociada);
              }
            })
            .catch(()=>{
              setError('ERROR');
              Swal.fire({
                icon: 'warning',
                title: '!ERROR¡',
                text: 'No se pudo cargar la información',
                showConfirmButton: false,
                timer: 10000
              }).then(()=>{
                navigate('/maintenance')
              })
            })
          } catch (err) {
            console.error("Error consultando orden:", err);
            setError("No fue posible cargar la orden de operación.");
          } finally {
            setLoading(false);
          }
        };

        obtenerOrden();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="orden-loading">
        <div className="spinner-border text-danger" />
        <p>Cargando orden de operación...</p>
      </div>
    );
  }

  if (error || !orden) {
    return (
      <div className="orden-error">
        <h4>{error || "Orden no encontrada"}</h4>
        <button onClick={() => navigate(-1)}>
          Volver
        </button>
      </div>
    );
  }

  const progress = getProgress(fallas);

  const solucionadas = fallas.filter(
    f => String(f.estado || "").trim().toUpperCase() === "SOLUCIONADO"
  ).length;

  const pendientes = fallas.filter(
    f => String(f.estado || "").trim().toUpperCase() === "PENDIENTE FACTURA"
  ).length;

  const abiertas = fallas.filter(
    f => String(f.estado || "").trim().toUpperCase() === "ABIERTO"
  ).length;

  const calificarSolucion = async (falla, campoCalificacion) => {
    const esJefe = campoCalificacion === "calificacionJefe";

    const campoFecha = esJefe
      ? "fechaCalificacionJefe"
      : "fechaCalificacionConductor";

    const campoComentario = esJefe
      ? "comentarioJefe"
      : "comentarioConductor";

    let seleccion = 0;

    const { value: resultado, isConfirmed } = await Swal.fire({
      title: "Calificar solución",

      html: `
        <p style="
          font-size: 14px;
          color: #777;
          margin-bottom: 25px;
        ">
          ¿Qué tan satisfecho estás con la solución de esta falla?
        </p>

        <div id="contenedor-estrellas" style="
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          margin: 20px 0 25px;
        ">
          ${[1, 2, 3, 4, 5].map(numero => `
            <button
              type="button"
              class="estrella-calificacion"
              data-valor="${numero}"
              style="
                background: none;
                border: none;
                padding: 0;
                font-size: 38px;
                color: #d5d5d5;
                cursor: pointer;
                transition: transform .2s, color .2s;
                line-height: 1;
              "
            >★</button>
          `).join("")}
        </div>

        <div style="
          text-align: left;
          margin-top: 20px;
        ">

          <textarea
            id="observaciones-calificacion"
            placeholder="Cuéntanos qué te pareció la solución..."
            maxlength="500"
            style="
              width: 100%;
              min-height: 100px;
              resize: vertical;
              padding: 10px 12px;
              border: 1px solid #ddd;
              border-radius: 8px;
              font-size: 14px;
              box-sizing: border-box;
              outline: none;
            "
          ></textarea>

          <div style="
            text-align: right;
            font-size: 12px;
            color: #999;
            margin-top: 4px;
          ">
            Máximo 500 caracteres
          </div>
        </div>

        <style>
          .estrella-calificacion:hover {
            transform: scale(1.15);
          }

          .estrella-calificacion.seleccionada {
            color: #f5b400 !important;
          }
        </style>
      `,

      showCancelButton: true,
      confirmButtonText: "Guardar calificación",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#E10B17",
      cancelButtonColor: "#6c757d",
      reverseButtons: true,

      width: 500,

      didOpen: (popup) => {
        const estrellas = popup.querySelectorAll(
          ".estrella-calificacion"
        );

        estrellas.forEach(estrella => {
          estrella.addEventListener("click", () => {
            seleccion = Number(estrella.dataset.valor);

            estrellas.forEach(item => {
              const valor = Number(item.dataset.valor);

              item.classList.toggle(
                "seleccionada",
                valor <= seleccion
              );
            });
          });
        });
      },

      preConfirm: () => {
        if (!seleccion) {
          Swal.showValidationMessage(
            "Selecciona una calificación."
          );
          return false;
        }

        const observaciones = document
          .getElementById("observaciones-calificacion")
          .value
          .trim();

        return {
          calificacion: seleccion,
          observaciones
        };
      }
    });

    if (!isConfirmed) return;

    try {
      const payload = {
        [campoCalificacion]: Number(resultado.calificacion),
        [campoFecha]: new Date().toISOString(),
        [campoComentario]: resultado.observaciones
      };

      await updateFalla(falla.id, payload)

      setOrden(prev => ({
        ...prev,
        fallas: prev.fallas.map(item =>
          item.id === falla.id
            ? { ...item, ...payload }
            : item
        )
      }));

      setFallas(prev =>
        prev.map(item =>
          item.id === falla.id
            ? { ...item, ...payload }
            : item
        )
      );

      Swal.fire({
        imageUrl: Chulo,
        imageWidth: 100,
        customClass: {
          image: "mb-0 mt-3 pb-0",
          title: "mt-1 pt-0",
        },
        title: "¡Calificación registrada!",
        text: `Calificaste esta solución con ${resultado.calificacion} de 5 estrellas.`,
        confirmButtonColor: "green"
      });

    } catch (error) {
      console.error("Error guardando calificación:", error);

      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No fue posible guardar la calificación.",
        confirmButtonColor: "#E10B17"
      });
    }
  };

  const guardarRespuesta = async (falla) => {
    const { value: respuesta, isConfirmed } = await Swal.fire({
      title: "Responder novedad",
      text: "Ingresa la respuesta correspondiente a esta falla.",
      input: "textarea",
      inputPlaceholder: "Escribe aquí tu respuesta...",
      inputAttributes: {
        "aria-label": "Escribe tu respuesta",
        rows: 5,
        maxlength: 1000
      },
      showCancelButton: true,
      confirmButtonText: "Enviar respuesta",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#E10B17",
      cancelButtonColor: "#6c757d",
      reverseButtons: true,
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "Debes ingresar una respuesta.";
        }
      }
    });

    if (isConfirmed) {
      const respuestaFinal = respuesta.trim();
        try {
          const payload = {
            respuestaResponsable: respuestaFinal,
            fechaRespuesta: new Date().toISOString(),
            resueltoPor: user.username,
            estado: 'SOLUCIONADO',
          };
          
          await updateFalla(falla.id, payload)
    
          setOrden(prev => ({
            ...prev,
            fallas: prev.fallas.map(item =>
              item.id === falla.id
                ? { ...item, ...payload }
                : item
            )
          }));

          setFallas(prev =>
            prev.map(item =>
              item.id === falla.id
                ? { ...item, ...payload }
                : item
            )
          );
    
          Swal.fire({
            imageUrl: Chulo,
            imageWidth: 100,
            customClass: {
              image: "mb-0 mt-3 pb-0",
              title: "mt-1 pt-0",
            },
            title: "¡Respuesta registrada!",
            text: `La respuesta estará visible apartir de este momento.`,
            confirmButtonColor: "green"
          });
    
        } catch (error) {
          console.error("Error guardando la respuesta:", error);
    
          Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible guardar la respuesta.",
            confirmButtonColor: "#E10B17"
          });
        }
      }
  };

  return (
    <div className="container mt-5 pt-2">
      
      {/* ENCABEZADO */}
      <div className="detalle-orden-top">
        <button
          className="btn-volver-orden"
          onClick={() => navigate(-1)}
        >
          <FaArrowLeft /> Volver
        </button>

        <span className="orden-identificador" style={{color: 'grey'}}>
          ORDEN DE OPERACIÓN #{orden.id}
        </span>
      </div>

      {/* PORTADA */}
      <div className="orden-hero">
        <div className="orden-hero-info">
          <span className="orden-eyebrow">
            GESTIÓN DE MANTENIMIENTO
          </span>

          <h1>{orden.plate}</h1>

          <p>
            {orden.typeVehicle} · {orden.nameDriver}
          </p>

          <p>
            {orden.agency.rowId} - {orden.agency.description}
          </p>

          <div className="orden-hero-tags mt-2 mb-0">
            <span>
              <FaClipboardList /> {fallas.length} novedades
            </span>
            <span>
              <FaCalendarAlt /> {formatDate(orden.createdAt)}
            </span>
          </div>
        </div>

        <div className="orden-hero-icon">
          <FaTruck />
        </div>
      </div>

      {/* AVANCE */}
      <div className="orden-progress-card">
        <div className="orden-section-heading">
          <div>
            <span className="orden-eyebrow">SEGUIMIENTO</span>
            <h3>Avance de la orden</h3>
          </div>

          <strong style={{color: progress.color}}>{progress.porcentaje}%</strong>
        </div>

        <div className="orden-progress-track">
          <div
            className="orden-progress-fill"
            style={{
              width: `${progress.porcentaje}%`,
              backgroundColor: progress.color
            }}
          />
        </div>

        <div className="orden-progress-footer">
          <span>
            {progress.solucionadas} de {progress.total} fallas solucionadas
          </span>
          <span>
            {progress.total - progress.solucionadas} pendientes de solución
          </span>
        </div>

        <div className="orden-stats">
          <div className="orden-stat">
            <strong>{progress.total}</strong>
            <span>Total fallas</span>
          </div>

          <div className="orden-stat">
            <strong>{solucionadas}</strong>
            <span>Solucionadas</span>
          </div>

          <div className="orden-stat">
            <strong>{abiertas}</strong>
            <span>Abiertas</span>
          </div>

          <div className="orden-stat">
            <strong>{pendientes}</strong>
            <span>Pendientes de factura</span>
          </div>
        </div>
      </div>

      {/* INFORMACIÓN GENERAL */}
      {/* <div className="orden-section">
        <div className="orden-section-heading">
          <div>
            <span className="orden-eyebrow">INFORMACIÓN</span>
            <h3>Datos generales</h3>
          </div>
        </div>

        <div className="orden-info-grid">
          <div className="orden-info-item">
            <FaTruck />
            <div>
              <span>Placa</span>
              <strong>{orden.plate}</strong>
            </div>
          </div>

          <div className="orden-info-item">
            <FaTools />
            <div>
              <span>Tipo de vehículo</span>
              <strong>{orden.typeVehicle}</strong>
            </div>
          </div>

          <div className="orden-info-item">
            <FaUser />
            <div>
              <span>Conductor</span>
              <strong>{orden.nameDriver || "No registrado"}</strong>
            </div>
          </div>

          <div className="orden-info-item">
            <FaBuilding />
            <div>
              <span>Centro de operación</span>
              <strong>
                {orden.agency
                  ? `${orden.agency.rowId} - ${orden.agency.description}`
                  : orden.co}
              </strong>
            </div>
          </div>

          <div className="orden-info-item">
            <FaUser />
            <div>
              <span>Creado por</span>
              <strong>{orden.createdBy}</strong>
            </div>
          </div>

          <div className="orden-info-item">
            <FaCalendarAlt />
            <div>
              <span>Fecha de creación</span>
              <strong>{formatDate(orden.createdAt)}</strong>
            </div>
          </div>
        </div>
      </div> */}

      {/* FALLAS */}
      <div className="orden-section">
        <div className="orden-section-heading">
          <div>
            <span className="orden-eyebrow">DETALLE DE NOVEDADES</span>
            <h3>Fallas registradas</h3>
          </div>

          <span className="orden-count" style={{backgroundColor: progress.color, color: 'black'}}>
            {fallas.length} registros
          </span>
        </div>

        <div className="orden-fallas-list">
          {fallas.map((falla, index) => {
            const estado = getEstado(falla.estado);

            return (
              <article className="orden-falla-card" key={falla.id}>
                <div className="orden-falla-header">
                  <div className="orden-falla-number">
                    <span className={`${estado.className}`}>{falla.id}</span>
                    <div>
                      <small>NOVEDAD</small>
                      <h4>Falla #{falla.id}</h4>
                    </div>
                  </div>

                  <div>
                    <span className={`orden-estado ${estado.className}`}>
                      {estado.icon}
                      {estado.label}
                    </span>
                  </div>
                </div>

                <div className="orden-falla-description">
                  <span>Descripción de la falla</span>
                  <p>{falla.description || "Sin descripción"}</p>
                </div>
                
                {estado.label === 'ABIERTO' ?
                  <div>
                    <div className="orden-falla-details">
                      <div>
                        <span>Respuesta de preoperacional</span>
                        <p>{falla.respuestaPo || "Sin respuesta registrada"}</p>
                      </div>
                      <div>
                        <span>Fecha de registro</span>
                        <p>{formatDate(falla.createdAt)}</p>
                      </div>
                    </div>
                    <div className="d-flex w-100 justify-content-center mt-3">
                      <button
                        title="Responder"
                        className={`btn btn-sm btn-outline btn-danger rounded-4 ${
                          isMobile ? "w-100" : "w-50"
                        }`}
                        onClick={(e)=> guardarRespuesta(falla)}
                      >
                        Responder <CiEdit style={{ fontSize: 16 }} />
                      </button>
                    </div>
                  </div>
                  :
                  <div>
                    <div className="orden-falla-details">
                      <div>
                        <span>Respuesta de preoperacional</span>
                        <p>{falla.respuestaPo || "Sin respuesta registrada"}</p>
                      </div>

                      <div>
                        <span>Responsable</span>
                        <p>{falla.responsable || "No asignado"}</p>
                      </div>

                      <div>
                        <span>Resuelto por</span>
                        <p>{falla.resueltoPor || "No registrado"}</p>
                      </div>

                      <div>
                        <span>Respuesta del responsable</span>
                        <p>
                          {falla.respuestaResponsable || "Sin respuesta registrada"}
                        </p>
                      </div>

                      <div>
                        <span>Fecha de respuesta</span>
                        <p>{formatDate(falla.fechaRespuesta)}</p>
                      </div>

                      <div>
                        <span>Fecha de registro</span>
                        <p>{formatDate(falla.createdAt)}</p>
                      </div>
                    </div>
                    {(estado.label === 'Solucionado' ) &&
                      <div className="d-flex flex-column gap-2 mt-3">

                        {/* CALIFICACIÓN CONDUCTOR */}
                        {((esAdmin && user.username !== 'JUAN.PARRA') || esConductor) && (
                          <div className="d-flex w-100 justify-content-center">
                            <button
                              type="button"
                              className={`btn btn-sm btn-outline-success rounded-4 ${
                                isMobile ? "w-100" : "w-50"
                              }`}
                              disabled={Boolean(falla.calificacionConductor)}
                              onClick={() =>
                                calificarSolucion(falla, "calificacionConductor")
                              }
                            >
                              {falla.calificacionConductor
                                ? `Conductor: ${falla.calificacionConductor}/5 ⭐`
                                : `${user.role === 'admin' ? 'Calificar como conductor' : '⭐ Calificar solución'}`}
                            </button>
                          </div>
                        )}

                        {/* CALIFICACIÓN JEFE */}
                        {((esAdmin && user.username !== 'JUAN.PARRA') || esJefe) && (
                          <div className="d-flex w-100 justify-content-center">
                            <button
                              type="button"
                              className={`btn btn-sm btn-outline-success rounded-4 ${
                                isMobile ? "w-100" : "w-50"
                              }`}
                              disabled={Boolean(falla.calificacionJefe)}
                              onClick={() =>
                                calificarSolucion(falla, "calificacionJefe")
                              }
                            >
                              {falla.calificacionJefe
                                ? `Jefe: ${falla.calificacionJefe}/5 ⭐`
                                : `${user.role === 'admin' ? 'Calificar como jefe' : '⭐ Calificar solución'}`}
                            </button>
                          </div>
                        )}

                      </div>
                    }
                  </div>
                }

                {/* CALIFICACIÓN DE LA SOLUCIÓN */}
                {/* {(estado.label === 'Solucionado') && (
                  <div className="orden-calificacion-solucion">

                    <div className="calificacion-info">
                      <strong>¿Qué tan satisfecho estás con la solución?</strong>
                      <p>
                        Califica la atención recibida seleccionando de 1 a 5 estrellas.
                      </p>
                    </div>

                    <div className="orden-falla-details">
                      {(esAdmin || esConductor) && (
                        <div className="calificacion-bloque">

                          <strong>Calificación del conductor</strong>

                          <EstrellasCalificacion
                            valor={
                              calificaciones[`${falla.id}_calificacionConductor`] ??
                              falla.calificacionConductor ??
                              0
                            }
                            onChange={(valor) =>
                              seleccionarCalificacion(
                                `${falla.id}_calificacionConductor`,
                                valor
                              )
                            }
                            disabled={
                              Boolean(falla.calificacionConductor) ||
                              Boolean(guardandoCalificacion[`${falla.id}_calificacionConductor`])
                            }
                          />

                          {falla.calificacionConductor > 0 ? (
                            <span className="calificacion-registrada">
                              <FaCheckCircle /> Registrada: {falla.calificacionConductor}/5
                            </span>
                          ) : (
                            <>
                              <span className="calificacion-texto">
                                {calificaciones[`${falla.id}_calificacionConductor`]
                                  ? `${calificaciones[`${falla.id}_calificacionConductor`]} de 5 estrellas`
                                  : "Sin calificar"}
                              </span>

                              <button
                                type="button"
                                className="btn-calificar"
                                disabled={
                                  !calificaciones[`${falla.id}_calificacionConductor`] ||
                                  Boolean(guardandoCalificacion[`${falla.id}_calificacionConductor`])
                                }
                                onClick={() =>
                                  confirmarCalificacion(falla, "calificacionConductor")
                                }
                              >
                                {guardandoCalificacion[`${falla.id}_calificacionConductor`]
                                  ? "Guardando..."
                                  : "Guardar calificación"}
                              </button>
                            </>
                          )}

                        </div>
                      )}

                      {(esAdmin || esJefe) && (
                        <div className="calificacion-bloque w-100">

                          <strong>Calificación del jefe</strong>

                          <EstrellasCalificacion
                            valor={
                              calificaciones[`${falla.id}_calificacionJefe`] ??
                              falla.calificacionJefe ??
                              0
                            }
                            onChange={(valor) =>
                              seleccionarCalificacion(
                                `${falla.id}_calificacionJefe`,
                                valor
                              )
                            }
                            disabled={
                              Boolean(falla.calificacionJefe) ||
                              Boolean(guardandoCalificacion[`${falla.id}_calificacionJefe`])
                            }
                          />

                          {falla.calificacionJefe > 0 ? (
                            <span className="calificacion-registrada">
                              <FaCheckCircle /> Registrada: {falla.calificacionJefe}/5
                            </span>
                          ) : (
                            <>
                              <span className="calificacion-texto">
                                {calificaciones[`${falla.id}_calificacionJefe`]
                                  ? `${calificaciones[`${falla.id}_calificacionJefe`]} de 5 estrellas`
                                  : "Sin calificar"}
                              </span>

                              <button
                                type="button"
                                className="btn-calificar"
                                disabled={
                                  !calificaciones[`${falla.id}_calificacionJefe`] ||
                                  Boolean(guardandoCalificacion[`${falla.id}_calificacionJefe`])
                                }
                                onClick={() =>
                                  confirmarCalificacion(falla, "calificacionJefe")
                                }
                              >
                                {guardandoCalificacion[`${falla.id}_calificacionJefe`]
                                  ? "Guardando..."
                                  : "Guardar calificación"}
                              </button>
                            </>
                          )}

                        </div>
                      )}
                    </div>

                  </div>
                )} */}

                {(falla.calificacionConductor || falla.calificacionJefe) && (
                  <div className="orden-calificaciones">
                    {falla.calificacionConductor && (
                      <div className={`d-flex ${isMobile ? 'w-100' : 'w-50'}`}>
                        <strong>Comentario {user.role === 'admin' && 'conductor'}</strong>
                        <span>R/: {falla.comentarioConductor}</span>
                      </div>
                    )}

                    {falla.calificacionJefe && (
                      <div className={`d-flex ${isMobile ? 'w-100' : 'w-50'}`}>
                        <strong>Comentario {user.role === 'admin' && 'jefe'}</strong>
                        <span>R/: {falla.comentarioJefe}</span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

    </div>
  );
}
