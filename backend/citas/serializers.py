"""
Serializadores REST del modulo Citas.
PetCare - Version V1.0.24
"""

from copy import copy

from django.core.exceptions import (
    ValidationError as DjangoValidationError,
)

from rest_framework import serializers
from rest_framework.settings import api_settings

from .models import Cita
from .disponibilidad import (
    obtener_horas_disponibles,
    obtener_horas_estetica,
)


class CitaSerializer(serializers.ModelSerializer):

    # PETCARE_CITAS_SERIALIZER_V1276

    # PETCARE_CITAS_ESPECIALIDADES_V1282

    veterinario_especialidad = serializers.CharField(
        source="veterinario.especialidad",
        read_only=True,
        default=None
    )

    personal_servicio_especialidad = serializers.CharField(
        source="personal_servicio.especialidad",
        read_only=True,
        default=None
    )


    mascota_nombre = serializers.CharField(
        source="mascota.nombre",
        read_only=True
    )

    tutor_nombre_completo = serializers.SerializerMethodField()

    veterinario_nombre_completo = serializers.SerializerMethodField()

    servicio_nombre = serializers.CharField(
        source="servicio.nombre",
        read_only=True,
        default=None
    )

    servicio_categoria = serializers.CharField(
        source="servicio.categoria",
        read_only=True,
        default=None
    )

    personal_servicio_nombre_completo = serializers.SerializerMethodField()

    estado_display = serializers.CharField(
        source="get_estado_display",
        read_only=True
    )


    duracion_minutos = serializers.IntegerField(
        min_value=1,
        max_value=480,
        required=False,
    )

    class Meta:

        model = Cita

        fields = [
            "id",
            "mascota",
            "servicio",
            "veterinario",
            "personal_servicio",
            "fecha",
            "hora_inicio",
            "duracion_minutos",
            "motivo",
            "observaciones",
            "estado",
            "archivada",
            "fecha_registro",
            "mascota_nombre",
            "tutor_nombre_completo",
            "veterinario_nombre_completo",
            "servicio_nombre",
            "servicio_categoria",
            "personal_servicio_nombre_completo",
            "estado_display",
            "veterinario_especialidad",
            "personal_servicio_especialidad",
        ]

        read_only_fields = [
            "id",
            "estado",
            "archivada",
            "fecha_registro",
            "mascota_nombre",
            "tutor_nombre_completo",
            "veterinario_nombre_completo",
            "servicio_nombre",
            "servicio_categoria",
            "personal_servicio_nombre_completo",
            "estado_display",
            "veterinario_especialidad",
            "personal_servicio_especialidad",
        ]

        extra_kwargs = {
            "servicio": {
                "required": False,
                "allow_null": True,
            },
            "veterinario": {
                "required": False,
                "allow_null": True,
            },
            "personal_servicio": {
                "required": False,
                "allow_null": True,
            },
            "motivo": {
                "required": True,
                "allow_blank": False,
                "trim_whitespace": True,
            },
            "observaciones": {
                "required": False,
                "allow_blank": True,
            },
        }


    @staticmethod
    def _nombre_completo(persona):

        if persona is None:
            return None

        return " ".join(
            parte.strip()
            for parte in (
                persona.nombre or "",
                persona.apellido or ""
            )
            if parte.strip()
        )

    def get_tutor_nombre_completo(self, obj):
        return self._nombre_completo(
            obj.mascota.tutor
        )

    def get_veterinario_nombre_completo(self, obj):
        return self._nombre_completo(
            obj.veterinario
        )

    def get_personal_servicio_nombre_completo(self, obj):
        return self._nombre_completo(
            obj.personal_servicio
        )

    def validate(self, attrs):

        protegidos = {
            "id",
            "estado",
            "archivada",
            "fecha_registro",
            "mascota_nombre",
            "tutor_nombre_completo",
            "veterinario_nombre_completo",
            "servicio_nombre",
            "servicio_categoria",
            "personal_servicio_nombre_completo",
            "estado_display",
            "veterinario_especialidad",
            "personal_servicio_especialidad",
        }

        enviados = protegidos.intersection(
            self.initial_data
        )

        if enviados:
            raise serializers.ValidationError({
                campo: "Campo de solo lectura."
                for campo in sorted(enviados)
            })

        if self.instance is not None:

            if (
                self.instance.archivada
                or self.instance.estado
                == Cita.Estado.COMPLETADA
            ):
                raise serializers.ValidationError(
                    "No se puede editar una cita "
                    "completada o archivada."
                )

            candidata = copy(self.instance)

        else:

            candidata = Cita()

        for campo, valor in attrs.items():
            setattr(candidata, campo, valor)

        errores = {}

        if candidata.mascota_id:

            if not candidata.mascota.activo:

                errores["mascota"] = (
                    "La mascota seleccionada esta inactiva."
                )

            elif not candidata.mascota.tutor.activo:

                errores["mascota"] = (
                    "El tutor de la mascota esta inactivo."
                )

        for campo in [
            "servicio",
            "veterinario",
            "personal_servicio",
        ]:

            relacionado = getattr(candidata, campo)

            if (
                relacionado is not None
                and not relacionado.activo
            ):

                errores[campo] = (
                    "El recurso seleccionado esta inactivo."
                )

        if errores:
            raise serializers.ValidationError(errores)

        try:

            candidata.full_clean()

        except DjangoValidationError as exc:

            if hasattr(exc, "message_dict"):

                detalle = {
                    (
                        api_settings.NON_FIELD_ERRORS_KEY
                        if campo == "__all__"
                        else campo
                    ): mensajes
                    for campo, mensajes
                    in exc.message_dict.items()
                }

            else:

                detalle = {
                    api_settings.NON_FIELD_ERRORS_KEY:
                        exc.messages
                }

            raise serializers.ValidationError(detalle)

        campos_agenda = {
            "mascota",
            "servicio",
            "veterinario",
            "personal_servicio",
            "fecha",
            "hora_inicio",
            "duracion_minutos",
        }

        agenda_modificada = (
            self.instance is None
            or any(
                getattr(candidata, campo)
                != getattr(self.instance, campo)
                for campo in campos_agenda
            )
        )

        if (
            agenda_modificada
            and candidata.estado != Cita.Estado.CANCELADA
        ):

            if (
                candidata.servicio_id
                and candidata.servicio.categoria
                == "ESTETICA"
            ):

                horas = obtener_horas_estetica(
                    candidata.personal_servicio_id,
                    candidata.fecha,
                    candidata.duracion_minutos,
                    excluir_cita_id=candidata.pk,
                )

            else:

                horas = obtener_horas_disponibles(
                    candidata.veterinario_id,
                    candidata.fecha,
                    candidata.duracion_minutos,
                    excluir_cita_id=candidata.pk,
                )

            hora = candidata.hora_inicio

            if (
                hora.second
                or hora.microsecond
                or hora.strftime("%H:%M") not in horas
            ):

                raise serializers.ValidationError({
                    "hora_inicio": (
                        "La hora seleccionada "
                        "no esta disponible."
                    )
                })

        return attrs
