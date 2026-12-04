/**
 * PetCare - Listado independiente Veterinarios
 * Version V1.3.137
 * PETCARE_VETERINARIOS_LISTA_V13137
 */

(function (global) {
    "use strict";

    const VERSION = "1.3.137";

    let generacion = 0;
    let eventos = null;
    let identidadActual = null;

    function obtenerElementos() {

        const elementos = {};

        for (const nombre of [
            "panel", "lista", "total", "busqueda",
            "estado", "paginacion", "anterior",
            "siguiente", "pagina", "crear", "limpiar"
        ]) {

            elementos[nombre] = document.getElementById(
                "pc-veterinarios-" + nombre
            );
        }

        elementos.buscador =
            elementos.busqueda?.querySelector(
                'input[name="q"]'
            );

        elementos.buscar =
            elementos.busqueda?.querySelector(
                'button[type="submit"]'
            );

        return elementos;
    }

    function permiso(identidad, accion) {

        const api = global.PetCareAPI;

        return Boolean(
            api &&
            api.version === "1.3.42" &&
            api.tieneSesion() &&
            api.tienePermiso(
                identidad, "veterinarios", accion
            )
        );
    }

    function limpiar() {

        generacion++;
        identidadActual = null;

        eventos?.abort();
        eventos = null;

        const e = obtenerElementos();

        if (e.lista) e.lista.replaceChildren();

        if (e.total) {
            e.total.textContent =
                "\u2014 profesionales encontrados";
        }

        if (e.buscador) e.buscador.value = "";

        for (const nombre of [
            "buscador", "buscar", "limpiar",
            "anterior", "siguiente", "crear"
        ]) {

            if (e[nombre]) {
                e[nombre].disabled = true;
            }
        }

        if (e.paginacion) e.paginacion.hidden = true;

        if (e.pagina) {
            e.pagina.textContent = "P\u00e1gina 1";
        }

        if (e.panel) {

            e.panel.dataset.petcareVeterinariosRest =
                "false";

            e.panel.removeAttribute("aria-busy");

            delete e.panel.dataset.restInicializado;
        }

        if (e.estado) {

            e.estado.hidden = false;

            e.estado.textContent =
                "Consulta REST pendiente.";
        }
    }

    async function inicializar(identidad) {

        limpiar();

        const e = obtenerElementos();

        if (Object.values(e).some(nodo => !nodo)) {
            return false;
        }

        const api = global.PetCareVeterinarios;

        if (
            !api ||
            api.version !== "1.3.132" ||
            !permiso(identidad, "view")
        ) {

            e.estado.textContent =
                "Consulta REST no autorizada.";

            return false;
        }

        identidadActual = identidad;

        const ciclo = generacion;

        eventos = new AbortController();

        const opciones = { signal: eventos.signal };

        const lista = e.lista;

        const rutaDetalle = "veterinario-detalle.html";
        const rutaEditar = "veterinario-formulario.html";

        const puedeEditar = permiso(
            identidad, "change"
        );

        let pagina = 1;
        let busqueda = "";
        let solicitud = 0;
        let ocupado = false;
        let tieneAnterior = false;
        let tieneSiguiente = false;

        function vigente() {

            return (
                ciclo === generacion &&
                identidadActual === identidad &&
                permiso(identidad, "view")
            );
        }

        function mensaje(texto) {

            e.estado.textContent = texto;
            e.estado.hidden = !texto;
        }

        function controles() {

            const autorizado = vigente();

            e.buscador.disabled =
                !autorizado || ocupado;

            e.buscar.disabled =
                !autorizado || ocupado;

            e.limpiar.disabled =
                !autorizado || ocupado;

            e.anterior.disabled =
                !autorizado || ocupado || !tieneAnterior;

            e.siguiente.disabled =
                !autorizado || ocupado || !tieneSiguiente;

            e.crear.disabled =
                !autorizado ||
                ocupado ||
                !permiso(identidad, "add");

            e.panel.setAttribute(
                "aria-busy", String(ocupado)
            );
        }

        function elemento(etiqueta, texto = "", clase = "") {

            const nodo = document.createElement(etiqueta);

            nodo.textContent = String(texto ?? "");

            if (clase) nodo.className = clase;

            return nodo;
        }

        function validarId(id) {

            const valor = String(id);

            if (
                !/^[1-9]\d*$/.test(valor) ||
                !Number.isSafeInteger(Number(valor))
            ) {
                throw new Error(
                    "Identificador de veterinario invalido."
                );
            }

            return valor;
        }


        function urlSegura(ruta, id = null) {

            if (![
                "veterinario-detalle.html",
                "veterinario-formulario.html"
            ].includes(ruta)) {

                throw new Error("Ruta no autorizada.");
            }

            const url = new URL(
                ruta, global.location.href
            );

            if (
                url.origin !== global.location.origin ||
                !["http:", "https:"].includes(url.protocol)
            ) {

                throw new Error("Ruta no autorizada.");
            }

            if (id !== null) {

                url.searchParams.set(
                    "id", validarId(id)
                );
            }

            return url.href;
        }

        function enlace(texto, ruta, id, clase) {

            const nodo = elemento("a", texto, clase);

            nodo.href = urlSegura(ruta, id);

            nodo.addEventListener("click", evento => {

                if (
                    !vigente() ||
                    (
                        ruta === rutaEditar &&
                        !permiso(identidad, "change")
                    )
                ) {

                    evento.preventDefault();
                }

            }, opciones);

            return nodo;
        }

        function iconoVeterinario() {

            const ns = "http://www.w3.org/2000/svg";

            const svg = document.createElementNS(ns, "svg");

            const atributos = {
                width: "25",
                height: "25",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.9",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "aria-hidden": "true"
            };

            Object.entries(atributos).forEach(([k, v]) => {
                svg.setAttribute(k, v);
            });

            [
                "M6 3v5",
                "M10 3v5",
                "M6 3H5",
                "M10 3h1",
                "M5 8a3 3 0 0 0 6 0",
                "M8 11v3a5 5 0 0 0 10 0v-2"
            ].forEach(d => {

                const path = document.createElementNS(
                    ns, "path"
                );

                path.setAttribute("d", d);
                svg.append(path);
            });

            const circulo = document.createElementNS(
                ns, "circle"
            );

            circulo.setAttribute("cx", "18");
            circulo.setAttribute("cy", "10");
            circulo.setAttribute("r", "2");

            svg.append(circulo);

            return svg;
        }

        function bloque(titulo, principal, secundario) {

            const nodo = elemento(
                "div",
                "",
                "veterinarios-v3457-bloque"
            );

            nodo.append(
                elemento("span", titulo),
                elemento("strong", principal),
                elemento("small", secundario)
            );

            return nodo;
        }

        function construirFicha(veterinario) {

            const id = validarId(veterinario.id);

            if (typeof veterinario.activo !== "boolean") {
                throw new Error("Estado profesional invalido.");
            }

            const campos = [
                "nombre",
                "apellido",
                "rut",
                "especialidad",
                "numero_registro",
                "correo",
                "telefono"
            ];

            if (campos.some(
                campo => typeof veterinario[campo] !== "string"
            )) {
                throw new Error("Datos profesionales invalidos.");
            }

            const ficha = elemento(
                "article",
                "",
                "veterinarios-v3457-ficha"
            );

            ficha.dataset.veterinarioId = id;

            const cabecera = elemento(
                "div",
                "",
                "veterinarios-v3457-cabecera"
            );

            const identidad = elemento(
                "div",
                "",
                "veterinarios-v3457-identidad"
            );

            const icono = elemento(
                "div",
                "",
                "veterinarios-v3457-icono"
            );

            icono.append(iconoVeterinario());

            const informacion = elemento("div");

            const nombreCompleto = [
                veterinario.nombre,
                veterinario.apellido
            ].join(" ").trim();

            informacion.append(
                elemento("h3", nombreCompleto),
                elemento("p", "RUT: " + veterinario.rut)
            );

            identidad.append(icono, informacion);

            const estado = elemento(
                "span",
                veterinario.activo ? "Activo" : "Inactivo",
                veterinario.activo
                    ? "veterinarios-v17-estado activo"
                    : "veterinarios-v17-estado inactivo"
            );

            cabecera.append(identidad, estado);

            const datos = elemento(
                "div",
                "",
                "veterinarios-v3457-datos"
            );

            datos.append(
                bloque(
                    "Especialidad",
                    veterinario.especialidad,
                    "Registro: " + veterinario.numero_registro
                ),
                bloque(
                    "Contacto",
                    veterinario.correo,
                    veterinario.telefono
                )
            );

            const acciones = elemento(
                "div",
                "",
                "veterinarios-v3457-acciones"
            );

            acciones.append(
                enlace(
                    "Ver ficha",
                    rutaDetalle,
                    id,
                    "veterinarios-v3457-ver"
                )
            );

            if (puedeEditar) {

                acciones.append(
                    enlace(
                        "Editar",
                        rutaEditar,
                        id,
                        "veterinarios-v3457-editar"
                    )
                );
            }

            ficha.append(cabecera, datos, acciones);

            return ficha;
        }


        function renderizar(datos, criterio) {

            if (
                !datos ||
                !Number.isSafeInteger(datos.total) ||
                datos.total < 0 ||
                !Number.isSafeInteger(datos.pagina) ||
                datos.pagina < 1 ||
                !Array.isArray(datos.registros) ||
                datos.registros.length > datos.total ||
                typeof datos.tieneAnterior !== "boolean" ||
                typeof datos.tieneSiguiente !== "boolean"
            ) {

                throw new Error(
                    "Respuesta REST invalida."
                );
            }

            const fragmento =
                document.createDocumentFragment();

            const identificadores = new Set();

            for (const veterinario of datos.registros) {

                const id = validarId(veterinario.id);

                if (identificadores.has(id)) {

                    throw new Error(
                        "Veterinario duplicado."
                    );
                }

                identificadores.add(id);

                fragmento.append(
                    construirFicha(veterinario)
                );
            }

            if (!datos.registros.length) {

                fragmento.append(
                    elemento(
                        "div",
                        criterio
                            ? "No se encontraron profesionales."
                            : "No hay veterinarios registrados.",
                        "veterinarios-v17-vacio"
                    )
                );
            }

            lista.replaceChildren(fragmento);

            e.total.textContent =
                String(datos.total) +
                " profesionales encontrados";

            pagina = datos.pagina;

            tieneAnterior = datos.tieneAnterior;
            tieneSiguiente = datos.tieneSiguiente;

            e.pagina.textContent =
                "P\u00e1gina " + pagina;

            e.paginacion.hidden =
                !(tieneAnterior || tieneSiguiente);
        }

        async function cargarPagina(
            nuevaPagina = 1,
            criterio = busqueda
        ) {

            if (!vigente()) {

                if (ciclo === generacion) limpiar();

                return false;
            }

            const actual = ++solicitud;

            ocupado = true;

            controles();

            mensaje("Consultando veterinarios...");

            try {

                const datos = await api.listar({
                    pagina: nuevaPagina,
                    busqueda: criterio
                });

                if (
                    ciclo !== generacion ||
                    actual !== solicitud
                ) return false;

                if (!vigente()) {

                    limpiar();

                    return false;
                }

                if (datos?.pagina !== nuevaPagina) {

                    throw new Error(
                        "Pagina REST inesperada."
                    );
                }

                renderizar(datos, criterio);

                busqueda = criterio;

                e.panel.dataset.petcareVeterinariosRest =
                    "true";

                mensaje("");

                return true;

            } catch (error) {

                if (
                    ciclo !== generacion ||
                    actual !== solicitud
                ) return false;

                limpiar();

                if (error?.status === 401) {

                    mensaje("Sesion REST no disponible.");

                } else if (error?.status === 403) {

                    mensaje("Consulta REST no autorizada.");

                } else {

                    mensaje(
                        "No fue posible cargar veterinarios."
                    );
                }

                return false;

            } finally {

                if (
                    ciclo === generacion &&
                    actual === solicitud
                ) {

                    ocupado = false;

                    controles();
                }
            }
        }

        e.busqueda.addEventListener(
            "submit", evento => {

                evento.preventDefault();

                if (vigente() && !ocupado) {

                    cargarPagina(
                        1, e.buscador.value.trim()
                    );
                }

            }, opciones
        );

        e.busqueda.addEventListener(
            "reset", evento => {

                evento.preventDefault();

                if (vigente() && !ocupado) {

                    e.buscador.value = "";

                    cargarPagina(1, "");
                }

            }, opciones
        );

        e.anterior.addEventListener(
            "click", () => {

                if (
                    vigente() &&
                    !ocupado &&
                    tieneAnterior
                ) cargarPagina(pagina - 1);

            }, opciones
        );

        e.siguiente.addEventListener(
            "click", () => {

                if (
                    vigente() &&
                    !ocupado &&
                    tieneSiguiente
                ) cargarPagina(pagina + 1);

            }, opciones
        );

        e.crear.addEventListener(
            "click", () => {

                if (
                    vigente() &&
                    !ocupado &&
                    permiso(identidad, "add")
                ) {

                    global.location.assign(
                        urlSegura(rutaEditar)
                    );
                }

            }, opciones
        );

        return await cargarPagina(1, "");
    }

    global.PetCareVeterinariosLista = Object.freeze({
        version: VERSION,
        cargar: inicializar,
        limpiar: limpiar
    });

})(window);
