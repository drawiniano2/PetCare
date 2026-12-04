"""

ViewSet REST del modulo Citas.

PetCare - Version V1.0.25

"""



from datetime import datetime, timedelta



from django.core.exceptions import (

    ValidationError as DjangoValidationError,

)

from django.db import transaction, IntegrityError

from django.utils import timezone



from rest_framework import viewsets, status

from rest_framework.decorators import action

from rest_framework.exceptions import APIException, ValidationError

from rest_framework.permissions import BasePermission, IsAuthenticated

from rest_framework.response import Response



from api.permissions import PetCareModelPermissions

from accounts.models import SolicitudAcceso



from .models import Cita, Servicio, PersonalServicio

from .serializers import CitaSerializer



from mascotas.models import Mascota

from tutores.models import Tutor

from veterinarios.models import Veterinario





class ConflictoCita(APIException):



    status_code = status.HTTP_409_CONFLICT

    default_detail = "La operacion presenta un conflicto."

    default_code = "conflicto_cita"





class PermisoAdministracionCita(BasePermission):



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





class CitaViewSet(viewsets.ModelViewSet):



    queryset = Cita.objects.select_related(

        "mascota",

        "mascota__tutor",

        "veterinario",

        "servicio",

        "personal_servicio",

    ).order_by("fecha", "hora_inicio", "pk")



    serializer_class = CitaSerializer



    permission_classes = [

        IsAuthenticated,

        PermisoAdministracionCita,

        PetCareModelPermissions,

    ]



    filterset_fields = [

        "mascota",

        "veterinario",

        "servicio",

        "personal_servicio",

        "fecha",

        "estado",

        "archivada",

    ]



    search_fields = [

        "mascota__nombre",

        "mascota__tutor__nombre",

        "mascota__tutor__apellido",

        "veterinario__nombre",

        "veterinario__apellido",

        "servicio__nombre",

        "personal_servicio__nombre",

        "personal_servicio__apellido",

        "motivo",

    ]



    ordering_fields = [

        "fecha",

        "hora_inicio",

        "duracion_minutos",

        "estado",

        "fecha_registro",

    ]



    ordering = ["fecha", "hora_inicio", "pk"]



    def _error_validacion(self, exc):



        if hasattr(exc, "message_dict"):



            detalle = {

                (

                    "non_field_errors"

                    if campo == "__all__"

                    else campo

                ): mensajes

                for campo, mensajes

                in exc.message_dict.items()

            }



        else:



            detalle = {

                "non_field_errors": exc.messages

            }



        raise ValidationError(detalle)



    def _bloquear_recursos(self, serializer):



        datos = serializer.validated_data

        instancia = serializer.instance



        relaciones = [

            ("veterinario", Veterinario),

            ("personal_servicio", PersonalServicio),

            ("servicio", Servicio),

            ("mascota", Mascota),

        ]



        for campo, modelo in relaciones:



            objeto = datos.get(

                campo,

                getattr(instancia, campo, None)

            )



            if objeto is None:

                continue



            actual = modelo.objects.select_for_update().get(

                pk=objeto.pk

            )



            if campo in datos:

                datos[campo] = actual



            elif instancia is not None:

                setattr(instancia, campo, actual)



            if campo == "mascota":



                actual.tutor = (

                    Tutor.objects.select_for_update().get(

                        pk=actual.tutor_id

                    )

                )



        serializer.validate(datos)



    def perform_create(self, serializer):



        try:



            with transaction.atomic():



                self._bloquear_recursos(serializer)



                serializer.save(

                    estado=Cita.Estado.PROGRAMADA,

                    archivada=False,

                )



        except DjangoValidationError as exc:



            self._error_validacion(exc)



        except (

            IntegrityError,

            Mascota.DoesNotExist,

            Tutor.DoesNotExist,

            Veterinario.DoesNotExist,

            Servicio.DoesNotExist,

            PersonalServicio.DoesNotExist,

        ):



            raise ConflictoCita(

                "No fue posible registrar la cita."

            )



    def perform_update(self, serializer):



        try:



            with transaction.atomic():



                cita = Cita.objects.select_for_update().get(

                    pk=serializer.instance.pk

                )



                if (

                    cita.archivada

                    or cita.estado == Cita.Estado.COMPLETADA

                ):



                    raise ConflictoCita(

                        "La cita no permite modificaciones."

                    )



                mascota = serializer.validated_data.get(

                    "mascota"

                )



                if (

                    mascota is not None

                    and mascota.pk != cita.mascota_id

                    and hasattr(cita, "solicitud_origen")

                ):



                    raise ConflictoCita(

                        "No se puede cambiar la mascota "

                        "de una cita asociada a una solicitud."

                    )



                serializer.instance = cita



                self._bloquear_recursos(serializer)



                serializer.save()



        except DjangoValidationError as exc:



            self._error_validacion(exc)



        except (

            IntegrityError,

            Cita.DoesNotExist,

            Mascota.DoesNotExist,

            Tutor.DoesNotExist,

            Veterinario.DoesNotExist,

            Servicio.DoesNotExist,

            PersonalServicio.DoesNotExist,

        ):



            raise ConflictoCita(

                "No fue posible actualizar la cita."

            )



    def perform_destroy(self, instance):



        try:



            with transaction.atomic():



                cita = Cita.objects.select_for_update().get(

                    pk=instance.pk

                )



                if (

                    cita.archivada

                    or cita.estado != Cita.Estado.PROGRAMADA

                ):



                    raise ConflictoCita(

                        "Solo se pueden eliminar citas "

                        "programadas y no archivadas."

                    )



                for relacion in Cita._meta.related_objects:



                    if relacion.field.many_to_many:

                        continue



                    modelo = relacion.related_model

                    campo = relacion.field.name



                    if modelo._base_manager.filter(

                        **{campo: cita}

                    ).exists():



                        raise ConflictoCita(

                            "La cita posee registros relacionados."

                        )



                cita.delete()



        except (

            IntegrityError,

            Cita.DoesNotExist,

        ):



            raise ConflictoCita(

                "No se puede eliminar la cita."

            )



    def _gestionar_estado(self, request, operacion):



        if not request.user.has_perm("citas.change_cita"):



            from rest_framework.exceptions import PermissionDenied



            raise PermissionDenied()



        if request.data:



            raise ValidationError(

                "Esta operacion no admite campos adicionales."

            )



        instancia = self.get_object()



        try:



            with transaction.atomic():



                cita = Cita.objects.select_for_update().get(

                    pk=instancia.pk

                )



                transiciones = {

                    Cita.Estado.PROGRAMADA: {

                        "confirmar": Cita.Estado.CONFIRMADA,

                        "cancelar": Cita.Estado.CANCELADA,

                    },

                    Cita.Estado.CONFIRMADA: {

                        "completar": Cita.Estado.COMPLETADA,

                        "cancelar": Cita.Estado.CANCELADA,

                    },

                }



                if operacion == "archivar":



                    if (

                        cita.archivada

                        or cita.estado not in (

                            Cita.Estado.COMPLETADA,

                            Cita.Estado.CANCELADA,

                        )

                    ):



                        raise ConflictoCita(

                            "La cita no puede archivarse."

                        )



                    cita.archivada = True



                    cita.save(update_fields=["archivada"])



                elif operacion == "restaurar":



                    if not cita.archivada:



                        raise ConflictoCita(

                            "La cita no esta archivada."

                        )



                    cita.archivada = False



                    cita.save(update_fields=["archivada"])



                else:



                    if cita.archivada:



                        raise ConflictoCita(

                            "La cita esta archivada."

                        )



                    nuevo_estado = transiciones.get(

                        cita.estado, {}

                    ).get(operacion)



                    if nuevo_estado is None:



                        raise ConflictoCita(

                            "Transicion de estado no permitida."

                        )



                    if operacion == "completar":



                        termino = datetime.combine(

                            cita.fecha,

                            cita.hora_inicio,

                        ) + timedelta(

                            minutes=cita.duracion_minutos

                        )



                        ahora = timezone.localtime().replace(

                            tzinfo=None

                        )



                        if ahora < termino:



                            raise ConflictoCita(

                                "La cita aun no ha finalizado."

                            )



                    cita.estado = nuevo_estado



                    cita.save(update_fields=["estado"])



                resultado = self.get_serializer(cita).data



        except DjangoValidationError as exc:



            self._error_validacion(exc)



        except (

            IntegrityError,

            Cita.DoesNotExist,

        ):



            raise ConflictoCita(

                "No fue posible gestionar la cita."

            )



        return Response(

            resultado,

            status=status.HTTP_200_OK,

        )



    @action(detail=True, methods=["post"])

    def confirmar(self, request, pk=None):



        return self._gestionar_estado(

            request, "confirmar"

        )



    @action(detail=True, methods=["post"])

    def completar(self, request, pk=None):



        return self._gestionar_estado(

            request, "completar"

        )



    @action(detail=True, methods=["post"])

    def cancelar(self, request, pk=None):



        return self._gestionar_estado(

            request, "cancelar"

        )



    @action(detail=True, methods=["post"])

    def archivar(self, request, pk=None):



        return self._gestionar_estado(

            request, "archivar"

        )



    @action(detail=True, methods=["post"])

    def restaurar(self, request, pk=None):



        return self._gestionar_estado(

            request, "restaurar"

        )







    # PETCARE_CITAS_FILTROS_V1277



    def filter_queryset(self, queryset):



        from rest_framework.exceptions import ValidationError



        queryset = super().filter_queryset(queryset)



        if self.action != "list":

            return queryset



        vista = self.request.query_params.get("vista")



        if vista is None:

            return queryset



        if vista == "activas":

            return queryset.filter(

                archivada=False,

                estado__in=[

                    "PROGRAMADA",

                    "CONFIRMADA"

                ]

            )



        if vista == "completadas":

            return queryset.filter(

                archivada=False,

                estado="COMPLETADA"

            )



        if vista == "canceladas":

            return queryset.filter(

                archivada=False,

                estado="CANCELADA"

            )



        if vista == "archivadas":

            return queryset.filter(

                archivada=True

            )



        raise ValidationError({

            "vista": "Filtro de vista no valido."

        })


    # PETCARE_CITAS_CATALOGOS_V13145

    @action(detail=False, methods=["get"])
    def catalogos(self, request):

        mascotas = [
            {
                "id": objeto.pk,
                "nombre": objeto.nombre,
                "tutor": (
                    objeto.tutor.nombre + " " +
                    objeto.tutor.apellido
                ).strip(),
            }
            for objeto in Mascota.objects.filter(
                activo=True,
                tutor__activo=True,
            ).select_related("tutor").order_by(
                "nombre", "pk"
            )
        ]

        def profesionales(modelo):

            return [
                {
                    "id": objeto.pk,
                    "nombre": (
                        objeto.nombre + " " +
                        objeto.apellido
                    ).strip(),
                    "especialidad": objeto.especialidad,
                }
                for objeto in modelo.objects.filter(
                    activo=True
                ).order_by(
                    "apellido", "nombre", "pk"
                )
            ]

        servicios = list(
            Servicio.objects.filter(
                activo=True
            ).order_by(
                "categoria", "nombre", "pk"
            ).values(
                "id",
                "nombre",
                "categoria",
                "duracion_minutos",
            )
        )

        respuesta = Response({
            "mascotas": mascotas,
            "veterinarios": profesionales(Veterinario),
            "personal_servicio": profesionales(
                PersonalServicio
            ),
            "servicios": servicios,
        })

        respuesta["Cache-Control"] = "no-store, private"

        return respuesta

    @action(detail=False, methods=["get"])
    def disponibilidad(self, request):

        from datetime import date

        from .serializers import (
            obtener_horas_disponibles,
            obtener_horas_estetica,
        )

        parametros = request.query_params

        def entero(campo, obligatorio=True):

            valores = parametros.getlist(campo)

            if not valores and not obligatorio:
                return None

            if (
                len(valores) != 1
                or not valores[0].isascii()
                or not valores[0].isdigit()
                or len(valores[0]) > 10
            ):

                raise ValidationError({
                    campo: "Identificador o valor invalido."
                })

            valor = int(valores[0])

            if not 1 <= valor <= 2147483647:

                raise ValidationError({
                    campo: "Valor fuera de rango."
                })

            return valor

        servicio_id = entero("servicio")
        profesional_id = entero("profesional")

        cita_id = entero(
            "cita", obligatorio=False
        )

        fechas = parametros.getlist("fecha")

        try:

            if len(fechas) != 1:
                raise ValueError()

            fecha = date.fromisoformat(fechas[0])

            if fecha.isoformat() != fechas[0]:
                raise ValueError()

        except ValueError:

            raise ValidationError({
                "fecha": "Utilice el formato AAAA-MM-DD."
            })

        servicio = Servicio.objects.filter(
            pk=servicio_id,
            activo=True
        ).first()

        if servicio is None:

            raise ValidationError({
                "servicio": "Servicio no disponible."
            })

        duracion = entero(
            "duracion_minutos",
            obligatorio=False
        )

        if duracion is None:
            duracion = servicio.duracion_minutos

        if not 1 <= duracion <= 480:

            raise ValidationError({
                "duracion_minutos": "Rango permitido: 1 a 480."
            })

        if servicio.categoria == "MEDICO":

            modelo = Veterinario
            consultar = obtener_horas_disponibles
            campo_profesional = "veterinario_id"

        elif servicio.categoria == "ESTETICA":

            modelo = PersonalServicio
            consultar = obtener_horas_estetica
            campo_profesional = "personal_servicio_id"

        else:

            raise ValidationError({
                "servicio": "Categoria no reconocida."
            })

        if not modelo.objects.filter(
            pk=profesional_id,
            activo=True
        ).exists():

            raise ValidationError({
                "profesional": "Profesional no disponible."
            })

        excluir = None

        if cita_id is not None:

            if not request.user.has_perm(
                "citas.change_cita"
            ):

                from rest_framework.exceptions import PermissionDenied

                raise PermissionDenied()

            cita = Cita.objects.filter(
                pk=cita_id,
                archivada=False,
                estado__in=[
                    Cita.Estado.PROGRAMADA,
                    Cita.Estado.CONFIRMADA,
                ],
            ).first()

            if cita is None:

                raise ValidationError({
                    "cita": "Cita no disponible para edicion."
                })

            if getattr(
                cita, campo_profesional
            ) == profesional_id:

                excluir = cita.pk

        horas = consultar(
            profesional_id,
            fecha,
            duracion,
            excluir_cita_id=excluir,
        )

        respuesta = Response({
            "servicio": servicio.pk,
            "categoria": servicio.categoria,
            "profesional": profesional_id,
            "fecha": fecha.isoformat(),
            "duracion_minutos": duracion,
            "horas": list(horas),
        })

        respuesta["Cache-Control"] = "no-store, private"

        return respuesta

