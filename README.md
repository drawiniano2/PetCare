# PetCare - Sistema de Gestion Veterinaria

## Evaluacion EVA4

Sistema web de gestion veterinaria desarrollado
para un entorno academico INACAP.

## Arquitectura

- Frontend independiente: HTML, CSS y JavaScript.
- Backend: Python, Django y Django REST Framework.
- Servidores EC2 independientes.
- Nginx y Gunicorn.
- PostgreSQL 16.16 en Amazon RDS.
- Amazon S3 para almacenamiento documental.
- Amazon API Gateway HTTP API.
- Amazon CloudWatch para monitorizacion.

## API REST

Recursos principales:

- /api/v1/tutores/
- /api/v1/mascotas/
- /api/v1/veterinarios/
- /api/v1/citas/
- /api/v1/documentos/

Autenticacion JWT:

- /api/v1/auth/token/
- /api/v1/auth/token/refresh/

Las operaciones requieren autenticacion y permisos
segun el recurso correspondiente.

## Seguridad

- Comunicacion HTTPS.
- Certificados TLS.
- Hashing PBKDF2-SHA256.
- Conexion cifrada a PostgreSQL.
- RDS privado y cifrado.
- S3 privado con cifrado SSE-S3.
- Rate Limiting en API Gateway:
  2 solicitudes por segundo y burst de 5.
- Credenciales fuera del repositorio.

## Monitorizacion y respaldos

- CloudWatch: CPUUtilization.
- Alarma EC2 con umbral del 80%.
- Respaldos automaticos RDS de 7 dias.
- Snapshot manual de RDS.

## Evidencias de evaluacion

- CRUD REST: 16 comprobaciones internas aprobadas.
- Autenticacion JWT y renovacion de tokens.
- Persistencia desde Frontend hasta RDS.
- Carga y descarga de documentos S3.
- Rate Limiting comprobado mediante HTTP 429.
- SonarQube: Quality Gate Passed en codigo local.
- OWASP ZAP 2.17.1: analisis pasivo no autenticado.

## Limitaciones

El analisis SonarQube corresponde al codigo local.
El analisis DAST corresponde al despliegue AWS.

ZAP identifico 8 categorias de alertas:
3 medias, 2 bajas y 3 informativas.
No se detectaron alertas altas en el alcance analizado.

Los hallazgos pendientes se documentan como
recomendaciones de mejora.

Las direcciones IP publicas de AWS Academy
pueden cambiar al reiniciar el laboratorio.

El sistema corresponde a un despliegue academico,
no a una certificacion integral de seguridad.

## Instalacion Backend

Desde el directorio backend:

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt

Configurar las variables de entorno y PostgreSQL
antes de ejecutar:

    python manage.py migrate
    python manage.py check

No publicar archivos .env, claves, tokens,
credenciales ni respaldos de bases de datos.

## Control de versiones

Repositorio:
https://github.com/drawiniano2/PetCare

Rama:
feature/eva4-rest-jwt

Fecha de cierre academico:
11 de diciembre de 2026.
