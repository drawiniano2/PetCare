'''
Gestion transaccional de sesiones JWT.
PetCare V1.2.18
PETCARE_SESSION_CLAIM_V1218
'''

from datetime import datetime, timezone

from django.conf import settings
from django.contrib.auth import (
    SESSION_KEY,
    HASH_SESSION_KEY,
)
from django.contrib.sessions.models import Session
from django.db import transaction
from django.utils import timezone as django_timezone
from django.utils.crypto import constant_time_compare

from rest_framework.exceptions import AuthenticationFailed

from rest_framework_simplejwt.exceptions import (
    InvalidToken,
    TokenError,
)

from rest_framework_simplejwt.tokens import RefreshToken

from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
)

from accounts.models import SesionJWT

from api.authentication import (
    CLAIM_SESION_JWT,
    identificador_sesion_jwt,
    validar_usuario_jwt,
    PetCareJWTAuthentication,
)

from api.serializers import (
    PetCareTokenObtainPairSerializer,
    PetCareTokenRefreshSerializer,
    PetCareTokenRevokeSerializer,
)


def validar_sesion(request):

    if settings.SESSION_ENGINE != (
        "django.contrib.sessions.backends.db"
    ):

        raise AuthenticationFailed(
            "Motor de sesiones no autorizado."
        )

    return validar_usuario_jwt(request.user)


def bloquear_sesion(request):

    usuario = validar_sesion(request)

    clave = request.session.session_key

    if not clave:

        raise AuthenticationFailed(
            "Sesion no disponible."
        )

    sesion = (
        Session.objects
        .select_for_update()
        .filter(
            session_key=clave,
            expire_date__gt=django_timezone.now(),
        )
        .first()
    )

    if sesion is None:

        raise AuthenticationFailed(
            "Sesion expirada o eliminada."
        )

    datos = sesion.get_decoded()

    if str(datos.get(SESSION_KEY)) != str(usuario.pk):

        raise AuthenticationFailed(
            "Identidad de sesion no valida."
        )

    hash_guardado = datos.get(
        HASH_SESSION_KEY,
        "",
    )

    if not constant_time_compare(
        hash_guardado,
        usuario.get_session_auth_hash(),
    ):

        raise AuthenticationFailed(
            "Credenciales de sesion modificadas."
        )

    return sesion, usuario


def obtener_estado(sesion, usuario):

    estado = (
        SesionJWT.objects
        .select_for_update()
        .filter(sesion=sesion)
        .first()
    )

    if estado is not None:

        if estado.usuario_id != usuario.pk:

            raise AuthenticationFailed(
                "Propietario JWT no valido."
            )

    return estado


def fecha_token(token):

    return datetime.fromtimestamp(
        int(token["exp"]),
        tz=timezone.utc,
    )


def validar_refresh(estado, usuario):

    if estado.revocada:

        raise AuthenticationFailed(
            "Sesion JWT revocada."
        )

    if estado.fecha_expiracion <= django_timezone.now():

        raise AuthenticationFailed(
            "Sesion JWT expirada."
        )

    try:

        refresh = RefreshToken(
            estado.refresh_token
        )

    except TokenError as error:

        raise InvalidToken(
            "Refresh token no valido."
        ) from error

    esperado = identificador_sesion_jwt(
        estado.sesion_id
    )

    if not constant_time_compare(
        str(refresh.get(CLAIM_SESION_JWT, "")),
        esperado,
    ):

        raise InvalidToken(
            "Vinculo refresh no valido."
        )

    propietario = (
        PetCareJWTAuthentication()
        .get_user(refresh)
    )

    if propietario.pk != usuario.pk:

        raise AuthenticationFailed(
            "Propietario JWT no valido."
        )

    return refresh


@transaction.atomic
def emitir_tokens_sesion(request):

    sesion, usuario = bloquear_sesion(request)

    estado = obtener_estado(
        sesion,
        usuario,
    )

    if estado is not None:

        refresh = validar_refresh(
            estado,
            usuario,
        )

        return {
            "access": str(refresh.access_token),
        }

    refresh = (
        PetCareTokenObtainPairSerializer
        .get_token(usuario)
    )

    refresh[CLAIM_SESION_JWT] = (
        identificador_sesion_jwt(
            sesion.session_key
        )
    )

    actualizados = OutstandingToken.objects.filter(
        jti=refresh[api_settings.JTI_CLAIM],
        user=usuario,
    ).update(
        token=str(refresh)
    )

    if actualizados != 1:

        raise InvalidToken(
            "Registro refresh no disponible."
        )

    SesionJWT.objects.create(
        sesion=sesion,
        usuario=usuario,
        refresh_token=str(refresh),
        fecha_expiracion=min(
            fecha_token(refresh),
            sesion.expire_date,
        ),
        revocada=False,
    )

    return {
        "access": str(refresh.access_token),
    }


@transaction.atomic
def renovar_tokens_sesion(request):

    sesion, usuario = bloquear_sesion(request)

    estado = obtener_estado(
        sesion,
        usuario,
    )

    if estado is None:

        raise AuthenticationFailed(
            "Sesion JWT no inicializada."
        )

    validar_refresh(
        estado,
        usuario,
    )

    serializer = PetCareTokenRefreshSerializer(
        data={
            "refresh": estado.refresh_token,
        }
    )

    serializer.is_valid(
        raise_exception=True
    )

    datos = serializer.validated_data

    nuevo_refresh = datos.get("refresh")
    nuevo_access = datos.get("access")

    if not nuevo_refresh or not nuevo_access:

        raise InvalidToken(
            "Rotacion JWT incompleta."
        )

    refresh = RefreshToken(
        nuevo_refresh
    )

    esperado = identificador_sesion_jwt(
        sesion.session_key
    )

    if not constant_time_compare(
        str(refresh.get(CLAIM_SESION_JWT, "")),
        esperado,
    ):

        raise InvalidToken(
            "Vinculo JWT perdido durante rotacion."
        )

    estado.refresh_token = nuevo_refresh

    estado.fecha_expiracion = min(
        estado.fecha_expiracion,
        fecha_token(refresh),
        sesion.expire_date,
    )

    estado.save(
        update_fields=[
            "refresh_token",
            "fecha_expiracion",
            "fecha_actualizacion",
        ]
    )

    return {
        "access": nuevo_access,
    }


@transaction.atomic
def revocar_tokens_sesion(request):

    sesion, usuario = bloquear_sesion(request)

    estado = obtener_estado(
        sesion,
        usuario,
    )

    if estado is None or estado.revocada:

        return False

    try:

        refresh = RefreshToken(
            estado.refresh_token
        )

    except TokenError:

        refresh = None

    if refresh is not None:

        propietario = (
            PetCareJWTAuthentication()
            .get_user(refresh)
        )

        if propietario.pk != usuario.pk:

            raise AuthenticationFailed(
                "Propietario JWT no valido."
            )

        serializer = PetCareTokenRevokeSerializer(
            data={
                "refresh": estado.refresh_token,
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

    estado.revocada = True
    estado.refresh_token = ""

    estado.save(
        update_fields=[
            "revocada",
            "refresh_token",
            "fecha_actualizacion",
        ]
    )

    return True
