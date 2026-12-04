"""
Vistas REST del modulo Veterinarios.
PetCare - Version V1.0.20
"""

from django.db import transaction, IntegrityError

from rest_framework import viewsets, status
from rest_framework.permissions import (
    BasePermission,
    IsAuthenticated,
)
from rest_framework.exceptions import APIException

from api.permissions import PetCareModelPermissions
from accounts.models import SolicitudAcceso

from .models import Veterinario
from .serializers import VeterinarioSerializer


class ConflictoVeterinario(APIException):

    status_code = status.HTTP_409_CONFLICT

    default_detail = (
        "La operacion presenta un conflicto."
    )

    default_code = "conflicto_veterinario"


class PermisoAdministracionVeterinario(BasePermission):
    """
    Acceso administrativo inicial restringido.
    """

    def has_permission(self, request, view):

        usuario = request.user

        if not (
            usuario
            and usuario.is_authenticated
            and usuario.is_active
            and usuario.is_superuser
        ):
            return False

        return not SolicitudAcceso.objects.filter(
            usuario_creado=usuario,
            estado=SolicitudAcceso.Estado.APROBADA,
            cambio_password_obligatorio=True,
        ).exists()


class VeterinarioViewSet(viewsets.ModelViewSet):

    queryset = Veterinario.objects.all().order_by(
        "apellido",
        "nombre",
        "pk",
    )

    serializer_class = VeterinarioSerializer

    permission_classes = [
        IsAuthenticated,
        PermisoAdministracionVeterinario,
        PetCareModelPermissions,
    ]

    filterset_fields = [
        "activo",
    ]

    search_fields = [
        "rut",
        "nombre",
        "apellido",
        "especialidad",
        "numero_registro",
        "correo",
    ]

    ordering_fields = [
        "apellido",
        "nombre",
        "especialidad",
        "numero_registro",
        "fecha_registro",
        "activo",
    ]

    ordering = [
        "apellido",
        "nombre",
        "pk",
    ]

    def perform_create(self, serializer):

        try:

            with transaction.atomic():

                serializer.save()

        except IntegrityError:

            raise ConflictoVeterinario(
                "No fue posible registrar el veterinario. "
                "Revise la unicidad de los datos."
            )

    def perform_update(self, serializer):

        try:

            with transaction.atomic():

                veterinario = (
                    Veterinario.objects
                    .select_for_update()
                    .get(pk=serializer.instance.pk)
                )

                serializer.instance = veterinario

                serializer.save()

        except Veterinario.DoesNotExist:

            raise ConflictoVeterinario(
                "El veterinario ya no se encuentra "
                "disponible."
            )

        except IntegrityError:

            raise ConflictoVeterinario(
                "No fue posible actualizar el veterinario. "
                "Existe un conflicto de integridad."
            )

    def perform_destroy(self, instance):

        try:

            with transaction.atomic():

                veterinario = (
                    Veterinario.objects
                    .select_for_update()
                    .get(pk=instance.pk)
                )

                if veterinario.usuario_id is not None:

                    raise ConflictoVeterinario(
                        "El veterinario tiene una cuenta "
                        "de usuario vinculada."
                    )

                for relacion in (
                    Veterinario._meta.related_objects
                ):

                    if relacion.field.many_to_many:
                        continue

                    modelo = relacion.related_model

                    campo = relacion.field.name

                    if modelo._base_manager.filter(
                        **{campo: veterinario}
                    ).exists():

                        raise ConflictoVeterinario(
                            "El veterinario posee registros "
                            "relacionados. "
                            "Utilice la desactivacion."
                        )

                veterinario.delete()

        except Veterinario.DoesNotExist:

            raise ConflictoVeterinario(
                "El veterinario ya no se encuentra "
                "disponible."
            )

        except IntegrityError:

            raise ConflictoVeterinario(
                "No se puede eliminar el veterinario "
                "por restricciones de integridad."
            )
