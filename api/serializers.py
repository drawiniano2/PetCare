"""
Serializadores de autenticacion JWT de PetCare.
Version V1.1.16
"""

from django.db import transaction

from rest_framework_simplejwt.serializers import (
    TokenObtainSerializer,
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)

from rest_framework_simplejwt.settings import (
    api_settings,
)

from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
)

from rest_framework_simplejwt.exceptions import (
    InvalidToken,
)

from api.authentication import (
    PetCareJWTAuthentication,
    validar_usuario_jwt,
)


class PetCareTokenObtainPairSerializer(
    TokenObtainPairSerializer
):
    """
    Emite tokens solo despues de validar las
    credenciales y restricciones de PetCare.
    """

    @transaction.atomic
    def validate(self, attrs):

        data = TokenObtainSerializer.validate(
            self,
            attrs,
        )

        validar_usuario_jwt(self.user)

        refresh = self.get_token(self.user)

        data["refresh"] = str(refresh)
        data["access"] = str(refresh.access_token)

        return data


class PetCareTokenRefreshSerializer(
    TokenRefreshSerializer
):
    """
    Valida identidad, password y restricciones
    antes de renovar y rotar los tokens.
    """

    @transaction.atomic
    def validate(self, attrs):

        refresh = self.token_class(
            attrs["refresh"]
        )

        jti = refresh.get(
            api_settings.JTI_CLAIM
        )

        if not jti:

            raise InvalidToken(
                "Identificador de token invalido."
            )

        try:

            OutstandingToken.objects.select_for_update().get(
                jti=jti
            )

        except OutstandingToken.DoesNotExist:

            raise InvalidToken(
                "Refresh token no registrado."
            )

        # Revalidar despues de adquirir el bloqueo.
        refresh = self.token_class(
            attrs["refresh"]
        )

        # Reutilizar validaciones de usuario activo,
        # password modificado y cambio obligatorio.
        PetCareJWTAuthentication().get_user(
            refresh
        )

        # Simple JWT realiza la rotacion y blacklist.
        return super().validate(attrs)

# PETCARE_JWT_REVOKE_V116

from rest_framework_simplejwt.serializers import (
    TokenBlacklistSerializer,
)


class PetCareTokenRevokeSerializer(
    TokenBlacklistSerializer
):
    """
    Revoca un refresh token registrado.

    No requiere un access token vigente.
    Comparte el bloqueo utilizado por la renovacion.
    """

    @transaction.atomic
    def validate(self, attrs):

        refresh = self.token_class(
            attrs["refresh"]
        )

        jti = refresh.get(
            api_settings.JTI_CLAIM
        )

        if not jti:

            raise InvalidToken(
                "Identificador de token invalido."
            )

        try:

            OutstandingToken.objects.select_for_update().get(
                jti=jti
            )

        except OutstandingToken.DoesNotExist:

            raise InvalidToken(
                "Refresh token no registrado."
            )

        # Revalidar el token despues del bloqueo.
        refresh = self.token_class(
            attrs["refresh"]
        )

        # Registrar la revocacion.
        refresh.blacklist()

        return {}


# FIN PETCARE_JWT_REVOKE_V116
