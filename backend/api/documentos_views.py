"""PetCare - Documentos privados S3 V1.4.4."""

import logging
from uuid import uuid4

from botocore.exceptions import BotoCoreError, ClientError

from django.core.files.storage import storages
from django.http import FileResponse

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import BasePermission
from rest_framework.parsers import MultiPartParser

from api.authentication import PetCareJWTAuthentication


logger = logging.getLogger(__name__)


class PermisoDocumentos(BasePermission):

    def has_permission(self, request, view):
        usuario = request.user

        return bool(
            usuario
            and usuario.is_authenticated
            and usuario.is_active
            and usuario.is_superuser
        )


class DocumentoCrearView(APIView):

    authentication_classes = [PetCareJWTAuthentication]
    permission_classes = [PermisoDocumentos]
    parser_classes = [MultiPartParser]

    def post(self, request):

        archivo = request.FILES.get("archivo")

        if not archivo:
            return Response(
                {"detail": "Debe adjuntar un archivo."},
                status=400,
            )

        if not archivo.name.lower().endswith(".txt"):
            return Response(
                {"detail": "Solo se permiten archivos TXT."},
                status=400,
            )

        if not 0 < archivo.size <= 1048576:
            return Response(
                {"detail": "Tamano permitido: hasta 1 MB."},
                status=400,
            )

        try:
            archivo.read().decode("utf-8")
            archivo.seek(0)
        except UnicodeDecodeError:
            return Response(
                {"detail": "El archivo debe ser texto UTF-8."},
                status=400,
            )

        identificador = uuid4()
        nombre = f"{identificador}.txt"

        try:
            storage = storages["documentos"]
            guardado = storage.save(nombre, archivo)

        except (ClientError, BotoCoreError, OSError):
            logger.exception("Error de almacenamiento S3")
            return Response(
                {"detail": "Almacenamiento no disponible."},
                status=503,
            )

        return Response(
            {
                "id": str(identificador),
                "archivo": guardado,
                "almacenamiento": "Amazon S3",
                "tamano": archivo.size,
            },
            status=201,
            headers={"Cache-Control": "no-store"},
        )


class DocumentoDescargarView(APIView):

    authentication_classes = [PetCareJWTAuthentication]
    permission_classes = [PermisoDocumentos]

    def get(self, request, documento_id):

        nombre = f"{documento_id}.txt"

        try:
            storage = storages["documentos"]

            if not storage.exists(nombre):
                return Response(
                    {"detail": "Documento no encontrado."},
                    status=404,
                )

            archivo = storage.open(nombre, "rb")

        except (ClientError, BotoCoreError, OSError):
            logger.exception("Error de lectura S3")
            return Response(
                {"detail": "Almacenamiento no disponible."},
                status=503,
            )

        respuesta = FileResponse(
            archivo,
            as_attachment=True,
            filename=nombre,
            content_type="application/octet-stream",
        )

        respuesta["Cache-Control"] = "no-store"
        respuesta["X-Content-Type-Options"] = "nosniff"

        return respuesta
