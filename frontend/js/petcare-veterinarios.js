/**
 * PetCare - Cliente REST Veterinarios
 * Version V1.3.132
 * PETCARE_VETERINARIOS_REST_V13132
 */

(function (global) {
    "use strict";

    const VERSION = "1.3.132";
    const recurso = "veterinarios/";

    const camposPermitidos = new Set([
        "rut",
        "nombre",
        "apellido",
        "especialidad",
        "numero_registro",
        "telefono",
        "correo",
        "activo"
    ]);

    const camposOrdenamiento = new Set([
        "apellido",
        "nombre",
        "especialidad",
        "numero_registro",
        "fecha_registro",
        "activo"
    ]);

    function cliente() {

        const api = global.PetCareAPI;

        if (!api || api.version !== "1.3.42") {
            throw new Error(
                "Cliente REST central no compatible."
            );
        }

        for (const metodo of [
            "get", "post", "put", "patch", "delete"
        ]) {

            if (typeof api[metodo] !== "function") {
                throw new Error(
                    "Metodo REST no disponible: " + metodo
                );
            }
        }

        return api;
    }

    function rutaDetalle(id) {

        const valor = String(id);

        if (
            !/^[1-9]\d*$/.test(valor) ||
            !Number.isSafeInteger(Number(valor))
        ) {
            throw new Error(
                "Identificador de veterinario invalido."
            );
        }

        return recurso + valor + "/";
    }

    function validarDatos(datos) {

        if (
            !datos ||
            typeof datos !== "object" ||
            Array.isArray(datos)
        ) {
            throw new Error(
                "Datos del veterinario invalidos."
            );
        }

        const resultado = {};

        for (const [clave, valor] of Object.entries(datos)) {

            if (!camposPermitidos.has(clave)) {
                throw new Error(
                    "Campo no permitido: " + clave
                );
            }

            if (clave === "activo") {

                if (typeof valor !== "boolean") {
                    throw new Error(
                        "Estado activo invalido."
                    );
                }

                resultado[clave] = valor;

            } else {

                if (typeof valor !== "string") {
                    throw new Error(
                        "Valor invalido: " + clave
                    );
                }

                resultado[clave] = valor.trim();
            }
        }

        if (!Object.keys(resultado).length) {
            throw new Error(
                "No existen datos para enviar."
            );
        }

        return resultado;
    }

    async function listar(opciones = {}) {

        const pagina = Number(opciones.pagina ?? 1);

        if (
            !Number.isSafeInteger(pagina) ||
            pagina < 1
        ) {
            throw new Error(
                "Numero de pagina invalido."
            );
        }

        const parametros = {
            page: pagina
        };

        if (opciones.busqueda !== undefined) {

            const busqueda = String(
                opciones.busqueda ?? ""
            ).trim();

            if (busqueda) {
                parametros.search = busqueda;
            }
        }

        if (
            opciones.activo !== undefined &&
            opciones.activo !== null
        ) {

            if (typeof opciones.activo !== "boolean") {
                throw new Error(
                    "Filtro activo invalido."
                );
            }

            parametros.activo = opciones.activo;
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
                throw new Error(
                    "Ordenamiento invalido."
                );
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
            throw new Error(
                "Respuesta paginada invalida."
            );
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

        return cliente().get(
            rutaDetalle(id)
        );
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

    async function desactivar(id) {

        return modificar(
            id,
            { activo: false }
        );
    }

    async function reactivar(id) {

        return modificar(
            id,
            { activo: true }
        );
    }

    async function eliminar(id) {

        return cliente().delete(
            rutaDetalle(id)
        );
    }

    global.PetCareVeterinarios = Object.freeze({

        version: VERSION,

        listar: listar,
        obtener: obtener,
        crear: crear,
        actualizar: actualizar,
        modificar: modificar,
        desactivar: desactivar,
        reactivar: reactivar,
        eliminar: eliminar
    });

})(window);
