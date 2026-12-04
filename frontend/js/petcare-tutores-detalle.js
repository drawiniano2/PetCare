/**
 * PetCare - Controlador REST Detalle Tutor
 * Version V1.3.92
 * PETCARE_TUTORES_DETALLE_V1392
 */

(function (global) {
    "use strict";

    const VERSION = "1.3.92";

    const selectores = {
        panel: "pc-tutor-detalle",
        estado: "pc-tutor-detalle-estado",
        nombre: "pc-tutor-nombre",
        rut: "pc-tutor-rut",
        activo: "pc-tutor-activo",
        telefono: "pc-tutor-telefono",
        correo: "pc-tutor-correo",
        direccion: "pc-tutor-direccion",
        fecha: "pc-tutor-fecha",
        editar: "pc-tutor-editar",
        mascotasTotal: "pc-tutor-mascotas-total",
        mascotas: "pc-tutor-mascotas"
    };

    let generacion = 0;
    let eventos = null;

    function elementos() {

        return Object.fromEntries(
            Object.entries(selectores).map(
                ([clave, id]) => [
                    clave,
                    document.getElementById(id)
                ]
            )
        );
    }

    function autorizado(identidad, accion) {

        const api = global.PetCareAPI;

        return Boolean(
            api &&
            api.version === "1.3.42" &&
            api.tieneSesion() &&
            api.tienePermiso(
                identidad,
                "tutores",
                accion
            )
        );
    }

    function identificador() {

        const url = new URL(global.location.href);
        const valores = url.searchParams.getAll("id");

        if (
            valores.length !== 1 ||
            !/^[1-9]\d*$/.test(valores[0])
        ) {
            throw new Error("Identificador invalido.");
        }

        const id = Number(valores[0]);

        if (!Number.isSafeInteger(id)) {
            throw new Error("Identificador fuera de rango.");
        }

        return id;
    }

    function texto(elemento, valor, defecto = "\u2014") {

        if (!elemento) {
            return;
        }

        elemento.textContent =
            valor === null ||
            valor === undefined ||
            String(valor).trim() === ""
                ? defecto
                : String(valor);
    }

    function mostrarEstado(e, mensaje) {
        texto(e.estado, mensaje);
    }

    function bloquearEdicion(e) {

        if (!e.editar) {
            return;
        }

        e.editar.removeAttribute("href");

        e.editar.setAttribute(
            "aria-disabled", "true"
        );

        e.editar.setAttribute(
            "tabindex", "-1"
        );
    }

    function limpiar() {

        generacion++;

        if (eventos) {
            eventos.abort();
            eventos = null;
        }

        const e = elementos();

        bloquearEdicion(e);

        texto(e.nombre, "Nombre del tutor");

        for (const campo of [
            "rut", "activo", "telefono",
            "correo", "direccion", "fecha",
            "mascotasTotal"
        ]) {
            texto(e[campo], null);
        }

        if (e.mascotas) {

            e.mascotas.replaceChildren();

            const aviso = document.createElement("p");

            aviso.className = "tutor-mascotas-vacio";

            aviso.textContent =
                "Consulta de mascotas pendiente.";

            e.mascotas.appendChild(aviso);
        }

        if (e.panel) {

            delete e.panel.dataset.tutorId;
            delete e.panel.dataset.restInicializado;

            e.panel.removeAttribute("aria-busy");
        }

        mostrarEstado(
            e,
            "Pendiente de autorizacion."
        );
    }

    function fechaLocal(valor) {

        if (!valor) {
            return "\u2014";
        }

        const fecha = new Date(valor);

        if (Number.isNaN(fecha.getTime())) {
            return "\u2014";
        }

        return new Intl.DateTimeFormat("es-CL", {
            timeZone: "America/Santiago",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(fecha);
    }

    function validarTutor(tutor, id) {

        if (
            !tutor ||
            typeof tutor !== "object" ||
            Array.isArray(tutor) ||
            tutor.id !== id ||
            typeof tutor.activo !== "boolean"
        ) {
            throw new Error("Respuesta de tutor invalida.");
        }

        for (const campo of [
            "nombre", "apellido", "rut",
            "telefono", "correo", "direccion",
            "fecha_registro"
        ]) {

            if (typeof tutor[campo] !== "string") {
                throw new Error(
                    "Campo de tutor invalido: " + campo
                );
            }
        }
    }

    function presentar(e, tutor) {

        texto(
            e.nombre,
            [tutor.nombre, tutor.apellido]
                .filter(Boolean)
                .join(" ")
        );

        texto(e.rut, tutor.rut);

        texto(
            e.activo,
            tutor.activo ? "Activo" : "Inactivo"
        );

        texto(e.telefono, tutor.telefono);
        texto(e.correo, tutor.correo);

        texto(
            e.direccion,
            tutor.direccion,
            "No registrada"
        );

        texto(
            e.fecha,
            fechaLocal(tutor.fecha_registro)
        );
    }

    function habilitarEdicion(
        e, identidad, id, actual
    ) {

        bloquearEdicion(e);

        if (!autorizado(identidad, "change")) {
            return;
        }

        const url = new URL(
            "tutor-formulario.html",
            global.location.href
        );

        if (
            url.origin !==
            new URL(global.location.href).origin
        ) {
            throw new Error("Destino no autorizado.");
        }

        url.searchParams.set("id", String(id));

        e.editar.removeAttribute("onclick");

        e.editar.setAttribute("href", url.href);

        e.editar.removeAttribute("aria-disabled");
        e.editar.removeAttribute("tabindex");

        e.editar.addEventListener(
            "click",
            function (evento) {

                evento.preventDefault();

                if (
                    actual !== generacion ||
                    !autorizado(identidad, "view") ||
                    !autorizado(identidad, "change")
                ) {

                    limpiar();
                    return;
                }

                global.location.assign(url.href);
            },
            { signal: eventos.signal }
        );
    }


    // PETCARE_TUTOR_MASCOTAS_ASOCIADAS_V1392

    function autorizadoMascotas(identidad) {

        return Boolean(
            autorizado(identidad, "view") &&
            global.PetCareAPI.tienePermiso(
                identidad,
                "mascotas",
                "view"
            )
        );
    }

    function avisoMascotas(e, mensaje) {

        e.mascotas.replaceChildren();

        texto(e.mascotasTotal, null);

        const aviso = document.createElement("p");

        aviso.className = "tutor-mascotas-vacio";

        aviso.textContent = mensaje;

        e.mascotas.appendChild(aviso);
    }

    function validarMascota(mascota, tutorId) {

        if (
            !mascota ||
            typeof mascota !== "object" ||
            !Number.isSafeInteger(mascota.id) ||
            mascota.id <= 0 ||
            mascota.tutor !== tutorId ||
            typeof mascota.nombre !== "string" ||
            typeof mascota.especie !== "string" ||
            typeof mascota.raza !== "string" ||
            typeof mascota.sexo !== "string" ||
            typeof mascota.activo !== "boolean"
        ) {

            throw new Error(
                "Mascota asociada no valida."
            );
        }
    }

    function tarjetaMascota(mascota) {

        const tarjeta = document.createElement("article");

        tarjeta.className = "tutor-mascota-card";

        const icono = document.createElement("div");

        icono.className = "tutor-mascota-icono";

        const simbolos = {
            PERRO: "\uD83D\uDC36",
            GATO: "\uD83D\uDC31",
            OTRO: "\uD83D\uDC3E"
        };

        icono.textContent =
            simbolos[mascota.especie] ||
            "\uD83D\uDC3E";

        icono.setAttribute("aria-hidden", "true");

        const informacion = document.createElement("div");

        informacion.className = "tutor-mascota-info";

        const nombre = document.createElement("h3");

        nombre.textContent = mascota.nombre;

        informacion.appendChild(nombre);

        const especies = {
            PERRO: "Perro",
            GATO: "Gato",
            OTRO: "Otro"
        };

        const sexos = {
            M: "Macho",
            H: "Hembra"
        };

        const peso = mascota.peso === null ||
            mascota.peso === undefined ||
            mascota.peso === ""
            ? "No registrado"
            : String(mascota.peso) + " kg";

        const datos = [
            ["Especie", especies[mascota.especie] || mascota.especie],
            ["Raza", mascota.raza || "No registrada"],
            ["Sexo", sexos[mascota.sexo] || mascota.sexo],
            ["Peso", peso],
            ["Estado", mascota.activo ? "Activo" : "Inactivo"]
        ];

        for (const [etiqueta, valor] of datos) {

            const parrafo = document.createElement("p");

            const titulo = document.createElement("strong");

            titulo.textContent = etiqueta + ": ";

            parrafo.appendChild(titulo);

            parrafo.appendChild(
                document.createTextNode(String(valor))
            );

            informacion.appendChild(parrafo);
        }

        tarjeta.appendChild(icono);
        tarjeta.appendChild(informacion);

        return tarjeta;
    }

    async function cargarMascotas(
        e, identidad, tutorId, actual
    ) {

        if (!autorizadoMascotas(identidad)) {

            avisoMascotas(
                e,
                "Sin permiso para consultar mascotas."
            );

            return false;
        }

        const cliente = global.PetCareMascotas;

        if (
            !cliente ||
            cliente.version !== "1.3.91" ||
            typeof cliente.listar !== "function"
        ) {

            avisoMascotas(
                e,
                "Cliente de mascotas no disponible."
            );

            return false;
        }

        avisoMascotas(
            e,
            "Consultando mascotas asociadas..."
        );

        try {

            let pagina = 1;
            let total = null;

            const registros = [];
            const identificadores = new Set();

            while (true) {

                if (
                    actual !== generacion ||
                    !autorizadoMascotas(identidad)
                ) {

                    if (actual === generacion) {

                        avisoMascotas(
                            e,
                            "Consulta no autorizada."
                        );
                    }

                    return false;
                }

                const respuesta = await cliente.listar({
                    tutor: tutorId,
                    pagina: pagina
                });

                if (actual !== generacion) {
                    return false;
                }

                if (!autorizadoMascotas(identidad)) {

                    avisoMascotas(
                        e,
                        "Consulta no autorizada."
                    );

                    return false;
                }

                if (
                    !respuesta ||
                    respuesta.pagina !== pagina ||
                    !Number.isSafeInteger(respuesta.total) ||
                    respuesta.total < 0 ||
                    !Array.isArray(respuesta.registros) ||
                    typeof respuesta.tieneSiguiente !== "boolean"
                ) {

                    throw new Error(
                        "Paginacion de mascotas no valida."
                    );
                }

                if (total === null) {
                    total = respuesta.total;
                }

                if (respuesta.total !== total) {

                    throw new Error(
                        "El listado de mascotas ha cambiado."
                    );
                }

                for (const mascota of respuesta.registros) {

                    validarMascota(mascota, tutorId);

                    if (identificadores.has(mascota.id)) {

                        throw new Error(
                            "Mascota duplicada."
                        );
                    }

                    identificadores.add(mascota.id);

                    registros.push(mascota);
                }

                if (registros.length > total) {

                    throw new Error(
                        "Total de mascotas inconsistente."
                    );
                }

                if (!respuesta.tieneSiguiente) {
                    break;
                }

                if (
                    respuesta.registros.length === 0 ||
                    registros.length >= total
                ) {

                    throw new Error(
                        "Paginacion inconsistente."
                    );
                }

                pagina++;

                if (pagina > total + 1) {

                    throw new Error(
                        "Limite de paginacion excedido."
                    );
                }
            }

            if (registros.length !== total) {

                throw new Error(
                    "Listado de mascotas incompleto."
                );
            }

            if (actual !== generacion) {
                return false;
            }

            if (!autorizadoMascotas(identidad)) {

                avisoMascotas(
                    e,
                    "Consulta no autorizada."
                );

                return false;
            }

            e.mascotas.replaceChildren();

            if (total === 0) {

                avisoMascotas(
                    e,
                    "Este tutor no tiene mascotas registradas."
                );

            } else {

                const fragmento =
                    document.createDocumentFragment();

                for (const mascota of registros) {

                    fragmento.appendChild(
                        tarjetaMascota(mascota)
                    );
                }

                e.mascotas.appendChild(fragmento);
            }

            texto(
                e.mascotasTotal,
                String(total) + " mascota(s)"
            );

            return true;

        } catch (error) {

            if (actual === generacion) {

                avisoMascotas(
                    e,
                    "No fue posible recuperar las mascotas."
                );
            }

            return false;
        }
    }

    async function inicializar(identidad) {

        limpiar();

        const actual = generacion;
        const e = elementos();

        if (
            !Object.values(e).every(Boolean) ||
            !autorizado(identidad, "view")
        ) {
            return false;
        }

        const tutores = global.PetCareTutores;

        if (
            !tutores ||
            tutores.version !== "1.3.70" ||
            typeof tutores.obtener !== "function"
        ) {

            mostrarEstado(
                e,
                "Cliente REST no disponible."
            );

            return false;
        }

        eventos = new AbortController();

        try {

            const id = identificador();

            e.panel.setAttribute("aria-busy", "true");

            mostrarEstado(
                e,
                "Consultando ficha del tutor..."
            );

            const tutor = await tutores.obtener(id);

            if (actual !== generacion) {
                return false;
            }

            if (!autorizado(identidad, "view")) {

                limpiar();
                return false;
            }

            validarTutor(tutor, id);

            presentar(e, tutor);

            habilitarEdicion(
                e, identidad, id, actual
            );

            const mascotasCargadas =
                await cargarMascotas(
                    e, identidad, id, actual
                );

            if (actual !== generacion) {
                return false;
            }

            if (!autorizado(identidad, "view")) {

                limpiar();

                return false;
            }

            e.panel.dataset.tutorId = String(id);

            e.panel.dataset.restInicializado = "true";

            mostrarEstado(
                e,
                mascotasCargadas
                    ? "Ficha y mascotas recuperadas."
                    : "Ficha recuperada. Mascotas no disponibles."
            );

            return true;

        } catch (error) {

            if (actual === generacion) {

                limpiar();

                mostrarEstado(
                    e,
                    "No fue posible recuperar la ficha."
                );
            }

            return false;

        } finally {

            if (actual === generacion) {

                e.panel.removeAttribute("aria-busy");
            }
        }
    }

    global.PetCareTutoresDetalle = Object.freeze({
        version: VERSION,
        cargar: inicializar,
        limpiar: limpiar
    });

})(window);
