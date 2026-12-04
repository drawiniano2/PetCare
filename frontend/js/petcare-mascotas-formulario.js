/* PETCARE_MASCOTAS_FORMULARIO_V13104 */

(function (global) {

    "use strict";

    const VERSION = "1.3.104";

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

    let generacion = 0;
    let controlador = null;

    function idValido(valor) {

        return Number.isSafeInteger(valor) &&
            valor > 0;
    }

    function limpiar() {

        generacion += 1;

        if (controlador) {
            controlador.abort();
            controlador = null;
        }

        const formulario = document.getElementById(
            "pc-mascota-formulario"
        );

        if (!formulario) {
            return;
        }

        formulario.reset();

        for (const nombre of CAMPOS) {

            const campo =
                formulario.elements.namedItem(nombre);

            if (!campo) {
                continue;
            }

            campo.disabled = true;
            campo.removeAttribute("aria-invalid");

            if (nombre === "activo") {

                campo.checked = true;

            } else if (nombre === "tutor") {

                const opcion =
                    document.createElement("option");

                opcion.value = "";
                opcion.textContent = "Seleccione un tutor";

                campo.replaceChildren(opcion);
                campo.value = "";
                campo.removeAttribute("title");

            } else {

                campo.value = "";
            }
        }

        formulario.querySelectorAll(
            "[data-rest-field-error]"
        ).forEach(elemento => elemento.remove());

        formulario.dataset.petcareMascotaRest = "false";
        formulario.dataset.petcareMascotaCrear = "false";
        formulario.dataset.petcareMascotaEditar = "false";

        delete formulario.dataset.mascotaId;
        delete formulario.dataset.restInicializado;

        formulario.removeAttribute("aria-busy");

        const boton = document.getElementById(
            "pc-mascota-guardar"
        );

        const mensaje = document.getElementById(
            "pc-mascota-form-mensaje"
        );

        const estado = document.getElementById(
            "pc-mascota-form-estado"
        );

        const titulo = document.getElementById(
            "pc-mascota-titulo"
        );

        if (boton) {
            boton.disabled = true;
            boton.textContent = "Guardar";
        }

        if (mensaje) {
            mensaje.textContent = "";
            mensaje.hidden = true;
        }

        if (estado) {
            estado.textContent =
                "Formulario no habilitado.";
        }

        if (titulo) {
            titulo.textContent =
                "Formulario de mascota";
        }
    }

    async function inicializar(identidad) {

        limpiar();

        const actual = generacion;

        const api = global.PetCareAPI;
        const mascotas = global.PetCareMascotas;
        const tutores = global.PetCareTutores;

        const formulario = document.getElementById(
            "pc-mascota-formulario"
        );

        const boton = document.getElementById(
            "pc-mascota-guardar"
        );

        const mensaje = document.getElementById(
            "pc-mascota-form-mensaje"
        );

        const estado = document.getElementById(
            "pc-mascota-form-estado"
        );

        const titulo = document.getElementById(
            "pc-mascota-titulo"
        );

        if (!formulario || !boton ||
            !mensaje || !estado || !titulo) {

            return false;
        }

        const parametros = new URL(
            global.location.href
        ).searchParams;

        const identificadores =
            parametros.getAll("id");

        const esEdicion =
            identificadores.length > 0;

        const idMascota = esEdicion
            ? Number(identificadores[0])
            : null;

        if (esEdicion && (
            identificadores.length !== 1 ||
            !/^[1-9][0-9]*$/.test(identificadores[0]) ||
            !idValido(idMascota)
        )) {

            estado.textContent =
                "Identificador de mascota invalido.";

            return false;
        }

        function autorizado() {

            return Boolean(
                actual === generacion &&
                api &&
                api.version === "1.3.42" &&
                api.tieneSesion() &&
                api.tienePermiso(
                    identidad,
                    "mascotas",
                    esEdicion ? "change" : "add"
                ) &&
                (
                    esEdicion
                        ? api.tienePermiso(
                            identidad,
                            "mascotas",
                            "view"
                        )
                        : api.tienePermiso(
                            identidad,
                            "tutores",
                            "view"
                        )
                )
            );
        }

        function verificarAutorizacion() {

            if (!autorizado()) {

                throw new Error(
                    "Sesion o permiso no disponible."
                );
            }
        }

        if (!mascotas ||
            mascotas.version !== "1.3.91" ||
            typeof mascotas.obtener !== "function" ||
            typeof mascotas.crear !== "function" ||
            typeof mascotas.actualizar !== "function" ||
            !autorizado()) {

            estado.textContent =
                "Formulario no autorizado.";

            return false;
        }

        if (!esEdicion && (
            !tutores ||
            tutores.version !== "1.3.70" ||
            typeof tutores.listar !== "function"
        )) {

            estado.textContent =
                "Cliente de tutores no disponible.";

            return false;
        }

        const campos = {};

        for (const nombre of CAMPOS) {

            const campo =
                formulario.elements.namedItem(nombre);

            if (!campo) {

                estado.textContent =
                    "Formulario incompleto.";

                return false;
            }

            campos[nombre] = campo;
        }

        let tutorOriginal = null;

        const tutoresPermitidos = new Set();

        function agregarTutor(id, nombre) {

            if (!idValido(id) ||
                typeof nombre !== "string" ||
                !nombre.trim() ||
                tutoresPermitidos.has(id)) {

                throw new Error(
                    "Respuesta de tutor invalida."
                );
            }

            const opcion =
                document.createElement("option");

            opcion.value = String(id);
            opcion.textContent = nombre.trim();

            campos.tutor.appendChild(opcion);

            tutoresPermitidos.add(id);
        }

        async function cargarTutores() {

            let pagina = 1;
            let total = null;

            while (true) {

                verificarAutorizacion();

                const respuesta = await tutores.listar({
                    pagina: pagina,
                    activo: true,
                    orden: "apellido,nombre"
                });

                verificarAutorizacion();

                if (!respuesta ||
                    respuesta.pagina !== pagina ||
                    !Number.isSafeInteger(respuesta.total) ||
                    respuesta.total < 0 ||
                    !Array.isArray(respuesta.registros) ||
                    typeof respuesta.tieneSiguiente !== "boolean") {

                    throw new Error(
                        "Paginacion de tutores invalida."
                    );
                }

                if (total === null) {
                    total = respuesta.total;
                }

                if (total !== respuesta.total) {

                    throw new Error(
                        "El catalogo de tutores cambio."
                    );
                }

                for (const tutor of respuesta.registros) {

                    if (!tutor ||
                        tutor.activo !== true ||
                        typeof tutor.nombre !== "string" ||
                        typeof tutor.apellido !== "string") {

                        throw new Error(
                            "Tutor activo no valido."
                        );
                    }

                    agregarTutor(
                        tutor.id,
                        tutor.nombre + " " + tutor.apellido
                    );
                }

                if (tutoresPermitidos.size > total) {

                    throw new Error(
                        "Total de tutores inconsistente."
                    );
                }

                if (!respuesta.tieneSiguiente) {
                    break;
                }

                if (!respuesta.registros.length ||
                    tutoresPermitidos.size >= total) {

                    throw new Error(
                        "Paginacion inconsistente."
                    );
                }

                pagina += 1;
            }

            if (tutoresPermitidos.size !== total) {

                throw new Error(
                    "Catalogo de tutores incompleto."
                );
            }
        }

        async function cargarMascota() {

            const mascota = await mascotas.obtener(
                idMascota
            );

            verificarAutorizacion();

            if (!mascota ||
                mascota.id !== idMascota ||
                !idValido(mascota.tutor) ||
                typeof mascota.activo !== "boolean" ||
                typeof mascota.tutor_nombre_completo !== "string" ||
                !["PERRO", "GATO", "OTRO"].includes(
                    mascota.especie
                ) ||
                !["M", "H"].includes(mascota.sexo)) {

                throw new Error(
                    "Respuesta de mascota invalida."
                );
            }

            for (const nombre of CAMPOS) {

                if (nombre === "tutor" ||
                    nombre === "activo") {
                    continue;
                }

                const valor = mascota[nombre];

                const admiteNull = [
                    "fecha_nacimiento",
                    "microchip",
                    "peso"
                ].includes(nombre);

                if (valor === null && admiteNull) {
                    continue;
                }

                if (typeof valor !== "string") {

                    throw new Error(
                        "Campo REST invalido: " + nombre
                    );
                }
            }

            tutorOriginal = mascota.tutor;

            agregarTutor(
                tutorOriginal,
                mascota.tutor_nombre_completo
            );

            for (const nombre of CAMPOS) {

                if (nombre === "activo") {

                    campos[nombre].checked =
                        mascota[nombre];

                } else {

                    campos[nombre].value =
                        String(mascota[nombre] ?? "");
                }
            }

            campos.tutor.title =
                "La titularidad requiere una vinculacion autorizada.";
        }

        estado.textContent =
            "Preparando formulario...";

        formulario.setAttribute(
            "aria-busy", "true"
        );

        try {

            if (esEdicion) {

                await cargarMascota();

            } else {

                await cargarTutores();
            }

            verificarAutorizacion();

        } catch {

            if (actual === generacion) {

                limpiar();

                estado.textContent =
                    "No fue posible preparar el formulario.";
            }

            return false;
        }

        formulario.removeAttribute("aria-busy");

        if (!esEdicion && !tutoresPermitidos.size) {

            estado.textContent =
                "No existen tutores activos disponibles.";

            return false;
        }

        controlador = new AbortController();

        formulario.dataset.restInicializado = "true";
        formulario.dataset.petcareMascotaRest = "true";

        formulario.dataset.petcareMascotaCrear =
            String(!esEdicion);

        formulario.dataset.petcareMascotaEditar =
            String(esEdicion);

        if (esEdicion) {

            formulario.dataset.mascotaId =
                String(idMascota);
        }

        titulo.textContent = esEdicion
            ? "Editar mascota"
            : "Nueva mascota";

        const textoBoton = esEdicion
            ? "Guardar cambios"
            : "Registrar mascota";

        boton.textContent = textoBoton;

        for (const nombre of CAMPOS) {

            campos[nombre].disabled =
                esEdicion && nombre === "tutor";
        }

        boton.disabled = false;

        estado.textContent =
            "Formulario disponible.";

        let enviando = false;
        let bloqueado = false;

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
                        : Number(campo.value);

                } else {

                    datos[nombre] = campo.value.trim();
                }
            }

            if (!idValido(datos.tutor) ||
                !tutoresPermitidos.has(datos.tutor)) {

                throw new Error(
                    "Seleccione un tutor autorizado."
                );
            }

            if (!datos.nombre ||
                !["PERRO", "GATO", "OTRO"].includes(
                    datos.especie
                ) ||
                !["M", "H"].includes(datos.sexo)) {

                throw new Error(
                    "Complete los campos obligatorios."
                );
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

            if (datos.peso !== null &&
                (
                    !/^[0-9]{1,4}(\.[0-9]{1,2})?$/.test(
                        datos.peso
                    ) ||
                    Number(datos.peso) < 0.01 ||
                    Number(datos.peso) > 9999.99
                )) {

                throw new Error(
                    "El peso debe tener hasta dos decimales."
                );
            }

            if (datos.microchip !== null &&
                datos.microchip.length > 30) {

                throw new Error(
                    "Microchip demasiado extenso."
                );
            }

            if (datos.fecha_nacimiento !== null) {

                const partes = new Intl.DateTimeFormat(
                    "en-CA",
                    {
                        timeZone: "America/Santiago",
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit"
                    }
                ).formatToParts(new Date());

                const fecha = tipo =>
                    partes.find(p => p.type === tipo).value;

                const hoy = [
                    fecha("year"),
                    fecha("month"),
                    fecha("day")
                ].join("-");

                if (datos.fecha_nacimiento > hoy) {

                    throw new Error(
                        "La fecha de nacimiento no puede ser futura."
                    );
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

            const elemento =
                document.createElement("span");

            elemento.className = "mascota-v16-error";

            elemento.setAttribute(
                "data-rest-field-error",
                nombre
            );

            elemento.setAttribute("role", "alert");

            elemento.textContent =
                textoError(errores);

            campo.setAttribute(
                "aria-invalid", "true"
            );

            contenedor.appendChild(elemento);

            return true;
        }

        function bloquearGuardado(texto) {

            bloqueado = true;

            boton.disabled = true;

            boton.textContent =
                "Guardado bloqueado";

            for (const campo of Object.values(campos)) {

                campo.disabled = true;
            }

            mostrarMensaje(texto);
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

                        generales.push(
                            textoError(errores)
                        );
                    }
                }

                mostrarMensaje(
                    generales.length
                        ? generales.join(" ")
                        : "Revise los campos indicados."
                );

                const primero =
                    formulario.querySelector(
                        '[aria-invalid="true"]:not(:disabled)'
                    );

                if (primero) {
                    primero.focus();
                }

                return;
            }

            if (error?.status === 401 ||
                error?.status === 403) {

                limpiar();

                estado.textContent =
                    "Sesion no autorizada.";

                return;
            }

            if (error?.status === 409) {

                bloquearGuardado(
                    "Conflicto de datos. Revise el listado."
                );

                return;
            }

            bloquearGuardado(
                "No fue posible confirmar el guardado. " +
                "Revise el listado antes de volver a registrar."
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

                if (enviando || bloqueado) {
                    return;
                }

                limpiarErrores();

                if (!formulario.reportValidity()) {
                    return;
                }

                let datos;

                try {

                    datos = obtenerDatos();

                } catch (error) {

                    mostrarMensaje(error.message);

                    return;
                }

                enviando = true;

                boton.disabled = true;
                boton.textContent = "Guardando...";

                formulario.setAttribute(
                    "aria-busy", "true"
                );

                for (const campo of Object.values(campos)) {

                    campo.disabled = true;
                }

                let guardado = false;

                try {

                    const mascota = esEdicion
                        ? await mascotas.actualizar(
                            idMascota, datos
                        )
                        : await mascotas.crear(datos);

                    verificarAutorizacion();

                    if (!mascota ||
                        !idValido(mascota.id) ||
                        mascota.tutor !== datos.tutor ||
                        (esEdicion &&
                         mascota.id !== idMascota)) {

                        throw new Error(
                            "Respuesta de guardado invalida."
                        );
                    }

                    guardado = true;

                    boton.textContent = esEdicion
                        ? "Mascota actualizada"
                        : "Mascota registrada";

                    global.location.assign(
                        new URL(
                            "mascotas.html",
                            global.location.href
                        ).href
                    );

                } catch (error) {

                    if (actual !== generacion) {
                        return;
                    }

                    if (!autorizado()) {

                        limpiar();

                    } else {

                        procesarError(error);
                    }

                } finally {

                    if (actual === generacion) {

                        formulario.removeAttribute(
                            "aria-busy"
                        );

                        if (!guardado &&
                            !bloqueado &&
                            autorizado()) {

                            enviando = false;

                            boton.disabled = false;
                            boton.textContent = textoBoton;

                            for (const nombre of CAMPOS) {

                                campos[nombre].disabled =
                                    esEdicion &&
                                    nombre === "tutor";
                            }
                        }
                    }
                }
            },
            { signal: controlador.signal }
        );

        return true;
    }

    global.PetCareMascotasFormulario = Object.freeze({

        version: VERSION,
        cargar: inicializar,
        limpiar: limpiar
    });

})(window);
