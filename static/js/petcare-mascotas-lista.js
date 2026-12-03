/**
 * PetCare - Controlador REST Mascotas
 * V1.2.69
 * PETCARE_MASCOTAS_LISTA_V1269
 */
(function (global) {
    "use strict";

    function iniciar() {
        const panel = document.querySelector(
            '[data-petcare-mascotas-rest="true"]'
        );

        if (!panel || panel.dataset.restInicializado) return;

        const api = global.PetCareMascotas;

        if (!api || api.version !== "1.2.68") return;

        const buscar = selector => panel.querySelector(selector);

        const tabla = buscar(".data-table tbody");
        const total = buscar(".mascotas-contador");
        const formulario = buscar(".mascotas-v14-buscador");
        const buscador = formulario?.querySelector('input[name="q"]');
        const limpiar = formulario?.querySelector("a");
        const mensaje = buscar("[data-rest-mensaje]");
        const paginacion = buscar("[data-rest-paginacion]");
        const anterior = buscar("[data-rest-anterior]");
        const siguiente = buscar("[data-rest-siguiente]");
        const indicador = buscar("[data-rest-pagina]");

        if ([
            tabla, total, formulario, buscador, limpiar,
            mensaje, paginacion, anterior, siguiente, indicador
        ].some(elemento => !elemento)) return;

        const rutaDetalle = panel.dataset.rutaDetalle;
        const rutaTutor = panel.dataset.rutaTutor;

        if (!rutaDetalle?.includes("/0/") ||
            !rutaTutor?.includes("/0/")) return;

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
            panel.setAttribute("aria-busy", String(ocupado));
        }

        function enlace(texto, ruta, id, clase = "") {
            const valor = String(id);

            if (!/^[1-9]\d*$/.test(valor) ||
                !Number.isSafeInteger(Number(valor))) {
                throw new Error("Identificador invalido.");
            }

            const url = new URL(
                ruta.replace("/0/", "/" + valor + "/"),
                global.location.origin
            );

            if (url.origin !== global.location.origin ||
                !["http:", "https:"].includes(url.protocol)) {
                throw new Error("Ruta no autorizada.");
            }

            const nodo = elemento("a", texto, clase);
            nodo.href = url.href;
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

        function construirFila(mascota) {
            const fila = elemento("tr");

            const nombre = elemento("td");
            const vinculo = enlace("", rutaDetalle, mascota.id);

            vinculo.append(elemento("strong", mascota.nombre));
            nombre.append(vinculo);

            const tutor = elemento("td");

            tutor.append(enlace(
                mascota.tutor_nombre_completo || "Tutor sin nombre",
                rutaTutor,
                mascota.tutor
            ));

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
                rutaDetalle,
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
                elemento("td", mascota.especie_display || mascota.especie),
                elemento("td", mascota.raza || "No registrada"),
                tutor,
                elemento("td", mascota.sexo_display || mascota.sexo),
                estado,
                acciones
            );

            return fila;
        }

        function renderizar(datos) {
            const fragmento = document.createDocumentFragment();

            if (!datos.registros.length) {
                const fila = elemento("tr");
                const celda = elemento(
                    "td",
                    "No se encontraron mascotas registradas."
                );

                celda.colSpan = 7;
                fila.append(celda);
                fragmento.append(fila);
            } else {
                datos.registros.forEach(mascota => {
                    fragmento.append(construirFila(mascota));
                });
            }

            tabla.replaceChildren(fragmento);
            total.textContent = String(datos.total);

            pagina = datos.pagina;
            tieneAnterior = datos.tieneAnterior;
            tieneSiguiente = datos.tieneSiguiente;

            indicador.textContent = "P\u00e1gina " + pagina;
            paginacion.hidden = !(tieneAnterior || tieneSiguiente);
        }

        async function cargar(nuevaPagina = 1, nuevaBusqueda = busqueda) {
            const actual = ++solicitud;

            ocupado = true;
            controles();
            mostrarMensaje("Consultando mascotas...");

            try {
                const datos = await api.listar({
                    pagina: nuevaPagina,
                    busqueda: nuevaBusqueda
                });

                if (actual !== solicitud) return;

                renderizar(datos);
                busqueda = nuevaBusqueda;
                restDisponible = true;
                mostrarMensaje("");

            } catch (error) {
                if (actual !== solicitud) return;

                restDisponible = false;
                paginacion.hidden = true;

                if (error.status === 401) {
                    mostrarMensaje("Sesi\u00f3n REST no disponible.");
                } else if (error.status === 403) {
                    mostrarMensaje("Consulta REST no autorizada.");
                } else {
                    mostrarMensaje("No fue posible actualizar el listado.");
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
            if (!restDisponible ||
                evento.ctrlKey || evento.metaKey ||
                evento.shiftKey || evento.altKey) return;

            evento.preventDefault();
            buscador.value = "";
            cargar(1, "");
        });

        anterior.addEventListener("click", () => {
            if (restDisponible && !ocupado && tieneAnterior) {
                cargar(pagina - 1);
            }
        });

        siguiente.addEventListener("click", () => {
            if (restDisponible && !ocupado && tieneSiguiente) {
                cargar(pagina + 1);
            }
        });

        cargar(1, busqueda);
    }

    if (document.readyState === "complete") {
        iniciar();
    } else {
        global.addEventListener("load", iniciar, { once: true });
    }

})(window);
