/**
 * PetCare - Controlador listado REST Tutores
 * Version V1.3.72
 * PETCARE_TUTORES_LISTA_V1372
 */

(function (global) {
    "use strict";

    const VERSION = "1.3.72";

    let instancia = null;

    function limpiarListado() {

        if (instancia) {
            instancia();
            instancia = null;
        }
    }

    function iniciar(identidad) {

        limpiarListado();

        const central = global.PetCareAPI;

        if (
            !central ||
            central.version !== "1.3.42" ||
            !central.tieneSesion() ||
            !central.tienePermiso(
                identidad, "tutores", "view"
            )
        ) {
            return false;
        }

        const panel = document.getElementById("pc-tutores-panel");

        if (!panel || panel.dataset.restInicializado) {
            return;
        }

        const api = global.PetCareTutores;

        if (!api || api.version !== "1.3.70") {
            return;
        }

        const tabla = panel.querySelector(
            "#pc-tutores-tabla"
        );

        const total = panel.querySelector(
            "#pc-tutores-total"
        );

        const formulario = panel.querySelector(
            "#pc-tutores-busqueda"
        );

        const buscador = formulario?.querySelector(
            'input[name="q"], input[type="search"], input[type="text"]'
        );

        const limpiar = formulario?.querySelector(
            'a, button[type="reset"]'
        );

        const mensaje = panel.querySelector(
            "#pc-tutores-estado"
        );

        const paginacion = panel.querySelector(
            "#pc-tutores-paginacion"
        );

        const anterior = panel.querySelector(
            "#pc-tutores-anterior"
        );

        const siguiente = panel.querySelector(
            "#pc-tutores-siguiente"
        );

        const indicador = panel.querySelector(
            "#pc-tutores-pagina"
        );

        if (
            !tabla || !total || !formulario ||
            !buscador || !mensaje ||
            !paginacion || !anterior ||
            !siguiente || !indicador
        ) {
            return;
        }

        const rutaDetalle = "tutor-detalle.html";
        const rutaEditar = "tutor-formulario.html";

        const puedeEditar = central.tienePermiso(
            identidad, "tutores", "change"
        );

        const eventos = new AbortController();

        const autorizado = () =>
            central.tieneSesion() &&
            central.tienePermiso(
                identidad, "tutores", "view"
            );

        panel.dataset.restInicializado = "true";

        let pagina = 1;
        let busqueda = buscador.value.trim();
        let solicitud = 0;
        let ocupado = false;
        let tieneAnterior = false;
        let tieneSiguiente = false;

        function mostrarMensaje(texto) {

            mensaje.textContent = texto;
            mensaje.hidden = !texto;
        }

        function actualizarControles() {

            anterior.disabled =
                ocupado || !tieneAnterior;

            siguiente.disabled =
                ocupado || !tieneSiguiente;

            panel.setAttribute(
                "aria-busy",
                String(ocupado)
            );
        }

        function celda(texto) {

            const elemento =
                document.createElement("td");

            elemento.textContent = String(
                texto ?? ""
            );

            return elemento;
        }

        function enlace(texto, clase, ruta, id) {

            const valor = String(id);

            if (!/^[1-9]\d*$/.test(valor)) {
                throw new Error(
                    "Identificador de tutor invalido."
                );
            }

            const destino = new URL(
                ruta,
                global.location.href
            );

            if (
                destino.origin !== global.location.origin ||
                !["http:", "https:"].includes(
                    destino.protocol
                )
            ) {
                throw new Error("Ruta no autorizada.");
            }

            const elemento =
                document.createElement("a");

            elemento.textContent = texto;
            elemento.className = clase;
            destino.searchParams.set("id", valor);

            elemento.href = destino.href;

            return elemento;
        }

        function construirFila(tutor) {

            const fila =
                document.createElement("tr");

            fila.append(
                celda(tutor.rut),
                celda(
                    [tutor.nombre, tutor.apellido]
                        .filter(Boolean)
                        .join(" ")
                ),
                celda(tutor.telefono),
                celda(tutor.correo)
            );

            const estado =
                document.createElement("td");

            const etiqueta =
                document.createElement("span");

            etiqueta.className = tutor.activo
                ? "estado-cita estado-programada"
                : "estado-cita estado-cancelada";

            etiqueta.textContent = tutor.activo
                ? "Activo"
                : "Inactivo";

            estado.append(etiqueta);

            const acciones =
                document.createElement("td");

            acciones.append(
                enlace(
                    "Ver",
                    "tutor-accion-ver",
                    rutaDetalle,
                    tutor.id
                )
            );

            if (puedeEditar) {

                acciones.append(
                    document.createTextNode(" "),
                    enlace(
                        "Editar",
                        "tutor-accion-editar",
                        rutaEditar,
                        tutor.id
                    )
                );
            }

            fila.append(estado, acciones);

            return fila;
        }

        function renderizar(datos) {

            const fragmento =
                document.createDocumentFragment();

            if (!datos.registros.length) {

                const fila =
                    document.createElement("tr");

                const contenido = celda(
                    "No se encontraron tutores."
                );

                contenido.colSpan = 6;

                fila.append(contenido);
                fragmento.append(fila);

            } else {

                for (const tutor of datos.registros) {

                    fragmento.append(
                        construirFila(tutor)
                    );
                }
            }

            tabla.replaceChildren(fragmento);

            total.textContent = String(datos.total);

            pagina = datos.pagina;

            tieneAnterior = datos.tieneAnterior;
            tieneSiguiente = datos.tieneSiguiente;

            indicador.textContent =
                "Pagina " + pagina;

            paginacion.hidden = !(
                tieneAnterior || tieneSiguiente
            );
        }

        async function cargar(
            nuevaPagina = 1,
            nuevaBusqueda = busqueda
        ) {

            if (!autorizado()) {
                limpiarListado();
                return;
            }

            const actual = ++solicitud;

            ocupado = true;

            actualizarControles();

            mostrarMensaje(
                "Consultando tutores..."
            );

            try {

                const datos = await api.listar({
                    pagina: nuevaPagina,
                    busqueda: nuevaBusqueda
                });

                if (actual !== solicitud || !autorizado()) {
                    return;
                }

                renderizar(datos);

                busqueda = nuevaBusqueda;

                mostrarMensaje("");

            } catch (error) {

                if (actual !== solicitud || !autorizado()) {
                    return;
                }

                tabla.replaceChildren();
                total.textContent = "\u2014";

                tieneAnterior = false;
                tieneSiguiente = false;

                if (error.status === 401) {

                    mostrarMensaje(
                        "Sesion no disponible. " +
                        "Vuelva a iniciar sesion."
                    );

                } else if (error.status === 403) {

                    mostrarMensaje(
                        "No tiene autorizacion " +
                        "para consultar la API."
                    );

                } else {

                    mostrarMensaje(
                        "No fue posible actualizar " +
                        "el listado de tutores."
                    );
                }

            } finally {

                if (actual === solicitud) {

                    ocupado = false;

                    actualizarControles();
                }
            }
        }

        formulario.addEventListener(
            "submit",
            function (evento) {

                evento.preventDefault();

                cargar(
                    1,
                    buscador.value.trim()
                );
            },
            { signal: eventos.signal }
        );

        limpiar?.addEventListener(
            "click",
            function (evento) {

                if (
                    evento.ctrlKey ||
                    evento.metaKey ||
                    evento.shiftKey ||
                    evento.altKey
                ) {
                    return;
                }

                evento.preventDefault();

                buscador.value = "";

                cargar(1, "");
            },
            { signal: eventos.signal }
        );

        anterior.addEventListener(
            "click",
            function () {

                if (!ocupado && tieneAnterior) {

                    cargar(pagina - 1);
                }
            },
            { signal: eventos.signal }
        );

        siguiente.addEventListener(
            "click",
            function () {

                if (!ocupado && tieneSiguiente) {

                    cargar(pagina + 1);
                }
            },
            { signal: eventos.signal }
        );

        instancia = function () {

            solicitud++;
            eventos.abort();

            tabla.replaceChildren();
            total.textContent = "\u2014";
            indicador.textContent = "Pagina 1";

            anterior.disabled = true;
            siguiente.disabled = true;

            paginacion.hidden = true;

            buscador.value = "";

            mostrarMensaje(
                "Consulta pendiente de autorizacion."
            );

            panel.removeAttribute("aria-busy");

            delete panel.dataset.restInicializado;
        };

        return cargar(1, busqueda);
    }

    global.PetCareTutoresLista = Object.freeze({
        version: VERSION,
        cargar: iniciar,
        limpiar: limpiarListado
    });

})(window);
