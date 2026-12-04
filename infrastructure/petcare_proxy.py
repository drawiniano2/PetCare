
# PETCARE_PROXY_LOCAL_V13150

from http.server import (
    ThreadingHTTPServer,
    SimpleHTTPRequestHandler,
)
from http.client import HTTPConnection
from pathlib import Path
from urllib.parse import urlsplit
from http.cookies import SimpleCookie

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"

HOST = "127.0.0.1"
PORT = 8003
BACKEND_PORT = 8004

COOKIES = {
    "petcare_sessionid": "petcare_independent_sessionid",
    "petcare_csrftoken": "petcare_independent_csrftoken",
}

HOP_HEADERS = {
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
}

class PetCareProxy(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):
        super().__init__(
            *args,
            directory=str(FRONTEND),
            **kwargs
        )

    def es_api(self):
        return urlsplit(self.path).path.startswith(
            "/api/v1/"
        )

    def do_GET(self):
        if self.es_api():
            self.proxy()
        else:
            super().do_GET()

    def do_HEAD(self):
        if self.es_api():
            self.proxy()
        else:
            super().do_HEAD()

    def do_POST(self):
        self.proxy()

    def do_PUT(self):
        self.proxy()

    def do_PATCH(self):
        self.proxy()

    def do_DELETE(self):
        self.proxy()

    def do_OPTIONS(self):
        self.proxy()

    def list_directory(self, path):
        self.send_error(403)
        return None

    def proxy(self):

        if not self.es_api():
            self.send_error(405)
            return

        if self.headers.get("Host") != f"{HOST}:{PORT}":
            self.send_error(400)
            return

        if self.headers.get("Transfer-Encoding"):
            self.send_error(400)
            return

        try:
            longitud = int(
                self.headers.get("Content-Length", "0")
            )
        except ValueError:
            self.send_error(400)
            return

        if not 0 <= longitud <= 2097152:
            self.send_error(413)
            return

        cuerpo = (
            self.rfile.read(longitud)
            if longitud else None
        )

        cabeceras = {}

        for nombre in (
            "Content-Type",
            "Accept",
            "Authorization",
            "X-CSRFToken",
            "Origin",
            "Referer",
        ):
            valor = self.headers.get(nombre)

            if valor:
                cabeceras[nombre] = valor

        cabeceras["Host"] = f"{HOST}:{PORT}"

        cookies = SimpleCookie()
        cookies.load(self.headers.get("Cookie", ""))

        seleccionadas = []

        for original, independiente in COOKIES.items():
            if independiente in cookies:
                seleccionadas.append(
                    original + "=" +
                    cookies[independiente].coded_value
                )

        if seleccionadas:
            cabeceras["Cookie"] = "; ".join(seleccionadas)

        conexion = HTTPConnection(
            HOST,
            BACKEND_PORT,
            timeout=30
        )

        try:

            conexion.request(
                self.command,
                self.path,
                body=cuerpo,
                headers=cabeceras
            )

            respuesta = conexion.getresponse()
            datos = respuesta.read()

        except (OSError, TimeoutError):
            self.send_error(502, "Backend no disponible")
            return

        finally:
            conexion.close()

        self.send_response(respuesta.status)

        for nombre, valor in respuesta.getheaders():

            if nombre.lower() in HOP_HEADERS | {
                "content-length",
                "server",
                "date",
            }:
                continue

            if nombre.lower() == "set-cookie":

                clave, separador, resto = valor.partition("=")

                if clave not in COOKIES:
                    continue

                valor = (
                    COOKIES[clave] +
                    separador + resto
                )

            self.send_header(nombre, valor)

        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()

        if self.command != "HEAD":
            self.wfile.write(datos)


if __name__ == "__main__":

    if not FRONTEND.is_dir():
        raise RuntimeError("Frontend no encontrado")

    servidor = ThreadingHTTPServer(
        (HOST, PORT),
        PetCareProxy
    )

    print("=" * 55)
    print("PETCARE PROXY LOCAL V1.3.150")
    print("FRONTEND: http://127.0.0.1:8003")
    print("BACKEND:  http://127.0.0.1:8004")
    print("API:      /api/v1/")
    print("COOKIES:  AISLADAS")
    print("ESTADO:   OPERATIVO")
    print("=" * 55)

    servidor.serve_forever()
