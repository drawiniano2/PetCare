'''
Autenticacion JWT personalizada de PetCare.
Version V1.2.17
PETCARE_JWT_BINDING_V1217
'''

from django.contrib.auth import (
    SESSION_KEY,
    HASH_SESSION_KEY,
)
from django.utils import timezone
from django.utils.crypto import (
    salted_hmac,
    constant_time_compare,
)

from rest_framework.exceptions import AuthenticationFailed

from rest_framework_simplejwt.authentication import (
    JWTAuthentication,
)

from accounts.models import (
    SolicitudAcceso,
    SesionJWT,
)


CLAIM_SESION_JWT = "petcare_session"


def requiere_cambio_password(usuario):

    return SolicitudAcceso.objects.filter(
        usuario_creado=usuario,
        estado=SolicitudAcceso.Estado.APROBADA,
        cambio_password_obligatorio=True,
    ).exists()


def validar_usuario_jwt(usuario):

    if (
        not usuario
        or not usuario.is_authenticated
        or not usuario.is_active
    ):

        raise AuthenticationFailed(
            "Usuario no autorizado.",
            code="usuario_no_autorizado",
        )

    if requiere_cambio_password(usuario):

        raise AuthenticationFailed(
            "Debe completar el cambio obligatorio de password.",
            code="cambio_password_obligatorio",
        )

    return usuario


def identificador_sesion_jwt(clave_sesion):

    return salted_hmac(
        "petcare.jwt.session.v1",
        str(clave_sesion),
        algorithm="sha256",
    ).hexdigest()


def validar_vinculo_sesion_jwt(token, usuario):

    if CLAIM_SESION_JWT not in token.payload:

        return usuario

    identificador = token.get(
        CLAIM_SESION_JWT
    )

    if (
        not isinstance(identificador, str)
        or len(identificador) != 64
    ):

        raise AuthenticationFailed(
            "Vinculo JWT no valido.",
            code="vinculo_jwt_invalido",
        )

    ahora = timezone.now()

    estados = (
        SesionJWT.objects
        .select_related("sesion")
        .filter(
            usuario=usuario,
            revocada=False,
            fecha_expiracion__gt=ahora,
            sesion__expire_date__gt=ahora,
        )
    )

    for estado in estados.iterator():

        esperado = identificador_sesion_jwt(
            estado.sesion_id
        )

        if not constant_time_compare(
            identificador,
            esperado,
        ):

            continue

        datos = estado.sesion.get_decoded()

        if str(datos.get(SESSION_KEY)) != str(usuario.pk):

            break

        if not constant_time_compare(
            datos.get(HASH_SESSION_KEY, ""),
            usuario.get_session_auth_hash(),
        ):

            break

        return usuario

    raise AuthenticationFailed(
        "Sesion JWT expirada, revocada o no disponible.",
        code="sesion_jwt_no_disponible",
    )


class PetCareJWTAuthentication(JWTAuthentication):

    def get_user(self, validated_token):

        usuario = super().get_user(
            validated_token
        )

        usuario = validar_usuario_jwt(
            usuario
        )

        return validar_vinculo_sesion_jwt(
            validated_token,
            usuario,
        )
