/* PETCARE_VETERINARIOS_FORMULARIO_V1271 */

(function (global) {
    "use strict";

    const CAMPOS = Object.freeze([
        "rut",
        "nombre",
        "apellido",
        "especialidad",
        "numero_registro",
        "telefono",
        "correo",
        "activo"
    ]);

    function inicializar() {

        const formulario = document.querySelector(
            'form[data-petcare-veterinario-crear="true"], ' +
            'form[data-petcare-veterinario-editar="true"]'
        );

        if (!formulario ||
            formulario.dataset.restInicializado === "true") {
            return;
        }

        const api = global.PetCareVeterinarios;

        if (!api ||
            api.version !== "1.2.71" ||
            typeof api.crear !== "function" ||
            typeof api.actualizar !== "function") {
            return;
        }

        const boton = formulario.querySelector(
            'button[type="submit"]'
        );

        const mensaje = formulario.querySelector(
            "[data-rest-form-mensaje]"
        );

        const esEdicion =
            formulario.dataset.petcareVeterinarioEditar === "true";

        const idVeterinario = esEdicion
            ? Number(formulario.dataset.veterinarioId)
            : null;

        const rutaDetalle = formulario.dataset.rutaDetalle;

        if (!boton || !mensaje || !rutaDetalle ||
            !rutaDetalle.includes("/0/")) {
            return;
        }

        if (esEdicion &&
            (!Number.isSafeInteger(idVeterinario) ||
             idVeterinario < 1)) {
            return;
        }

        const destino = new URL(
            rutaDetalle,
            global.location.href
        );

        if (destino.origin !== global.location.origin ||
            !["http:", "https:"].includes(destino.protocol) ||
            !destino.pathname.includes("/0/")) {
            return;
        }

        const campos = Object.create(null);

        for (const nombre of CAMPOS) {

            const campo = formulario.elements.namedItem(nombre);

            if (!campo ||
                !(campo instanceof HTMLInputElement)) {
                return;
            }

            campos[nombre] = campo;
        }

        if (campos.activo.type !== "checkbox") {
            return;
        }

        formulario.dataset.restInicializado = "true";

        const textoOriginal = boton.textContent.trim();

        let enviando = false;
        let resultadoIncierto = false;

        function mostrarMensaje(texto) {

            mensaje.textContent = texto;
            mensaje.hidden = !texto;
        }

        function limpiarErrores() {

            formulario.querySelectorAll(
                "[data-rest-field-error]"
            ).forEach(elemento => elemento.remove());

            for (const campo of Object.values(campos)) {
                campo.removeAttribute("aria-invalid");
            }

            mostrarMensaje("");
        }

        function obtenerDatos() {

            const datos = {};

            for (const nombre of CAMPOS) {

                const campo = campos[nombre];

                datos[nombre] = nombre === "activo"
                    ? campo.checked
                    : campo.value.trim();
            }

            return datos;
        }

        function textoError(valor) {

            return Array.isArray(valor)
                ? valor.map(String).join(" ")
                : String(valor);
        }

        function mostrarErrorCampo(nombre, errores) {

            if (!CAMPOS.includes(nombre)) {
                return false;
            }

            const campo = campos[nombre];

            const contenedor = campo.closest(
                ".veterinarios-v3467-campo, " +
                ".veterinarios-v3467-estado"
            );

            if (!contenedor) {
                return false;
            }

            const elemento = document.createElement("div");

            elemento.className = "veterinarios-v17-error";

            elemento.setAttribute(
                "data-rest-field-error",
                nombre
            );

            elemento.setAttribute("role", "alert");

            elemento.textContent = textoError(errores);

            campo.setAttribute("aria-invalid", "true");

            contenedor.appendChild(elemento);

            return true;
        }

        function procesarError(error) {

            const datos = error?.data;

            if (error?.status === 400 &&
                datos &&
                typeof datos === "object" &&
                !Array.isArray(datos)) {

                const generales = [];

                for (const [nombre, errores] of
                    Object.entries(datos)) {

                    if (!mostrarErrorCampo(nombre, errores)) {
                        generales.push(textoError(errores));
                    }
                }

                mostrarMensaje(
                    generales.length
                        ? generales.join(" ")
                        : "Revise los campos indicados."
                );

                const primero = formulario.querySelector(
                    '[aria-invalid="true"]:not(:disabled)'
                );

                if (primero) primero.focus();

                return;
            }

            if (error?.status === 401 ||
                error?.status === 403) {

                mostrarMensaje(
                    "Sesion no autorizada. Verifique su acceso."
                );

                return;
            }

            if (error?.status === 409) {

                mostrarMensaje(
                    "Conflicto de datos. Revise el RUT " +
                    "y el registro profesional."
                );

                return;
            }

            if (error?.status === 404) {

                mostrarMensaje(
                    "El recurso solicitado no esta disponible."
                );

                return;
            }

            resultadoIncierto = true;

            mostrarMensaje(
                "No fue posible confirmar el guardado. " +
                "Regrese al listado y compruebe el resultado " +
                "antes de realizar otro intento."
            );
        }

        formulario.addEventListener(
            "submit",
            async function (evento) {

                evento.preventDefault();

                if (enviando || resultadoIncierto) {
                    return;
                }

                limpiarErrores();

                if (!formulario.reportValidity()) {
                    return;
                }

                enviando = true;
                boton.disabled = true;
                boton.textContent = "Guardando...";

                formulario.setAttribute("aria-busy", "true");

                let guardado = false;

                try {

                    const datos = obtenerDatos();

                    const veterinario = esEdicion
                        ? await api.actualizar(
                            idVeterinario,
                            datos
                        )
                        : await api.crear(datos);

                    if (!veterinario ||
                        !Number.isSafeInteger(veterinario.id) ||
                        veterinario.id < 1 ||
                        (esEdicion &&
                         veterinario.id !== idVeterinario)) {

                        throw new Error(
                            "Respuesta REST no valida."
                        );
                    }

                    const url = new URL(destino.href);

                    url.pathname = url.pathname.replace(
                        "/0/",
                        "/" + veterinario.id + "/"
                    );

                    guardado = true;

                    boton.textContent = esEdicion
                        ? "Veterinario actualizado"
                        : "Veterinario registrado";

                    global.location.assign(url.href);

                } catch (error) {

                    procesarError(error);

                } finally {

                    if (!guardado) {

                        enviando = false;

                        boton.disabled = resultadoIncierto;

                        boton.textContent = resultadoIncierto
                            ? "Verificar guardado"
                            : textoOriginal;

                        formulario.removeAttribute("aria-busy");
                    }
                }
            }
        );
    }

    if (document.readyState !== "complete") {

        global.addEventListener(
            "load",
            inicializar,
            { once: true }
        );

    } else {

        inicializar();
    }

})(window);
