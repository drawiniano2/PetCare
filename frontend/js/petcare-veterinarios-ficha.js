
/* PETCARE_VETERINARIOS_FICHA_V13142 */
(function (global) {
    "use strict";

    const VERSION = "1.3.142";

    const CAMPOS = [
        "rut", "nombre", "apellido", "especialidad",
        "numero_registro", "telefono", "correo", "activo"
    ];

    let ciclo = 0;
    let eventos = null;

    const buscar = id => document.getElementById(id);

    function limpiar() {
        ciclo++;
        eventos?.abort();
        eventos = null;

        const form = buscar("pc-vet-formulario");

        if (form) {
            form.reset();

            for (const campo of form.elements) {
                campo.disabled = true;
            }
        }

        document.querySelectorAll("[data-vet-campo]")
            .forEach(n => n.textContent = "\u2014");

        const editar = buscar("pc-vet-editar");
        if (editar) editar.disabled = true;

        const nombre = buscar("pc-vet-nombre");
        if (nombre) nombre.textContent = "Profesional veterinario";

        const titulo = buscar("pc-vet-titulo");
        if (titulo) titulo.textContent = "Nuevo veterinario";

        const estado = buscar("pc-vet-estado");
        if (estado) estado.textContent = "Consulta pendiente.";
    }

    async function cargar(identidad) {
        limpiar();

        const api = global.PetCareAPI;
        const cliente = global.PetCareVeterinarios;

        const form = buscar("pc-vet-formulario");
        const detalle = buscar("pc-vet-detalle");
        const estado = buscar("pc-vet-estado");

        if (!estado || (!form && !detalle)) return false;

        const permiso = accion => Boolean(
            api?.version === "1.3.42" &&
            api.tieneSesion() &&
            api.tienePermiso(identidad, "veterinarios", accion)
        );

        if (cliente?.version !== "1.3.132") return false;

        const ids = new URLSearchParams(
            global.location.search
        ).getAll("id");

        const id = ids.length === 1 ? Number(ids[0]) : null;

        if (
            ids.length > 1 ||
            (ids.length === 1 && (
                !/^[1-9]\d*$/.test(ids[0]) ||
                !Number.isSafeInteger(id)
            )) ||
            (detalle && id === null)
        ) {
            estado.textContent = "Identificador invalido.";
            return false;
        }

        const accion = detalle ? "view" :
            id === null ? "add" : "change";

        const autorizado = () =>
            permiso(accion) &&
            (id === null || permiso("view"));

        if (!autorizado()) {
            estado.textContent = "Acceso no autorizado.";
            return false;
        }

        const actual = ciclo;

        const vigente = () =>
            actual === ciclo && autorizado();

        eventos = new AbortController();

        const opciones = {signal: eventos.signal};

        function ruta(pagina, identificador) {
            const url = new URL(pagina, global.location.href);
            url.searchParams.set("id", identificador);
            return url.href;
        }

        try {
            let datos = null;

            if (id !== null) {
                datos = await cliente.obtener(id);

                if (!vigente()) {
                    if (actual === ciclo) limpiar();
                    return false;
                }

                if (
                    datos?.id !== id ||
                    typeof datos.activo !== "boolean"
                ) throw new Error("Respuesta invalida.");
            }

            if (detalle) {
                for (const nodo of document.querySelectorAll(
                    "[data-vet-campo]"
                )) {
                    const campo = nodo.dataset.vetCampo;

                    nodo.textContent = campo === "activo"
                        ? datos.activo ? "Activo" : "Inactivo"
                        : String(datos[campo] ?? "\u2014");
                }

                buscar("pc-vet-nombre").textContent =
                    datos.nombre + " " + datos.apellido;

                const editar = buscar("pc-vet-editar");

                editar.disabled = !permiso("change");

                editar.addEventListener("click", () => {
                    if (vigente() && permiso("change")) {
                        global.location.assign(
                            ruta("veterinario-formulario.html", id)
                        );
                    }
                }, opciones);

                estado.textContent = "Ficha profesional disponible.";
                return true;
            }

            const boton = form.querySelector(
                'button[type="submit"]'
            );

            if (datos) {
                buscar("pc-vet-titulo").textContent =
                    "Editar veterinario";

                for (const nombre of CAMPOS) {
                    const campo = form.elements.namedItem(nombre);

                    if (nombre === "activo") {
                        campo.checked = datos.activo;
                    } else {
                        campo.value = datos[nombre] ?? "";
                    }
                }
            }

            for (const campo of form.elements) {
                campo.disabled = false;
            }

            let guardando = false;

            form.addEventListener("submit", async evento => {
                evento.preventDefault();

                if (
                    guardando || !vigente() ||
                    !form.reportValidity()
                ) return;

                guardando = true;
                boton.disabled = true;

                estado.textContent = "Guardando...";

                const cuerpo = {};

                for (const nombre of CAMPOS) {
                    const campo = form.elements.namedItem(nombre);

                    cuerpo[nombre] = nombre === "activo"
                        ? campo.checked : campo.value.trim();
                }

                try {
                    const resultado = id === null
                        ? await cliente.crear(cuerpo)
                        : await cliente.actualizar(id, cuerpo);

                    if (!vigente()) {
                        if (actual === ciclo) limpiar();
                        return;
                    }

                    if (
                        !Number.isSafeInteger(resultado?.id) ||
                        resultado.id < 1 ||
                        (id !== null && resultado.id !== id)
                    ) throw new Error("Respuesta invalida.");

                    global.location.assign(
                        ruta("veterinario-detalle.html", resultado.id)
                    );

                } catch (error) {
                    if (actual !== ciclo) return;

                    if (!vigente() ||
                        [401, 403].includes(error?.status)) {
                        limpiar();
                        estado.textContent = "Sesion no autorizada.";
                        return;
                    }

                    if ([400, 409].includes(error?.status)) {
                        estado.textContent =
                            "Revise los datos: " +
                            JSON.stringify(error.data ?? {});
                        guardando = false;
                        boton.disabled = false;
                    } else {
                        estado.textContent =
                            "Guardado no confirmado. " +
                            "Compruebe el listado antes de reintentar.";
                    }
                }
            }, opciones);

            estado.textContent = "Formulario disponible.";

            return true;

        } catch (error) {
            if (actual === ciclo) {
                limpiar();
                estado.textContent =
                    "No fue posible cargar el profesional.";
            }
            return false;
        }
    }

    global.PetCareVeterinariosFicha = Object.freeze({
        version: VERSION,
        cargar,
        limpiar
    });

})(window);
