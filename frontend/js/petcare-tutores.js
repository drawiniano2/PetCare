/**
 * PetCare - Cliente REST Tutores
 * Version V1.3.70
 * PETCARE_TUTORES_REST_V1370
 */

(function (global) {
    "use strict";

    const recurso = "tutores/";

    function cliente() {

        const api = global.PetCareAPI;

        if (
            !api ||
            api.version !== "1.3.42" ||
            !["get", "post", "put", "patch", "delete"].every(
                metodo => typeof api[metodo] === "function"
            )
        ) {

            throw new Error(
                "Cliente REST PetCare no disponible."
            );
        }

        return api;
    }

    function rutaDetalle(id) {

        const valor = String(id);

        if (!/^[1-9]\d*$/.test(valor)) {

            throw new Error(
                "Identificador de tutor invalido."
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
                "Datos del tutor invalidos."
            );
        }

        const permitidos = new Set([
            "rut",
            "nombre",
            "apellido",
            "telefono",
            "correo",
            "direccion",
            "activo"
        ]);

        const resultado = {};

        for (const [clave, valor] of Object.entries(datos)) {

            if (!permitidos.has(clave)) {

                throw new Error(
                    "Campo no permitido: " + clave
                );
            }

            resultado[clave] = valor;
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
                opciones.busqueda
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

            const campos = new Set([
                "apellido",
                "nombre",
                "fecha_registro",
                "activo"
            ]);

            const orden = String(
                opciones.orden
            ).split(",");

            if (
                !orden.every(
                    campo => campos.has(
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

    global.PetCareTutores = Object.freeze({

        version: "1.3.70",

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
