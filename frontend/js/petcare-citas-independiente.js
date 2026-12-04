
/* PETCARE_CITAS_INDEPENDIENTE_V13147 */

(function(global) {
    "use strict";

    const VERSION = "1.3.147";
    const api = global.PetCareAPI;
    const buscar = id => document.getElementById(id);

    let ciclo = 0;
    let eventos = null;

    function limpiar() {

        ciclo++;
        eventos?.abort();
        eventos = null;

        const panel = buscar("pc-citas-panel");
        const form = buscar("pc-cita-formulario");

        for (const elemento of [panel, form]) {
            elemento?.querySelectorAll(
                "input, select, textarea, button"
            ).forEach(n => n.disabled = true);
        }

        form?.reset();

        buscar("pc-citas-registros")?.replaceChildren();

        if (buscar("pc-citas-total")) {
            buscar("pc-citas-total").textContent = "\u2014 citas";
        }

        if (buscar("pc-citas-paginacion")) {
            buscar("pc-citas-paginacion").hidden = true;
        }

        for (const id of [
            "pc-citas-estado", "pc-cita-estado"
        ]) {
            const nodo = buscar(id);
            if (nodo) nodo.textContent = "Consulta pendiente.";
        }

        if (form) {
            for (const nombre of [
                "mascota", "servicio", "veterinario",
                "personal_servicio", "hora_inicio"
            ]) {
                form.elements.namedItem(nombre).replaceChildren(
                    new Option("Seleccione", "")
                );
            }
        }
    }

    async function cargar(identidad) {

        limpiar();

        const actual = ciclo;

        const permiso = accion => Boolean(
            api?.version === "1.3.42" &&
            api.tieneSesion() &&
            api.tienePermiso(identidad, "citas", accion)
        );

        const vigente = () =>
            ciclo === actual && api.tieneSesion();

        eventos = new AbortController();

        const opciones = {signal: eventos.signal};

        const panel = buscar("pc-citas-panel");
        const form = buscar("pc-cita-formulario");

        function navegar(pagina, id = null) {

            const url = new URL(
                pagina, global.location.href
            );

            if (id !== null) {
                url.searchParams.set("id", id);
            }

            global.location.assign(url.href);
        }

        try {

            // LISTADO DE CITAS

            if (panel) {

                if (!permiso("view")) return false;

                let pagina = 1;

const vistaSolicitada = new URLSearchParams(
    location.search
).get("vista");

let vista = [
    "activas",
    "completadas",
    "canceladas",
    "archivadas"
].includes(vistaSolicitada)
    ? vistaSolicitada
    : "activas";

                let secuencia = 0;
                let ocupado = false;
                let bloqueado = false;

                const estado = buscar("pc-citas-estado");
                const registros = buscar("pc-citas-registros");
                const busqueda = buscar("pc-citas-busqueda");
                const entrada = busqueda.elements.namedItem("q");

                function boton(texto, accion, destino) {

                    const elemento =
                        document.createElement("button");

                    elemento.type = "button";
                    elemento.textContent = texto;

                    const estilos = {
                        editar: "pc-azul",
                        confirmar: "pc-confirmar",
                        cancelar: "pc-cancelar",
                        completar: "pc-completar",
                        archivar: "pc-archivar",
                        restaurar: "pc-restaurar"
                    };

                    elemento.classList.add(
                        "pc-boton",
                        estilos[String(texto).toLowerCase()]
                            || "pc-azul"
                    );

                    elemento.addEventListener("click", async () => {

                        if (
                            ocupado || bloqueado ||
                            !vigente() || !permiso(accion)
                        ) return;

                        await destino();

                    }, opciones);

                    return elemento;
                }

                async function actualizar() {

                    const solicitud = ++secuencia;

                    const datos = await api.get("citas/", {
                        page: pagina,
                        vista,
                        search: entrada.value.trim()
                    });

                    if (
                        !vigente() ||
                        !permiso("view") ||
                        solicitud !== secuencia
                    ) return false;

                    if (
                        !Array.isArray(datos?.results) ||
                        !Number.isSafeInteger(datos.count)
                    ) throw new Error("Respuesta invalida.");

                    const fragmento =
                        document.createDocumentFragment();

                    for (const cita of datos.results) {

                        if (
                            !Number.isSafeInteger(cita.id) ||
                            cita.id < 1
                        ) throw new Error("Cita invalida.");

                        const fila = document.createElement("tr");

                        const valores = [
                            String(cita.fecha || "")
                                .split("-").reverse().join("-"),
                            String(cita.hora_inicio || "")
                                .slice(0, 5),
                            cita.mascota_nombre,
                            cita.servicio_nombre,
                            cita.veterinario_nombre_completo ||
                                cita.personal_servicio_nombre_completo,
                            cita.estado_display || cita.estado
                        ];

                        for (const [indice, valor] of valores.entries()) {

                            const celda =
                                document.createElement("td");

                            if (indice === 5) {
                                const etiqueta =
                                    document.createElement("span");

                                const estadoVisual = cita.archivada
                                    ? "archivada"
                                    : String(cita.estado || "")
                                        .toLowerCase();

                                const estadosValidos = [
                                    "programada", "confirmada",
                                    "completada", "cancelada",
                                    "archivada"
                                ];

                                etiqueta.className =
                                    "pc-estado-visual";

                                if (estadosValidos.includes(
                                    estadoVisual
                                )) {
                                    etiqueta.classList.add(
                                        "pc-estado-" + estadoVisual
                                    );
                                }

                                etiqueta.textContent = cita.archivada
                                    ? "Archivada"
                                    : String(valor || "\u2014");

                                celda.append(etiqueta);
                                fila.append(celda);
                                continue;
                            }


                            celda.textContent = valor ?? "\u2014";

                            fila.append(celda);
                        }

                        const acciones =
                            document.createElement("td");

                        if (permiso("change")) {

                            if (
                                !cita.archivada &&
                                ["PROGRAMADA", "CONFIRMADA"]
                                    .includes(cita.estado)
                            ) {

                                acciones.append(boton(
                                    "Editar",
                                    "change",
                                    () => navegar(
                                        "cita-formulario.html",
                                        cita.id
                                    )
                                ));
                            }

                            const disponibles = [];

                            if (cita.archivada) {
                                disponibles.push("restaurar");
                            } else if (
                                cita.estado === "PROGRAMADA"
                            ) {
                                disponibles.push(
                                    "confirmar", "cancelar"
                                );
                            } else if (
                                cita.estado === "CONFIRMADA"
                            ) {
                                disponibles.push(
                                    "completar", "cancelar"
                                );
                            } else if (
                                ["COMPLETADA", "CANCELADA"]
                                    .includes(cita.estado)
                            ) {
                                disponibles.push("archivar");
                            }

                            for (const accion of disponibles) {

                                if (!permiso("add")) continue;

                                acciones.append(boton(
                                    accion[0].toUpperCase() +
                                        accion.slice(1),
                                    "change",
                                    async () => {

                                        if (!permiso("add")) return;

                                        if (!global.confirm(
                                            "Confirma " + accion +
                                            " esta cita?"
                                        )) return;

                                        ocupado = true;

                                        try {

                                            await api.post(
                                                "citas/" + cita.id +
                                                "/" + accion + "/",
                                                {}
                                            );

                                            if (vigente()) {
                                                await actualizar();
                                            }

                                        } catch (error) {

                                            if (!vigente()) return;

                                            if (
                                                [401, 403]
                                                    .includes(error?.status)
                                            ) {
                                                limpiar();
                                                return;
                                            }

                                            bloqueado = true;

                                            estado.textContent =
                                                "Operacion no confirmada. " +
                                                "Recargue el listado.";

                                        } finally {
                                            ocupado = false;
                                        }
                                    }
                                ));
                            }
                        }

                        fila.append(acciones);
                        fragmento.append(fila);
                    }

                    registros.replaceChildren(fragmento);

                    buscar("pc-citas-total").textContent =
                        datos.count + " citas";

                    buscar("pc-citas-pagina").textContent =
                        "Pagina " + pagina;

                    buscar("pc-citas-paginacion").hidden =
                        !datos.next && !datos.previous;

                    buscar("pc-citas-anterior").disabled =
                        !datos.previous;

                    buscar("pc-citas-siguiente").disabled =
                        !datos.next;

                    estado.textContent = "Agenda actualizada.";

                    return true;
                }

                async function recargar() {

                    if (ocupado || !vigente()) return;

                    try {
                        await actualizar();
                    } catch {
                        if (vigente()) {
                            limpiar();
                            estado.textContent =
                                "No fue posible consultar la agenda.";
                        }
                    }
                }

                busqueda.addEventListener("submit", e => {
                    e.preventDefault();

                    if (ocupado) return;

                    pagina = 1;
                    recargar();
                }, opciones);

                busqueda.addEventListener("reset", e => {
                    e.preventDefault();

                    if (ocupado) return;

                    entrada.value = "";
                    pagina = 1;
                    recargar();
                }, opciones);

                panel.querySelectorAll("[data-vista]")
                    .forEach(n => {

                        n.disabled = false;

                        n.addEventListener("click", () => {

                            if (ocupado) return;

                            vista = n.dataset.vista;
                            pagina = 1;
                            recargar();

                        }, opciones);
                    });

                buscar("pc-citas-anterior").addEventListener(
                    "click", () => {
                        if (ocupado) return;
                        pagina = Math.max(1, pagina - 1);
                        recargar();
                    }, opciones
                );

                buscar("pc-citas-siguiente").addEventListener(
                    "click", () => {
                        if (ocupado) return;
                        pagina++;
                        recargar();
                    }, opciones
                );

                busqueda.querySelectorAll("input, button")
                    .forEach(n => n.disabled = false);

                const crear = buscar("pc-citas-crear");

                crear.disabled = !permiso("add");

                crear.addEventListener("click", () => {
                    if (
                        !ocupado && !bloqueado &&
                        vigente() && permiso("add")
                    ) {
                        navegar("cita-formulario.html");
                    }
                }, opciones);

                return await actualizar();
            }

            // FORMULARIO DE CITAS

            if (!form) return false;

            const ids = new URLSearchParams(
                global.location.search
            ).getAll("id");

            if (
                ids.length > 1 ||
                (ids.length === 1 && (
                    !/^[1-9]\d*$/.test(ids[0]) ||
                    !Number.isSafeInteger(Number(ids[0]))
                ))
            ) return false;

            const id = ids.length ? Number(ids[0]) : null;

            const autorizado = () => id === null
                ? permiso("add")
                : permiso("view") && permiso("change");

            if (!autorizado()) return false;

            const campo = nombre =>
                form.elements.namedItem(nombre);

            const estado = buscar("pc-cita-estado");

            const guardar = form.querySelector(
                'button[type="submit"]'
            );

            const catalogos = await api.get(
                "citas/catalogos/"
            );

            if (!vigente() || !autorizado()) return false;

            function llenar(nombre, objetos, etiqueta) {

                const select = campo(nombre);

                select.replaceChildren(
                    new Option("Seleccione", "")
                );

                for (const objeto of objetos) {

                    select.add(new Option(
                        etiqueta(objeto),
                        String(objeto.id)
                    ));
                }
            }

            llenar("mascota", catalogos.mascotas,
                n => n.nombre + " - " + n.tutor);

            llenar("servicio", catalogos.servicios,
                n => n.nombre);

            llenar("veterinario", catalogos.veterinarios,
                n => n.nombre);

            llenar(
                "personal_servicio",
                catalogos.personal_servicio,
                n => n.nombre
            );

            let original = null;

            if (id !== null) {

                original = await api.get("citas/" + id + "/");

                if (!vigente() || !autorizado()) return false;

                if (
                    original.id !== id ||
                    original.archivada ||
                    !["PROGRAMADA", "CONFIRMADA"]
                        .includes(original.estado)
                ) return false;

                buscar("pc-cita-titulo").textContent =
                    "Editar cita";

                for (const nombre of [
                    "mascota", "servicio", "veterinario",
                    "personal_servicio", "fecha",
                    "duracion_minutos", "motivo", "observaciones"
                ]) {

                    campo(nombre).value =
                        original[nombre] ?? "";
                }
            }

            for (const elemento of form.elements) {
                elemento.disabled = false;
            }

            let consulta = 0;
            let guardando = false;

            function servicioActual() {

                return catalogos.servicios.find(
                    n => String(n.id) === campo("servicio").value
                );
            }

            function categoria() {

                const servicio = servicioActual();

                const medico = servicio?.categoria === "MEDICO";
                const estetica = servicio?.categoria === "ESTETICA";

                buscar("pc-cita-veterinario").hidden = !medico;
                buscar("pc-cita-personal").hidden = !estetica;

                campo("veterinario").disabled = !medico;
                campo("veterinario").required = medico;

                campo("personal_servicio").disabled = !estetica;
                campo("personal_servicio").required = estetica;

                return servicio;
            }

            // DISPONIBILIDAD REST

            async function disponibilidad(conservar = "") {

                if (guardando || !vigente() || !autorizado()) {
                    return;
                }

                const solicitud = ++consulta;

                guardar.disabled = true;

                const horas = campo("hora_inicio");

                horas.disabled = true;

                horas.replaceChildren(
                    new Option("Seleccione horario", "")
                );

                const servicio = categoria();

                if (!servicio) {
                    estado.textContent = "Seleccione un servicio.";
                    return;
                }

                const profesional = campo(
                    servicio.categoria === "MEDICO"
                        ? "veterinario" : "personal_servicio"
                ).value;

                if (
                    !profesional ||
                    !campo("fecha").value ||
                    !campo("duracion_minutos").checkValidity()
                ) {
                    estado.textContent =
                        "Seleccione profesional, fecha y duracion.";
                    return;
                }

                const parametros = {
                    servicio: servicio.id,
                    profesional,
                    fecha: campo("fecha").value,
                    duracion_minutos:
                        campo("duracion_minutos").value
                };

                if (id !== null) parametros.cita = id;

                estado.textContent = "Consultando disponibilidad...";

                try {

                    const datos = await api.get(
                        "citas/disponibilidad/",
                        parametros
                    );

                    if (
                        !vigente() || !autorizado() ||
                        solicitud !== consulta
                    ) return;

                    if (!Array.isArray(datos.horas)) {
                        throw new Error("Respuesta invalida.");
                    }

                    const valores = new Set();

                    for (const hora of datos.horas) {

                        const valor = String(hora).slice(0, 5);

                        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(valor)) {
                            throw new Error("Horario invalido.");
                        }

                        valores.add(valor);
                    }

                    if (
                        original &&
                        String(original.servicio) ===
                            String(servicio.id) &&
                        String(
                            original.veterinario ||
                            original.personal_servicio
                        ) === profesional &&
                        original.fecha === parametros.fecha &&
                        Number(original.duracion_minutos) ===
                            Number(parametros.duracion_minutos)
                    ) {
                        valores.add(
                            String(original.hora_inicio).slice(0, 5)
                        );
                    }

                    for (const hora of [...valores].sort()) {
                        horas.add(new Option(hora, hora));
                    }

                    horas.value = conservar.slice(0, 5);

                    horas.disabled = valores.size === 0;
                    guardar.disabled = valores.size === 0;

                    estado.textContent = valores.size
                        ? "Seleccione un horario."
                        : "No existen horarios disponibles.";

                } catch (error) {

                    if (
                        !vigente() ||
                        solicitud !== consulta
                    ) return;

                    if ([401, 403].includes(error?.status)) {
                        limpiar();
                        return;
                    }

                    estado.textContent =
                        "No fue posible consultar los horarios.";
                }
            }

            campo("servicio").addEventListener("change", () => {

                const servicio = servicioActual();

                if (servicio) {
                    campo("duracion_minutos").value =
                        servicio.duracion_minutos;
                }

                disponibilidad();

            }, opciones);

            for (const nombre of [
                "veterinario", "personal_servicio",
                "fecha", "duracion_minutos"
            ]) {

                campo(nombre).addEventListener(
                    "change",
                    () => disponibilidad(),
                    opciones
                );
            }

            // CREACION Y ACTUALIZACION

            form.addEventListener("submit", async e => {

                e.preventDefault();

                if (
                    guardando || guardar.disabled ||
                    !vigente() || !autorizado() ||
                    !form.reportValidity()
                ) return;

                const servicio = servicioActual();

                if (!servicio) return;

                const medico = servicio.categoria === "MEDICO";

                const datos = {
                    mascota: Number(campo("mascota").value),
                    servicio: servicio.id,
                    veterinario: medico
                        ? Number(campo("veterinario").value)
                        : null,
                    personal_servicio: medico
                        ? null
                        : Number(campo("personal_servicio").value),
                    fecha: campo("fecha").value,
                    hora_inicio: campo("hora_inicio").value,
                    duracion_minutos:
                        Number(campo("duracion_minutos").value),
                    motivo: campo("motivo").value.trim(),
                    observaciones: campo("observaciones").value.trim()
                };

                guardando = true;
                consulta++;

                for (const elemento of form.elements) {
                    elemento.disabled = true;
                }

                estado.textContent = "Guardando cita...";

                try {

                    const respuesta = id === null
                        ? await api.post("citas/", datos)
                        : await api.put("citas/" + id + "/", datos);

                    if (!vigente() || !autorizado()) return;

                    if (
                        !Number.isSafeInteger(respuesta?.id) ||
                        respuesta.id < 1 ||
                        (id !== null && respuesta.id !== id)
                    ) throw new Error("Respuesta invalida.");

                    navegar("citas.html");

                } catch (error) {

                    if (!vigente()) return;

                    if ([401, 403].includes(error?.status)) {
                        limpiar();
                        return;
                    }

                    if ([400, 409].includes(error?.status)) {

                        guardando = false;

                        for (const elemento of form.elements) {
                            elemento.disabled = false;
                        }

                        await disponibilidad(datos.hora_inicio);

                        if (!vigente() || !autorizado()) return;

                        estado.textContent =
                            "Revise los datos: " +
                            JSON.stringify(error.data ?? {});

                    } else {

                        estado.textContent =
                            "Guardado no confirmado. " +
                            "Compruebe el listado antes de reintentar.";
                    }
                }

            }, opciones);

            await disponibilidad(
                original?.hora_inicio ?? ""
            );

            return vigente() && autorizado();

        } catch {

            if (ciclo === actual) {
                limpiar();
            }

            return false;
        }
    }

    global.PetCareCitasIndependiente = Object.freeze({
        version: VERSION,
        cargar,
        limpiar
    });

})(window);
