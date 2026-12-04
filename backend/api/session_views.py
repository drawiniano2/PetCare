'''
Vistas de gestion JWT para sesiones Django.
PetCare V1.2.8
'''

from functools import wraps

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.cache import never_cache

from rest_framework.exceptions import APIException

from rest_framework_simplejwt.exceptions import (
    TokenError,
)

from api.session_tokens import (
    validar_sesion,
    emitir_tokens_sesion,
    renovar_tokens_sesion,
    revocar_tokens_sesion,
)


def respuesta_json(datos, status=200):

    respuesta = JsonResponse(
        datos,
        status=status,
    )

    respuesta["Cache-Control"] = (
        "no-store, no-cache, must-revalidate, private"
    )

    respuesta["Pragma"] = "no-cache"

    return respuesta


def proteger_sesion_jwt(vista):

    @never_cache
    @csrf_protect
    @wraps(vista)
    def protegida(request, *args, **kwargs):

        if request.method != "POST":

            respuesta = respuesta_json(
                {
                    "detail": "Metodo no permitido.",
                },
                status=405,
            )

            respuesta["Allow"] = "POST"

            return respuesta

        if not request.user.is_authenticated:

            return respuesta_json(
                {
                    "detail": "Sesion no autenticada.",
                    "code": "sesion_no_autenticada",
                },
                status=401,
            )

        if not request.user.is_active:

            return respuesta_json(
                {
                    "detail": "Usuario no autorizado.",
                },
                status=403,
            )

        try:

            validar_sesion(request)

            return vista(
                request,
                *args,
                **kwargs,
            )

        except APIException as error:

            return respuesta_json(
                {
                    "detail": str(error.detail),
                    "code": "error_sesion_jwt",
                },
                status=error.status_code,
            )

        except TokenError:

            return respuesta_json(
                {
                    "detail": "Token no valido.",
                    "code": "token_no_valido",
                },
                status=401,
            )

    return protegida


@proteger_sesion_jwt
def emitir_access(request):

    datos = emitir_tokens_sesion(request)

    return respuesta_json(
        {
            "access": datos["access"],
        }
    )


@proteger_sesion_jwt
def renovar_access(request):

    datos = renovar_tokens_sesion(request)

    return respuesta_json(
        {
            "access": datos["access"],
        }
    )


@proteger_sesion_jwt
def revocar_sesion(request):

    revocado = revocar_tokens_sesion(
        request
    )

    return respuesta_json(
        {
            "revocado": revocado,
        }
    )



# PETCARE_LOGOUT_V1227

import logging

from django.contrib.auth.views import LogoutView
from django.db import transaction
from django.contrib.sessions.models import Session
from rest_framework.exceptions import APIException
from rest_framework_simplejwt.exceptions import TokenError

logger_logout = logging.getLogger(__name__)


class PetCareLogoutView(LogoutView):
    """Cierre de sesion Django y JWT vinculado."""

    @transaction.atomic
    def post(self, request, *args, **kwargs):

        clave = request.session.session_key

        if clave:

            # Mantener el mismo orden de bloqueo del gestor JWT.
            Session.objects.select_for_update().filter(
                session_key=clave
            ).first()

        if request.user.is_authenticated and clave:

            try:

                revocar_tokens_sesion(request)

            except (APIException, TokenError):

                # La eliminacion de la sesion Django invalida
                # tambien los JWT vinculados a dicha sesion.
                logger_logout.warning(
                    "Revocacion JWT no disponible durante logout."
                )

        return super().post(
            request,
            *args,
            **kwargs,
        )

# FIN PETCARE_LOGOUT_V1227


# PETCARE_CSRF_V1317

from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie


@never_cache
@ensure_csrf_cookie
def obtener_csrf(request):
    """Entrega un token CSRF para el frontend independiente."""

    if request.method != "GET":

        respuesta = respuesta_json(
            {
                "detail": "Metodo no permitido.",
            },
            status=405,
        )

        respuesta["Allow"] = "GET"

        return respuesta

    return respuesta_json(
        {
            "csrfToken": get_token(request),
        }
    )


# FIN PETCARE_CSRF_V1317


# PETCARE_LOGIN_JSON_V1320

import json

from django.contrib.auth import authenticate, login
from django.core.exceptions import RequestDataTooBig
from api.authentication import validar_usuario_jwt


