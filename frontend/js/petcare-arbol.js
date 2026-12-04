
/* PETCARE_ARBOL_V13156 */

(function () {
    "use strict";

    const menu = document.querySelector(".sidebar .pc-tree");

    if (!menu) return;

    const rutas = {
        "index.html": "dashboard",
        "tutores.html": "tutores:lista",
        "tutor-formulario.html": "tutores:lista",
        "tutor-detalle.html": "tutores:lista",
        "mascotas.html": "mascotas:lista",
        "mascota-formulario.html": "mascotas:lista",
        "mascota-detalle.html": "mascotas:lista",
        "veterinarios.html": "veterinarios:lista",
        "veterinario-formulario.html": "veterinarios:lista",
        "veterinario-detalle.html": "veterinarios:lista",
        "citas.html": "citas:lista",
        "cita-formulario.html": "citas:lista"
    };

    const pagina = location.pathname.split("/").pop()
        || "index.html";


    let rutaActual = rutas[pagina];

    const parametros = new URLSearchParams(
        location.search
    );

    const formularios = {
        "tutor-formulario.html": "tutores",
        "mascota-formulario.html": "mascotas",
        "veterinario-formulario.html": "veterinarios",
        "cita-formulario.html": "citas"
    };

    if (
        formularios[pagina] &&
        !parametros.has("id")
    ) {
        rutaActual = formularios[pagina] + ":crear";
    }

    if (pagina === "citas.html") {

        const vista = parametros.get("vista");

        if ([
            "completadas",
            "canceladas",
            "archivadas"
        ].includes(vista)) {
            rutaActual = "citas:" + vista;
        }
    }


    function sincronizarActivo() {

        menu.querySelectorAll("a[data-petcare-route]")
            .forEach(function (enlace) {

                const activo =
                    (
        enlace.dataset.petcareRoute === rutaActual ||
        (
            enlace.parentElement.matches(
                ".pc-tree-parent-row"
            ) &&
            enlace.dataset.petcareRoute.split(":")[0]
                === (rutaActual || "").split(":")[0]
        )
    )
                    && enlace.getAttribute("aria-disabled")
                        !== "true";

                enlace.classList.toggle("active", activo);
            });
    }

    menu.addEventListener("click", function (event) {

        const padre = event.target.closest(
            ".pc-tree-parent-row > a[data-petcare-route]"
        );

        if (!padre) return;

        const boton = padre.parentElement.querySelector(
            ".pc-tree-toggle"
        );

        if (!boton) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        if (
            padre.getAttribute("aria-disabled") === "true"
            || boton.hidden
            || boton.disabled
        ) return;

        boton.click();

    }, true);

    const observador = new MutationObserver(
        sincronizarActivo
    );

    observador.observe(menu, {
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-disabled", "href"]
    });

    sincronizarActivo();

})();


/* PETCARE_SCROLL_PERSISTENTE_V13156 */

(function () {
    "use strict";

    const sidebar = document.querySelector(".sidebar");

    if (!sidebar) return;

    const candidatos = [
        sidebar,
        ...sidebar.querySelectorAll("*")
    ];

    const contenedor = candidatos.find(function (el) {

        const estilo = getComputedStyle(el);

        return (
            ["auto", "scroll"].includes(estilo.overflowY)
            && el.clientHeight > 0
        );

    });

    if (!contenedor) return;

    const CLAVE = "petcare.independiente.sidebar.scroll";

    let posicion = 0;
    let restaurando = true;

    try {

        posicion = Math.max(
            0,
            Number(sessionStorage.getItem(CLAVE)) || 0
        );

    } catch (_) {}

    function guardar() {

        if (restaurando) return;

        try {

            sessionStorage.setItem(
                CLAVE,
                String(contenedor.scrollTop)
            );

        } catch (_) {}

    }

    function restaurar() {

        if (!restaurando) return;

        contenedor.scrollTop = posicion;

    }

    contenedor.addEventListener(
        "scroll",
        guardar,
        { passive: true }
    );

    sidebar.addEventListener(
        "click",
        guardar,
        true
    );

    window.addEventListener(
        "pagehide",
        guardar
    );

    const observador = new MutationObserver(
        restaurar
    );

    observador.observe(sidebar, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: [
            "hidden",
            "style",
            "class",
            "aria-expanded",
            "aria-disabled"
        ]
    });

    function finalizar() {

        if (!restaurando) return;

        restaurar();

        restaurando = false;

        observador.disconnect();

        guardar();

    }

    function cancelarRestauracion() {

        restaurando = false;

        observador.disconnect();

    }

    contenedor.addEventListener(
        "wheel",
        cancelarRestauracion,
        { passive: true }
    );

    contenedor.addEventListener(
        "pointerdown",
        cancelarRestauracion,
        { passive: true }
    );

    contenedor.addEventListener(
        "keydown",
        cancelarRestauracion
    );

    restaurar();

    requestAnimationFrame(restaurar);

    setTimeout(restaurar, 150);
    setTimeout(restaurar, 400);
    setTimeout(restaurar, 800);
    setTimeout(finalizar, 1500);

})();
