"""Abre Los Gatos en un servidor local. Solo requiere Python 3."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
import webbrowser


def main():
    carpeta = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(carpeta))
    # Solo se escucha en tu propio equipo, nunca en la red pública.
    try:
        servidor = ThreadingHTTPServer(('127.0.0.1', 8000), handler)
    except OSError:
        servidor = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    url = f'http://127.0.0.1:{servidor.server_port}/index.html'
    print(f'\nMINIMARKET LOS GATOS\nAbre: {url}\nPulsa Ctrl+C para cerrar.\n')
    webbrowser.open(url)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print('\nServidor cerrado.')
    finally:
        servidor.server_close()


if __name__ == '__main__':
    main()
