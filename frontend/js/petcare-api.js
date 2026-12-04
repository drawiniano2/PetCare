/**
 * PetCare - Cliente REST centralizado
 * Version V1.3.42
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

    // PETCARE_CSRF_V1336
    let csrfToken = null;
    let autenticando = false;
    // PETCARE_CIERRE_SEGURO_V1342
    let cierreSolicitado = false;
    let cierreConfirmado = false;
    let accessToken = null;

    function verificarCierreSeguro() {

        if (cierreSolicitado) {

            throw new PetCareAPIError(
                401,
                null,
                "Sesion bloqueada por solicitud de cierre."
            );
        }
    }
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

        if (autenticando || cerrando || emision || renovacion) {

            throw new Error(
                "Existe una operacion de sesion activa."
            );
        }

        const nueva = validarBase(
            new URL(url, global.location.origin)
        );

        limpiarTokens();

        limpiarCSRF();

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

    function limpiarCSRF() {

        csrfToken = null;
    }

    async function obtenerCSRF() {

        const actual = generacion;

        const datos = await enviar(
            "auth/session/csrf/",
            "GET",
            undefined,
            undefined,
            null,
            true
        );

        if (
            !datos ||
            typeof datos.csrfToken !== "string" ||
            !/^[A-Za-z0-9]{64}$/.test(datos.csrfToken)
        ) {

            limpiarCSRF();

            throw new PetCareAPIError(
                403,
                null,
                "Respuesta CSRF invalida."
            );
        }

        if (actual !== generacion) {

            throw new PetCareAPIError(
                401,
                null,
                "Operacion CSRF cancelada."
            );
        }

        csrfToken = datos.csrfToken;

        return csrfToken;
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

        if (
            sesionWeb &&
            !["GET", "HEAD", "OPTIONS"].includes(metodo)
        ) {

            headers["X-CSRFToken"] =
                csrfToken || await obtenerCSRF();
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

    // PETCARE_LOGIN_V1337

    async function autenticar(username, password) {

        if (cierreSolicitado && !cierreConfirmado) {

            throw new PetCareAPIError(
                409,
                null,
                "Debe confirmar el cierre anterior."
            );
        }

        if (
            autenticando ||
            cerrando ||
            emision ||
            renovacion
        ) {

            throw new Error(
                "Existe una operacion de sesion activa."
            );
        }

        if (
            typeof username !== "string" ||
            !username.trim() ||
            username.trim().length > 150 ||
            typeof password !== "string" ||
            !password ||
            password.length > 4096
        ) {

            throw new Error(
                "Credenciales invalidas."
            );
        }

        autenticando = true;

        limpiarTokens();
        limpiarCSRF();

        const actual = generacion;

        try {

            await obtenerCSRF();

            if (actual !== generacion) {

                throw new Error(
                    "Autenticacion cancelada."
                );
            }

            const datos = await enviar(
                "auth/session/login/",
                "POST",
                {
                    username: username.trim(),
                    password: password
                },
                undefined,
                null,
                true
            );

            if (
                !datos ||
                datos.autenticado !== true ||
                Object.prototype.hasOwnProperty.call(
                    datos,
                    "access"
                ) ||
                Object.prototype.hasOwnProperty.call(
                    datos,
                    "refresh"
                )
            ) {

                throw new Error(
                    "Respuesta de autenticacion invalida."
                );
            }

            if (actual !== generacion) {

                throw new Error(
                    "Autenticacion cancelada."
                );
            }

            // Django rota el CSRF durante el login.

            limpiarCSRF();

            await obtenerCSRF();

            if (actual !== generacion) {

                throw new Error(
                    "Autenticacion cancelada."
                );
            }

            cierreSolicitado = false;
            cierreConfirmado = false;

            return {
                autenticado: true
            };

        } catch (error) {

            limpiarTokens();
            limpiarCSRF();

            throw error;

        } finally {

            autenticando = false;
        }
    }

    // FIN PETCARE_LOGIN_V1337

    // PETCARE_IDENTIDAD_V1338

    const identidadesVigentes = new WeakMap();

    const recursosIdentidad = Object.freeze([
        "tutores",
        "mascotas",
        "veterinarios",
        "citas"
    ]);

    const accionesIdentidad = Object.freeze([
        "view",
        "add",
        "change",
        "delete"
    ]);

    function validarIdentidad(datos) {

        if (
            !datos ||
            datos.autenticado !== true ||
            !datos.usuario ||
            !datos.permisos_rest ||
            !datos.menu
        ) {

            throw new Error(
                "Respuesta de identidad invalida."
            );
        }

        const usuario = datos.usuario;

        if (
            !Number.isSafeInteger(usuario.id) ||
            usuario.id <= 0 ||
            typeof usuario.username !== "string" ||
            !usuario.username.trim() ||
            typeof usuario.nombre !== "string" ||
            typeof usuario.is_staff !== "boolean" ||
            typeof usuario.is_superuser !== "boolean" ||
            !Array.isArray(usuario.grupos) ||
            !usuario.grupos.every(
                grupo => typeof grupo === "string"
            )
        ) {

            throw new Error(
                "Datos de usuario invalidos."
            );
        }

        const permisos = {};

        const menu = {};

        if (
            typeof datos.menu.dashboard !== "boolean"
        ) {

            throw new Error(
                "Permiso dashboard invalido."
            );
        }

        menu.dashboard = datos.menu.dashboard;

        for (const recurso of recursosIdentidad) {

            const origen = datos.permisos_rest[recurso];

            if (!origen) {

                throw new Error(
                    "Permisos incompletos."
                );
            }

            const operaciones = {};

            for (const accion of accionesIdentidad) {

                if (
                    typeof origen[accion] !== "boolean"
                ) {

                    throw new Error(
                        "Permiso REST invalido."
                    );
                }

                operaciones[accion] =
                    origen[accion] === true;
            }

            if (
                typeof datos.menu[recurso] !== "boolean" ||
                datos.menu[recurso] !== operaciones.view
            ) {

                throw new Error(
                    "Permisos de menu inconsistentes."
                );
            }

            permisos[recurso] =
                Object.freeze(operaciones);

            menu[recurso] =
                datos.menu[recurso] === true;
        }

        return Object.freeze({

            autenticado: true,

            usuario: Object.freeze({

                id: usuario.id,
                username: usuario.username,
                nombre: usuario.nombre,
                is_staff: usuario.is_staff,
                is_superuser: usuario.is_superuser,

                grupos: Object.freeze(
                    usuario.grupos.slice()
                )
            }),

            permisos_rest: Object.freeze(permisos),

            menu: Object.freeze(menu)
        });
    }

    async function obtenerIdentidad() {

        verificarCierreSeguro();

        if (autenticando || cerrando) {

            throw new Error(
                "Operacion de sesion activa."
            );
        }

        const actual = generacion;

        const datos = await enviar(
            "auth/session/me/",
            "GET",
            undefined,
            undefined,
            null,
            true
        );

        if (actual !== generacion) {

            throw new Error(
                "Consulta de identidad cancelada."
            );
        }

        const identidad = validarIdentidad(datos);

        identidadesVigentes.set(
            identidad,
            actual
        );

        return identidad;
    }

    function tienePermiso(identidad, recurso, accion) {

        if (
            cierreSolicitado ||
            autenticando ||
            cerrando ||
            !identidad ||
            identidadesVigentes.get(identidad)
                !== generacion ||
            identidad.autenticado !== true ||
            !recursosIdentidad.includes(recurso) ||
            !accionesIdentidad.includes(accion)
        ) {

            return false;
        }

        return Boolean(
            identidad.permisos_rest &&
            identidad.permisos_rest[recurso] &&
            identidad.permisos_rest[recurso][accion]
                === true
        );
    }

    // FIN PETCARE_IDENTIDAD_V1338

    async function iniciarSesion() {

        verificarCierreSeguro();

        if (autenticando) {

            throw new Error(
                "Autenticacion en curso."
            );
        }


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

        verificarCierreSeguro();

        if (autenticando) {

            throw new Error(
                "Autenticacion en curso."
            );
        }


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

        verificarCierreSeguro();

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

    // PETCARE_LOGOUT_V1339

    async function cerrarSesion() {

        if (autenticando) {

            throw new Error(
                "Autenticacion en curso."
            );
        }

        if (cierre) {

            return cierre;
        }

        cierreSolicitado = true;
        cierreConfirmado = false;
        cerrando = true;

        const pendientes = [
            emision,
            renovacion
        ].filter(Boolean);

        limpiarTokens();

        const tarea = (async function () {

            await Promise.allSettled(pendientes);

            let datos;

            try {

                datos = await solicitarSesion(
                    "auth/session/logout/"
                );

            } catch (error) {

                // El logout es idempotente.
                // Recuperar CSRF y reintentar una vez.

                if (
                    !(error instanceof PetCareAPIError) ||
                    error.status !== 403
                ) {

                    throw error;
                }

                limpiarCSRF();

                await obtenerCSRF();

                datos = await solicitarSesion(
                    "auth/session/logout/"
                );
            }

            if (
                !datos ||
                datos.autenticado !== false ||
                datos.sesion_cerrada !== true
            ) {

                throw new Error(
                    "Cierre de sesion no confirmado."
                );
            }

            cierreConfirmado = true;

            return true;

        })();

        cierre = tarea;

        try {

            return await tarea;

        } finally {

            limpiarTokens();
            limpiarCSRF();

            cierre = null;
            cerrando = false;
        }
    }

    // FIN PETCARE_LOGOUT_V1339

    const cliente = {

        version: "1.3.42",

        configurar: configurar,
        obtenerCSRF: obtenerCSRF,
        limpiarCSRF: limpiarCSRF,
        autenticar: autenticar,
        obtenerIdentidad: obtenerIdentidad,
        tienePermiso: tienePermiso,
        iniciarSesion: iniciarSesion,
        renovarToken: renovarToken,
        cerrarSesion: cerrarSesion,
        limpiarTokens: limpiarTokens,

        tieneSesion: function () {

            return Boolean(accessToken)
                && !cerrando
                && !cierreSolicitado;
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
