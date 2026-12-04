/* PETCARE_MASCOTAS_LISTA_V13123 */

(function (global) {
    "use strict";

    const VERSION = "1.3.123";

    let instancia = null;

    function limpiarListado() {

        if (instancia) {
            const limpiar = instancia;
            instancia = null;
            limpiar();
        }
    }

    function iniciar(identidad) {

        limpiarListado();

        const central = global.PetCareAPI;
        const api = global.PetCareMascotas;

        if (
            !central ||
            central.version !== "1.3.42" ||
            !api ||
            api.version !== "1.3.91"
        ) {
            return false;
        }

        const autorizado = () =>
            central.tieneSesion() &&
            central.tienePermiso(
                identidad, "mascotas", "view"
            );

        if (!autorizado()) return false;

        const panel = document.getElementById(
            "pc-mascotas-panel"
        );

        if (!panel) return false;

        const buscar = selector =>
            panel.querySelector(selector);

        const tabla = buscar("#pc-mascotas-tabla");
        const total = buscar("#pc-mascotas-total");
        const formulario = buscar("#pc-mascotas-busqueda");
        const mensaje = buscar("#pc-mascotas-estado");
        const paginacion = buscar("#pc-mascotas-paginacion");
        const anterior = buscar("#pc-mascotas-anterior");
        const siguiente = buscar("#pc-mascotas-siguiente");
        const indicador = buscar("#pc-mascotas-pagina");
        const crear = buscar("#pc-mascotas-crear");

        const buscador = formulario?.querySelector(
            'input[name="q"]'
        );

        const botonBuscar = formulario?.querySelector(
            'button[type="submit"]'
        );

        const botonLimpiar = formulario?.querySelector(
            'button[type="reset"]'
        );

        if ([
            tabla, total, formulario, mensaje,
            paginacion, anterior, siguiente,
            indicador, crear, buscador,
            botonBuscar, botonLimpiar
        ].some(elemento => !elemento)) {
            return false;
        }

        const eventos = new AbortController();

        let pagina = 1;
        let busqueda = "";
        let solicitud = 0;
        let ocupado = false;
        let vigente = true;
        let disponible = false;
        let tieneAnterior = false;
        let tieneSiguiente = false;

        panel.dataset.restInicializado = "true";

        function elemento(etiqueta, texto = "", clase = "") {

            const nodo = document.createElement(etiqueta);

            nodo.textContent = String(texto ?? "");

            if (clase) nodo.className = clase;

            return nodo;
        }

        function mostrarMensaje(texto) {

            mensaje.textContent = texto;
            mensaje.hidden = !texto;
        }

        function controles() {

            const habilitado =
                vigente && autorizado() && disponible;

            buscador.disabled = !habilitado || ocupado;
            botonBuscar.disabled = !habilitado || ocupado;
            botonLimpiar.disabled = !habilitado || ocupado;

            anterior.disabled =
                !habilitado || ocupado || !tieneAnterior;

            siguiente.disabled =
                !habilitado || ocupado || !tieneSiguiente;

            crear.disabled =
                !habilitado ||
                ocupado ||
                !central.tienePermiso(
                    identidad, "mascotas", "add"
                );

            panel.setAttribute(
                "aria-busy", String(ocupado)
            );
        }

        function identificador(id) {

            if (!Number.isSafeInteger(id) || id < 1) {
                throw new Error("Identificador invalido.");
            }

            return id;
        }

        function destinoSeguro(ruta, id) {

            const url = new URL(
                ruta, global.location.href
            );

            if (
                url.origin !== global.location.origin ||
                !["http:", "https:"].includes(url.protocol)
            ) {
                throw new Error("Ruta no autorizada.");
            }

            if (id !== undefined) {
                url.searchParams.set(
                    "id", String(identificador(id))
                );
            }

            return url.href;
        }

        function enlace(texto, ruta, id, clase = "") {

            const nodo = elemento("a", texto, clase);

            nodo.href = destinoSeguro(ruta, id);

            return nodo;
        }

        function iconoFicha() {
            const ns = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(ns, "svg");

            const atributos = {
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "2",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "aria-hidden": "true"
            };

            Object.entries(atributos).forEach(([k, v]) => {
                svg.setAttribute(k, v);
            });

            [
                "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z",
                "M14 2v6h6",
                "M8 13h8",
                "M8 17h8"
            ].forEach(d => {
                const path = document.createElementNS(ns, "path");
                path.setAttribute("d", d);
                svg.append(path);
            });

            return svg;
        }

        function validarMascota(mascota) {

            if (!mascota || typeof mascota !== "object") {
                throw new Error("Mascota invalida.");
            }

            identificador(mascota.id);
            identificador(mascota.tutor);

            if (typeof mascota.activo !== "boolean") {
                throw new Error("Estado invalido.");
            }

            for (const campo of [
                "nombre", "especie", "raza",
                "sexo", "tutor_nombre_completo",
                "especie_display", "sexo_display"
            ]) {

                if (typeof mascota[campo] !== "string") {
                    throw new Error(
                        "Campo invalido: " + campo
                    );
                }
            }
        }

        function construirFila(mascota) {

            validarMascota(mascota);

            const fila = elemento("tr");
            const nombre = elemento("td");

            const vinculo = enlace(
                "",
                "mascota-detalle.html",
                mascota.id
            );

            vinculo.append(
                elemento("strong", mascota.nombre)
            );

            nombre.append(vinculo);

            const tutor = elemento("td");

            const nombreTutor =
                mascota.tutor_nombre_completo ||
                "Tutor sin nombre";

            if (central.tienePermiso(
                identidad, "tutores", "view"
            )) {

                tutor.append(enlace(
                    nombreTutor,
                    "tutor-detalle.html",
                    mascota.tutor
                ));

            } else {

                tutor.textContent = nombreTutor;
            }

            const estado = elemento("td");

            estado.append(elemento(
                "span",
                mascota.activo ? "Activo" : "Inactivo",
                mascota.activo
                    ? "estado-cita estado-programada"
                    : "estado-cita estado-cancelada"
            ));

            const acciones = elemento("td");

            const ficha = enlace(
                "",
                "mascota-detalle.html",
                mascota.id,
                "mascota-ver-ficha"
            );

            ficha.append(
                iconoFicha(),
                document.createTextNode("Ver ficha")
            );

            acciones.append(ficha);

            fila.append(
                nombre,
                elemento(
                    "td",
                    mascota.especie_display || mascota.especie
                ),
                elemento(
                    "td",
                    mascota.raza || "No registrada"
                ),
                tutor,
                elemento(
                    "td",
                    mascota.sexo_display || mascota.sexo
                ),
                estado,
                acciones
            );

            return fila;
        }

        function vaciarDatos() {

            tabla.replaceChildren();

            total.textContent = "\u2014";

            indicador.textContent = "Pagina 1";

            tieneAnterior = false;
            tieneSiguiente = false;

            paginacion.hidden = true;
        }

        function renderizar(datos, paginaSolicitada) {

            if (
                !datos ||
                !Number.isSafeInteger(datos.total) ||
                datos.total < 0 ||
                datos.pagina !== paginaSolicitada ||
                !Array.isArray(datos.registros) ||
                datos.registros.length > datos.total ||
                typeof datos.tieneAnterior !== "boolean" ||
                typeof datos.tieneSiguiente !== "boolean"
            ) {
                throw new Error("Respuesta REST invalida.");
            }

            const fragmento =
                document.createDocumentFragment();

            const identificadores = new Set();

            for (const mascota of datos.registros) {

                const fila = construirFila(mascota);

                if (identificadores.has(mascota.id)) {
                    throw new Error("Mascota duplicada.");
                }

                identificadores.add(mascota.id);

                fragmento.append(fila);
            }

            if (!datos.registros.length) {

                const fila = elemento("tr");

                const celda = elemento(
                    "td",
                    "No se encontraron mascotas registradas."
                );

                celda.colSpan = 7;

                fila.append(celda);
                fragmento.append(fila);
            }

            tabla.replaceChildren(fragmento);

            total.textContent = String(datos.total);

            pagina = datos.pagina;

            tieneAnterior = datos.tieneAnterior;
            tieneSiguiente = datos.tieneSiguiente;

            indicador.textContent = "Pagina " + pagina;

            paginacion.hidden = !(
                tieneAnterior || tieneSiguiente
            );
        }

        async function cargar(
            nuevaPagina = 1,
            nuevaBusqueda = busqueda
        ) {

            if (!vigente) return false;

            if (!autorizado()) {
                limpiarListado();
                return false;
            }

            const actual = ++solicitud;

            ocupado = true;

            controles();

            mostrarMensaje("Consultando mascotas...");

            try {

                const datos = await api.listar({
                    pagina: nuevaPagina,
                    busqueda: nuevaBusqueda
                });

                if (!vigente || actual !== solicitud) {
                    return false;
                }

                if (!autorizado()) {
                    limpiarListado();
                    return false;
                }

                renderizar(datos, nuevaPagina);

                busqueda = nuevaBusqueda;

                disponible = true;

                panel.dataset.petcareMascotasRest = "true";

                mostrarMensaje("");

                return true;

            } catch (error) {

                if (!vigente || actual !== solicitud) {
                    return false;
                }

                if (
                    !autorizado() ||
                    error?.status === 401 ||
                    error?.status === 403
                ) {

                    limpiarListado();

                    mostrarMensaje(
                        "Consulta REST no autorizada."
                    );

                    return false;
                }

                vaciarDatos();

                disponible = false;

                panel.dataset.petcareMascotasRest = "false";

                mostrarMensaje(
                    "No fue posible actualizar el listado."
                );

                return false;

            } finally {

                if (vigente && actual === solicitud) {

                    ocupado = false;

                    controles();
                }
            }
        }

        const opcionesEvento = {
            signal: eventos.signal
        };

        formulario.addEventListener(
            "submit",
            evento => {

                evento.preventDefault();

                if (disponible && !ocupado) {
                    cargar(1, buscador.value.trim());
                }
            },
            opcionesEvento
        );

        formulario.addEventListener(
            "reset",
            evento => {

                evento.preventDefault();

                if (disponible && !ocupado) {

                    buscador.value = "";

                    cargar(1, "");
                }
            },
            opcionesEvento
        );

        anterior.addEventListener(
            "click",
            () => {

                if (
                    disponible &&
                    !ocupado &&
                    tieneAnterior
                ) {
                    cargar(pagina - 1);
                }
            },
            opcionesEvento
        );

        siguiente.addEventListener(
            "click",
            () => {

                if (
                    disponible &&
                    !ocupado &&
                    tieneSiguiente
                ) {
                    cargar(pagina + 1);
                }
            },
            opcionesEvento
        );

        crear.addEventListener(
            "click",
            evento => {

                evento.preventDefault();

                if (
                    vigente &&
                    disponible &&
                    !ocupado &&
                    autorizado() &&
                    central.tienePermiso(
                        identidad, "mascotas", "add"
                    )
                ) {

                    global.location.assign(
                        destinoSeguro(
                            "mascota-formulario.html"
                        )
                    );
                }
            },
            opcionesEvento
        );

        instancia = function () {

            vigente = false;

            solicitud++;

            eventos.abort();

            vaciarDatos();

            buscador.value = "";

            for (const control of [
                buscador, botonBuscar, botonLimpiar,
                anterior, siguiente, crear
            ]) {
                control.disabled = true;
            }

            panel.dataset.petcareMascotasRest = "false";

            delete panel.dataset.restInicializado;

            panel.removeAttribute("aria-busy");

            mostrarMensaje(
                "Consulta pendiente de autorizacion."
            );
        };

        vaciarDatos();

        return cargar(1, "");
    }

    global.PetCareMascotasLista = Object.freeze({
        version: VERSION,
        cargar: iniciar,
        limpiar: limpiarListado
    });

})(window);
