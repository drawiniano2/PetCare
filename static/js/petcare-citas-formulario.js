/**
 * PetCare - Controlador formulario REST Citas
 * Version V1.2.89
 * PETCARE_CITAS_FORMULARIO_V1289
 */

(function (global) {

    "use strict";

    const campos = Object.freeze([
        "mascota",
        "servicio",
        "veterinario",
        "personal_servicio",
        "fecha",
        "hora_inicio",
        "duracion_minutos",
        "motivo",
        "observaciones"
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

    function identificador(valor, obligatorio = false) {

        if (valor === "" || valor === null) {

            if (obligatorio) {
                throw new Error("Seleccione el recurso requerido.");
            }

            return null;
        }

        const texto = String(valor);

        if (
            !/^[1-9]\d*$/.test(texto) ||
            !Number.isSafeInteger(Number(texto))
        ) {
            throw new Error("Identificador invalido.");
        }

        return Number(texto);
    }

    function leerCampos(formulario) {

        const datos = {};

        for (const campo of campos) {

            const elemento = formulario.elements.namedItem(campo);

            if (!elemento) {
                throw new Error("Campo ausente: " + campo);
            }

            datos[campo] = elemento.value;
        }

        return datos;
    }

    function prepararDatos(datos, categorias) {

        if (!datos || typeof datos !== "object") {
            throw new Error("Datos de formulario invalidos.");
        }

        const mascota = identificador(datos.mascota, true);
        const servicio = identificador(datos.servicio, true);

        const configuracion = categorias[String(servicio)];

        if (
            !configuracion ||
            !["MEDICO", "ESTETICA"].includes(
                configuracion.categoria
            )
        ) {
            throw new Error("Servicio no disponible.");
        }

        const medico = configuracion.categoria === "MEDICO";

        const veterinario = medico
            ? identificador(datos.veterinario, true)
            : null;

        const personal = medico
            ? null
            : identificador(datos.personal_servicio, true);

        const fecha = String(datos.fecha || "");

        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            throw new Error("Seleccione una fecha valida.");
        }

        const fechaValidada = new Date(fecha + "T00:00:00Z");

        if (
            !Number.isFinite(fechaValidada.getTime()) ||
            fechaValidada.toISOString().slice(0, 10) !== fecha ||
            fecha.startsWith("0000")
        ) {
            throw new Error("Fecha invalida.");
        }

        const hora = String(datos.hora_inicio || "");

        if (!/^([01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(hora)) {
            throw new Error("Seleccione una hora disponible.");
        }

        const duracion = Number(datos.duracion_minutos);

        if (
            !Number.isSafeInteger(duracion) ||
            duracion < 1 ||
            duracion > 480
        ) {
            throw new Error("Duracion invalida.");
        }

        const motivo = String(datos.motivo || "").trim();

        if (!motivo) {
            throw new Error("Ingrese el motivo de la atencion.");
        }

        return {
            mascota: mascota,
            servicio: servicio,
            veterinario: veterinario,
            personal_servicio: personal,
            fecha: fecha,
            hora_inicio: hora.slice(0, 5) + ":00",
            duracion_minutos: duracion,
            motivo: motivo,
            observaciones: String(
                datos.observaciones || ""
            ).trim()
        };
    }

    function crearControlador(configuracion = {}) {

        const modo = configuracion.modo || "crear";

        if (!["crear", "editar"].includes(modo)) {
            throw new Error("Modo de formulario invalido.");
        }

        const id = modo === "editar"
            ? identificador(configuracion.id, true)
            : null;

        let guardando = false;

        function estaGuardando() {
            return guardando;
        }

        async function consultar() {

            if (modo !== "editar") {
                throw new Error("Consulta disponible solo en edicion.");
            }

            const cita = await cliente().obtener(id);

            if (!cita || Number(cita.id) !== id) {
                throw new Error("Respuesta de cita invalida.");
            }

            if (
                cita.archivada ||
                cita.estado === "COMPLETADA" ||
                cita.estado === "CANCELADA"
            ) {
                throw new Error("La cita no es editable.");
            }

            return cita;
        }

        async function guardar(datos) {

            if (guardando) {
                throw new Error("Existe un guardado en curso.");
            }

            guardando = true;

            try {

                const payload = prepararDatos(
                    datos,
                    configuracion.categorias || {}
                );

                const resultado = modo === "editar"
                    ? await cliente().actualizar(id, payload)
                    : await cliente().crear(payload);

                if (
                    !resultado ||
                    !Number.isSafeInteger(Number(resultado.id)) ||
                    Number(resultado.id) < 1
                ) {
                    throw new Error("Respuesta de guardado invalida.");
                }

                if (
                    modo === "editar" &&
                    Number(resultado.id) !== id
                ) {
                    throw new Error("Identificador de respuesta incorrecto.");
                }

                return resultado;

            } finally {

                guardando = false;
            }
        }

        return Object.freeze({
            modo: modo,
            id: id,
            consultar: consultar,
            guardar: guardar,
            estaGuardando: estaGuardando
        });
    }


    // PETCARE_CITAS_EVENTOS_FORM_V1289

    function conectar(formulario) {

        if (!formulario || formulario.dataset.restConectado) {
            return;
        }

        const documento = formulario.ownerDocument;

        const boton = formulario.querySelector(
            "[data-rest-guardar]"
        );

        const mensaje = formulario.querySelector(
            "[data-rest-formulario-mensaje]"
        );

        const jsonCategorias = documento.getElementById(
            "pc-categorias-servicio"
        );

        if (!boton || !mensaje || !jsonCategorias) {
            throw new Error("Formulario REST incompleto.");
        }

        const categorias = JSON.parse(
            jsonCategorias.textContent
        );

        const rutaLista = new URL(
            formulario.dataset.rutaLista,
            global.location.origin
        );

        if (rutaLista.origin !== global.location.origin) {
            throw new Error("Ruta de retorno no autorizada.");
        }

        const controlador = crearControlador({
            modo: formulario.dataset.modo,
            id: formulario.dataset.citaId,
            categorias: categorias
        });

        const textoOriginal = boton.textContent;

        let preparado = false;
        let finalizado = false;

        function mostrarMensaje(texto) {

            mensaje.textContent = texto;
            mensaje.hidden = !texto;
        }

        function bloquear(estado) {

            boton.disabled = estado;

            boton.textContent = estado
                ? "Procesando..."
                : textoOriginal;

            formulario.setAttribute(
                "aria-busy",
                String(estado)
            );
        }

        function mostrarError(error) {

            const estado = Number(
                error.status || error.statusCode || 0
            );

            if (estado === 401) {

                mostrarMensaje(
                    "Sesion expirada. Inicie sesion nuevamente."
                );

            } else if (estado === 403) {

                mostrarMensaje(
                    "No dispone de permisos para esta operacion."
                );

            } else if (estado === 409) {

                mostrarMensaje(
                    "Existe un conflicto con la cita. " +
                    "Revise la disponibilidad."
                );

            } else if (estado === 400) {

                mostrarMensaje(
                    "Revise los datos y la disponibilidad seleccionada."
                );

            } else {

                mostrarMensaje(
                    error.message ||
                    "No fue posible completar la operacion."
                );
            }
        }

        formulario.addEventListener(
            "submit",
            async function (evento) {

                evento.preventDefault();

                if (
                    !preparado ||
                    finalizado ||
                    controlador.estaGuardando()
                ) {
                    return;
                }

                mostrarMensaje("");

                if (!formulario.reportValidity()) {
                    return;
                }

                const hora = formulario.elements.namedItem(
                    "hora_inicio"
                );

                if (!hora || hora.disabled || !hora.value) {

                    mostrarMensaje(
                        "Seleccione un horario disponible."
                    );

                    return;
                }

                bloquear(true);

                try {

                    const datos = leerCampos(formulario);

                    await controlador.guardar(datos);

                    finalizado = true;

                    mostrarMensaje(
                        "Cita guardada correctamente."
                    );

                    global.location.assign(rutaLista.href);

                } catch (error) {

                    mostrarError(error);

                } finally {

                    if (!finalizado) {
                        bloquear(false);
                    }
                }
            }
        );

        formulario.dataset.restConectado = "true";

        async function inicializar() {

            bloquear(true);

            try {

                if (controlador.modo === "editar") {

                    await controlador.consultar();
                }

                preparado = true;

                mostrarMensaje("");

            } catch (error) {

                mostrarError(error);

            } finally {

                if (preparado) {
                    bloquear(false);
                }
            }
        }

        inicializar();

        return controlador;
    }

    global.PetCareCitasFormulario = Object.freeze({

        version: "1.2.89",
        campos: campos,
        leerCampos: leerCampos,
        prepararDatos: prepararDatos,
        crearControlador: crearControlador,
        conectar: conectar

    });

})(window);
