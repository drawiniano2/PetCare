"""
Vistas de autenticacion JWT de PetCare.
Version V1.2.20
PETCARE_JWT_CHANNEL_V1220
"""

from collections.abc import Mapping

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import (
    InvalidToken,
    TokenError,
)

from api.authentication import CLAIM_SESION_JWT

from rest_framework.permissions import AllowAny
from rest_framework.parsers import JSONParser
from rest_framework.renderers import JSONRenderer

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from api.serializers import (
    PetCareTokenObtainPairSerializer,
    PetCareTokenRefreshSerializer,
)


class PetCareTokenObtainPairView(TokenObtainPairView):
    """
    Recibe credenciales y emite tokens JWT.
    """

    serializer_class = PetCareTokenObtainPairSerializer

    authentication_classes = ()
    permission_classes = (AllowAny,)

    parser_classes = (JSONParser,)
    renderer_classes = (JSONRenderer,)

    http_method_names = ["post", "options"]



class ProteccionCanalJWT:
    '''
    Impide procesar refresh vinculados a sesiones web
    mediante los endpoints JWT convencionales.
    '''

    def post(self, request, *args, **kwargs):

        datos = request.data

        if isinstance(datos, Mapping):

            valor = datos.get("refresh")

            if isinstance(valor, str) and valor:

                try:

                    refresh = RefreshToken(valor)

                except TokenError as error:

                    raise InvalidToken(
                        "Refresh token no valido."
                    ) from error

                if CLAIM_SESION_JWT in refresh.payload:

                    raise InvalidToken(
                        "Token reservado al gestor de sesion web."
                    )

        return super().post(
            request,
            *args,
            **kwargs,
        )


class PetCareTokenRefreshView(
    ProteccionCanalJWT,
    TokenRefreshView,
):
    """
    Renueva el acceso y rota el refresh token.
    """

    serializer_class = PetCareTokenRefreshSerializer

    authentication_classes = ()
    permission_classes = (AllowAny,)

    parser_classes = (JSONParser,)
    renderer_classes = (JSONRenderer,)

    http_method_names = ["post", "options"]

# PETCARE_JWT_REVOKE_VIEW_V117

from rest_framework_simplejwt.views import (
    TokenBlacklistView,
)

from api.serializers import (
    PetCareTokenRevokeSerializer,
)


class PetCareTokenRevokeView(
    ProteccionCanalJWT,
    TokenBlacklistView,
):
    """
    Revoca un refresh token valido y registrado.

    No requiere un access token vigente.
    """

    serializer_class = PetCareTokenRevokeSerializer

    authentication_classes = ()
    permission_classes = (AllowAny,)

    parser_classes = (JSONParser,)
    renderer_classes = (JSONRenderer,)

    http_method_names = ["post", "options"]


# FIN PETCARE_JWT_REVOKE_VIEW_V117
