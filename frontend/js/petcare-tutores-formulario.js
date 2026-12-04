/*
 * PetCare - Version V1.3.78
 * PETCARE_TUTORES_FORMULARIO_V1378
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

    let generacion = 0;
    let controlador = null;

    function limpiar() {

        generacion += 1;

        if (controlador) {
            controlador.abort();
            controlador = null;
        }

        const formulario = document.getElementById(
            "pc-tutor-formulario"
        );

        if (!formulario) {
            return;
        }

        formulario.reset();

        CAMPOS.forEach(nombre => {

            const campo = formulario.elements.namedItem(nombre);

            if (!campo) {
                return;
            }

            campo.disabled = true;
            campo.removeAttribute("aria-invalid");

            if (nombre === "activo") {
                campo.checked = true;
            } else {
                campo.value = "";
            }
        });

        formulario.querySelectorAll(
            "[data-rest-field-error]"
        ).forEach(elemento => elemento.remove());

        formulario.dataset.petcareTutorCrear = "false";
        formulario.dataset.petcareTutorEditar = "false";
        formulario.dataset.petcareTutorRest = "false";

        delete formulario.dataset.tutorId;
        delete formulario.dataset.restInicializado;

        formulario.removeAttribute("aria-busy");

        const boton = formulario.querySelector(
            'button[type="submit"]'
        );

        if (boton) {
            boton.disabled = true;
            boton.textContent = "Guardar";
        }

        const mensaje = formulario.querySelector(
            "[data-rest-form-mensaje]"
        );

        if (mensaje) {
            mensaje.textContent = "";
            mensaje.hidden = true;
        }

        const estado = document.getElementById(
            "pc-tutor-form-estado"
        );

        if (estado) {
            estado.textContent = "Formulario no habilitado.";
        }

        const titulo = document.getElementById(
            "pc-tutor-titulo"
        );

        if (titulo) {
            titulo.textContent = "Formulario de tutor";
        }
    }

    async function inicializar(identidad) {

        limpiar();

        const actual = generacion;

        const api = global.PetCareAPI;
        const tutores = global.PetCareTutores;

        const formulario = document.getElementById(
            "pc-tutor-formulario"
        );

        if (!formulario) {
            return false;
        }

        const boton = formulario.querySelector(
            'button[type="submit"]'
        );

        const mensaje = formulario.querySelector(
            "[data-rest-form-mensaje]"
        );

        const estado = document.getElementById(
            "pc-tutor-form-estado"
        );

        const titulo = document.getElementById(
            "pc-tutor-titulo"
        );

        if (!boton || !mensaje || !estado || !titulo) {
            return false;
        }

        const parametros = new URL(
            global.location.href
        ).searchParams;

        const identificadores = parametros.getAll("id");

        const esEdicion = identificadores.length > 0;

        const identificador = esEdicion
            ? identificadores[0]
            : null;

        const idTutor = esEdicion
            ? Number(identificador)
            : null;

        const idValido = !esEdicion || (
            identificadores.length === 1 &&
            /^[1-9][0-9]*$/.test(identificador) &&
            Number.isSafeInteger(idTutor) &&
            idTutor > 0
        );

        const permiso = esEdicion ? "change" : "add";

        function autorizado() {

            return Boolean(
                actual === generacion &&
                api &&
                api.version === "1.3.42" &&
                api.tieneSesion() &&
                api.tienePermiso(
                    identidad, "tutores", permiso
                ) &&
                (
                    !esEdicion ||
                    api.tienePermiso(
                        identidad, "tutores", "view"
                    )
                )
            );
        }

        if (!idValido) {
            estado.textContent = "Identificador invalido.";
            return false;
        }

        if (
            !tutores ||
            tutores.version !== "1.3.70" ||
            !autorizado()
        ) {
            estado.textContent = "Formulario no autorizado.";
            return false;
        }

        for (const nombre of CAMPOS) {

            if (!formulario.elements.namedItem(nombre)) {
                estado.textContent = "Formulario incompleto.";
                return false;
            }
        }

        estado.textContent = "Preparando formulario...";

        if (esEdicion) {

            try {

                const tutor = await tutores.obtener(idTutor);

                if (!autorizado()) {
                    return false;
                }

                if (
                    !tutor ||
                    tutor.id !== idTutor ||
                    typeof tutor.activo !== "boolean"
                ) {
                    throw new Error("Respuesta REST invalida.");
                }

                for (const nombre of CAMPOS) {

                    if (
                        nombre !== "activo" &&
                        typeof tutor[nombre] !== "string"
                    ) {
                        throw new Error("Campo REST invalido.");
                    }
                }

                CAMPOS.forEach(nombre => {

                    const campo =
                        formulario.elements.namedItem(nombre);

                    if (nombre === "activo") {
                        campo.checked = tutor[nombre];
                    } else {
                        campo.value = tutor[nombre];
                    }
                });

            } catch {

                if (actual === generacion) {
                    limpiar();
                    estado.textContent =
                        "No fue posible recuperar el tutor.";
                }

                return false;
            }
        }

        if (!autorizado()) {
            return false;
        }

        controlador = new AbortController();

        formulario.dataset.restInicializado = "true";
        formulario.dataset.petcareTutorRest = "true";

        formulario.dataset.petcareTutorCrear =
            String(!esEdicion);

        formulario.dataset.petcareTutorEditar =
            String(esEdicion);

        if (esEdicion) {
            formulario.dataset.tutorId = String(idTutor);
        }

        titulo.textContent = esEdicion
            ? "Editar tutor"
            : "Nuevo tutor";

        boton.textContent = esEdicion
            ? "Guardar cambios"
            : "Registrar tutor";

        const textoOriginal = boton.textContent;

        CAMPOS.forEach(nombre => {
            formulario.elements.namedItem(nombre).disabled = false;
        });

        boton.disabled = false;
        estado.textContent = "Formulario disponible.";

        let enviando = false;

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

                if (!autorizado()) {

                    if (actual === generacion) {
                        limpiar();
                    }

                    return;
                }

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

                    if (!autorizado()) {
                        return;
                    }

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

                    global.location.assign(
                        new URL(
                            "tutores.html",
                            global.location.href
                        ).href
                    );

                } catch (error) {

                    if (autorizado()) {
                        procesarError(error);
                    } else if (actual === generacion) {
                        limpiar();
                    }

                } finally {

                    if (!registrado && autorizado()) {

                        enviando = false;
                        boton.disabled = false;
                        boton.textContent = textoOriginal;

                        formulario.removeAttribute(
                            "aria-busy"
                        );

                    }

                }

            },
            { signal: controlador.signal }
        );

        return true;

    }

    global.PetCareTutoresFormulario = Object.freeze({
        version: "1.3.78",
        cargar: inicializar,
        limpiar: limpiar
    });

})(window);
