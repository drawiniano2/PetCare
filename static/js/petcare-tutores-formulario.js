/*
 * PetCare - Version V1.2.52
 * PETCARE_TUTORES_FORMULARIO_V1252
 * Registro y edicion de tutores mediante REST y JWT.
 */

(function (global) {

    "use strict";

    const CAMPOS = Object.freeze([
        "rut",
        "nombre",
        "apellido",
        "telefono",
        "correo",
        "direccion",
        "activo"
    ]);

    function inicializar() {

        const formulario = document.querySelector(
            'form[data-petcare-tutor-crear="true"], ' +
            'form[data-petcare-tutor-editar="true"]'
        );

        if (!formulario) {
            return;
        }

        if (formulario.dataset.restInicializado === "true") {
            return;
        }

        const boton = formulario.querySelector(
            'button[type="submit"]'
        );

        const mensaje = formulario.querySelector(
            "[data-rest-form-mensaje]"
        );

        const cancelar = formulario.querySelector(
            "a.tutor-btn-secondary"
        );

        if (!boton || !mensaje || !cancelar) {
            return;
        }

        formulario.dataset.restInicializado = "true";

        const esEdicion =
            formulario.dataset.petcareTutorEditar === "true";

        const idTutor = esEdicion
            ? Number(formulario.dataset.tutorId)
            : null;

        const idValido = !esEdicion || (
            Number.isSafeInteger(idTutor) &&
            idTutor > 0
        );

        let enviando = false;

        const textoOriginal = boton.textContent.trim();

        function mostrarMensaje(texto) {

            mensaje.textContent = texto;
            mensaje.hidden = !texto;

        }

        function limpiarErrores() {

            formulario.querySelectorAll(
                "[data-rest-field-error]"
            ).forEach(elemento => elemento.remove());

            CAMPOS.forEach(nombre => {

                const campo = formulario.elements.namedItem(
                    nombre
                );

                if (campo) {
                    campo.removeAttribute("aria-invalid");
                }

            });

            mostrarMensaje("");

        }

        function obtenerDatos() {

            const datos = {};

            CAMPOS.forEach(nombre => {

                const campo = formulario.elements.namedItem(
                    nombre
                );

                if (!campo) {
                    throw new Error(
                        "Campo no disponible: " + nombre
                    );
                }

                datos[nombre] = nombre === "activo"
                    ? campo.checked
                    : campo.value.trim();

            });

            return datos;

        }

        function mostrarErrorCampo(nombre, errores) {

            const campo = formulario.elements.namedItem(
                nombre
            );

            if (!campo) {
                return false;
            }

            const contenedor = campo.closest(
                ".tutor-form-field"
            );

            if (!contenedor) {
                return false;
            }

            const elemento = document.createElement("div");

            elemento.className = "tutor-field-error";

            elemento.setAttribute(
                "data-rest-field-error",
                nombre
            );

            elemento.setAttribute("role", "alert");

            elemento.textContent = (
                Array.isArray(errores)
                    ? errores.map(String).join(" ")
                    : String(errores)
            );

            campo.setAttribute("aria-invalid", "true");

            contenedor.appendChild(elemento);

            return true;

        }

        function procesarError(error) {

            const datos = error?.data;

            if (
                error?.status === 400 &&
                datos &&
                typeof datos === "object" &&
                !Array.isArray(datos)
            ) {

                const generales = [];

                Object.entries(datos).forEach(
                    ([nombre, errores]) => {

                        if (
                            CAMPOS.includes(nombre) &&
                            mostrarErrorCampo(nombre, errores)
                        ) {
                            return;
                        }

                        generales.push(
                            Array.isArray(errores)
                                ? errores.map(String).join(" ")
                                : String(errores)
                        );

                    }
                );

                mostrarMensaje(
                    generales.length
                        ? generales.join(" ")
                        : "Revise los campos indicados."
                );

                const primero = formulario.querySelector(
                    '[aria-invalid="true"]'
                );

                if (primero) {
                    primero.focus();
                }

                return;

            }

            if (error?.status === 401 ||
                error?.status === 403) {

                mostrarMensaje(
                    "Sesion no autorizada. " +
                    "Verifique su acceso al sistema."
                );

                return;

            }

            if (error?.status === 409) {

                mostrarMensaje(
                    "Existe un conflicto con los datos. " +
                    "Revise el listado antes de continuar."
                );

                return;

            }

            mostrarMensaje(
                (esEdicion
                    ? "No fue posible confirmar la actualizacion. "
                    : "No fue posible confirmar el registro. "
                ) +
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

                if (!idValido) {
                    mostrarMensaje(
                        "Identificador de tutor invalido."
                    );
                    return;
                }

                if (!formulario.reportValidity()) {
                    return;
                }

                enviando = true;

                boton.disabled = true;
                boton.textContent = "Guardando...";

                formulario.setAttribute(
                    "aria-busy",
                    "true"
                );

                let registrado = false;

                try {

                    if (
                        !global.PetCareTutores ||
                        typeof global.PetCareTutores[
                            esEdicion ? "actualizar" : "crear"
                        ] !== "function"
                    ) {
                        throw new Error(
                            "Cliente REST no disponible."
                        );
                    }

                    const datos = obtenerDatos();

                    const tutor = esEdicion
                        ? await global.PetCareTutores.actualizar(
                            idTutor,
                            datos
                        )
                        : await global.PetCareTutores.crear(
                            datos
                        );

                    if (
                        !tutor ||
                        !Number.isSafeInteger(tutor.id) ||
                        tutor.id < 1 ||
                        (esEdicion && tutor.id !== idTutor)
                    ) {
                        throw new Error(
                            "Respuesta REST no valida."
                        );
                    }

                    registrado = true;

                    boton.textContent = esEdicion
                        ? "Tutor actualizado"
                        : "Tutor registrado";

                    global.location.assign(cancelar.href);

                } catch (error) {

                    procesarError(error);

                } finally {

                    if (!registrado) {

                        enviando = false;
                        boton.disabled = false;
                        boton.textContent = textoOriginal;

                        formulario.removeAttribute(
                            "aria-busy"
                        );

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
