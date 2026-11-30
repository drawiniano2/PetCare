"""
Autenticacion JWT personalizada de PetCare.
Version V1.1.11
"""

from rest_framework.exceptions import AuthenticationFailed

from rest_framework_simplejwt.authentication import (
    JWTAuthentication,
)

from accounts.models import SolicitudAcceso


def requiere_cambio_password(usuario):
    """
    Comprueba si existe un cambio obligatorio pendiente.
    """

    return SolicitudAcceso.objects.filter(
        usuario_creado=usuario,
        estado=SolicitudAcceso.Estado.APROBADA,
        cambio_password_obligatorio=True,
    ).exists()


def validar_usuario_jwt(usuario):
    """
    Aplica las restricciones de seguridad de PetCare.
    """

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


class PetCareJWTAuthentication(JWTAuthentication):
    """
    Conserva las validaciones de Simple JWT y agrega
    las restricciones de acceso propias de PetCare.
    """

    def get_user(self, validated_token):

        usuario = super().get_user(validated_token)

        return validar_usuario_jwt(usuario)
