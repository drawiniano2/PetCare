/* PETCARE_MASCOTAS_DETALLE_V1270 */

(function (global) {
    "use strict";

    function texto(valor, alternativo = "No registrado") {

        if (valor === null || valor === undefined ||
            String(valor).trim() === "") {

            return alternativo;
        }

        return String(valor);
    }

    function fecha(valor) {

        if (!valor) {
            return "No registrada";
        }

        const partes = String(valor).match(
            /^(\d{4})-(\d{2})-(\d{2})$/
        );

        if (!partes) {
            throw new Error("Fecha REST no valida.");
        }

        return partes[3] + "/" +
               partes[2] + "/" +
               partes[1];
    }

    function fechaRegistro(valor) {

        const instante = new Date(valor);

        if (!valor ||
            Number.isNaN(instante.getTime())) {

            throw new Error("Fecha de registro no valida.");
        }

        const opciones = {
            timeZone: "America/Santiago",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        };

        return new Intl.DateTimeFormat(
            "es-CL",
            opciones
        ).format(instante).replace(",", "");
    }

    async function inicializar() {

        const panel = document.querySelector(
            '[data-petcare-mascota-detalle="true"]'
        );

        if (!panel ||
            panel.dataset.restInicializado === "true") {

            return;
        }

        const api = global.PetCareMascotas;

        if (!api ||
            typeof api.obtener !== "function") {

            return;
        }

        const id = Number(panel.dataset.mascotaId);
        const tutorOriginal = Number(panel.dataset.tutorId);

        if (!Number.isSafeInteger(id) || id < 1 ||
            !Number.isSafeInteger(tutorOriginal) ||
            tutorOriginal < 1) {

            return;
        }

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

        const elementos = {};

        for (const campo of campos) {

            const elemento = panel.querySelector(
                '[data-rest-campo="' + campo + '"]'
            );

            if (!elemento) {
                return;
            }

            elementos[campo] = elemento;
        }

        const avatar = panel.querySelector(
            ".mascota-v15-avatar"
        );

        const mensaje = panel.querySelector(
            "[data-rest-detalle-mensaje]"
        );

        if (!avatar || !mensaje) {
            return;
        }

        panel.dataset.restInicializado = "true";

        panel.setAttribute("aria-busy", "true");

        try {

            const mascota = await api.obtener(id);

            if (!mascota ||
                mascota.id !== id ||
                typeof mascota.nombre !== "string" ||
                typeof mascota.activo !== "boolean" ||
                !["PERRO", "GATO", "OTRO"].includes(
                    mascota.especie
                ) ||
                mascota.tutor !== tutorOriginal) {

                throw new Error(
                    "Respuesta REST incompatible con la ficha."
                );
            }

            const valores = {

                nombre: texto(mascota.nombre),

                identidad: [
                    texto(mascota.especie_display),
                    texto(
                        mascota.raza,
                        "Raza no registrada"
                    ),
                    texto(mascota.sexo_display)
                ].join(" · "),

                estado: mascota.activo
                    ? "Activo"
                    : "Inactivo",

                fecha_nacimiento:
                    fecha(mascota.fecha_nacimiento),

                edad_mascota:
                    texto(mascota.edad_mascota),

                peso: mascota.peso === null ||
                      mascota.peso === undefined
                    ? "No registrado"
                    : texto(mascota.peso).replace(".", ",") +
                      " kg",

                color: texto(mascota.color),

                microchip: texto(mascota.microchip),

                fecha_registro:
                    fechaRegistro(mascota.fecha_registro),

                tutor_nombre_completo:
                    texto(mascota.tutor_nombre_completo),

                observaciones: texto(
                    mascota.observaciones,
                    "No existen observaciones registradas."
                )
            };

            let nuevoAvatar;

            if (mascota.especie === "PERRO") {

                const url = new URL(
                    panel.dataset.imagenPerro,
                    global.location.href
                );

                if (url.origin !== global.location.origin) {
                    throw new Error("Imagen no autorizada.");
                }

                nuevoAvatar = document.createElement("img");

                nuevoAvatar.src = url.href;

                nuevoAvatar.alt =
                    "Ilustración de perro estilo Bauhaus";

                nuevoAvatar.className =
                    "mascota-v15-imagen";

            } else {

                nuevoAvatar = document.createTextNode(
                    mascota.especie === "GATO"
                        ? "🐈"
                        : "🐾"
                );
            }

            for (const [campo, valor] of
                Object.entries(valores)) {

                elementos[campo].textContent = valor;
            }

            elementos.estado.classList.toggle(
                "estado-programada",
                mascota.activo
            );

            elementos.estado.classList.toggle(
                "estado-cancelada",
                !mascota.activo
            );

            elementos.observaciones.style.whiteSpace =
                "pre-line";

            avatar.replaceChildren(nuevoAvatar);

            document.title =
                "Ficha de " + mascota.nombre + " | PetCare";

            mensaje.textContent = "";
            mensaje.hidden = true;

            panel.dataset.restCargado = "true";

        } catch (error) {

            mensaje.textContent =
                "No fue posible actualizar la ficha mediante REST. " +
                "Se conserva la información cargada por Django.";

            mensaje.hidden = false;

            panel.dataset.restCargado = "false";

        } finally {

            panel.removeAttribute("aria-busy");
        }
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