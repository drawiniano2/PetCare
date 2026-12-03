"""
Enrutamiento central de la API REST de PetCare.
Version V1.0.26
"""

from rest_framework.routers import SimpleRouter

from tutores.api_views import TutorViewSet
from mascotas.api_views import MascotaViewSet
from veterinarios.api_views import VeterinarioViewSet
from citas.api_views import CitaViewSet

app_name = "api_v1"

router = SimpleRouter()

# Recurso 01: Tutores
router.register(
    r"tutores",
    TutorViewSet,
    basename="tutor",
)

# Recurso 02: Mascotas
router.register(
    r"mascotas",
    MascotaViewSet,
    basename="mascota",
)

# Recurso 03: Veterinarios
router.register(
    r"veterinarios",
    VeterinarioViewSet,
    basename="veterinario",
)

# Recurso 04: Citas
router.register(
    r"citas",
    CitaViewSet,
    basename="cita",
)

# PETCARE_JWT_ROUTES_V115

from django.urls import path

from api.auth_views import (
    PetCareTokenObtainPairView,
    PetCareTokenRefreshView,
    PetCareTokenRevokeView,
)

urlpatterns = [
    path(
        "auth/token/",
        PetCareTokenObtainPairView.as_view(),
        name="token_obtain_pair",
    ),
    path(
        "auth/token/refresh/",
        PetCareTokenRefreshView.as_view(),
        name="token_refresh",
    ),
    # PETCARE_JWT_REVOKE_ROUTE_V118
    path(
        "auth/token/revoke/",
        PetCareTokenRevokeView.as_view(),
        name="token_revoke",
    ),
] + router.urls

# FIN PETCARE_JWT_ROUTES_V115


# PETCARE_SESSION_ROUTES_V1222

from django.urls import path

from api.session_views import (
    emitir_access,
    renovar_access,
    revocar_sesion,
)

urlpatterns = list(urlpatterns) + [
    path(
        "auth/session/access/",
        emitir_access,
        name="session_access",
    ),
    path(
        "auth/session/refresh/",
        renovar_access,
        name="session_refresh",
    ),
    path(
        "auth/session/revoke/",
        revocar_sesion,
        name="session_revoke",
    ),
]

# FIN PETCARE_SESSION_ROUTES_V1222
