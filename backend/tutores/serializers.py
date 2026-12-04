"""
Serializadores REST del modulo Tutores.
PetCare - Version V1.0.9
"""

from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import Tutor, validar_rut_chileno


class RutChilenoField(serializers.CharField):
    """
    Normaliza el RUT antes de ejecutar sus validadores.
    """

    def to_internal_value(self, data):
        valor = super().to_internal_value(data)

        return (
            valor.upper()
            .replace(".", "")
            .replace("-", "")
            .strip()
        )


class TutorSerializer(serializers.ModelSerializer):

    rut = RutChilenoField(
        max_length=12,
        required=True,
        allow_blank=False,
        validators=[
            validar_rut_chileno,
            UniqueValidator(
                queryset=Tutor.objects.all(),
                message="Ya existe un tutor con este RUT."
            ),
        ],
    )

    class Meta:
        model = Tutor

        fields = [
            "id",
            "rut",
            "nombre",
            "apellido",
            "telefono",
            "correo",
            "direccion",
            "fecha_registro",
            "activo",
        ]

        read_only_fields = [
            "id",
            "fecha_registro",
        ]

        extra_kwargs = {
            "direccion": {
                "required": False,
                "allow_blank": True,
            },
            "activo": {
                "required": False,
            },
        }
