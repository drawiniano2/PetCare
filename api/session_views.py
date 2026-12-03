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
