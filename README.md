# Dashboard de la Estación Meteorológica

Frontend React en español para consultar las mediciones públicas de la estación meteorológica de la Universidad de Ibagué. La interfaz usa CoreUI Free React Admin Template 5.7.1 y conserva su licencia MIT en `LICENSE`, junto con la atribución original en `index.html`.

## Requisitos y ejecución local

- Node.js 20.19.0
- npm 10.8.2

```sh
cp .env.example .env.local
npm ci
npm start
```

Vite sirve la aplicación en `http://localhost:5173`, origen permitido por la configuración CORS predeterminada del backend. `VITE_API_BASE_URL` apunta inicialmente a `https://16.59.194.13`.

Para usar otro backend, cambia `VITE_API_BASE_URL` en `.env.local` y reinicia Vite. Vite carga las variables con prefijo `VITE_` al iniciar; no pongas credenciales en variables expuestas al navegador.

## Uso del dashboard

- El dispositivo inicial es `SENSOR_001`. Puedes consultar otro dispositivo desde el campo **Dispositivo**.
- Las fechas inicial y final filtran conjuntamente los indicadores históricos, los gráficos y la tabla. **Limpiar filtros** quita las fechas y vuelve al dispositivo predeterminado.
- Los datos se actualizan al pulsar **Actualizar ahora** y automáticamente cada 30 segundos.
- La tabla muestra 20 mediciones por página. Los gráficos recuperan todas las páginas de lecturas del rango, independientemente de la página visible en la tabla.

## API pública consumida

El dashboard usa Fetch sin JWT ni encabezados `Authorization`:

- `GET /api/lecturas?sensor_id=...&desde=...&hasta=...&limite=200&desplazamiento=...`: lista ordenada de mediciones. Se recorren las páginas para que los gráficos cubran todo el rango; la tabla pagina localmente de 20 en 20.
- `GET /api/lecturas/ultima?sensor_id=...`: objeto de medición más reciente; un 404 indica que el dispositivo aún no tiene lecturas.
- `GET /api/lecturas/promedios?sensor_id=...`: promedios por día. El backend no admite rango en este endpoint; el dashboard filtra la serie por las fechas seleccionadas.

El backend almacena `fecha_hora` en UTC sin zona horaria. Las fechas y horas se muestran como UTC y los filtros diarios se envían como límites UTC inclusivos. Si el navegador informa que no puede conectar, revisa red/CORS del backend; este frontend no incluye proxy ni mecanismos para saltarse CORS.

## Compilación de producción

```sh
npm run build
```

## Ejecución en producción y AWS Elastic Beanstalk

`npm start` ejecuta el servidor Express y sirve los estáticos generados en `build/`. Usa el puerto definido por `PORT` (con `3000` como valor local predeterminado):

```sh
npm run build
PORT=8080 npm start
```

El archivo `buildspec.yml` configura Node.js 20 en CodeBuild, ejecuta `npm ci`, `npm run lint` y `npm run build`, y crea el artefacto ZIP con `server.js`, `package.json`, `package-lock.json` y `build/`. Publica ese artefacto como versión de aplicación en Elastic Beanstalk y usa la plataforma administrada **Node.js sobre Amazon Linux 2023**. Elastic Beanstalk instalará la dependencia de producción y arrancará con `npm start`, que escucha en `PORT`.

`VITE_API_BASE_URL` se incorpora al JavaScript durante la compilación, por lo que su valor de producción se configura en el entorno de CodeBuild (el buildspec usa `https://16.59.194.13` por defecto). Cambiar una propiedad de entorno solo en Elastic Beanstalk no cambia una compilación ya generada.

## Despliegue continuo

AWS CodeBuild compila el frontend y AWS CodePipeline lo despliega automáticamente en Elastic Beanstalk.

Plantilla base: [CoreUI Free React Admin Template](https://github.com/coreui/coreui-free-react-admin-template), licenciada bajo MIT.
