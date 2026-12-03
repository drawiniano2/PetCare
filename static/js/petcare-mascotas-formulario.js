/* PETCARE_MASCOTAS_FORMULARIO_V1270 */

(function (global) {
    "use strict";

    const CAMPOS = Object.freeze([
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

    function inicializar() {

        const formulario = document.querySelector(
            'form[data-petcare-mascota-crear="true"], ' +
            'form[data-petcare-mascota-editar="true"]'
        );

        if (!formulario ||
            formulario.dataset.restInicializado === "true") {
            return;
        }

        const api = global.PetCareMascotas;

        if (!api ||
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
            formulario.dataset.petcareMascotaEditar === "true";

        const idMascota = esEdicion
            ? Number(formulario.dataset.mascotaId)
            : null;

        const rutaDetalle = formulario.dataset.rutaDetalle;

        if (!boton || !mensaje || !rutaDetalle ||
            !rutaDetalle.includes("/0/")) {
            return;
        }

        if (esEdicion &&
            (!Number.isSafeInteger(idMascota) ||
             idMascota < 1)) {
            return;
        }

        const destino = new URL(
            rutaDetalle,
            global.location.href
        );

        if (destino.origin !== global.location.origin ||
            !["http:", "https:"].includes(destino.protocol)) {
            return;
        }

        const campos = {};

        for (const nombre of CAMPOS) {

            const campo = formulario.elements.namedItem(nombre);

            if (!campo) {
                return;
            }

            campos[nombre] = campo;
        }

        const tutorOriginal = campos.tutor.value;

        if (esEdicion) {
            campos.tutor.disabled = true;
            campos.tutor.title =
                "La titularidad requiere una vinculacion autorizada.";
        }

        formulario.dataset.restInicializado = "true";

        const textoOriginal = boton.textContent.trim();

        let enviando = false;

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

                if (nombre === "activo") {
                    datos[nombre] = campo.checked;

                } else if (nombre === "tutor") {

                    datos[nombre] = esEdicion
                        ? tutorOriginal
                        : campo.value;

                } else {
                    datos[nombre] = campo.value.trim();
                }
            }

            for (const nombre of [
                "fecha_nacimiento",
                "microchip",
                "peso"
            ]) {
                if (datos[nombre] === "") {
                    datos[nombre] = null;
                }
            }

            return datos;
        }

        function textoError(valor) {
            return Array.isArray(valor)
                ? valor.map(String).join(" ")
                : String(valor);
        }

        function mostrarErrorCampo(nombre, errores) {

            const campo = campos[nombre];

            if (!campo) {
                return false;
            }

            const contenedor = campo.closest(
                ".mascota-v16-campo, .mascota-v16-estado"
            );

            if (!contenedor) {
                return false;
            }

            const elemento = document.createElement("span");

            elemento.className = "mascota-v16-error";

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

                    if (!CAMPOS.includes(nombre) ||
                        !mostrarErrorCampo(nombre, errores)) {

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

                if (primero) {
                    primero.focus();
                }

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
                    "Conflicto de datos. Revise la informacion."
                );

                return;
            }

            mostrarMensaje(
                "No fue posible confirmar el guardado. " +
                "Revise el listado antes de volver a guardar."
            );
        }

        formulario.addEventListener(
            "submit",
            async function (evento) {

                evento.preventDefault();

                if (enviando) {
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

                    const mascota = esEdicion
                        ? await api.actualizar(idMascota, datos)
                        : await api.crear(datos);

                    if (!mascota ||
                        !Number.isSafeInteger(mascota.id) ||
                        mascota.id < 1 ||
                        (esEdicion &&
                         mascota.id !== idMascota)) {

                        throw new Error(
                            "Respuesta REST no valida."
                        );
                    }

                    const url = new URL(destino.href);

                    url.pathname = url.pathname.replace(
                        "/0/",
                        "/" + mascota.id + "/"
                    );

                    guardado = true;

                    boton.textContent = esEdicion
                        ? "Mascota actualizada"
                        : "Mascota registrada";

                    global.location.assign(url.href);

                } catch (error) {

                    procesarError(error);

                } finally {

                    if (!guardado) {

                        enviando = false;
                        boton.disabled = false;
                        boton.textContent = textoOriginal;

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