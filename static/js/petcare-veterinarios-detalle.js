/* PETCARE_VETERINARIOS_DETALLE_V1271 */

(function (global) {
    "use strict";

    function fechaRegistro(valor) {

        if (typeof valor !== "string" || !valor.trim()) {
            throw new Error("Fecha REST no valida.");
        }

        const instante = new Date(valor);

        if (Number.isNaN(instante.getTime())) {
            throw new Error("Fecha de registro invalida.");
        }

        return new Intl.DateTimeFormat("es-CL", {
            timeZone: "America/Santiago",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }).format(instante);
    }

    async function inicializar() {

        const panel = document.querySelector(
            '[data-petcare-veterinario-detalle="true"]'
        );

        if (!panel ||
            panel.dataset.restInicializado === "true") {
            return;
        }

        const api = global.PetCareVeterinarios;

        if (!api ||
            api.version !== "1.2.71" ||
            typeof api.obtener !== "function") {
            return;
        }

        const id = Number(panel.dataset.veterinarioId);

        if (!Number.isSafeInteger(id) || id < 1) {
            return;
        }

        const campos = [
            "nombre_completo",
            "identidad",
            "estado",
            "rut",
            "numero_registro",
            "especialidad",
            "fecha_registro",
            "telefono",
            "correo"
        ];

        const elementos = Object.create(null);

        for (const campo of campos) {

            const elemento = panel.querySelector(
                '[data-rest-campo="' + campo + '"]'
            );

            if (!elemento) {
                return;
            }

            elementos[campo] = elemento;
        }

        const mensaje = panel.querySelector(
            "[data-rest-detalle-mensaje]"
        );

        if (!mensaje) {
            return;
        }

        panel.dataset.restInicializado = "true";

        panel.setAttribute("aria-busy", "true");

        try {

            const veterinario = await api.obtener(id);

            if (!veterinario ||
                veterinario.id !== id ||
                typeof veterinario.activo !== "boolean") {

                throw new Error(
                    "Respuesta REST incompatible."
                );
            }

            const camposTexto = [
                "nombre",
                "apellido",
                "rut",
                "numero_registro",
                "especialidad",
                "telefono",
                "correo"
            ];

            for (const campo of camposTexto) {

                if (typeof veterinario[campo] !== "string") {
                    throw new Error(
                        "Campo profesional invalido: " + campo
                    );
                }
            }

            const nombreCompleto = [
                veterinario.nombre,
                veterinario.apellido
            ].join(" ").trim();

            const valores = {

                nombre_completo: nombreCompleto,

                identidad: veterinario.especialidad,

                estado: veterinario.activo
                    ? "Activo"
                    : "Inactivo",

                rut: veterinario.rut,

                numero_registro:
                    veterinario.numero_registro,

                especialidad:
                    veterinario.especialidad,

                fecha_registro:
                    fechaRegistro(
                        veterinario.fecha_registro
                    ),

                telefono: veterinario.telefono,

                correo: veterinario.correo
            };

            const colores = [
                "veterinarios-v3473-rojo",
                "veterinarios-v3473-mostaza",
                "veterinarios-v3473-verde",
                "veterinarios-v3473-azul"
            ];

            const nombre =
                veterinario.nombre.toLowerCase();

            let color = "veterinarios-v3473-azul";

            if (nombre === "salvador") {
                color = "veterinarios-v3473-rojo";
            } else if (nombre === "carlos") {
                color = "veterinarios-v3473-mostaza";
            } else if (nombre === "delos") {
                color = "veterinarios-v3473-verde";
            }

            for (const [campo, valor] of
                Object.entries(valores)) {

                elementos[campo].textContent = valor;
            }

            elementos.estado.classList.toggle(
                "activo",
                veterinario.activo
            );

            elementos.estado.classList.toggle(
                "inactivo",
                !veterinario.activo
            );

            panel.classList.remove(...colores);
            panel.classList.add(color);

            mensaje.textContent = "";
            mensaje.hidden = true;

            panel.dataset.restCargado = "true";

        } catch (error) {

            mensaje.textContent =
                "No fue posible actualizar la ficha mediante REST. " +
                "Se conserva la informacion cargada por Django.";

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
