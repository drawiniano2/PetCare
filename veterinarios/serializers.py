"""
Serializadores REST del modulo Veterinarios.
PetCare - Version V1.0.19
"""

from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from tutores.models import validar_rut_chileno
from tutores.serializers import RutChilenoField

from .models import Veterinario


class VeterinarioSerializer(serializers.ModelSerializer):

    rut = RutChilenoField(
        max_length=12,
        required=True,
        allow_blank=False,
        validators=[
            validar_rut_chileno,
            UniqueValidator(
                queryset=Veterinario.objects.all(),
                message=(
                    "Ya existe un veterinario "
                    "con este RUT."
                ),
            ),
        ],
    )

    numero_registro = serializers.CharField(
        max_length=50,
        required=True,
        allow_blank=False,
        trim_whitespace=True,
        validators=[
            UniqueValidator(
                queryset=Veterinario.objects.all(),
                message=(
                    "Ya existe un veterinario con "
                    "este numero de registro profesional."
                ),
            ),
        ],
    )

    class Meta:

        model = Veterinario

        fields = [
            "id",
            "rut",
            "nombre",
            "apellido",
            "especialidad",
            "numero_registro",
            "telefono",
            "correo",
            "activo",
            "fecha_registro",
        ]

        read_only_fields = [
            "id",
            "fecha_registro",
        ]

        extra_kwargs = {
            "especialidad": {
                "required": False,
                "allow_blank": False,
            },
            "activo": {
                "required": False,
            },
        }
