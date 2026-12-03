/**
 * PetCare - Controlador REST Veterinarios
 * Version V1.2.71
 * PETCARE_VETERINARIOS_LISTA_V1271
 */

(function (global) {
    "use strict";

    function iniciar() {

        const panel = document.querySelector(
            '[data-petcare-veterinarios-rest="true"]'
        );

        if (!panel || panel.dataset.restInicializado) return;

        const api = global.PetCareVeterinarios;

        if (!api || api.version !== "1.2.71") return;

        const buscar = selector => panel.querySelector(selector);

        const lista = buscar(".veterinarios-v3457-lista");
        const total = buscar("[data-rest-total]");
        const formulario = buscar(".veterinarios-v17-buscador");

        const buscador = formulario?.querySelector(
            'input[name="q"]'
        );

        const limpiar = formulario?.querySelector(
            "[data-rest-limpiar]"
        );

        const mensaje = buscar("[data-rest-mensaje]");
        const paginacion = buscar("[data-rest-paginacion]");
        const anterior = buscar("[data-rest-anterior]");
        const siguiente = buscar("[data-rest-siguiente]");
        const indicador = buscar("[data-rest-pagina]");

        if ([
            lista, total, formulario, buscador, limpiar,
            mensaje, paginacion, anterior, siguiente,
            indicador
        ].some(elemento => !elemento)) return;

        const rutaDetalle = panel.dataset.rutaDetalle;
        const rutaEditar = panel.dataset.rutaEditar;

        const puedeEditar =
            panel.dataset.puedeEditar === "true";

        if (!rutaDetalle?.includes("/0/")) return;

        if (
            puedeEditar &&
            !rutaEditar?.includes("/0/")
        ) return;

        panel.dataset.restInicializado = "true";

        let pagina = 1;
        let busqueda = buscador.value.trim();
        let solicitud = 0;
        let ocupado = false;
        let tieneAnterior = false;
        let tieneSiguiente = false;
        let restDisponible = false;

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

            anterior.disabled = ocupado || !tieneAnterior;
            siguiente.disabled = ocupado || !tieneSiguiente;

            panel.setAttribute(
                "aria-busy",
                String(ocupado)
            );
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

        function enlace(texto, ruta, id, clase) {

            const valor = validarId(id);

            const url = new URL(
                ruta.replace("/0/", "/" + valor + "/"),
                global.location.origin
            );

            if (
                url.origin !== global.location.origin ||
                !["http:", "https:"].includes(url.protocol)
            ) {
                throw new Error("Ruta no autorizada.");
            }

            const nodo = elemento("a", texto, clase);

            nodo.href = url.href;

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

            const fragmento =
                document.createDocumentFragment();

            if (!datos.registros.length) {

                fragmento.append(
                    elemento(
                        "div",
                        criterio
                            ? "No se encontraron profesionales con ese criterio."
                            : "Todav\u00eda no hay veterinarios registrados.",
                        "veterinarios-v17-vacio"
                    )
                );

            } else {

                datos.registros.forEach(veterinario => {
                    fragmento.append(
                        construirFicha(veterinario)
                    );
                });
            }

            lista.replaceChildren(fragmento);

            total.textContent =
                String(datos.total) +
                " profesionales encontrados";

            pagina = datos.pagina;

            tieneAnterior = datos.tieneAnterior;
            tieneSiguiente = datos.tieneSiguiente;

            indicador.textContent =
                "P\u00e1gina " + pagina;

            paginacion.hidden =
                !(tieneAnterior || tieneSiguiente);

            limpiar.hidden = !criterio;
        }

        async function cargar(
            nuevaPagina = 1,
            nuevaBusqueda = busqueda
        ) {

            const actual = ++solicitud;

            ocupado = true;

            controles();

            mostrarMensaje(
                "Consultando veterinarios..."
            );

            try {

                const datos = await api.listar({
                    pagina: nuevaPagina,
                    busqueda: nuevaBusqueda
                });

                if (actual !== solicitud) return;

                renderizar(datos, nuevaBusqueda);

                busqueda = nuevaBusqueda;

                restDisponible = true;

                mostrarMensaje("");

            } catch (error) {

                if (actual !== solicitud) return;

                restDisponible = false;

                paginacion.hidden = true;

                limpiar.hidden = false;

                if (error.status === 401) {

                    mostrarMensaje(
                        "Sesi\u00f3n REST no disponible."
                    );

                } else if (error.status === 403) {

                    mostrarMensaje(
                        "Consulta REST no autorizada."
                    );

                } else {

                    mostrarMensaje(
                        "No fue posible actualizar el listado."
                    );
                }

            } finally {

                if (actual === solicitud) {

                    ocupado = false;

                    controles();
                }
            }
        }

        formulario.addEventListener("submit", evento => {

            if (!restDisponible) return;

            evento.preventDefault();

            cargar(1, buscador.value.trim());
        });

        limpiar.addEventListener("click", evento => {

            if (
                !restDisponible ||
                evento.ctrlKey ||
                evento.metaKey ||
                evento.shiftKey ||
                evento.altKey
            ) return;

            evento.preventDefault();

            buscador.value = "";

            cargar(1, "");
        });

        anterior.addEventListener("click", () => {

            if (
                restDisponible &&
                !ocupado &&
                tieneAnterior
            ) {
                cargar(pagina - 1);
            }
        });

        siguiente.addEventListener("click", () => {

            if (
                restDisponible &&
                !ocupado &&
                tieneSiguiente
            ) {
                cargar(pagina + 1);
            }
        });

        cargar(1, busqueda);
    }

    if (document.readyState === "complete") {

        iniciar();

    } else {

        global.addEventListener(
            "load",
            iniciar,
            { once: true }
        );
    }

})(window);