@never_cache
@csrf_protect
def iniciar_sesion_json(request):
    """Autenticacion JSON para el frontend independiente."""

    if request.method != "POST":

        respuesta = respuesta_json(
            {"detail": "Metodo no permitido."},
            status=405,
        )

        respuesta["Allow"] = "POST"

        return respuesta

    if request.user.is_authenticated:

        return respuesta_json(
            {
                "detail": "Ya existe una sesion activa.",
                "code": "sesion_activa",
            },
            status=409,
        )

    if request.content_type != "application/json":

        return respuesta_json(
            {"detail": "Se requiere application/json."},
            status=415,
        )

    try:

        cuerpo = request.body

        if len(cuerpo) > 16384:

            return respuesta_json(
                {"detail": "Solicitud demasiado grande."},
                status=413,
            )

        datos = json.loads(cuerpo.decode("utf-8"))

    except RequestDataTooBig:

        return respuesta_json(
            {"detail": "Solicitud demasiado grande."},
            status=413,
        )

    except (ValueError, UnicodeDecodeError, RecursionError):

        return respuesta_json(
            {"detail": "JSON no valido."},
            status=400,
        )

    if not isinstance(datos, dict):

        return respuesta_json(
            {"detail": "Formato JSON no valido."},
            status=400,
        )

    if set(datos) != {"username", "password"}:

        return respuesta_json(
            {"detail": "Campos de autenticacion no validos."},
            status=400,
        )

    username = datos.get("username")
    password = datos.get("password")

    if (
        not isinstance(username, str)
        or not isinstance(password, str)
        or not username.strip()
        or not password
        or len(username) > 150
        or len(password) > 4096
    ):

        return respuesta_json(
            {"detail": "Credenciales no validas."},
            status=400,
        )

    usuario = authenticate(
        request,
        username=username.strip(),
        password=password,
    )

    if usuario is None or not usuario.is_active:

        return respuesta_json(
            {
                "detail": "Credenciales no validas.",
                "code": "credenciales_invalidas",
            },
            status=401,
        )

    try:

        validar_usuario_jwt(usuario)

    except APIException:

        return respuesta_json(
            {
                "detail": "Usuario no autorizado.",
                "code": "usuario_no_autorizado",
            },
            status=403,
        )

    login(request, usuario)

    return respuesta_json(
        {"autenticado": True}
    )


# FIN PETCARE_LOGIN_JSON_V1320


# PETCARE_IDENTIDAD_V1325

from api.authentication import requiere_cambio_password


@never_cache
def obtener_identidad(request):
    """Identidad y permisos del frontend independiente."""

    if request.method != "GET":

        respuesta = respuesta_json(
            {
                "detail": "Metodo no permitido.",
            },
            status=405,
        )

        respuesta["Allow"] = "GET"

        return respuesta

    usuario = request.user

    if not usuario.is_authenticated:

        return respuesta_json(
            {
                "autenticado": False,
                "code": "sesion_no_autenticada",
            },
            status=401,
        )

    if not usuario.is_active:

        return respuesta_json(
            {
                "autenticado": False,
                "code": "usuario_no_autorizado",
            },
            status=403,
        )

    if requiere_cambio_password(usuario):

        return respuesta_json(
            {
                "autenticado": False,
                "code": "cambio_password_obligatorio",
            },
            status=403,
        )

    recursos = {
        "tutores": "tutor",
        "mascotas": "mascota",
        "veterinarios": "veterinario",
        "citas": "cita",
    }

    permisos_rest = {}

    for app, modelo in recursos.items():

        permisos_rest[app] = {}

        for accion in (
            "view",
            "add",
            "change",
            "delete",
        ):

            permiso = (
                app
                + "."
                + accion
                + "_"
                + modelo
            )

            permisos_rest[app][accion] = bool(
                usuario.is_superuser
                and usuario.has_perm(permiso)
            )

    menu = {
        "dashboard": True,
    }

    for recurso in recursos:

        menu[recurso] = permisos_rest[
            recurso
        ]["view"]

    return respuesta_json(
        {
            "autenticado": True,

            "usuario": {
                "id": usuario.pk,
                "username": usuario.get_username(),
                "nombre": (
                    usuario.get_full_name().strip()
                    or usuario.get_username()
                ),
                "is_staff": bool(usuario.is_staff),
                "is_superuser": bool(
                    usuario.is_superuser
                ),
                "grupos": list(
                    usuario.groups.order_by("name")
                    .values_list("name", flat=True)
                ),
            },

            "permisos_rest": permisos_rest,

            "menu": menu,
        }
    )


# FIN PETCARE_IDENTIDAD_V1325


# PETCARE_LOGOUT_JSON_V1330

from django.contrib.auth import logout as logout_django


@never_cache
@csrf_protect
@transaction.atomic
def cerrar_sesion_json(request):
    """Cierre de sesion Django y JWT del frontend."""

    if request.method != "POST":

        respuesta = respuesta_json(
            {"detail": "Metodo no permitido."},
            status=405,
        )

        respuesta["Allow"] = "POST"

        return respuesta

    clave = request.session.session_key

    if clave:

        Session.objects.select_for_update().filter(
            session_key=clave
        ).first()

    if request.user.is_authenticated and clave:

        try:

            revocar_tokens_sesion(request)

        except (APIException, TokenError):

            # La eliminacion de la sesion invalida
            # los JWT vinculados, incluso cuando
            # no es posible revocar el refresh.

            logger_logout.warning(
                "Revocacion JWT no disponible "
                "durante logout JSON."
            )

    logout_django(request)

    if clave and Session.objects.filter(
        session_key=clave
    ).exists():

        raise RuntimeError(
            "No fue posible eliminar la sesion."
        )

    return respuesta_json(
        {
            "autenticado": False,
            "sesion_cerrada": True,
        }
    )


# FIN PETCARE_LOGOUT_JSON_V1330
