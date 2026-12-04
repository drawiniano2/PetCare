/* PETCARE_MASCOTAS_DETALLE_V13113 */

(function (global) {
    "use strict";

    const VERSION = "1.3.113";

    const campos = [
        "nombre",
        "identidad",
        "estado",
        "fecha_nacimiento",
        "edad_mascota",
        "peso",
        "color",
        "microchip",
        "fecha_registro",
        "tutor_nombre_completo",
        "observaciones"
    ];

    let generacion = 0;
    let eventos = null;

    function elementos() {

        const panel = document.getElementById(
            "pc-mascota-detalle"
        );

        return {
            panel,
            estado: document.getElementById(
                "pc-mascota-detalle-estado"
            ),
            editar: document.getElementById(
                "pc-mascota-editar"
            ),
            verTutor: document.getElementById(
                "pc-mascota-ver-tutor"
            ),
            rut: document.getElementById(
                "pc-mascota-tutor-rut"
            ),
            correo: document.getElementById(
                "pc-mascota-tutor-correo"
            ),
            telefono: document.getElementById(
                "pc-mascota-tutor-telefono"
            ),
            campos: Object.fromEntries(
                campos.map(campo => [
                    campo,
                    panel ? panel.querySelector(
                        '[data-rest-campo="' + campo + '"]'
                    ) : null
                ])
            )
        };
    }

    function autorizado(identidad, recurso, accion) {

        const api = global.PetCareAPI;

        return Boolean(
            api &&
            api.version === "1.3.42" &&
            api.tieneSesion() &&
            api.tienePermiso(
                identidad, recurso, accion
            )
        );
    }

    function identificador() {

        const valores = new URL(
            global.location.href
        ).searchParams.getAll("id");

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

    function bloquear(enlace) {

        if (!enlace) {
            return;
        }

        enlace.removeAttribute("href");
        enlace.setAttribute("aria-disabled", "true");
        enlace.setAttribute("tabindex", "-1");
    }

    function limpiar() {

        generacion++;

        if (eventos) {
            eventos.abort();
            eventos = null;
        }

        const e = elementos();

        bloquear(e.editar);
        bloquear(e.verTutor);

        for (const campo of campos) {
            texto(e.campos[campo], null);
        }

        texto(e.campos.nombre, "Ficha de mascota");

        texto(
            e.campos.identidad,
            "Especie \u00b7 Raza \u00b7 Sexo"
        );

        texto(e.campos.estado, "Pendiente");

        texto(
            e.campos.tutor_nombre_completo,
            "Tutor no consultado"
        );

        texto(e.rut, null);
        texto(e.correo, null);
        texto(e.telefono, null);

        if (e.panel) {

            e.panel.dataset.petcareMascotaDetalle = "false";

            delete e.panel.dataset.mascotaId;
            delete e.panel.dataset.restInicializado;

            e.panel.removeAttribute("aria-busy");
        }

        texto(e.estado, "Pendiente de autorizacion.");
    }

    function fechaNacimiento(valor) {

        if (
            typeof valor !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(valor)
        ) {
            return "\u2014";
        }

        return valor.split("-").reverse().join("/");
    }

    function fechaRegistro(valor) {

        const fecha = new Date(valor);

        if (
            !valor ||
            Number.isNaN(fecha.getTime())
        ) {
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

    function validarMascota(mascota, id) {

        if (
            !mascota ||
            typeof mascota !== "object" ||
            Array.isArray(mascota) ||
            mascota.id !== id ||
            !Number.isSafeInteger(mascota.tutor) ||
            mascota.tutor <= 0 ||
            typeof mascota.activo !== "boolean"
        ) {
            throw new Error("Respuesta de mascota invalida.");
        }

        for (const campo of [
            "nombre",
            "especie",
            "especie_display",
            "raza",
            "sexo",
            "sexo_display",
            "color",
            "observaciones",
            "fecha_registro",
            "tutor_nombre_completo"
        ]) {

            if (typeof mascota[campo] !== "string") {
                throw new Error("Campo invalido: " + campo);
            }
        }

        for (const campo of [
            "fecha_nacimiento",
            "microchip",
            "edad_mascota"
        ]) {

            if (
                mascota[campo] !== null &&
                typeof mascota[campo] !== "string"
            ) {
                throw new Error("Campo invalido: " + campo);
            }
        }

        if (
            mascota.peso !== null &&
            (
                !["string", "number"].includes(
                    typeof mascota.peso
                ) ||
                !Number.isFinite(Number(mascota.peso)) ||
                Number(mascota.peso) <= 0
            )
        ) {
            throw new Error("Peso invalido.");
        }
    }

    function presentar(e, mascota) {

        const c = e.campos;

        texto(c.nombre, mascota.nombre);

        texto(
            c.identidad,
            [
                mascota.especie_display,
                mascota.raza || "Sin raza registrada",
                mascota.sexo_display
            ].join(" \u00b7 ")
        );

        texto(
            c.estado,
            mascota.activo ? "Activa" : "Inactiva"
        );

        texto(
            c.fecha_nacimiento,
            fechaNacimiento(mascota.fecha_nacimiento)
        );

        texto(c.edad_mascota, mascota.edad_mascota);

        texto(
            c.peso,
            mascota.peso === null
                ? null
                : mascota.peso + " kg"
        );

        texto(c.color, mascota.color);
        texto(c.microchip, mascota.microchip);

        texto(
            c.fecha_registro,
            fechaRegistro(mascota.fecha_registro)
        );

        texto(
            c.observaciones,
            mascota.observaciones,
            "Sin observaciones"
        );
    }

    function habilitar(
        enlace, pagina, id, identidad,
        recurso, accion, actual
    ) {

        bloquear(enlace);

        if (
            !autorizado(identidad, "mascotas", "view") ||
            !autorizado(identidad, recurso, accion)
        ) {
            return;
        }

        const url = new URL(
            pagina, global.location.href
        );

        if (
            url.origin !==
            new URL(global.location.href).origin
        ) {
            throw new Error("Destino no autorizado.");
        }

        url.searchParams.set("id", String(id));

        enlace.removeAttribute("onclick");
        enlace.setAttribute("href", url.href);
        enlace.removeAttribute("aria-disabled");
        enlace.removeAttribute("tabindex");

        enlace.addEventListener(
            "click",
            function (evento) {

                evento.preventDefault();

                if (
                    actual !== generacion ||
                    !autorizado(
                        identidad, "mascotas", "view"
                    ) ||
                    !autorizado(
                        identidad, recurso, accion
                    )
                ) {
                    limpiar();
                    return;
                }

                global.location.assign(url.href);
            },
            { signal: eventos.signal }
        );
    }

    async function cargarTutor(
        e, mascota, identidad, actual
    ) {

        if (!autorizado(identidad, "tutores", "view")) {

            texto(
                e.campos.tutor_nombre_completo,
                "Consulta de tutor no autorizada."
            );

            return;
        }

        const cliente = global.PetCareTutores;

        try {

            if (
                !cliente ||
                cliente.version !== "1.3.70" ||
                typeof cliente.obtener !== "function"
            ) {
                throw new Error("Cliente no disponible.");
            }

            const tutor = await cliente.obtener(
                mascota.tutor
            );

            if (actual !== generacion) {
                return;
            }

            if (
                !autorizado(
                    identidad, "mascotas", "view"
                ) ||
                !autorizado(
                    identidad, "tutores", "view"
                )
            ) {
                return;
            }

            if (
                !tutor ||
                tutor.id !== mascota.tutor ||
                ![
                    "nombre", "apellido",
                    "rut", "correo", "telefono"
                ].every(
                    campo => typeof tutor[campo] === "string"
                )
            ) {
                throw new Error("Tutor no valido.");
            }

            texto(
                e.campos.tutor_nombre_completo,
                [tutor.nombre, tutor.apellido].join(" ")
            );

            texto(e.rut, tutor.rut);
            texto(e.correo, tutor.correo);
            texto(e.telefono, tutor.telefono);

            habilitar(
                e.verTutor,
                "tutor-detalle.html",
                tutor.id,
                identidad,
                "tutores",
                "view",
                actual
            );

        } catch (error) {

            if (actual !== generacion) {
                return;
            }

            bloquear(e.verTutor);

            texto(e.rut, null);
            texto(e.correo, null);
            texto(e.telefono, null);

            texto(
                e.campos.tutor_nombre_completo,
                "No fue posible consultar al tutor."
            );
        }
    }

    async function inicializar(identidad) {

        limpiar();

        const actual = generacion;
        const e = elementos();
        const cliente = global.PetCareMascotas;

        if (
            !e.panel ||
            !e.estado ||
            !e.editar ||
            !e.verTutor ||
            !e.rut ||
            !e.correo ||
            !e.telefono ||
            !Object.values(e.campos).every(Boolean)
        ) {
            return false;
        }

        if (
            !autorizado(identidad, "mascotas", "view") ||
            !cliente ||
            cliente.version !== "1.3.91" ||
            typeof cliente.obtener !== "function"
        ) {
            texto(e.estado, "Consulta no autorizada.");
            return false;
        }

        eventos = new AbortController();

        try {

            const id = identificador();

            e.panel.setAttribute("aria-busy", "true");

            texto(e.estado, "Consultando mascota...");

            const mascota = await cliente.obtener(id);

            if (actual !== generacion) {
                return false;
            }

            if (!autorizado(
                identidad, "mascotas", "view"
            )) {
                limpiar();
                return false;
            }

            validarMascota(mascota, id);

            presentar(e, mascota);

            await cargarTutor(
                e, mascota, identidad, actual
            );

            if (actual !== generacion) {
                return false;
            }

            if (!autorizado(
                identidad, "mascotas", "view"
            )) {
                limpiar();
                return false;
            }

            if (!autorizado(
                identidad, "tutores", "view"
            )) {

                bloquear(e.verTutor);

                texto(e.rut, null);
                texto(e.correo, null);
                texto(e.telefono, null);

                texto(
                    e.campos.tutor_nombre_completo,
                    "Consulta de tutor no autorizada."
                );
            }

            habilitar(
                e.editar,
                "mascota-formulario.html",
                id,
                identidad,
                "mascotas",
                "change",
                actual
            );

            e.panel.dataset.mascotaId = String(id);

            e.panel.dataset.restInicializado = "true";

            e.panel.dataset.petcareMascotaDetalle = "true";

            texto(e.estado, "Ficha de mascota recuperada.");

            return true;

        } catch (error) {

            if (actual === generacion) {

                limpiar();

                texto(
                    e.estado,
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

    global.PetCareMascotasDetalle = Object.freeze({
        version: VERSION,
        cargar: inicializar,
        limpiar: limpiar
    });

})(window);
