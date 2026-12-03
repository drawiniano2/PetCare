/**
 * PetCare - Cliente REST Citas
 * Version V1.2.78
 * PETCARE_CITAS_REST_V1278
 */

(function (global) {
    "use strict";

    const recurso = "citas/";

    const camposPermitidos = new Set([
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

    const camposRelacionados = new Set([
        "mascota",
        "servicio",
        "veterinario",
        "personal_servicio"
    ]);

    const camposOrdenamiento = new Set([
        "fecha",
        "hora_inicio",
        "duracion_minutos",
        "estado",
        "fecha_registro"
    ]);

    const estados = new Set([
        "PROGRAMADA",
        "CONFIRMADA",
        "COMPLETADA",
        "CANCELADA"
    ]);


    const vistas = new Set([
        "activas",
        "completadas",
        "canceladas",
        "archivadas"
    ]);

    const acciones = new Set([
        "confirmar",
        "completar",
        "cancelar",
        "archivar",
        "restaurar"
    ]);

    function cliente() {

        const api = global.PetCareAPI;

        if (!api || api.version !== "1.2.24") {
            throw new Error(
                "Cliente REST PetCare no disponible."
            );
        }

        return api;
    }

    function validarId(id) {

        const valor = String(id);

        if (
            !/^[1-9]\d*$/.test(valor) ||
            !Number.isSafeInteger(Number(valor))
        ) {
            throw new Error("Identificador invalido.");
        }

        return Number(valor);
    }

    function rutaDetalle(id) {
        return recurso + validarId(id) + "/";
    }

    function validarFecha(valor) {

        if (
            typeof valor !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(valor)
        ) {
            throw new Error("Fecha invalida.");
        }

        const fecha = new Date(valor + "T00:00:00Z");

        if (
            !Number.isFinite(fecha.getTime()) ||
            fecha.toISOString().slice(0, 10) !== valor ||
            valor.startsWith("0000")
        ) {
            throw new Error("Fecha invalida.");
        }

        return valor;
    }

    function validarHora(valor) {

        if (
            typeof valor !== "string" ||
            !/^([01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(valor)
        ) {
            throw new Error("Hora de inicio invalida.");
        }

        return valor.length === 5
            ? valor + ":00"
            : valor;
    }

    function validarDatos(datos) {

        if (
            !datos ||
            typeof datos !== "object" ||
            Array.isArray(datos)
        ) {
            throw new Error("Datos de cita invalidos.");
        }

        const resultado = {};

        for (const [clave, valor] of Object.entries(datos)) {

            if (!camposPermitidos.has(clave)) {
                throw new Error(
                    "Campo no permitido: " + clave
                );
            }

            if (camposRelacionados.has(clave)) {

                if (
                    clave !== "mascota" &&
                    (valor === null || valor === "")
                ) {
                    resultado[clave] = null;
                } else {
                    resultado[clave] = validarId(valor);
                }

            } else if (clave === "fecha") {

                resultado[clave] = validarFecha(valor);

            } else if (clave === "hora_inicio") {

                resultado[clave] = validarHora(valor);

            } else if (clave === "duracion_minutos") {

                if (
                    typeof valor !== "number" &&
                    typeof valor !== "string"
                ) {
                    throw new Error("Duracion invalida.");
                }

                const minutos = Number(valor);

                if (
                    !Number.isSafeInteger(minutos) ||
                    minutos < 1 ||
                    minutos > 480
                ) {
                    throw new Error("Duracion invalida.");
                }

                resultado[clave] = minutos;

            } else {

                if (typeof valor !== "string") {
                    throw new Error(
                        "Valor invalido: " + clave
                    );
                }

                const texto = valor.trim();

                if (clave === "motivo" && !texto) {
                    throw new Error("Motivo obligatorio.");
                }

                resultado[clave] = texto;
            }
        }

        if (!Object.keys(resultado).length) {
            throw new Error("No existen datos para enviar.");
        }

        return resultado;
    }

    async function listar(opciones = {}) {

        const pagina = Number(opciones.pagina ?? 1);

        if (
            !Number.isSafeInteger(pagina) ||
            pagina < 1
        ) {
            throw new Error("Numero de pagina invalido.");
        }

        const parametros = {
            page: pagina
        };


        if (opciones.vista !== undefined) {

            if (!vistas.has(opciones.vista)) {
                throw new Error("Vista de citas invalida.");
            }

            parametros.vista = opciones.vista;
        }

        if (opciones.busqueda !== undefined) {

            const busqueda = String(
                opciones.busqueda ?? ""
            ).trim();

            if (busqueda) {
                parametros.search = busqueda;
            }
        }

        for (const campo of camposRelacionados) {

            const valor = opciones[campo];

            if (
                valor !== undefined &&
                valor !== null &&
                valor !== ""
            ) {
                parametros[campo] = validarId(valor);
            }
        }

        if (
            opciones.fecha !== undefined &&
            opciones.fecha !== null &&
            opciones.fecha !== ""
        ) {
            parametros.fecha = validarFecha(
                opciones.fecha
            );
        }

        if (
            opciones.estado !== undefined &&
            opciones.estado !== null &&
            opciones.estado !== ""
        ) {

            if (!estados.has(opciones.estado)) {
                throw new Error("Estado de cita invalido.");
            }

            parametros.estado = opciones.estado;
        }

        if (
            opciones.archivada !== undefined &&
            opciones.archivada !== null
        ) {

            if (typeof opciones.archivada !== "boolean") {
                throw new Error("Filtro archivada invalido.");
            }

            parametros.archivada = opciones.archivada;
        }

        if (opciones.orden !== undefined) {

            const orden = String(opciones.orden)
                .split(",")
                .map(campo => campo.trim());

            if (
                !orden.every(
                    campo => camposOrdenamiento.has(
                        campo.replace(/^-/, "")
                    )
                )
            ) {
                throw new Error("Ordenamiento invalido.");
            }

            parametros.ordering = orden.join(",");
        }

        const datos = await cliente().get(
            recurso,
            parametros
        );

        if (
            !datos ||
            !Number.isSafeInteger(datos.count) ||
            datos.count < 0 ||
            !Array.isArray(datos.results)
        ) {
            throw new Error("Respuesta paginada invalida.");
        }

        return {
            total: datos.count,
            pagina: pagina,
            registros: datos.results,
            tieneSiguiente: Boolean(datos.next),
            tieneAnterior: Boolean(datos.previous)
        };
    }

    async function obtener(id) {
        return cliente().get(rutaDetalle(id));
    }

    async function crear(datos) {

        return cliente().post(
            recurso,
            validarDatos(datos)
        );
    }

    async function actualizar(id, datos) {

        return cliente().put(
            rutaDetalle(id),
            validarDatos(datos)
        );
    }

    async function modificar(id, datos) {

        return cliente().patch(
            rutaDetalle(id),
            validarDatos(datos)
        );
    }

    async function eliminar(id) {
        return cliente().delete(rutaDetalle(id));
    }

    async function gestionarEstado(id, accion) {

        if (!acciones.has(accion)) {
            throw new Error("Accion de cita invalida.");
        }

        return cliente().post(
            rutaDetalle(id) + accion + "/",
            {}
        );
    }

    async function confirmar(id) {
        return gestionarEstado(id, "confirmar");
    }

    async function completar(id) {
        return gestionarEstado(id, "completar");
    }

    async function cancelar(id) {
        return gestionarEstado(id, "cancelar");
    }

    async function archivar(id) {
        return gestionarEstado(id, "archivar");
    }

    async function restaurar(id) {
        return gestionarEstado(id, "restaurar");
    }

    global.PetCareCitas = Object.freeze({

        version: "1.2.78",

        listar: listar,
        obtener: obtener,
        crear: crear,
        actualizar: actualizar,
        modificar: modificar,
        eliminar: eliminar,
        confirmar: confirmar,
        completar: completar,
        cancelar: cancelar,
        archivar: archivar,
        restaurar: restaurar

    });

})(window);
