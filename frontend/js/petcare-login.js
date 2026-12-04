/*
 * PETCARE - FRONTEND INDEPENDIENTE
 * Controlador de autenticacion
 * Version V1.3.47
 */

(function (global) {

    "use strict";

    const VERSION = "1.3.47";

    function inicializar() {

        const api = global.PetCareAPI;

        const formulario =
            document.getElementById("pc-login-form");

        const boton =
            document.getElementById("pc-login-submit");

        const usuario =
            document.getElementById("id_username");

        const password =
            document.getElementById("id_password");

        const error =
            document.getElementById("pc-login-error");

        const estado =
            document.getElementById("pc-login-status");

        if (
            !formulario ||
            !boton ||
            !usuario ||
            !password ||
            !error ||
            !estado
        ) {
            return;
        }

        if (
            formulario.dataset.petcareLogin === VERSION
        ) {
            return;
        }

        formulario.dataset.petcareLogin = VERSION;

        boton.disabled = true;

        let ocupado = false;
        let cierrePendiente = false;

        function mostrarError(mensaje) {

            error.textContent = mensaje;
            error.hidden = false;
        }

        function limpiarError() {

            error.textContent = "";
            error.hidden = true;
        }

        function mostrarEstado(mensaje) {

            estado.textContent = mensaje;
        }

        function bloquear(valor) {

            ocupado = valor;

            boton.disabled = valor;
            usuario.disabled = valor;
            password.disabled = valor;

            formulario.setAttribute(
                "aria-busy",
                String(valor)
            );
        }

        function mensajeError(fallo) {

            switch (fallo && fallo.status) {

                case 0:
                    return "No fue posible conectar con el servidor.";

                case 400:
                    return "Revisa los datos ingresados.";

                case 401:
                    return "Usuario o contrasena incorrectos, o sesion no disponible.";

                case 403:
                    return "Acceso no autorizado. Contacta al administrador.";

                case 409:
                    return "Existe una sesion activa. Debes cerrarla antes de ingresar.";

                case 429:
                    return "Demasiados intentos. Intenta nuevamente mas tarde.";

                default:
                    return "No fue posible completar la autenticacion.";
            }
        }

        formulario.addEventListener(
            "submit",
            async function (evento) {

                evento.preventDefault();

                if (ocupado) {
                    return;
                }

                limpiarError();

                if (!api || api.version !== "1.3.42") {

                    mostrarError(
                        "Cliente REST no disponible."
                    );

                    return;
                }

                if (cierrePendiente) {

                    bloquear(true);

                    try {

                        mostrarEstado(
                            "Verificando cierre anterior..."
                        );

                        if (
                            await api.cerrarSesion()
                            !== true
                        ) {
                            throw new Error(
                                "Cierre no confirmado."
                            );
                        }

                        cierrePendiente = false;

                        mostrarEstado(
                            "Sesion anterior cerrada. Ingresa nuevamente."
                        );

                    } catch {

                        mostrarError(
                            "Cierre pendiente. Reintenta cuando exista conexion."
                        );

                    } finally {

                        password.value = "";
                        bloquear(false);
                    }

                    return;
                }

                if (!formulario.reportValidity()) {
                    return;
                }

                const nombre = usuario.value.trim();

                let clave = password.value;

                if (
                    !nombre ||
                    nombre.length > 150 ||
                    !clave ||
                    clave.length > 4096
                ) {

                    mostrarError(
                        "Revisa tus credenciales."
                    );

                    clave = "";
                    password.value = "";

                    return;
                }

                bloquear(true);

                let autenticacionConfirmada = false;
                let navegando = false;

                try {

                    mostrarEstado(
                        "Verificando credenciales..."
                    );

                    const solicitud = api.autenticar(
                        nombre,
                        clave
                    );

                    clave = "";
                    password.value = "";

                    const resultado = await solicitud;

                    if (
                        !resultado ||
                        resultado.autenticado !== true
                    ) {
                        throw new Error(
                            "Autenticacion no confirmada."
                        );
                    }

                    autenticacionConfirmada = true;

                    mostrarEstado(
                        "Verificando identidad y permisos..."
                    );

                    const identidad =
                        await api.obtenerIdentidad();

                    if (
                        !identidad ||
                        identidad.autenticado !== true ||
                        !identidad.menu ||
                        identidad.menu.dashboard !== true
                    ) {
                        throw new Error(
                            "Identidad no autorizada."
                        );
                    }

                    mostrarEstado(
                        "Estableciendo sesion segura..."
                    );

                    await api.iniciarSesion();

                    if (!api.tieneSesion()) {
                        throw new Error(
                            "Sesion JWT no disponible."
                        );
                    }

                    const destino = new URL(
                        "../index.html",
                        global.location.href
                    );

                    if (
                        destino.origin !==
                        global.location.origin
                    ) {
                        throw new Error(
                            "Destino no autorizado."
                        );
                    }

                    mostrarEstado(
                        "Acceso autorizado."
                    );

                    global.location.replace(
                        destino.href
                    );

                    navegando = true;

                } catch (fallo) {

                    api.limpiarTokens();

                    if (
                        autenticacionConfirmada ||
                        !fallo ||
                        ![400, 401, 403, 429].includes(
                            fallo.status
                        )
                    ) {

                        try {

                            if (
                                await api.cerrarSesion()
                                !== true
                            ) {
                                throw new Error(
                                    "Cierre no confirmado."
                                );
                            }

                        } catch {

                            cierrePendiente = true;
                        }
                    }

                    mostrarEstado(
                        cierrePendiente
                            ? "Cierre de sesion pendiente."
                            : "Autenticacion no completada."
                    );

                    mostrarError(
                        cierrePendiente
                            ? "Reintenta para confirmar el cierre de sesion."
                            : mensajeError(fallo)
                    );

                } finally {

                    clave = "";
                    password.value = "";

                    if (!navegando) {
                        bloquear(false);
                    }
                }
            }
        );

        if (
            !api ||
            api.version !== "1.3.42" ||
            !["http:", "https:"].includes(
                global.location.protocol
            )
        ) {

            mostrarError(
                "Cliente de autenticacion no disponible."
            );

            return;
        }

        limpiarError();

        mostrarEstado(
            "Ingresa tus credenciales."
        );

        boton.disabled = false;
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            inicializar,
            {once: true}
        );

    } else {

        inicializar();
    }

})(window);
