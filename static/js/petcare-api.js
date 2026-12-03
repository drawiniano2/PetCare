/**
 * PetCare - Cliente REST centralizado
 * Version V1.2.24
 * PETCARE_WEB_SESSION_V1224
 */

(function (global) {
    "use strict";

    const prefijo = global.location.pathname.startsWith(
        "/petcare/"
    ) ? "/petcare/" : "/";

    let baseURL = new URL(
        prefijo + "api/v1/",
        global.location.origin
    );

    let accessToken = null;
    let emision = null;
    let renovacion = null;
    let cierre = null;
    let generacion = 0;
    let cerrando = false;

    class PetCareAPIError extends Error {

        constructor(status, data, message) {

            super(message);

            this.name = "PetCareAPIError";
            this.status = status;
            this.data = data;
        }
    }

    function limpiarTokens() {

        generacion += 1;
        accessToken = null;
        emision = null;
        renovacion = null;
    }

    function verificarGeneracion(actual) {

        if (actual !== generacion || cerrando) {

            throw new PetCareAPIError(
                401,
                null,
                "Operacion de sesion cancelada."
            );
        }
    }

    function validarBase(url) {

        const local = [
            "localhost",
            "127.0.0.1",
            "[::1]"
        ].includes(url.hostname);

        if (
            url.protocol !== "https:" &&
            !(local && url.protocol === "http:")
        ) {

            throw new Error(
                "La API requiere HTTPS."
            );
        }

        if (
            url.origin !== global.location.origin ||
            url.username ||
            url.password ||
            url.search ||
            url.hash
        ) {

            throw new Error(
                "La API debe pertenecer al mismo origen."
            );
        }

        if (!url.pathname.endsWith("/")) {

            url.pathname += "/";
        }

        return url;
    }

    baseURL = validarBase(baseURL);

    function configurar(url) {

        if (cerrando || emision || renovacion) {

            throw new Error(
                "Existe una operacion de sesion activa."
            );
        }

        const nueva = validarBase(
            new URL(url, global.location.origin)
        );

        limpiarTokens();

        baseURL = nueva;
    }

    function construirURL(recurso, parametros) {

        if (
            typeof recurso !== "string" ||
            !recurso ||
            recurso.startsWith("/") ||
            recurso.includes("\\")
        ) {

            throw new Error(
                "Ruta REST relativa invalida."
            );
        }

        const url = new URL(recurso, baseURL);

        if (
            url.origin !== baseURL.origin ||
            !url.pathname.startsWith(baseURL.pathname) ||
            url.username ||
            url.password ||
            url.hash
        ) {

            throw new Error(
                "Ruta fuera de la API autorizada."
            );
        }

        if (parametros) {

            Object.entries(parametros).forEach(
                ([clave, valor]) => {

                    if (
                        valor !== undefined &&
                        valor !== null &&
                        valor !== ""
                    ) {

                        url.searchParams.set(
                            clave,
                            String(valor)
                        );
                    }
                }
            );
        }

        return url;
    }

    function obtenerCSRF() {

        const campo = global.document.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        );

        if (campo && campo.value) {

            return campo.value;
        }

        const nombre = "petcare_csrftoken=";

        const cookie = global.document.cookie
            .split(";")
            .map(valor => valor.trim())
            .find(valor => valor.startsWith(nombre));

        if (cookie) {

            return decodeURIComponent(
                cookie.slice(nombre.length)
            );
        }

        throw new PetCareAPIError(
            403,
            null,
            "Token CSRF no disponible."
        );
    }

    async function interpretarRespuesta(respuesta) {

        if (respuesta.status === 204) {

            return null;
        }

        const texto = await respuesta.text();

        let datos = null;

        if (texto) {

            try {

                datos = JSON.parse(texto);

            } catch {

                throw new PetCareAPIError(
                    respuesta.status,
                    null,
                    "Respuesta no JSON del servidor."
                );
            }
        }

        if (!respuesta.ok) {

            const mensaje =
                datos && typeof datos.detail === "string"
                    ? datos.detail
                    : "Error HTTP " + respuesta.status;

            throw new PetCareAPIError(
                respuesta.status,
                datos,
                mensaje
            );
        }

        return datos;
    }

    async function enviar(
        recurso,
        metodo,
        datos,
        parametros,
        token,
        sesionWeb = false
    ) {

        const url = construirURL(
            recurso,
            parametros
        );

        const headers = {
            "Accept": "application/json"
        };

        const opciones = {
            method: metodo,
            headers: headers,
            credentials: sesionWeb
                ? "same-origin"
                : "omit",
            cache: "no-store",
            redirect: "error"
        };

        if (sesionWeb) {

            headers["X-CSRFToken"] = obtenerCSRF();
        }

        if (token) {

            headers.Authorization = "Bearer " + token;
        }

        if (datos !== undefined) {

            headers["Content-Type"] = "application/json";

            opciones.body = JSON.stringify(datos);
        }

        const controlador = new AbortController();

        opciones.signal = controlador.signal;

        const limite = global.setTimeout(
            () => controlador.abort(),
            20000
        );

        try {

            const respuesta = await fetch(
                url,
                opciones
            );

            return await interpretarRespuesta(
                respuesta
            );

        } catch (error) {

            if (error instanceof PetCareAPIError) {

                throw error;
            }

            throw new PetCareAPIError(
                0,
                null,
                "No fue posible completar la solicitud."
            );

        } finally {

            global.clearTimeout(limite);
        }
    }

    function validarAccess(datos) {

        if (
            !datos ||
            typeof datos.access !== "string" ||
            !datos.access ||
            Object.prototype.hasOwnProperty.call(
                datos,
                "refresh"
            )
        ) {

            throw new Error(
                "Respuesta JWT vinculada invalida."
            );
        }
    }

    function solicitarSesion(recurso) {

        return enviar(
            recurso,
            "POST",
            {},
            undefined,
            null,
            true
        );
    }

    async function iniciarSesion() {

        if (cerrando) {

            throw new Error(
                "Cierre de sesion en curso."
            );
        }

        if (renovacion) {

            return renovacion;
        }

        if (emision) {

            return emision;
        }

        if (accessToken) {

            return true;
        }

        const actual = generacion;

        const tarea = (async function () {

            const datos = await solicitarSesion(
                "auth/session/access/"
            );

            validarAccess(datos);

            verificarGeneracion(actual);

            accessToken = datos.access;

            return true;

        })();

        emision = tarea;

        try {

            return await tarea;

        } finally {

            if (emision === tarea) {

                emision = null;
            }
        }
    }

    async function renovarToken() {

        if (cerrando) {

            throw new Error(
                "Cierre de sesion en curso."
            );
        }

        if (renovacion) {

            return renovacion;
        }

        if (emision) {

            return emision;
        }

        const actual = generacion;

        const tarea = (async function () {

            try {

                const datos = await solicitarSesion(
                    "auth/session/refresh/"
                );

                validarAccess(datos);

                verificarGeneracion(actual);

                accessToken = datos.access;

                return true;

            } catch (error) {

                if (actual === generacion) {

                    limpiarTokens();
                }

                throw error;
            }

        })();

        renovacion = tarea;

        try {

            return await tarea;

        } finally {

            if (renovacion === tarea) {

                renovacion = null;
            }
        }
    }

    async function solicitar(
        recurso,
        opciones = {}
    ) {

        const metodo = (
            opciones.method || "GET"
        ).toUpperCase();

        if (![
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE"
        ].includes(metodo)) {

            throw new Error(
                "Metodo HTTP no permitido."
            );
        }

        const destino = construirURL(recurso);

        if (
            destino.pathname.startsWith(
                baseURL.pathname + "auth/"
            )
        ) {

            throw new Error(
                "Utilice las funciones de autenticacion."
            );
        }

        const actual = generacion;

        verificarGeneracion(actual);

        if (!accessToken) {

            await iniciarSesion();
        }

        verificarGeneracion(actual);

        const tokenUsado = accessToken;

        try {

            const resultado = await enviar(
                recurso,
                metodo,
                opciones.data,
                opciones.params,
                tokenUsado
            );

            verificarGeneracion(actual);

            return resultado;

        } catch (error) {

            if (
                !(error instanceof PetCareAPIError) ||
                error.status !== 401 ||
                actual !== generacion ||
                cerrando
            ) {

                throw error;
            }

            if (accessToken === tokenUsado) {

                await renovarToken();
            }

            verificarGeneracion(actual);

            if (!accessToken) {

                throw new PetCareAPIError(
                    401,
                    null,
                    "Sesion finalizada."
                );
            }

            const resultado = await enviar(
                recurso,
                metodo,
                opciones.data,
                opciones.params,
                accessToken
            );

            verificarGeneracion(actual);

            return resultado;
        }
    }

    async function cerrarSesion() {

        if (cierre) {

            return cierre;
        }

        cerrando = true;

        const pendientes = [
            emision,
            renovacion
        ].filter(Boolean);

        limpiarTokens();

        const tarea = (async function () {

            await Promise.allSettled(pendientes);

            const datos = await solicitarSesion(
                "auth/session/revoke/"
            );

            if (
                !datos ||
                typeof datos.revocado !== "boolean"
            ) {

                throw new Error(
                    "Respuesta de revocacion invalida."
                );
            }

            return datos.revocado;

        })();

        cierre = tarea;

        try {

            return await tarea;

        } finally {

            cierre = null;
            cerrando = false;
        }
    }

    const cliente = {

        version: "1.2.24",

        configurar: configurar,
        iniciarSesion: iniciarSesion,
        renovarToken: renovarToken,
        cerrarSesion: cerrarSesion,
        limpiarTokens: limpiarTokens,

        tieneSesion: function () {

            return Boolean(accessToken) && !cerrando;
        },

        solicitar: solicitar,

        get: function (recurso, parametros) {

            return solicitar(recurso, {
                method: "GET",
                params: parametros
            });
        },

        post: function (recurso, datos) {

            return solicitar(recurso, {
                method: "POST",
                data: datos
            });
        },

        put: function (recurso, datos) {

            return solicitar(recurso, {
                method: "PUT",
                data: datos
            });
        },

        patch: function (recurso, datos) {

            return solicitar(recurso, {
                method: "PATCH",
                data: datos
            });
        },

        delete: function (recurso) {

            return solicitar(recurso, {
                method: "DELETE"
            });
        },

        APIError: PetCareAPIError
    };

    global.PetCareAPI = Object.freeze(cliente);

})(window);
