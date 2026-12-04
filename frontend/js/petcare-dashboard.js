
(function (global) {

    "use strict";

    const VERSION = "1.3.63";
    const api = global.PetCareAPI;

    let generacion = 0;

    function estado(mensaje) {

        const elemento = document.getElementById(
            "pc-dashboard-estado"
        );

        if (elemento) {
            elemento.textContent = mensaje;
        }
    }

    function indicador(clave, valor) {

        const elemento = document.querySelector(
            '[data-petcare-kpi="' + clave + '"]'
        );

        if (!elemento) {
            return;
        }

        elemento.textContent =
            Number.isSafeInteger(valor) && valor >= 0
                ? String(valor)
                : "\u2014";
    }

    function mensajeTabla(mensaje) {

        const cuerpo = document.getElementById(
            "pc-dashboard-citas"
        );

        if (!cuerpo) {
            return;
        }

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 6;
        celda.textContent = mensaje;

        fila.appendChild(celda);
        cuerpo.replaceChildren(fila);
    }

    function limpiar() {

        generacion += 1;

        document.querySelectorAll(
            "[data-petcare-kpi]"
        ).forEach(function (elemento) {

            elemento.textContent = "\u2014";
        });

        mensajeTabla("Datos no disponibles.");
        estado("Indicadores pendientes de consulta.");
    }

    function autorizado(identidad, recurso) {

        return api.tienePermiso(
            identidad,
            recurso,
            "view"
        );
    }

    function validarPagina(datos) {

        if (
            !datos ||
            !Number.isSafeInteger(datos.count) ||
            datos.count < 0 ||
            !Array.isArray(datos.results)
        ) {
            throw new Error(
                "Respuesta REST no valida."
            );
        }

        return datos;
    }

    async function contar(recurso, parametros) {

        const datos = validarPagina(
            await api.get(
                recurso + "/",
                Object.assign(
                    { page: 1 },
                    parametros || {}
                )
            )
        );

        return datos.count;
    }

    function fechaHoraClinica() {

        const partes = new Intl.DateTimeFormat(
            "en-GB",
            {
                timeZone: "America/Santiago",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23"
            }
        ).formatToParts(new Date());

        const valores = Object.fromEntries(
            partes.map(
                parte => [parte.type, parte.value]
            )
        );

        return {
            fecha: [
                valores.year,
                valores.month,
                valores.day
            ].join("-"),

            hora: [
                valores.hour,
                valores.minute,
                valores.second
            ].join(":")
        };
    }

    async function proximasCitas() {

        const resultado = [];
        const momento = fechaHoraClinica();
        const hoy = momento.fecha;
        const ahora = momento.hora;

        let pagina = 1;

        while (resultado.length < 5) {

            const datos = validarPagina(
                await api.get("citas/", {
                    vista: "activas",
                    ordering: "fecha,hora_inicio,id",
                    page: pagina
                })
            );

            for (const cita of datos.results) {

                if (
                    !cita ||
                    cita.archivada !== false ||
                    !["PROGRAMADA", "CONFIRMADA"]
                        .includes(cita.estado) ||
                    typeof cita.fecha !== "string" ||
                    typeof cita.hora_inicio !== "string"
                ) {
                    continue;
                }

                if (
                    cita.fecha > hoy ||
                    (
                        cita.fecha === hoy &&
                        cita.hora_inicio >= ahora
                    )
                ) {
                    resultado.push(cita);
                }

                if (resultado.length === 5) {
                    break;
                }
            }

            if (!datos.next || !datos.results.length) {
                break;
            }

            if (pagina >= 100) {

                throw new Error(
                    "Limite de consulta alcanzado."
                );
            }

            pagina += 1;
        }

        return resultado;
    }

    function texto(valor) {

        return typeof valor === "string" ||
            typeof valor === "number"
                ? String(valor)
                : "\u2014";
    }

    function mostrarCitas(citas) {

        const cuerpo = document.getElementById(
            "pc-dashboard-citas"
        );

        if (!cuerpo) {
            return;
        }

        if (!citas.length) {

            mensajeTabla(
                "No existen proximas citas."
            );

            return;
        }

        const fragmento =
            document.createDocumentFragment();

        for (const cita of citas) {

            const fila = document.createElement("tr");

            const profesional =
                cita.veterinario_nombre_completo ||
                cita.personal_servicio_nombre_completo;

            const valores = [
                cita.fecha,
                cita.hora_inicio,
                cita.mascota_nombre,
                profesional,
                cita.motivo,
                cita.estado_display || cita.estado
            ];

            for (const valor of valores) {

                const celda =
                    document.createElement("td");

                celda.textContent = texto(valor);

                fila.appendChild(celda);
            }

            fragmento.appendChild(fila);
        }

        cuerpo.replaceChildren(fragmento);
    }

    async function cargar(identidad) {

        limpiar();

        const actual = generacion;

        if (
            !api ||
            !identidad ||
            identidad.autenticado !== true ||
            !api.tieneSesion()
        ) {

            estado("Sesion autorizada requerida.");

            return false;
        }

        estado("Consultando indicadores...");

        const tareas = [];

        function agregar(recurso, clave, filtros) {

            if (!autorizado(identidad, recurso)) {
                return;
            }

            tareas.push(
                contar(recurso, filtros).then(
                    function (cantidad) {

                        if (
                            actual === generacion &&
                            api.tieneSesion() &&
                            autorizado(identidad, recurso)
                        ) {
                            indicador(clave, cantidad);
                        }
                    }
                )
            );
        }

        agregar("tutores", "total_tutores");

        agregar("mascotas", "total_mascotas");

        agregar(
            "veterinarios",
            "total_veterinarios"
        );

        agregar(
            "citas",
            "total_citas_programadas",
            { vista: "activas" }
        );

        agregar(
            "citas",
            "total_citas_completadas",
            { vista: "completadas" }
        );

        agregar(
            "citas",
            "total_citas_canceladas",
            { vista: "canceladas" }
        );

        if (autorizado(identidad, "citas")) {

            tareas.push(
                proximasCitas().then(function (citas) {

                    if (
                        actual === generacion &&
                        api.tieneSesion() &&
                        autorizado(identidad, "citas")
                    ) {
                        mostrarCitas(citas);
                    }
                })
            );

        } else {

            mensajeTabla("Consulta no autorizada.");
        }

        const resultados =
            await Promise.allSettled(tareas);

        if (actual !== generacion) {
            return false;
        }

        if (!api.tieneSesion()) {

            limpiar();
            estado("Sesion no disponible.");

            return false;
        }

        const errores = resultados.filter(
            function (resultado) {

                return resultado.status === "rejected";
            }
        ).length;

        if (!tareas.length) {

            estado("Sin indicadores autorizados.");

        } else if (errores) {

            estado(
                "Algunos indicadores no estan disponibles."
            );

        } else {

            estado(
                "Indicadores autorizados actualizados. " +
                "Modulos complementarios pendientes."
            );
        }

        return tareas.length > 0 && errores === 0;
    }

    global.PetCareDashboard = Object.freeze({

        version: VERSION,
        cargar: cargar,
        limpiar: limpiar

    });

})(window);
