"""
Vistas REST del modulo Mascotas.
PetCare - Version V1.0.15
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
from tutores.models import Tutor

from .models import Mascota
from .serializers import MascotaSerializer


class ConflictoMascota(APIException):

    status_code = status.HTTP_409_CONFLICT

    default_detail = (
        "La operacion presenta un conflicto."
    )

    default_code = "conflicto_mascota"


class PermisoAdministracionMascota(BasePermission):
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


class MascotaViewSet(viewsets.ModelViewSet):

    queryset = (
        Mascota.objects
        .select_related("tutor")
        .order_by("nombre", "pk")
    )

    serializer_class = MascotaSerializer

    permission_classes = [
        IsAuthenticated,
        PermisoAdministracionMascota,
        PetCareModelPermissions,
    ]

    filterset_fields = [
        "tutor",
        "especie",
        "sexo",
        "activo",
    ]

    search_fields = [
        "nombre",
        "raza",
        "especie",
        "microchip",
        "tutor__nombre",
        "tutor__apellido",
        "tutor__rut",
    ]

    ordering_fields = [
        "nombre",
        "especie",
        "peso",
        "fecha_nacimiento",
        "fecha_registro",
        "activo",
    ]

    ordering = [
        "nombre",
        "pk",
    ]

    def perform_create(self, serializer):

        try:
            with transaction.atomic():

                tutor = (
                    Tutor.objects
                    .select_for_update()
                    .get(
                        pk=serializer.validated_data[
                            "tutor"
                        ].pk
                    )
                )

                if not tutor.activo:
                    raise ConflictoMascota(
                        "El tutor seleccionado no esta activo."
                    )

                serializer.save(tutor=tutor)

        except Tutor.DoesNotExist:
            raise ConflictoMascota(
                "El tutor ya no se encuentra disponible."
            )

        except IntegrityError:
            raise ConflictoMascota(
                "No fue posible registrar la mascota. "
                "Revise la unicidad y las relaciones."
            )

    def perform_update(self, serializer):

        try:
            with transaction.atomic():

                mascota = (
                    Mascota.objects
                    .select_for_update()
                    .get(pk=serializer.instance.pk)
                )

                if (
                    mascota.tutor_id
                    != serializer.instance.tutor_id
                ):
                    raise ConflictoMascota(
                        "La titularidad ha cambiado. "
                        "Consulte nuevamente la mascota."
                    )

                tutor = serializer.validated_data.get(
                    "tutor"
                )

                if (
                    tutor is not None
                    and tutor.pk != mascota.tutor_id
                ):
                    raise ConflictoMascota(
                        "La transferencia requiere "
                        "el procedimiento autorizado."
                    )

                serializer.instance = mascota

                serializer.save()

        except Mascota.DoesNotExist:
            raise ConflictoMascota(
                "La mascota ya no se encuentra disponible."
            )

        except IntegrityError:
            raise ConflictoMascota(
                "No fue posible actualizar la mascota. "
                "Existe un conflicto de integridad."
            )

    def perform_destroy(self, instance):

        try:
            with transaction.atomic():

                mascota = (
                    Mascota.objects
                    .select_for_update()
                    .get(pk=instance.pk)
                )

                for relacion in (
                    Mascota._meta.related_objects
                ):

                    if relacion.field.many_to_many:
                        continue

                    modelo = relacion.related_model

                    campo = relacion.field.name

                    if modelo._base_manager.filter(
                        **{campo: mascota}
                    ).exists():

                        raise ConflictoMascota(
                            "La mascota posee registros "
                            "relacionados. "
                            "Utilice la desactivacion."
                        )

                mascota.delete()

        except Mascota.DoesNotExist:
            raise ConflictoMascota(
                "La mascota ya no se encuentra disponible."
            )

        except IntegrityError:
            raise ConflictoMascota(
                "No se puede eliminar la mascota "
                "por restricciones de integridad."
            )
