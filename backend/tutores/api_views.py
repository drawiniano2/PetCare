"""
Vistas REST del modulo Tutores.
PetCare - Version V1.0.10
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

from .models import Tutor
from .serializers import TutorSerializer


class ConflictoTutor(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "La operacion presenta un conflicto."
    default_code = "conflicto_tutor"


class PermisoAdministracionTutor(BasePermission):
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


class TutorViewSet(viewsets.ModelViewSet):

    queryset = Tutor.objects.all().order_by(
        "apellido",
        "nombre",
        "pk",
    )

    serializer_class = TutorSerializer

    permission_classes = [
        IsAuthenticated,
        PermisoAdministracionTutor,
        PetCareModelPermissions,
    ]

    filterset_fields = [
        "activo",
    ]

    search_fields = [
        "rut",
        "nombre",
        "apellido",
        "correo",
    ]

    ordering_fields = [
        "apellido",
        "nombre",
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
            raise ConflictoTutor(
                "No fue posible crear el tutor. "
                "Revise la unicidad y los datos ingresados."
            )

    def perform_update(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()

        except IntegrityError:
            raise ConflictoTutor(
                "No fue posible actualizar el tutor. "
                "Existe un conflicto de integridad."
            )

    def perform_destroy(self, instance):
        try:
            with transaction.atomic():

                tutor = (
                    Tutor.objects
                    .select_for_update()
                    .get(pk=instance.pk)
                )

                if tutor.usuario_id is not None:
                    raise ConflictoTutor(
                        "El tutor tiene una cuenta de usuario."
                    )

                for relacion in Tutor._meta.related_objects:

                    if relacion.field.many_to_many:
                        continue

                    modelo = relacion.related_model
                    campo = relacion.field.name

                    if modelo._base_manager.filter(
                        **{campo: tutor}
                    ).exists():

                        raise ConflictoTutor(
                            "El tutor posee registros "
                            "relacionados. "
                            "Utilice la desactivacion."
                        )

                tutor.delete()

        except Tutor.DoesNotExist:
            raise ConflictoTutor(
                "El tutor ya no se encuentra disponible."
            )

        except IntegrityError:
            raise ConflictoTutor(
                "No se puede eliminar el tutor "
                "por restricciones de integridad."
            )
