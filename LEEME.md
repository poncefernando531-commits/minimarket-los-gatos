# Minimarket Los Gatos

Prototipo interactivo de un minimarket familiar de San Gabriel, Carchi. Está escrito en HTML, CSS y JavaScript. Cada pantalla tiene su propio archivo HTML. Las fotos, las tipografías y los iconos están incluidos en la carpeta.

## Abrir el proyecto en Visual Studio Code

1. Extrae el ZIP completo.
2. En Visual Studio Code selecciona **Archivo → Abrir carpeta** y elige **Los-Gatos**, la carpeta que contiene **index.html**.
3. Si tienes la extensión **Live Server**, haz clic derecho en **index.html** y elige **Open with Live Server**.
4. Si usas Python 3, también puedes abrir la terminal de VS Code en esa carpeta y ejecutar `python servidor.py`. En Windows puedes abrir **INICIAR.bat** con doble clic. Mantén la terminal abierta mientras navegas.

Usa la misma dirección local y el mismo navegador durante toda la presentación para conservar tus datos. Las 20 pantallas funcionan con el servidor local. Puedes editar el proyecto sin instalar paquetes de JavaScript.

## Las 20 pantallas y una acción para demostrar cada una

| N.º | Pantalla | Archivo HTML | Acción que puedes mostrar |
| --- | --- | --- | --- |
| 1 | Inicio | `index.html` | Cambia de producto en la portada y agrégalo directamente al carrito. |
| 2 | Categorías | `categorias.html` | Entra al departamento de despensa para ver sus productos. |
| 3 | Catálogo, búsqueda y filtros | `catalogo.html` | Busca «cafe» sin tilde, limpia el filtro y ordena por precio. |
| 4 | Ficha de producto | `producto.html` | Abre el arroz desde el catálogo, lee su presentación y elige dos unidades. |
| 5 | Favoritos | `favoritos.html` | Guarda un producto con el corazón, vuelve a encontrarlo y quítalo cuando quieras. |
| 6 | Carrito | `carrito.html` | Suma o resta unidades y observa cómo cambia el total. |
| 7 | Guardar lista | `finalizar.html` | Ponle nombre a la compra y añade una nota para otro día. |
| 8 | Comprobante de lista | `confirmacion.html` | Revisa las cantidades guardadas y descarga la lista en TXT. |
| 9 | Mis listas | `listas.html` | Consulta tus listas anteriores y añade sus productos al carrito actual. |
| 10 | Programar retiro | `retiro.html` | Elige un día y una franja horaria y confirma el retiro simulado. |
| 11 | Comprobante de retiro | `pedido.html` | Revisa el código, imprime el comprobante o cancela el retiro. |
| 12 | Mis pedidos | `pedidos.html` | Filtra tu historial por pedidos confirmados o cancelados. |
| 13 | Registro | `registro.html` | Crea una cuenta de prueba y guarda el código de recuperación que aparece. |
| 14 | Inicio de sesión | `ingresar.html` | Ingresa con el correo y la contraseña que registraste en este navegador. |
| 15 | Recuperación de contraseña | `recuperar.html` | Usa el código para elegir una nueva contraseña y recibir un código de reemplazo. |
| 16 | Mi perfil | `cuenta.html` | Consulta tus favoritos, listas y pedidos, o cierra la sesión. |
| 17 | Editar perfil | `editar-perfil.html` | Cambia tu apodo y añade una categoría favorita como acceso directo. |
| 18 | Configuración | `configuracion.html` | Activa el catálogo compacto o reduce el movimiento entre pantallas. |
| 19 | Notificaciones | `notificaciones.html` | Filtra los avisos de tus retiros y márcalos como leídos. |
| 20 | Nuestra historia y ayuda | `nosotros.html` | Conoce el origen del nombre y despliega una pregunta frecuente. |

El menú **Descubrir** también enlaza las cuatro colecciones del proyecto original. Son vistas adicionales del catálogo. La ficha de producto y los comprobantes reciben un identificador en la URL al elegir un producto, una lista o un pedido.

## Recorrido corto para presentar en clase

1. Entra en **Mi espacio → Crear cuenta de prueba**. Usa datos ficticios. Guarda el código e inicia sesión.
2. Abre **Catálogo**, busca **arroz** y toca el corazón. Entra en la ficha y agrega dos unidades. Suma una leche desde el catálogo. Con los precios incluidos, el carrito muestra **$4,25**.
3. Pulsa **Guardar como lista**, escribe **Compra de la semana** y descarga el TXT. El carrito conserva los productos.
4. Vuelve al carrito, pulsa **Programar retiro**, elige día y horario y confirma. Abre **Mis pedidos** para ver el comprobante y **Notificaciones** para ver el aviso.
5. Para demostrar la recuperación, cierra sesión y entra en **Olvidé mi contraseña**. Usa el código guardado y vuelve a entrar con la nueva contraseña.

## Dónde editar

| Archivo | Qué puedes cambiar |
| --- | --- |
| `index.html` y las demás páginas HTML | Títulos, formularios y contenido de cada pantalla. |
| `productos.js` | Nombres, categorías, presentaciones, precios y fotos de los productos. Los precios se guardan en centavos. |
| `estilos.css` | Paleta, fuentes y componentes del catálogo original. |
| `pantallas.css` | Diseños de las pantallas, márgenes, adaptación móvil, transiciones y formato de impresión. |
| `interfaz.js` | Cabecera, menú principal, accesos de cuenta y pie del sitio. |
| `tienda.js` | Portada, búsqueda, filtros, fichas, favoritos y acciones para agregar productos. |
| `compras.js` | Cantidades, listas, retiros, comprobantes, historial y notificaciones. |
| `cuenta.js` | Registro, ingreso, recuperación, perfil y preferencias. |
| `estado.js` | Datos locales, sesión, importes y utilidades compartidas. |
| `iconos.js` e `imagenes/` | Iconos Lucide, 12 fotos originales, logotipo y fuentes locales con sus licencias. |

La paleta del catálogo original combina carmesí **#C22830**, negro **#101012** y crema **#FFEFCD**. Los títulos usan **Righteous** y el texto usa **Nunito**.

Las cuentas, los retiros y los avisos son de demostración. Cada cuenta y el invitado tienen sus propios favoritos, listas y pedidos en el navegador. El carrito y las preferencias son comunes al dispositivo. El registro muestra el código de recuperación en pantalla. No se envían correos, pedidos ni pagos al minimarket.
