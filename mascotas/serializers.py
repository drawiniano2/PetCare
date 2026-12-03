"""
Serializadores REST del modulo Mascotas.
PetCare - Version V1.0.14
"""

from decimal import Decimal

from django.db.models import Q
from django.utils import timezone

from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from tutores.models import Tutor

from .models import Mascota


class MicrochipField(serializers.CharField):
    """
    Normaliza valores vacios antes de validar unicidad.
    """

    def run_validation(
        self,
        data=serializers.empty
    ):
        if isinstance(data, str):
            data = data.strip() or None

        return super().run_validation(data)


class MascotaSerializer(serializers.ModelSerializer):

    # PETCARE_MASCOTAS_SERIALIZER_V1269

    tutor_nombre_completo = serializers.SerializerMethodField()

    especie_display = serializers.CharField(
        source="get_especie_display",
        read_only=True,
    )

    sexo_display = serializers.CharField(
        source="get_sexo_display",
        read_only=True,
    )

    def get_tutor_nombre_completo(self, obj):
        return " ".join(
            parte.strip()
            for parte in (
                obj.tutor.nombre or "",
                obj.tutor.apellido or "",
            )
            if parte.strip()
        )


    tutor = serializers.PrimaryKeyRelatedField(
        queryset=Tutor.objects.filter(activo=True)
    )

    microchip = MicrochipField(
        max_length=30,
        required=False,
        allow_null=True,
        allow_blank=False,
        validators=[
            UniqueValidator(
                queryset=Mascota.objects.all(),
                message="Ya existe una mascota con este microchip."
            ),
        ],
    )

    peso = serializers.DecimalField(
        max_digits=6,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
        allow_null=True,
    )

    edad_mascota = serializers.CharField(
        read_only=True
    )

    class Meta:
        model = Mascota

        fields = [
            "id",
            "tutor",
            "nombre",
            "especie",
            "raza",
            "sexo",
            "fecha_nacimiento",
            "color",
            "microchip",
            "peso",
            "observaciones",
            "activo",
            "fecha_registro",
            "edad_mascota",
            "tutor_nombre_completo",
            "especie_display",
            "sexo_display",
        ]

        read_only_fields = [
            "id",
            "fecha_registro",
            "edad_mascota",
            "tutor_nombre_completo",
            "especie_display",
            "sexo_display",
        ]

        extra_kwargs = {
            "raza": {
                "required": False,
                "allow_blank": True,
            },
            "color": {
                "required": False,
                "allow_blank": True,
            },
            "observaciones": {
                "required": False,
                "allow_blank": True,
            },
            "fecha_nacimiento": {
                "required": False,
                "allow_null": True,
            },
            "activo": {
                "required": False,
            },
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        if isinstance(self.instance, Mascota):
            self.fields["tutor"].queryset = (
                Tutor.objects.filter(
                    Q(activo=True)
                    | Q(pk=self.instance.tutor_id)
                )
            )

    def validate_tutor(self, tutor):

        if isinstance(self.instance, Mascota):

            if tutor.pk != self.instance.tutor_id:
                raise serializers.ValidationError(
                    "La transferencia de titularidad debe "
                    "realizarse mediante el procedimiento "
                    "de vinculacion autorizado."
                )

        return tutor

    def validate_fecha_nacimiento(self, valor):

        if valor and valor > timezone.localdate():
            raise serializers.ValidationError(
                "La fecha de nacimiento no puede ser futura."
            )

        return valor
