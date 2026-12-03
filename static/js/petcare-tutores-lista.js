/**
 * PetCare - Controlador listado REST Tutores
 * Version V1.2.35
 * PETCARE_TUTORES_LISTA_V1232 | PETCARE_TUTORES_INIT_V1235
 */

(function (global) {
    "use strict";

    function iniciar() {

        const panel = document.querySelector(
            '[data-petcare-tutores-rest="true"]'
        );

        if (!panel || panel.dataset.restInicializado) {
            return;
        }

        const api = global.PetCareTutores;

        if (!api || api.version !== "1.2.31") {
            return;
        }

        const tabla = panel.querySelector(
            ".data-table tbody"
        );

        const total = panel.querySelector(
            ".tutores-total-numero"
        );

        const formulario = panel.querySelector(
            ".tutores-busqueda"
        );

        const buscador = formulario?.querySelector(
            'input[name="q"]'
        );

        const limpiar = formulario?.querySelector("a");

        const mensaje = panel.querySelector(
            "[data-rest-mensaje]"
        );

        const paginacion = panel.querySelector(
            "[data-rest-paginacion]"
        );

        const anterior = panel.querySelector(
            "[data-rest-anterior]"
        );

        const siguiente = panel.querySelector(
            "[data-rest-siguiente]"
        );

        const indicador = panel.querySelector(
            "[data-rest-pagina]"
        );

        if (
            !tabla || !total || !formulario ||
            !buscador || !limpiar || !mensaje ||
            !paginacion || !anterior ||
            !siguiente || !indicador
        ) {
            return;
        }

        const rutaDetalle = panel.dataset.rutaDetalle;
        const rutaEditar = panel.dataset.rutaEditar;

        const puedeEditar =
            panel.dataset.puedeEditar === "true";

        if (
            !rutaDetalle ||
            !rutaDetalle.includes("/0/") ||
            (
                puedeEditar &&
                (!rutaEditar || !rutaEditar.includes("/0/"))
            )
        ) {
            return;
        }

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
                ruta.replace(
                    "/0/",
                    "/" + valor + "/"
                ),
                global.location.origin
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

                if (actual !== solicitud) {
                    return;
                }

                renderizar(datos);

                busqueda = nuevaBusqueda;

                mostrarMensaje("");

            } catch (error) {

                if (actual !== solicitud) {
                    return;
                }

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
            }
        );

        limpiar.addEventListener(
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
            }
        );

        anterior.addEventListener(
            "click",
            function () {

                if (!ocupado && tieneAnterior) {

                    cargar(pagina - 1);
                }
            }
        );

        siguiente.addEventListener(
            "click",
            function () {

                if (!ocupado && tieneSiguiente) {

                    cargar(pagina + 1);
                }
            }
        );

        cargar(1, busqueda);
    }

    if (document.readyState !== "complete") {

        global.addEventListener(
            "load",
            iniciar,
            { once: true }
        );

    } else {

        iniciar();
    }

})(window);
