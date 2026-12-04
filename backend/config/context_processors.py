# PETCARE_MENU_COUNTERS_V215

from accounts.models import SolicitudAcceso
from mascotas.models import SolicitudMascota
from citas.models import SolicitudCita


def menu_solicitudes(request):
    usuario = getattr(request, "user", None)

    contadores = {
        "acceso": 0,
        "mascotas": 0,
        "citas": 0,
    }

    if not usuario or not usuario.is_authenticated:
        return {"petcare_menu_contadores": contadores}

    if not usuario.is_active or not usuario.is_superuser:
        return {"petcare_menu_contadores": contadores}

    if usuario.is_staff and usuario.has_perm(
        "accounts.view_solicitudacceso"
    ):
        contadores["acceso"] = SolicitudAcceso.objects.filter(
            estado="PENDIENTE"
        ).count()

    if usuario.has_perm(
        "mascotas.view_solicitudmascota"
    ):
        contadores["mascotas"] = SolicitudMascota.objects.filter(
            estado="PENDIENTE"
        ).count()

    if usuario.is_staff and usuario.has_perm(
        "citas.view_solicitudcita"
    ):
        contadores["citas"] = SolicitudCita.objects.filter(
            estado="PENDIENTE"
        ).count()

    return {"petcare_menu_contadores": contadores}
