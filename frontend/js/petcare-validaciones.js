
/* PETCARE_VALIDACIONES_V13161 */

(function () {
    "use strict";

    function normalizarRut(valor) {
        return valor.trim().toUpperCase()
            .replace(/[.\-\s]/g, "");
    }

    function validarRut(valor) {

        const rut = normalizarRut(valor);

        if (!/^\d{7,8}[0-9K]$/.test(rut)) {
            return false;
        }

        const cuerpo = rut.slice(0, -1);

        let suma = 0;
        let factor = 2;

        for (let i = cuerpo.length - 1; i >= 0; i--) {

            suma += Number(cuerpo[i]) * factor;
            factor = factor === 7 ? 2 : factor + 1;
        }

        const resultado = 11 - suma % 11;

        const dv = resultado === 11 ? "0" :
                   resultado === 10 ? "K" :
                   String(resultado);

        return dv === rut.slice(-1);
    }

    function fechaLocal() {

        const fecha = new Date();

        return [
            fecha.getFullYear(),
            String(fecha.getMonth() + 1).padStart(2, "0"),
            String(fecha.getDate()).padStart(2, "0")
        ].join("-");
    }

    function validar(campo) {

        if (campo.disabled || campo.readOnly) return true;

        const valor = campo.value.trim();
        const nombre = campo.name;

        campo.setCustomValidity("");

        if (campo.required && !valor) {

            campo.setCustomValidity(
                "Complete este campo obligatorio."
            );

        } else if (
            nombre === "rut" &&
            valor &&
            !validarRut(valor)
        ) {

            campo.setCustomValidity(
                "Ingrese un RUT chileno valido."
            );

        } else if (
            nombre === "correo" &&
            valor &&
            campo.validity.typeMismatch
        ) {

            campo.setCustomValidity(
                "Ingrese un correo electronico valido."
            );

        } else if (
            nombre === "fecha_nacimiento" &&
            valor &&
            valor > fechaLocal()
        ) {

            campo.setCustomValidity(
                "La fecha de nacimiento no puede ser futura."
            );

        } else if (
            nombre === "peso" &&
            valor &&
            (!Number.isFinite(Number(valor)) ||
             Number(valor) < 0.01)
        ) {

            campo.setCustomValidity(
                "El peso debe ser mayor o igual a 0.01 kg."
            );

        } else if (
            nombre === "duracion_minutos" &&
            valor &&
            (!Number.isInteger(Number(valor)) ||
             Number(valor) < 1 ||
             Number(valor) > 480)
        ) {

            campo.setCustomValidity(
                "Ingrese una duracion entre 1 y 480 minutos."
            );
        }

        return campo.validity.valid;
    }


    function mostrarError(campo) {

        let mensaje = campo.nextElementSibling;

        if (!mensaje ||
            !mensaje.classList.contains("pc-validacion-error")) {

            mensaje = document.createElement("small");
            mensaje.className = "pc-validacion-error";

            mensaje.style.display = "block";
            mensaje.style.color = "#C73532";
            mensaje.style.fontSize = "12px";
            mensaje.style.marginTop = "5px";

            campo.insertAdjacentElement(
                "afterend", mensaje
            );
        }

        const incorrecto = !campo.validity.valid;

        mensaje.textContent = incorrecto
            ? campo.validationMessage
            : "";

        mensaje.hidden = !incorrecto;

        campo.style.outline = incorrecto
            ? "1px solid #C73532"
            : "";

        campo.setAttribute(
            "aria-invalid",
            String(incorrecto)
        );
    }

    function inicializar() {

        const pagina = location.pathname.split("/").pop();

        const paginas = [
            "tutor-formulario.html",
            "mascota-formulario.html",
            "veterinario-formulario.html",
            "cita-formulario.html"
        ];

        if (!paginas.includes(pagina)) return;

        const campos = Array.from(
            document.querySelectorAll(
                "form input[name], form select[name], " +
                "form textarea[name]"
            )
        ).filter(campo =>
            !["hidden", "checkbox", "radio", "submit"]
                .includes(campo.type)
        );

        const formularios = new Set();

        campos.forEach(function (campo) {

            if (campo.form) formularios.add(campo.form);

            switch (campo.name) {

                case "rut":
                    campo.maxLength = 12;
                    campo.autocomplete = "off";
                    break;

                case "correo":
                    campo.type = "email";
                    campo.autocomplete = "email";
                    break;

                case "telefono":
                    campo.type = "tel";
                    campo.autocomplete = "tel";
                    break;

                case "fecha_nacimiento":
                    campo.type = "date";
                    campo.max = fechaLocal();
                    break;

                case "peso":
                    campo.type = "number";
                    campo.min = "0.01";
                    campo.step = "0.01";
                    break;

                case "duracion_minutos":
                    campo.type = "number";
                    campo.min = "1";
                    campo.max = "480";
                    campo.step = "1";
                    break;
            }

            campo.addEventListener("input", function () {
                validar(campo);
                mostrarError(campo);
            });

            campo.addEventListener("change", function () {
                validar(campo);
                mostrarError(campo);
            });

            campo.addEventListener("blur", function () {

                if (campo.disabled || campo.readOnly) return;

                if (campo.name === "rut" &&
                    validarRut(campo.value)) {

                    const rut = normalizarRut(campo.value);

                    campo.value =
                        rut.slice(0, -1) + "-" + rut.slice(-1);
                }

                validar(campo);
                mostrarError(campo);
            });
        });


        campos.forEach(function (campo) {

            campo.addEventListener("invalid", function (evento) {

                evento.preventDefault();

                mostrarError(campo);
            });
        });

        formularios.forEach(function (formulario) {

            formulario.addEventListener(
                "submit",
                function (evento) {

                    let valido = true;

                    campos.forEach(function (campo) {

                        if (campo.form === formulario &&
                            !validar(campo)) {

                            valido = false;
                        }
                    });

                    if (!valido || !formulario.checkValidity()) {

                        evento.preventDefault();
                        evento.stopImmediatePropagation();

                        formulario.reportValidity();
                    }
                },
                true
            );
        });

        console.info("PetCare validaciones V1.3.161 activas");
    }

    inicializar();

})();
