/* PETCARE_MASCOTAS_REST_V1391 */

(function (global) {
    "use strict";

    const VERSION = "1.3.91";
    const RECURSO = "mascotas/";

    const CAMPOS = new Set([
        "tutor",
        "nombre",
        "especie",
        "raza",
        "sexo",
        "fecha_nacimiento",
        "color",
        "microchip",
        "peso",
        "observaciones",
        "activo"
    ]);

    function cliente() {
        const api = global.PetCareAPI;

        if (!api) {
            throw new Error("Cliente REST central no disponible.");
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

    function identificador(valor) {
        const texto = String(valor);

        if (!/^[1-9]\d*$/.test(texto)) {
            throw new TypeError("Identificador no valido.");
        }

        const numero = Number(texto);

        if (!Number.isSafeInteger(numero)) {
            throw new TypeError("Identificador fuera de rango.");
        }

        return numero;
    }

    function rutaDetalle(id) {
        return RECURSO + identificador(id) + "/";
    }

    function validarDatos(datos) {
        if (
            !datos ||
            typeof datos !== "object" ||
            Array.isArray(datos)
        ) {
            throw new TypeError("Datos de mascota no validos.");
        }

        const resultado = {};

        for (const [campo, valor] of Object.entries(datos)) {
            if (!CAMPOS.has(campo)) {
                throw new TypeError(
                    "Campo no permitido: " + campo
                );
            }

            resultado[campo] = valor;
        }

        if (Object.keys(resultado).length === 0) {
            throw new TypeError("No existen datos para enviar.");
        }

        if ("tutor" in resultado) {
            resultado.tutor = identificador(resultado.tutor);
        }

        if ("activo" in resultado) {
            if (typeof resultado.activo !== "boolean") {
                throw new TypeError(
                    "El estado activo debe ser booleano."
                );
            }
        }

        for (const campo of [
            "fecha_nacimiento",
            "microchip",
            "peso"
        ]) {
            if (
                typeof resultado[campo] === "string" &&
                resultado[campo].trim() === ""
            ) {
                resultado[campo] = null;
            }
        }

        return resultado;
    }

    async function listar(opciones = {}) {
        const pagina = opciones.pagina ?? 1;

        if (!Number.isSafeInteger(pagina) || pagina < 1) {
            throw new TypeError("Pagina no valida.");
        }

        const parametros = {
            page: pagina
        };

        // PETCARE_MASCOTAS_FILTRO_TUTOR_V1391

        if (opciones.tutor !== undefined) {

            parametros.tutor = identificador(
                opciones.tutor
            );
        }

        if (opciones.busqueda !== undefined) {
            const busqueda = String(opciones.busqueda).trim();

            if (busqueda) {
                parametros.search = busqueda;
            }
        }

        if (opciones.activo !== undefined) {
            if (typeof opciones.activo !== "boolean") {
                throw new TypeError("Filtro activo no valido.");
            }

            parametros.activo = opciones.activo;
        }

        const respuesta = await cliente().get(
            RECURSO,
            parametros
        );

        if (
            !respuesta ||
            !Number.isSafeInteger(respuesta.count) ||
            respuesta.count < 0 ||
            !Array.isArray(respuesta.results)
        ) {
            throw new Error(
                "Respuesta paginada de mascotas no valida."
            );
        }

        return {
            total: respuesta.count,
            pagina: pagina,
            registros: respuesta.results,
            tieneSiguiente: Boolean(respuesta.next),
            tieneAnterior: Boolean(respuesta.previous)
        };
    }

    async function obtener(id) {
        return cliente().get(rutaDetalle(id));
    }

    async function crear(datos) {
        return cliente().post(
            RECURSO,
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
        return modificar(id, {
            activo: false
        });
    }

    async function reactivar(id) {
        return modificar(id, {
            activo: true
        });
    }

    async function eliminar(id) {
        return cliente().delete(rutaDetalle(id));
    }

    global.PetCareMascotas = Object.freeze({
        version: VERSION,
        listar,
        obtener,
        crear,
        actualizar,
        modificar,
        desactivar,
        reactivar,
        eliminar
    });

})(window);
