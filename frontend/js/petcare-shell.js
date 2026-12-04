/*
 * PETCARE - FRONTEND INDEPENDIENTE
 * Controlador de sesion y menu
 * Version V1.3.155
 */

(function (global) {

    "use strict";

    const VERSION = "1.3.155";

    const rutas = Object.freeze({

        "tutores:crear": {
            recurso: "tutores",
            destino: "pages/tutor-formulario.html",
            permiso: "add"
        },

        "mascotas:crear": {
            recurso: "mascotas",
            destino: "pages/mascota-formulario.html",
            permiso: "add"
        },

        "veterinarios:crear": {
            recurso: "veterinarios",
            destino: "pages/veterinario-formulario.html",
            permiso: "add"
        },

        "citas:crear": {
            recurso: "citas",
            destino: "pages/cita-formulario.html",
            permiso: "add"
        },

        "citas:completadas": {
            recurso: "citas",
            destino: "pages/citas.html?vista=completadas",
            permiso: "view"
        },

        "citas:canceladas": {
            recurso: "citas",
            destino: "pages/citas.html?vista=canceladas",
            permiso: "view"
        },

        "citas:archivadas": {
            recurso: "citas",
            destino: "pages/citas.html?vista=archivadas",
            permiso: "view"
        },

        "dashboard": {
            recurso: "dashboard",
            destino: "index.html"
        },

        "tutores:lista": {
            recurso: "tutores",
            destino: "pages/tutores.html"
        },

        "mascotas:lista": {
            recurso: "mascotas",
            destino: "pages/mascotas.html"
        },

        "veterinarios:lista": {
            recurso: "veterinarios",
            destino: "pages/veterinarios.html"
        },

        "citas:lista": {
            recurso: "citas",
            destino: "pages/citas.html"
        }
    });

    function inicializar() {

        const api = global.PetCareAPI;

        // PETCARE_DASHBOARD_CICLO_V1360

        const dashboard = global.PetCareDashboard;

        // PETCARE_SHELL_TUTORES_V1374

        const tutoresLista = global.PetCareTutoresLista;

        // PETCARE_SHELL_FORMULARIO_TUTORES_V1380

        const tutoresFormulario =
            global.PetCareTutoresFormulario;

        const panelFormularioTutor =
            document.getElementById(
                "pc-tutor-formulario"
            );

        const formularioTutorDisponible = Boolean(
            tutoresFormulario &&
            tutoresFormulario.version === "1.3.78" &&
            typeof tutoresFormulario.cargar === "function" &&
            typeof tutoresFormulario.limpiar === "function"
        );

        function bloquearFormularioTutor() {

            if (!panelFormularioTutor) {
                return;
            }

            if (formularioTutorDisponible) {
                tutoresFormulario.limpiar();
            }

            panelFormularioTutor.reset();

            panelFormularioTutor.querySelectorAll(
                "input, textarea, select, button[type=submit]"
            ).forEach(campo => {

                campo.disabled = true;

                if (campo.type === "checkbox") {
                    campo.checked = false;
                } else if (
                    campo.tagName !== "BUTTON"
                ) {
                    campo.value = "";
                }
            });

            panelFormularioTutor.dataset.petcareTutorRest =
                "false";
        }


        // PETCARE_SHELL_DETALLE_TUTOR_V1387

        const tutoresDetalle =
            global.PetCareTutoresDetalle;

        const panelDetalleTutor =
            document.getElementById(
                "pc-tutor-detalle"
            );

        const detalleTutorDisponible = Boolean(
            tutoresDetalle &&
            tutoresDetalle.version === "1.3.92" &&
            typeof tutoresDetalle.cargar === "function" &&
            typeof tutoresDetalle.limpiar === "function"
        );

        function bloquearDetalleTutor() {

            if (!panelDetalleTutor) {
                return;
            }

            mostrar(panelDetalleTutor, false);

            if (detalleTutorDisponible) {
                tutoresDetalle.limpiar();
            }

            const editar = document.getElementById(
                "pc-tutor-editar"
            );

            if (editar) {

                editar.removeAttribute("href");

                editar.setAttribute(
                    "aria-disabled", "true"
                );

                editar.setAttribute(
                    "tabindex", "-1"
                );
            }

            panelDetalleTutor.dataset.petcareTutorDetalleRest =
                "false";
        }


        // PETCARE_SHELL_FORMULARIO_MASCOTAS_V13107

        const mascotasFormulario =
            global.PetCareMascotasFormulario;

        const panelFormularioMascota =
            document.getElementById(
                "pc-mascota-formulario"
            );

        const formularioMascotaDisponible = Boolean(
            mascotasFormulario &&
            mascotasFormulario.version === "1.3.104" &&
            typeof mascotasFormulario.cargar === "function" &&
            typeof mascotasFormulario.limpiar === "function"
        );

        function bloquearFormularioMascota() {

            if (!panelFormularioMascota) {
                return;
            }

            mostrar(panelFormularioMascota, false);

            if (formularioMascotaDisponible) {

                mascotasFormulario.limpiar();
            }

            panelFormularioMascota.querySelectorAll(
                "input, select, textarea, button[type='submit']"
            ).forEach(campo => {

                campo.disabled = true;

                if (campo.type === "checkbox") {

                    campo.checked = false;

                } else if (
                    campo.tagName !== "BUTTON"
                ) {

                    campo.value = "";
                }
            });

            const guardar = document.getElementById(
                "pc-mascota-guardar"
            );

            if (guardar) {
                guardar.disabled = true;
            }

            panelFormularioMascota.dataset.petcareMascotaRest =
                "false";
        }


        const panelTutores = document.getElementById(
            "pc-tutores-panel"
        );

        const botonCrearTutor = document.getElementById(
            "pc-tutores-crear"
        );

        const tutoresDisponible = Boolean(
            tutoresLista &&
            tutoresLista.version === "1.3.72" &&
            typeof tutoresLista.cargar === "function" &&
            typeof tutoresLista.limpiar === "function"
        );

        function bloquearCreacionTutor() {

            if (!botonCrearTutor) {
                return;
            }

            botonCrearTutor.setAttribute(
                "aria-disabled", "true"
            );

            botonCrearTutor.setAttribute(
                "tabindex", "-1"
            );

            botonCrearTutor.removeAttribute("href");

            if ("disabled" in botonCrearTutor) {
                botonCrearTutor.disabled = true;
            }
        }

        if (botonCrearTutor) {

            bloquearCreacionTutor();

            botonCrearTutor.addEventListener(
                "click",
                function (evento) {

                    evento.preventDefault();

                    if (
                        cierrePendiente ||
                        !identidad ||
                        !api.tieneSesion() ||
                        !api.tienePermiso(
                            identidad, "tutores", "add"
                        )
                    ) {
                        return;
                    }

                    global.location.assign(
                        new URL(
                            "tutor-formulario.html",
                            global.location.href
                        ).href
                    );
                }
            );
        }

        const tieneDashboard = Boolean(
            document.getElementById(
                "pc-dashboard-estado"
            )
        );

        const dashboardDisponible = Boolean(
            dashboard &&
            dashboard.version === "1.3.63" &&
            typeof dashboard.cargar === "function" &&
            typeof dashboard.limpiar === "function"
        );

        const raiz = document.querySelector(
            "[data-petcare-shell]"
        );

        if (!raiz) {
            return;
        }

        if (raiz.dataset.shellVersion === VERSION) {
            return;
        }

        raiz.dataset.shellVersion = VERSION;

        const enlaces = Array.from(
            raiz.querySelectorAll(
                "a[data-petcare-route]"
            )
        );

        const grupos = Array.from(
            raiz.querySelectorAll(".pc-tree-group")
        );

        const nombre = document.getElementById(
            "pc-shell-usuario"
        );

        const estado = document.getElementById(
            "pc-shell-estado"
        );

        const logout = document.getElementById(
            "pc-shell-logout"
        );

        const contenido = document.getElementById(
            "pc-shell-contenido"
        );

        let identidad = null;
        let ocupado = false;
        let cierrePendiente = false;


        // PETCARE_SHELL_LISTADO_MASCOTAS_V13126

        const mascotasLista =
            global.PetCareMascotasLista;

        const panelMascotas =
            document.getElementById(
                "pc-mascotas-panel"
            );

        const listaMascotasDisponible = Boolean(
            mascotasLista &&
            mascotasLista.version === "1.3.123" &&
            typeof mascotasLista.cargar === "function" &&
            typeof mascotasLista.limpiar === "function"
        );

        function bloquearListadoMascotas() {

            if (!panelMascotas) return;

            mostrar(panelMascotas, false);

            if (listaMascotasDisponible) {

                mascotasLista.limpiar();
            }

            const tabla = document.getElementById(
                "pc-mascotas-tabla"
            );

            const total = document.getElementById(
                "pc-mascotas-total"
            );

            const paginacion = document.getElementById(
                "pc-mascotas-paginacion"
            );

            const pagina = document.getElementById(
                "pc-mascotas-pagina"
            );

            if (tabla) tabla.replaceChildren();

            if (total) total.textContent = "\u2014";

            if (paginacion) paginacion.hidden = true;

            if (pagina) pagina.textContent = "Pagina 1";

            panelMascotas.querySelectorAll(
                "input, button, select, textarea"
            ).forEach(control => {

                control.disabled = true;

                if (control.name === "q") {

                    control.value = "";
                }
            });

            panelMascotas.dataset.petcareMascotasRest =
                "false";

            delete panelMascotas.dataset.restInicializado;

            panelMascotas.removeAttribute("aria-busy");
        }


        // PETCARE_SHELL_DETALLE_MASCOTAS_V13116

        const mascotasDetalle =
            global.PetCareMascotasDetalle;

        const panelDetalleMascota =
            document.getElementById(
                "pc-mascota-detalle"
            );

        const detalleMascotaDisponible = Boolean(
            mascotasDetalle &&
            mascotasDetalle.version === "1.3.113" &&
            typeof mascotasDetalle.cargar === "function" &&
            typeof mascotasDetalle.limpiar === "function"
        );

        function bloquearDetalleMascota() {

            if (!panelDetalleMascota) return;

            mostrar(panelDetalleMascota, false);

            if (detalleMascotaDisponible) {

                mascotasDetalle.limpiar();
            }

            panelDetalleMascota.dataset.petcareMascotaDetalleRest =
                "false";

            panelDetalleMascota.querySelectorAll(
                "[data-rest-campo]"
            ).forEach(elemento => {

                elemento.textContent = "\u2014";
            });

            for (const selector of (
                [
                    "pc-mascota-tutor-rut",
                    "pc-mascota-tutor-correo",
                    "pc-mascota-tutor-telefono"
                ]
            )) {

                const elemento =
                    document.getElementById(selector);

                if (elemento) {

                    elemento.textContent = "\u2014";
                }
            }

            for (const selector of (
                [
                    "pc-mascota-editar",
                    "pc-mascota-ver-tutor"
                ]
            )) {

                const enlace =
                    document.getElementById(selector);

                if (enlace) {

                    enlace.removeAttribute("href");

                    enlace.setAttribute(
                        "aria-disabled", "true"
                    );

                    enlace.setAttribute(
                        "tabindex", "-1"
                    );
                }
            }
        }



        function mostrarEstado(mensaje) {

            if (estado) {
                estado.textContent = mensaje;
            }
        }

        function mostrar(elemento, visible) {

            if (!elemento) return;

            elemento.hidden = !visible;

            if (visible) {

                elemento.style.removeProperty(
                    "display"
                );

            } else {

                elemento.style.setProperty(
                    "display",
                    "none",
                    "important"
                );
            }
        }

        function urlSegura(destino) {

            const actual = new URL(
                global.location.href
            );

            const dentroDePages =
                /[/]pages[/][^/]+$/.test(actual.pathname);

            const base = new URL(
                dentroDePages ? "../" : "./",
                actual
            );

            const url = new URL(destino, base);

            if (
                url.origin !== global.location.origin ||
                !["http:", "https:"].includes(url.protocol)
            ) {
                throw new Error(
                    "Destino no autorizado."
                );
            }

            return url.href;
        }

        function irLogin() {

            global.location.replace(
                urlSegura("pages/login.html")
            );
        }


        // PETCARE_SHELL_VETERINARIOS_V13143

        const veterinariosLista =
            global.PetCareVeterinariosLista;

        const veterinariosFicha =
            global.PetCareVeterinariosFicha;

        const panelVeterinarios =
            document.getElementById(
                "pc-veterinarios-panel"
            );

        const formularioVeterinario =
            document.getElementById(
                "pc-vet-formulario"
            );

        const detalleVeterinario =
            document.getElementById(
                "pc-vet-detalle"
            );

        const panelVeterinario =
            panelVeterinarios ||
            formularioVeterinario ||
            detalleVeterinario;

        const controladorVeterinario =
            panelVeterinarios
                ? veterinariosLista
                : veterinariosFicha;

        const versionVeterinario =
            panelVeterinarios
                ? "1.3.137"
                : "1.3.142";

        const veterinariosDisponible = Boolean(
            controladorVeterinario &&
            controladorVeterinario.version ===
                versionVeterinario &&
            typeof controladorVeterinario.cargar ===
                "function" &&
            typeof controladorVeterinario.limpiar ===
                "function"
        );

        function bloquearVeterinarios() {

            if (!panelVeterinario) return;

            mostrar(panelVeterinario, false);

            if (veterinariosDisponible) {
                controladorVeterinario.limpiar();
            }

            panelVeterinario.querySelectorAll(
                "input, button, select, textarea"
            ).forEach(control => {
                control.disabled = true;
            });

            panelVeterinario.querySelectorAll(
                "[data-vet-campo]"
            ).forEach(campo => {
                campo.textContent = "\u2014";
            });

            const lista = document.getElementById(
                "pc-veterinarios-lista"
            );

            if (lista) lista.replaceChildren();

            if (formularioVeterinario) {
                formularioVeterinario.reset();
            }

            if (panelVeterinarios) {
                panelVeterinarios.dataset
                    .petcareVeterinariosRest = "false";
            }
        }

        function permisoVeterinarios(usuario) {

            if (!usuario || !api.tieneSesion()) {
                return false;
            }

            const permiso = accion =>
                api.tienePermiso(
                    usuario,
                    "veterinarios",
                    accion
                );

            if (formularioVeterinario) {

                const ids = new URLSearchParams(
                    global.location.search
                ).getAll("id");

                if (ids.length === 0) {
                    return permiso("add");
                }

                if (
                    ids.length !== 1 ||
                    !/^[1-9]\d*$/.test(ids[0]) ||
                    !Number.isSafeInteger(Number(ids[0]))
                ) return false;

                return permiso("view") &&
                    permiso("change");
            }

            return permiso("view");
        }


        const panelCitas = document.getElementById(
            "pc-citas-panel"
        );

        const formularioCita = document.getElementById(
            "pc-cita-formulario"
        );

        const superficieCitas =
            panelCitas || formularioCita;

        const controladorCitas =
            global.PetCareCitasIndependiente;

        const citasDisponible = Boolean(
            controladorCitas &&
            controladorCitas.version === "1.3.147" &&
            typeof controladorCitas.cargar === "function" &&
            typeof controladorCitas.limpiar === "function"
        );

        function bloquearCitas() {

            if (!superficieCitas) return;

            mostrar(superficieCitas, false);

            if (citasDisponible) {
                controladorCitas.limpiar();
            }

            superficieCitas.querySelectorAll(
                "input, button, select, textarea"
            ).forEach(control => {
                control.disabled = true;
            });

            const registros = document.getElementById(
                "pc-citas-registros"
            );

            if (registros) registros.replaceChildren();

            if (formularioCita) {
                formularioCita.reset();
            }
        }

        function permisoCitas(usuario) {

            if (!usuario || !api.tieneSesion()) {
                return false;
            }

            const permiso = accion =>
                api.tienePermiso(
                    usuario,
                    "citas",
                    accion
                );

            if (formularioCita) {

                const ids = new URLSearchParams(
                    global.location.search
                ).getAll("id");

                if (ids.length === 0) {
                    return permiso("add");
                }

                if (
                    ids.length !== 1 ||
                    !/^[1-9]\d*$/.test(ids[0]) ||
                    !Number.isSafeInteger(Number(ids[0]))
                ) return false;

                return permiso("view") &&
                    permiso("change");
            }

            return permiso("view");
        }

        function bloquearMenu() {

            identidad = null;

            bloquearCitas();

            bloquearVeterinarios();

            bloquearListadoMascotas();

            bloquearDetalleMascota();

            bloquearFormularioMascota();

            bloquearDetalleTutor();

            bloquearFormularioTutor();

            bloquearCreacionTutor();

            if (panelTutores && tutoresDisponible) {
                tutoresLista.limpiar();
            }

            if (tieneDashboard && dashboardDisponible) {
                dashboard.limpiar();
            }

            for (const enlace of enlaces) {

                enlace.setAttribute("href", "#");

                enlace.setAttribute(
                    "aria-disabled", "true"
                );

                enlace.setAttribute(
                    "tabindex", "-1"
                );

                mostrar(enlace, false);
            }

            for (const grupo of grupos) {
                mostrar(grupo, false);
            }

            mostrar(contenido, false);

            if (nombre) {
                nombre.textContent = "";
            }

            if (logout) {
                logout.disabled = true;
            }
        }

        function autorizado(ruta) {

            if (
                !identidad ||
                ocupado ||
                cierrePendiente ||
                !api.tieneSesion() ||
                !Object.prototype.hasOwnProperty.call(
                    rutas, ruta
                )
            ) {
                return false;
            }

            const recurso = rutas[ruta].recurso;

            if (
                identidad.menu[recurso] !== true
            ) {
                return false;
            }

            if (recurso === "dashboard") {
                return true;
            }

            return api.tienePermiso(
                identidad,
                recurso,
                rutas[ruta].permiso || "view"
            );
        }

        function actualizarMenu() {

            for (const enlace of enlaces) {

                const ruta =
                    enlace.dataset.petcareRoute;

                const permitido = autorizado(ruta);

                const disponible = permitido;

                mostrar(enlace, permitido);

                enlace.setAttribute(
                    "href",
                    disponible
                        ? urlSegura(rutas[ruta].destino)
                        : "#"
                );

                enlace.setAttribute(
                    "aria-disabled",
                    String(!disponible)
                );

                if (disponible) {

                    enlace.removeAttribute(
                        "tabindex"
                    );

                } else {

                    enlace.setAttribute(
                        "tabindex", "-1"
                    );
                }
            }

            for (const grupo of grupos) {

                const visibles = Array.from(
                    grupo.querySelectorAll(
                        "a[data-petcare-route]"
                    )
                ).some(
                    enlace => !enlace.hidden
                );

                mostrar(grupo, visibles);
            }

            raiz.querySelectorAll(
                ".pc-tree-toggle"
            ).forEach(boton => {

                const rama =
                    document.getElementById(
                        boton.getAttribute(
                            "aria-controls"
                        )
                    );

                const visibles = rama &&
                    Array.from(
                        rama.querySelectorAll(
                            "a[data-petcare-route]"
                        )
                    ).some(
                        enlace => !enlace.hidden
                    );

                mostrar(boton, Boolean(visibles));
            });
        }

        raiz.addEventListener(
            "click",
            function (evento) {

                const enlace = evento.target.closest(
                    "a[data-petcare-route]"
                );

                if (!enlace) return;

                const ruta =
                    enlace.dataset.petcareRoute;

                if (
                    !autorizado(ruta) ||
                    enlace.getAttribute(
                        "aria-disabled"
                    ) !== "false"
                ) {

                    evento.preventDefault();
                    evento.stopImmediatePropagation();
                }
            },
            true
        );

        async function cerrar() {

            if (ocupado) return;

            ocupado = true;
            cierrePendiente = true;

            bloquearMenu();

            mostrarEstado(
                "Cerrando sesion..."
            );

            try {

                if (
                    await api.cerrarSesion()
                    !== true
                ) {
                    throw new Error(
                        "Cierre no confirmado."
                    );
                }

                cierrePendiente = false;

                irLogin();

            } catch {

                mostrarEstado(
                    "Cierre pendiente. Reintenta cuando exista conexion."
                );

                if (logout) {

                    logout.disabled = false;

                    logout.textContent =
                        "Reintentar cierre";
                }

            } finally {

                ocupado = false;
            }
        }

        async function recuperarSesion() {

            bloquearMenu();

            if (
                !api ||
                api.version !== "1.3.42" ||
                !nombre ||
                !estado ||
                !logout ||
                !contenido
            ) {

                mostrarEstado(
                    "Controlador de sesion no disponible."
                );

                return;
            }

            ocupado = true;

            mostrarEstado(
                "Verificando sesion..."
            );

            try {

                const resultado =
                    await api.obtenerIdentidad();

                if (
                    !resultado ||
                    resultado.autenticado !== true ||
                    resultado.menu.dashboard !== true
                ) {
                    throw new Error(
                        "Identidad no autorizada."
                    );
                }

                await api.iniciarSesion();

                if (!api.tieneSesion()) {

                    throw new Error(
                        "Sesion JWT no disponible."
                    );
                }

                identidad = resultado;

                nombre.textContent =
                    identidad.usuario.nombre;

                ocupado = false;

                actualizarMenu();

                mostrar(contenido, true);

                logout.disabled = false;

                mostrarEstado(
                    "Sesion activa."
                );

                if (panelTutores) {

                    if (
                        !api.tienePermiso(
                            identidad, "tutores", "view"
                        )
                    ) {

                        bloquearCreacionTutor();

                        if (tutoresDisponible) {
                            tutoresLista.limpiar();
                        }

                        mostrarEstado(
                            "Sin permiso para consultar tutores."
                        );

                    } else if (!tutoresDisponible) {

                        mostrarEstado(
                            "Controlador de tutores no disponible."
                        );

                    } else {

                        const identidadActual = identidad;

                        try {

                            await tutoresLista.cargar(
                                identidadActual
                            );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) {
                                return;
                            }

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                botonCrearTutor &&
                                api.tienePermiso(
                                    identidadActual,
                                    "tutores",
                                    "add"
                                )
                            ) {

                                botonCrearTutor.removeAttribute(
                                    "aria-disabled"
                                );

                                botonCrearTutor.removeAttribute(
                                    "tabindex"
                                );

                                if (
                                    botonCrearTutor.tagName === "A"
                                ) {
                                    botonCrearTutor.href =
                                        "tutor-formulario.html";
                                }

                                if (
                                    "disabled" in botonCrearTutor
                                ) {
                                    botonCrearTutor.disabled = false;
                                }
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                tutoresLista.limpiar();
                                bloquearCreacionTutor();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();

                                } else {

                                    mostrarEstado(
                                        "Listado de tutores no disponible."
                                    );
                                }
                            }
                        }
                    }
                }

                if (panelFormularioTutor) {

                    const identidadActual = identidad;

                    if (!formularioTutorDisponible) {

                        bloquearFormularioTutor();

                        mostrarEstado(
                            "Formulario de tutores no disponible."
                        );

                    } else {

                        try {

                            const parametros = new URL(
                                global.location.href
                            ).searchParams;

                            const esEdicion =
                                parametros.has("id");

                            const permitido = esEdicion
                                ? (
                                    api.tienePermiso(
                                        identidadActual,
                                        "tutores",
                                        "view"
                                    ) &&
                                    api.tienePermiso(
                                        identidadActual,
                                        "tutores",
                                        "change"
                                    )
                                )
                                : api.tienePermiso(
                                    identidadActual,
                                    "tutores",
                                    "add"
                                );

                            if (!permitido) {

                                bloquearFormularioTutor();

                                mostrarEstado(
                                    "Sin permiso para operar el formulario."
                                );

                            } else {

                                const cargado =
                                    await tutoresFormulario.cargar(
                                        identidadActual
                                    );

                                if (
                                    identidad !== identidadActual ||
                                    cierrePendiente
                                ) {
                                    return;
                                }

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;
                                }

                                if (cargado !== true) {

                                    bloquearFormularioTutor();

                                    mostrarEstado(
                                        "Formulario no disponible."
                                    );

                                } else {

                                    mostrarEstado(
                                        "Sesion activa. Formulario disponible."
                                    );
                                }
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                bloquearFormularioTutor();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;

                                } else {

                                    mostrarEstado(
                                        "No fue posible cargar el formulario."
                                    );
                                }
                            }
                        }
                    }
                }

                if (panelDetalleTutor) {

                    const identidadActual = identidad;

                    if (
                        !api.tienePermiso(
                            identidadActual,
                            "tutores",
                            "view"
                        )
                    ) {

                        bloquearDetalleTutor();

                        mostrarEstado(
                            "Sin permiso para consultar la ficha."
                        );

                    } else if (!detalleTutorDisponible) {

                        bloquearDetalleTutor();

                        mostrarEstado(
                            "Controlador de detalle no disponible."
                        );

                    } else {

                        try {

                            const cargado =
                                await tutoresDetalle.cargar(
                                    identidadActual
                                );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) {
                                return;
                            }

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                cargado !== true ||
                                !api.tienePermiso(
                                    identidadActual,
                                    "tutores",
                                    "view"
                                )
                            ) {

                                bloquearDetalleTutor();

                                mostrarEstado(
                                    "Ficha del tutor no disponible."
                                );

                            } else {

                                panelDetalleTutor.dataset.petcareTutorDetalleRest =
                                    "true";

                                mostrar(
                                    panelDetalleTutor, true
                                );

                                mostrarEstado(
                                    "Sesion activa. Ficha disponible."
                                );
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                bloquearDetalleTutor();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;

                                } else {

                                    mostrarEstado(
                                        "No fue posible cargar la ficha."
                                    );
                                }
                            }
                        }
                    }
                }

                if (panelFormularioMascota) {

                    const identidadActual = identidad;

                    function permisoFormularioMascota() {

                        const parametros = new URL(
                            global.location.href
                        ).searchParams;

                        const esEdicion =
                            parametros.has("id");

                        const permisoMascota = esEdicion
                            ? (
                                api.tienePermiso(
                                    identidadActual,
                                    "mascotas",
                                    "view"
                                ) &&
                                api.tienePermiso(
                                    identidadActual,
                                    "mascotas",
                                    "change"
                                )
                            )
                            : api.tienePermiso(
                                identidadActual,
                                "mascotas",
                                "add"
                            );

                        return (
                            permisoMascota &&
                            api.tienePermiso(
                                identidadActual,
                                "tutores",
                                "view"
                            )
                        );
                    }

                    if (!formularioMascotaDisponible) {

                        bloquearFormularioMascota();

                        mostrarEstado(
                            "Formulario de mascotas no disponible."
                        );

                    } else {

                        try {

                            if (!permisoFormularioMascota()) {

                                bloquearFormularioMascota();

                                mostrarEstado(
                                    "Sin permiso para operar el formulario de mascotas."
                                );

                            } else {

                                const cargado =
                                    await mascotasFormulario.cargar(
                                        identidadActual
                                    );

                                if (
                                    identidad !== identidadActual ||
                                    cierrePendiente
                                ) {
                                    return;
                                }

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;
                                }

                                if (
                                    cargado !== true ||
                                    !permisoFormularioMascota()
                                ) {

                                    bloquearFormularioMascota();

                                    mostrarEstado(
                                        "Formulario de mascotas no disponible."
                                    );

                                } else {

                                    panelFormularioMascota.dataset.petcareMascotaRest =
                                        "true";

                                    mostrar(
                                        panelFormularioMascota,
                                        true
                                    );

                                    mostrarEstado(
                                        "Sesion activa. Formulario de mascotas disponible."
                                    );
                                }
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                bloquearFormularioMascota();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;

                                } else {

                                    mostrarEstado(
                                        "No fue posible cargar el formulario de mascotas."
                                    );
                                }
                            }
                        }
                    }
                }




                if (panelMascotas) {

                    const identidadActual = identidad;

                    function permisoListadoMascotas() {

                        return api.tienePermiso(
                            identidadActual,
                            "mascotas",
                            "view"
                        );
                    }

                    if (!permisoListadoMascotas()) {

                        bloquearListadoMascotas();

                        mostrarEstado(
                            "Sin permiso para consultar mascotas."
                        );

                    } else if (!listaMascotasDisponible) {

                        bloquearListadoMascotas();

                        mostrarEstado(
                            "Controlador de listado de mascotas no disponible."
                        );

                    } else {

                        try {

                            const cargado =
                                await mascotasLista.cargar(
                                    identidadActual
                                );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) {

                                return;
                            }

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                cargado !== true ||
                                !permisoListadoMascotas()
                            ) {

                                bloquearListadoMascotas();

                                mostrarEstado(
                                    "Listado de mascotas no disponible."
                                );

                            } else {

                                panelMascotas.dataset.petcareMascotasRest =
                                    "true";

                                mostrar(panelMascotas, true);

                                mostrarEstado(
                                    "Sesion activa. Listado de mascotas disponible."
                                );
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                bloquearListadoMascotas();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;

                                } else {

                                    mostrarEstado(
                                        "No fue posible cargar el listado de mascotas."
                                    );
                                }
                            }
                        }
                    }
                }


                if (panelDetalleMascota) {

                    const identidadActual = identidad;

                    function permisoDetalleMascota() {

                        return api.tienePermiso(
                            identidadActual,
                            "mascotas",
                            "view"
                        );
                    }

                    if (!permisoDetalleMascota()) {

                        bloquearDetalleMascota();

                        mostrarEstado(
                            "Sin permiso para consultar mascotas."
                        );

                    } else if (!detalleMascotaDisponible) {

                        bloquearDetalleMascota();

                        mostrarEstado(
                            "Controlador de ficha de mascota no disponible."
                        );

                    } else {

                        try {

                            const cargado =
                                await mascotasDetalle.cargar(
                                    identidadActual
                                );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) {
                                return;
                            }

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                cargado !== true ||
                                !permisoDetalleMascota()
                            ) {

                                bloquearDetalleMascota();

                                mostrarEstado(
                                    "Ficha de mascota no disponible."
                                );

                            } else {

                                panelDetalleMascota.dataset.petcareMascotaDetalleRest =
                                    "true";

                                mostrar(
                                    panelDetalleMascota,
                                    true
                                );

                                mostrarEstado(
                                    "Sesion activa. Ficha de mascota disponible."
                                );
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                bloquearDetalleMascota();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();
                                    return;

                                } else {

                                    mostrarEstado(
                                        "No fue posible cargar la ficha de mascota."
                                    );
                                }
                            }
                        }
                    }
                }


                if (panelVeterinario) {

                    const identidadActual = identidad;

                    if (
                        !veterinariosDisponible ||
                        !permisoVeterinarios(identidadActual)
                    ) {

                        bloquearVeterinarios();

                        mostrarEstado(
                            "Veterinarios no disponible o no autorizado."
                        );

                    } else {

                        try {

                            const cargado =
                                await controladorVeterinario.cargar(
                                    identidadActual
                                );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) return;

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                cargado !== true ||
                                !permisoVeterinarios(
                                    identidadActual
                                )
                            ) {

                                bloquearVeterinarios();

                                mostrarEstado(
                                    "No fue posible cargar veterinarios."
                                );

                            } else {

                                mostrar(
                                    panelVeterinario,
                                    true
                                );

                                mostrarEstado(
                                    "Sesion activa. Veterinarios disponible."
                                );
                            }

                        } catch {

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) return;

                            bloquearVeterinarios();

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            mostrarEstado(
                                "Error al cargar veterinarios."
                            );
                        }
                    }
                }


                if (superficieCitas) {

                    const identidadActual = identidad;

                    if (
                        !citasDisponible ||
                        !permisoCitas(identidadActual)
                    ) {

                        bloquearCitas();

                        mostrarEstado(
                            "Citas no disponible o no autorizado."
                        );

                    } else {

                        try {

                            const cargado =
                                await controladorCitas.cargar(
                                    identidadActual
                                );

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) return;

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            if (
                                cargado !== true ||
                                !permisoCitas(identidadActual)
                            ) {

                                bloquearCitas();

                                mostrarEstado(
                                    "No fue posible cargar citas."
                                );

                            } else {

                                mostrar(
                                    superficieCitas,
                                    true
                                );

                                mostrarEstado(
                                    "Sesion activa. Citas disponible."
                                );
                            }

                        } catch {

                            if (
                                identidad !== identidadActual ||
                                cierrePendiente
                            ) return;

                            bloquearCitas();

                            if (!api.tieneSesion()) {

                                bloquearMenu();
                                irLogin();
                                return;
                            }

                            mostrarEstado(
                                "Error al cargar citas."
                            );
                        }
                    }
                }

                if (tieneDashboard) {

                    if (!dashboardDisponible) {

                        mostrarEstado(
                            "Sesion activa. Dashboard no disponible."
                        );

                    } else {

                        const identidadActual = identidad;

                        try {

                            await dashboard.cargar(
                                identidadActual
                            );

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente &&
                                !api.tieneSesion()
                            ) {
                                bloquearMenu();

                                mostrarEstado(
                                    "Sesion no disponible."
                                );

                                irLogin();
                            }

                        } catch {

                            if (
                                identidad === identidadActual &&
                                !cierrePendiente
                            ) {

                                dashboard.limpiar();

                                if (!api.tieneSesion()) {

                                    bloquearMenu();
                                    irLogin();

                                } else {

                                    mostrarEstado(
                                        "Sesion activa. Indicadores no disponibles."
                                    );
                                }
                            }
                        }
                    }
                }

            } catch (fallo) {

                bloquearMenu();

                api.limpiarTokens();

                if (fallo && fallo.status === 401) {

                    irLogin();

                } else {

                    mostrarEstado(
                        "No fue posible verificar la sesion. Recarga la pagina o cierra la sesion."
                    );

                    logout.disabled = false;
                }

            } finally {

                ocupado = false;
            }
        }

        bloquearMenu();

        if (logout && api) {

            logout.addEventListener(
                "click",
                function (evento) {

                    evento.preventDefault();

                    cerrar();
                }
            );
        }

        recuperarSesion();
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            inicializar,
            {once: true}
        );

    } else {

        inicializar();
    }

})(window);
