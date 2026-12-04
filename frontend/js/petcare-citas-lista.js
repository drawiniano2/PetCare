/**
 * PetCare - Controlador listado REST Citas
 * Version V1.2.84
 * PETCARE_CITAS_LISTA_V1284
 */

(function (global) {
    "use strict";

    const vistas = new Set([
        "activas",
        "completadas",
        "canceladas",
        "archivadas"
    ]);

    function cliente() {

        const api = global.PetCareCitas;

        if (!api || api.version !== "1.2.78") {
            throw new Error(
                "Cliente REST Citas no disponible."
            );
        }

        return api;
    }

    function texto(valor) {

        if (
            valor === null ||
            valor === undefined ||
            valor === ""
        ) {
            return "\u2014";
        }

        return String(valor);
    }

    function fechaLegible(valor) {

        if (
            typeof valor !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(valor)
        ) {
            return texto(valor);
        }

        const partes = valor.split("-");

        return partes[2] + "/" +
            partes[1] + "/" + partes[0];
    }

    function horaLegible(valor) {

        if (
            typeof valor === "string" &&
            /^\d{2}:\d{2}/.test(valor)
        ) {
            return valor.slice(0, 5);
        }

        return texto(valor);
    }

    function profesional(cita) {

        if (cita.servicio_categoria === "ESTETICA") {
            return texto(
                cita.personal_servicio_nombre_completo
            );
        }

        return texto(
            cita.veterinario_nombre_completo
        );
    }

    function normalizar(cita) {

        if (
            !cita ||
            !Number.isSafeInteger(cita.id) ||
            cita.id < 1
        ) {
            throw new Error("Registro de cita invalido.");
        }

        return {
            id: cita.id,
            mascota: texto(cita.mascota_nombre),
            tutor: texto(cita.tutor_nombre_completo),
            servicio: texto(cita.servicio_nombre),
            categoria: texto(cita.servicio_categoria),
            profesional: profesional(cita),
            especialidad: texto(
                cita.servicio_categoria === "ESTETICA"
                    ? cita.personal_servicio_especialidad
                    : cita.veterinario_especialidad
            ),
            fecha: fechaLegible(cita.fecha),
            hora: horaLegible(cita.hora_inicio),
            duracion: texto(cita.duracion_minutos),
            motivo: texto(cita.motivo),
            estado: cita.estado,
            estadoDisplay: texto(cita.estado_display),
            archivada: cita.archivada === true
        };
    }

    function crearCelda(documento, valor, clase) {

        const celda = documento.createElement("td");

        celda.textContent = texto(valor);

        if (clase) {
            celda.className = clase;
        }

        return celda;
    }


    function crearCeldaDoble(
        documento,
        principal,
        secundario,
        clase
    ) {

        const celda = documento.createElement("td");
        const grupo = celda;
        const titulo = documento.createElement("strong");
        const detalle = documento.createElement("small");

        grupo.className = clase;

        titulo.textContent = texto(principal);
        detalle.textContent = texto(secundario);

        grupo.appendChild(titulo);
        grupo.appendChild(detalle);

        return celda;
    }

    function crearFila(documento, cita, crearAcciones) {

        const fila = documento.createElement("tr");

        fila.dataset.citaId = String(cita.id);

        fila.appendChild(
            crearCeldaDoble(
                documento,
                cita.mascota,
                cita.tutor,
                "pc-datos-principales"
            )
        );

        fila.appendChild(
            crearCeldaDoble(
                documento,
                cita.profesional,
                cita.especialidad,
                "pc-veterinario"
            )
        );

        fila.appendChild(
            crearCeldaDoble(
                documento,
                cita.fecha,
                cita.hora,
                "pc-fecha-hora"
            )
        );

        const celdaEstado = documento.createElement("td");
        const estado = documento.createElement("span");

        const estadosPermitidos = new Set([
            "PROGRAMADA",
            "CONFIRMADA",
            "COMPLETADA",
            "CANCELADA"
        ]);

        estado.className = "pc-estado";

        if (estadosPermitidos.has(cita.estado)) {

            estado.classList.add(
                "pc-" + cita.estado.toLowerCase()
            );
        }

        estado.textContent = texto(cita.estadoDisplay);

        celdaEstado.appendChild(estado);
        fila.appendChild(celdaEstado);

        const acciones = documento.createElement("td");

        if (typeof crearAcciones === "function") {

            crearAcciones(acciones, cita);
        }

        fila.appendChild(acciones);

        return fila;
    }

    function crearControlador(configuracion = {}) {

        const estado = {
            vista: configuracion.vista || "activas",
            busqueda: "",
            pagina: 1,
            total: 0,
            tieneSiguiente: false,
            tieneAnterior: false,
            cargando: false
        };

        if (!vistas.has(estado.vista)) {
            throw new Error("Vista inicial invalida.");
        }

        let secuencia = 0;

        function obtenerEstado() {
            return Object.freeze({...estado});
        }

        function notificar(nombre, ...argumentos) {

            const funcion = configuracion[nombre];

            if (typeof funcion === "function") {
                funcion(...argumentos);
            }
        }

        async function cargar() {

            const solicitud = ++secuencia;

            estado.cargando = true;

            try {

                notificar(
                    "alCambiarEstado",
                    obtenerEstado()
                );

                const respuesta = await cliente().listar({
                    vista: estado.vista,
                    busqueda: estado.busqueda,
                    pagina: estado.pagina
                });

                if (solicitud !== secuencia) {
                    return null;
                }

                const registros = respuesta.registros.map(
                    normalizar
                );

                estado.total = respuesta.total;

                estado.tieneSiguiente =
                    respuesta.tieneSiguiente;

                estado.tieneAnterior =
                    respuesta.tieneAnterior;

                notificar(
                    "alRecibir",
                    registros,
                    obtenerEstado()
                );

                return registros;

            } catch (error) {

                if (solicitud === secuencia) {

                    estado.tieneSiguiente = false;
                    estado.tieneAnterior = false;

                    notificar(
                        "alError",
                        error,
                        obtenerEstado()
                    );
                }

                return null;

            } finally {

                if (solicitud === secuencia) {

                    estado.cargando = false;

                    notificar(
                        "alCambiarEstado",
                        obtenerEstado()
                    );
                }
            }
        }

        function cambiarVista(vista) {

            if (!vistas.has(vista)) {
                throw new Error("Vista invalida.");
            }

            estado.vista = vista;
            estado.pagina = 1;
            estado.tieneSiguiente = false;
            estado.tieneAnterior = false;

            return cargar();
        }

        function buscar(valor) {

            estado.busqueda = String(
                valor ?? ""
            ).trim();

            estado.pagina = 1;
            estado.tieneSiguiente = false;
            estado.tieneAnterior = false;

            return cargar();
        }

        function limpiar() {
            return buscar("");
        }

        function siguiente() {

            if (
                estado.cargando ||
                !estado.tieneSiguiente
            ) {
                return Promise.resolve(null);
            }

            estado.pagina++;

            return cargar();
        }

        function anterior() {

            if (
                estado.cargando ||
                !estado.tieneAnterior ||
                estado.pagina <= 1
            ) {
                return Promise.resolve(null);
            }

            estado.pagina--;

            return cargar();
        }

        return Object.freeze({
            cargar,
            cambiarVista,
            buscar,
            limpiar,
            siguiente,
            anterior,
            obtenerEstado
        });
    }


    // PETCARE_CITAS_EVENTOS_V1284

    function accionesPermitidas(cita, permiso) {

        if (!permiso) {
            return [];
        }

        if (cita.archivada) {

            return (
                cita.estado === "COMPLETADA" ||
                cita.estado === "CANCELADA"
            ) ? ["restaurar"] : [];
        }

        switch (cita.estado) {

            case "PROGRAMADA":
                return ["editar", "confirmar", "cancelar"];

            case "CONFIRMADA":
                return ["editar", "completar", "cancelar"];

            case "COMPLETADA":
            case "CANCELADA":
                return ["archivar"];

            default:
                return [];
        }
    }

    function construirRuta(base, id) {

        if (!Number.isSafeInteger(id) || id < 1) {
            throw new Error("Identificador invalido.");
        }

        if (
            typeof base !== "string" ||
            !base.startsWith("/") ||
            base.startsWith("//")
        ) {
            throw new Error("Ruta no autorizada.");
        }

        const partes = base.split("/");

        const indices = partes.reduce(
            (resultado, parte, indice) => {

                if (parte === "0") {
                    resultado.push(indice);
                }

                return resultado;
            },
            []
        );

        if (indices.length !== 1) {
            throw new Error("Ruta de cita inesperada.");
        }

        partes[indices[0]] = String(id);

        return partes.join("/");
    }

    function conectar(contenedor) {

        if (!contenedor || contenedor.dataset.restConectado) {
            return;
        }

        const documento = contenedor.ownerDocument;

        const buscar = selector =>
            contenedor.querySelector(selector);

        const elementos = {
            cuerpo: buscar("[data-rest-registros]"),
            formulario: buscar("[data-rest-buscador]"),
            entrada: buscar("[data-rest-busqueda]"),
            limpiar: buscar("[data-rest-limpiar]"),
            total: buscar("[data-rest-total]"),
            mensaje: buscar("[data-rest-mensaje]"),
            paginacion: buscar("[data-rest-paginacion]"),
            pagina: buscar("[data-rest-pagina]"),
            anterior: buscar("[data-rest-anterior]"),
            siguiente: buscar("[data-rest-siguiente]"),
            csrf: buscar(
                "[data-rest-csrf] input[name=csrfmiddlewaretoken]"
            )
        };

        const pestanas = Array.from(
            contenedor.querySelectorAll("[data-rest-vista]")
        );

        if (
            Object.values(elementos).some(valor => !valor) ||
            pestanas.length !== 4
        ) {
            throw new Error("Plantilla REST incompleta.");
        }

        const permiso =
            contenedor.dataset.puedeEditar === "true";

        const tokenCSRF = elementos.csrf.value;

        if (!tokenCSRF) {
            throw new Error("Proteccion CSRF no disponible.");
        }

        const definiciones = {

            editar: {
                texto: "\u270e Editar",
                clase: "pc-azul"
            },

            confirmar: {
                texto: "\u2713 Confirmar",
                clase: "pc-confirmar"
            },

            completar: {
                texto: "\u2713 Completar",
                clase: "pc-completar",
                confirmar: "Confirma que desea completar esta cita?"
            },

            cancelar: {
                texto: "\u00d7 Cancelar",
                clase: "pc-cancelar",
                confirmar: "Confirma que desea cancelar esta cita?"
            },

            archivar: {
                texto: "Archivar",
                clase: "pc-archivar",
                confirmar: "Desea archivar esta cita?"
            },

            restaurar: {
                texto: "Restaurar",
                clase: "pc-restaurar",
                confirmar: "Desea restaurar esta cita?"
            }
        };

        function campoOculto(nombre, valor) {

            const campo = documento.createElement("input");

            campo.type = "hidden";
            campo.name = nombre;
            campo.value = valor;

            return campo;
        }

        // PETCARE_CITAS_ACCIONES_REST_V1296

        const operacionesPendientes = new Set();

        async function ejecutarAccion(cita, accion, grupo) {

            if (operacionesPendientes.has(cita.id)) {
                return;
            }

            if (
                !permiso ||
                accion === "editar" ||
                !accionesPermitidas(cita, permiso).includes(accion)
            ) {
                mensaje("Operacion no autorizada.");
                return;
            }

            operacionesPendientes.add(cita.id);

            const botones = Array.from(
                grupo.querySelectorAll("button")
            );

            botones.forEach(boton => {
                boton.disabled = true;
            });

            mensaje("Procesando cita...");

            let resultadoConfirmado = false;

            try {

                const cliente = global.PetCareCitas;

                if (
                    !cliente ||
                    typeof cliente[accion] !== "function"
                ) {
                    throw new Error("Cliente REST no disponible.");
                }

                const resultado = await cliente[accion](cita.id);

                const estadosEsperados = {
                    confirmar: "CONFIRMADA",
                    completar: "COMPLETADA",
                    cancelar: "CANCELADA"
                };

                const estadoEsperado =
                    estadosEsperados[accion] || cita.estado;

                const archivoEsperado = accion === "archivar";

                if (
                    !resultado ||
                    Number(resultado.id) !== cita.id ||
                    resultado.estado !== estadoEsperado ||
                    resultado.archivada !== archivoEsperado
                ) {
                    throw new Error("Respuesta REST inesperada.");
                }

                resultadoConfirmado = true;

                await controlador.cargar();

                if (controlador.obtenerEstado().total === 0) {
                    // No se modifica la vista seleccionada.
                }

            } catch (error) {

                if (resultadoConfirmado) {

                    mensaje(
                        "Operacion realizada. Recargue el listado."
                    );

                } else {

                    mensaje(
                        "No fue posible confirmar la operacion. " +
                        "Recargue el listado antes de reintentar. " +
                        "Si la sesion expiro, vuelva a iniciar sesion."
                    );
                }

            } finally {

                operacionesPendientes.delete(cita.id);

                // Los botones antiguos permanecen bloqueados.
                // Una nueva consulta recupera el estado real.
            }
        }

        function crearAcciones(celda, cita) {

            const grupo = documento.createElement("div");

            grupo.className = "pc-acciones-fila";

            for (const accion of accionesPermitidas(
                cita,
                permiso
            )) {

                const definicion = definiciones[accion];

                if (accion === "editar") {

                    const enlace = documento.createElement("a");

                    enlace.className =
                        "pc-boton " + definicion.clase;

                    enlace.textContent = definicion.texto;

                    enlace.href = construirRuta(
                        contenedor.dataset.rutaEditar,
                        cita.id
                    );

                    grupo.appendChild(enlace);

                    continue;
                }

                const formulario =
                    documento.createElement("form");

                formulario.method = "post";

                const ruta =
                    accion === "archivar"
                        ? contenedor.dataset.rutaArchivar
                        : accion === "restaurar"
                            ? contenedor.dataset.rutaRestaurar
                            : contenedor.dataset.rutaEstado;

                formulario.action = construirRuta(
                    ruta,
                    cita.id
                );

                formulario.appendChild(
                    campoOculto(
                        "csrfmiddlewaretoken",
                        tokenCSRF
                    )
                );

                if (
                    accion === "archivar" ||
                    accion === "restaurar"
                ) {

                    formulario.className =
                        "pc-form-" + accion;

                } else {

                    formulario.appendChild(
                        campoOculto("accion", accion)
                    );
                }

                const boton = documento.createElement("button");

                boton.type = "submit";

                boton.className =
                    "pc-boton " + definicion.clase;

                boton.textContent = definicion.texto;

                formulario.appendChild(boton);

                formulario.addEventListener(
                    "submit",
                    evento => {

                        evento.preventDefault();

                        if (operacionesPendientes.has(cita.id)) {
                            return;
                        }

                        if (
                            definicion.confirmar &&
                            !global.confirm(definicion.confirmar)
                        ) {
                            return;
                        }

                        ejecutarAccion(cita, accion, grupo);
                    }
                );

                grupo.appendChild(formulario);
            }

            if (!grupo.children.length) {

                grupo.className = "pc-sin-acciones";
                grupo.textContent = "\u2014";
            }

            celda.appendChild(grupo);
        }

        function mensaje(valor) {

            elementos.mensaje.textContent = valor;
            elementos.mensaje.hidden = !valor;
        }

        function actualizarControles(estado) {

            elementos.anterior.disabled =
                estado.cargando || !estado.tieneAnterior;

            elementos.siguiente.disabled =
                estado.cargando || !estado.tieneSiguiente;

            elementos.pagina.textContent =
                String(estado.pagina);

            contenedor.setAttribute(
                "aria-busy",
                String(estado.cargando)
            );

            for (const pestana of pestanas) {

                const activa =
                    pestana.dataset.restVista === estado.vista;

                pestana.classList.toggle(
                    "seleccionada",
                    activa
                );

                if (activa) {
                    pestana.setAttribute("aria-current", "page");
                } else {
                    pestana.removeAttribute("aria-current");
                }
            }

            if (estado.cargando) {
                mensaje("Cargando citas...");
            }
        }

        const controlador = crearControlador({

            vista: contenedor.dataset.vista || "activas",

            alCambiarEstado: actualizarControles,

            alRecibir(registros, estado) {

                const fragmento =
                    documento.createDocumentFragment();

                for (const cita of registros) {

                    fragmento.appendChild(
                        crearFila(
                            documento,
                            cita,
                            crearAcciones
                        )
                    );
                }

                if (!registros.length) {

                    const fila = documento.createElement("tr");

                    const celda = crearCelda(
                        documento,
                        "No se encontraron citas."
                    );

                    celda.colSpan = 5;

                    fila.appendChild(celda);

                    fragmento.appendChild(fila);
                }

                elementos.cuerpo.replaceChildren(fragmento);

                elementos.total.textContent =
                    String(estado.total);

                elementos.paginacion.hidden =
                    !estado.tieneAnterior &&
                    !estado.tieneSiguiente;

                mensaje("");
            },

            alError() {

                elementos.cuerpo.replaceChildren();

                elementos.total.textContent = "\u2014";

                elementos.paginacion.hidden = true;

                mensaje(
                    "No fue posible cargar las citas. " +
                    "Recargue la pagina para volver a intentar."
                );
            }
        });

        for (const pestana of pestanas) {

            pestana.addEventListener("click", evento => {

                if (
                    evento.ctrlKey ||
                    evento.metaKey ||
                    evento.shiftKey ||
                    evento.altKey
                ) {
                    return;
                }

                evento.preventDefault();

                controlador.cambiarVista(
                    pestana.dataset.restVista
                );
            });
        }

        elementos.formulario.addEventListener(
            "submit",
            evento => {

                evento.preventDefault();

                controlador.buscar(elementos.entrada.value);
            }
        );

        elementos.limpiar.addEventListener(
            "click",
            evento => {

                evento.preventDefault();

                elementos.entrada.value = "";

                controlador.limpiar();
            }
        );

        elementos.anterior.addEventListener(
            "click",
            () => controlador.anterior()
        );

        elementos.siguiente.addEventListener(
            "click",
            () => controlador.siguiente()
        );

        contenedor.dataset.restConectado = "true";

        controlador.buscar(elementos.entrada.value);

        return controlador;
    }

    global.PetCareCitasLista = Object.freeze({
        version: "1.2.96",
        crearControlador,
        normalizar,
        crearCelda,
        crearFila,
        accionesPermitidas,
        construirRuta,
        conectar
    });

})(window);
