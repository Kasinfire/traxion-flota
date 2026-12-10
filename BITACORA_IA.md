# Bitácora de IA — MILLA

**Proyecto:** MILLA — Anticipa. Opera. Avanza.  
**Evento:** Bécalos Traxión Tech Challenge 2026  
**Eje 3:** Mantenimiento predictivo de flota: prevención y disponibilidad.  
**Entregable:** E-02 — Registro del uso de inteligencia artificial.

> Nota de trazabilidad: las siguientes entradas documentan interacciones reales de asistencia con IA durante el desarrollo del proyecto. Los prompts fueron reconstruidos y estructurados retrospectivamente para facilitar su lectura; no constituyen transcripciones literales ni un registro de cambios en `backend/src/agent/prompts.js`. Los resultados se distinguen entre propuestas, implementaciones y verificaciones realizadas.

## 2026-12-09 · Definición del problema y alcance de MILLA

### Prompt o cambio

```text
Rol: Actúa como especialista en ingeniería de software, mantenimiento de flotas y diseño de productos digitales.

Contexto: Participamos en un hackathon de Traxión, en el eje de mantenimiento predictivo de flota. El mantenimiento se realiza principalmente por kilometraje, calendario o después de una falla. Esto puede generar intervenciones no planeadas, mayores costos y menor disponibilidad vehicular. Se dispone de códigos de falla, hábitos de conducción y variables de operación. Somos tres integrantes y contamos con aproximadamente un día de desarrollo.

Objetivo: Diseña una solución digital que permita identificar qué unidades requieren atención prioritaria, explicar los motivos y facilitar la coordinación entre operación y mantenimiento.

Restricciones:
- Limitar el alcance a un producto mínimo viable que pueda demostrarse en un día.
- No asumir que contamos con datos históricos suficientes para entrenar o validar un modelo predictivo.
- Considerar tres perfiles: operador, coordinador y técnico de taller.
- Priorizar la seguridad, la trazabilidad y la claridad de las recomendaciones.
- Diferenciar las funciones realizables de las posibles ampliaciones futuras.

Formato de salida: Presenta el problema, la solución, las funciones por perfil, el flujo de información y el alcance del MVP.
```

### Qué salió mal

La exploración inicial del producto abarcaba demasiadas funciones para el tiempo disponible. Era necesario distinguir entre una plataforma integral de mantenimiento predictivo y un prototipo capaz de priorizar unidades con la información disponible. Además, no era justificable presentar un puntaje de riesgo como una probabilidad de falla validada sin suficientes datos históricos.

### Qué se corrigió

Se acotó el alcance a un sistema de apoyo a la decisión basado en reglas de riesgo explicables. Se definieron responsabilidades diferenciadas para los tres usuarios y se priorizó un flujo completo de detección, evaluación, programación, inspección y validación. Las funciones de aprendizaje automático quedaron como ampliaciones futuras.

### Resultado

Se estableció el concepto de MILLA como herramienta para anticipar necesidades de mantenimiento y priorizar la atención de vehículos:

| Usuario | Función principal |
|---|---|
| Operador | Comunicar síntomas y condiciones anormales de la unidad. |
| Coordinador | Consultar prioridades, motivos, confianza y programar intervenciones. |
| Técnico | Consultar órdenes, registrar hallazgos y comunicar resultados del servicio. |

La solución plantea tres niveles de acción: intervenir, revisar y mantener. El puntaje se interpreta como un indicador de prioridad basado en reglas, no como una probabilidad de falla calibrada. Esta definición orientó el desarrollo del MVP.

## 2026-12-09 · Arquitectura y organización del desarrollo colaborativo

### Prompt o cambio

```text
Rol: Actúa como arquitecto de software full stack y mentor de un equipo de desarrollo en un hackathon.

Contexto: MILLA debe conectar tres interfaces de usuario con un backend de evaluación de riesgo y una base de datos compartida. El equipo está formado por tres personas con experiencia técnica diferente y dispone de un tiempo limitado. Se trabaja con React y Vite, Node.js y Express, Supabase, GitHub, Vercel y Render.

Objetivo: Propón una arquitectura modular y una estrategia de colaboración que permita desarrollar las interfaces y servicios en paralelo, evitando duplicación de trabajo y conflictos de integración.

Restricciones:
- Centralizar la lógica de riesgo en el backend.
- Mantener separados los componentes visuales, las consultas a la API y la persistencia de datos.
- Reutilizar componentes de interfaz entre perfiles cuando corresponda.
- No incluir credenciales ni archivos .env en Git.
- Utilizar ramas de funcionalidad y cambios pequeños verificables.
- Mantener la compatibilidad con el trabajo existente de los integrantes.

Formato de salida: Describe la arquitectura, las responsabilidades por capa, el flujo de datos, la organización del repositorio y una secuencia práctica de desarrollo, pruebas e integración.
```

### Qué salió mal

Durante el desarrollo paralelo, algunas funciones del dashboard de coordinación que inicialmente estaban asignadas para desarrollarse por separado ya habían sido implementadas por otra integrante. Continuar con la asignación original habría duplicado código y aumentado el riesgo de conflictos. Asimismo, los cambios en archivos CSS compartidos podían afectar pantallas de otros perfiles.

### Qué se corrigió

Se revisó el avance existente y se ajustó la distribución del trabajo. En lugar de reconstruir el dashboard, se reutilizaron sus componentes y se enfocaron las aportaciones en la reorganización de la interfaz, búsqueda, paginación, identidad visual y pruebas. Se utilizaron ramas específicas y commits separados para mantener trazabilidad de los cambios.

### Resultado

Se consolidó la siguiente arquitectura de trabajo:

```text
Operador / Coordinador / Técnico
              |
        React + Vite
          (Vercel)
              |
       API Node/Express
          (Render)
              |
          Supabase
```

| Capa | Responsabilidad |
|---|---|
| Frontend | Interfaces por perfil, componentes reutilizables y comunicación con la API. |
| Backend | Autenticación, reglas de riesgo, evaluaciones y gestión de mantenimiento. |
| Base de datos | Persistencia de empleados, unidades, reportes, evaluaciones, agenda y servicios. |
| GitHub | Control de versiones, ramas de funcionalidad y revisión de cambios. |

Se implementaron y revisaron visualmente mejoras del dashboard: redistribución de tarjetas, eliminación de la tarjeta económica de la pantalla principal, búsqueda de unidades, paginación e incorporación del eslogan compartido. Se separaron las mejoras de coordinación y taller mediante ramas de trabajo. La integración completa de todas las funcionalidades se mantuvo como actividad de validación del equipo.

## 2026-12-09 · Diagnóstico y recuperación de estilos compartidos

### Prompt o cambio

```text
Rol: Actúa como especialista en React, CSS y diagnóstico de interfaces mediante Git y Chrome DevTools.

Contexto: Después de incorporar el eslogan de MILLA al encabezado compartido, el menú del coordinador perdió su formato: las iniciales, el nombre y el cargo aparecen juntos. Los colores de los accesos de demostración ya fueron recuperados. El proyecto utiliza componentes y estilos compartidos entre perfiles.

Evidencia: Dispongo de capturas del problema y de los resultados de git diff para coordinacion.css y componentes.css. También puedo inspeccionar la estructura HTML mediante DevTools.

Objetivo: Identifica la causa del problema, recupera el formato del menú y consigue que el logotipo y el eslogan se visualicen correctamente en las pantallas que utilizan el layout compartido.

Restricciones:
- No perder las modificaciones del dashboard ni los estilos de los accesos demo.
- No reconstruir componentes existentes si pueden reutilizarse.
- No modificar el backend ni la base de datos.
- Identificar la causa mediante evidencia antes de aplicar cambios.
- Proporcionar instrucciones precisas y cambios localizados.

Formato de salida: Explica el diagnóstico, indica los archivos y fragmentos que deben corregirse, proporciona los comandos de Git necesarios y define las comprobaciones visuales finales.
```

### Qué salió mal

Los primeros ajustes del eslogan no produjeron el resultado esperado. El menú de usuario perdió su avatar y su distribución visual. La comparación con Git mostró que `componentes.css` había perdido bloques de estilos correspondientes al menú, pestañas, modales y avisos. Posteriormente, el eslogan continuó sin formato porque el selector `.layout-marca .layout-eslogan` no coincidía con la estructura HTML: faltaba el contenedor `layout-marca`.

### Qué se corrigió

Se utilizó `git diff` para identificar los bloques eliminados y se recuperó la versión guardada de `componentes.css`, añadiendo únicamente las reglas necesarias para la identidad visual. Con DevTools se identificó la discrepancia entre el selector CSS y la estructura del DOM. Se agrupó el componente original `Logo`, el nombre MILLA y el eslogan dentro de `layout-marca`, conservando los componentes y estilos existentes.

Fragmento representativo de la corrección:

```jsx
<div className="layout-marca">
  <Link to="/" className="layout-logo">
    <Logo />
    MILLA
  </Link>
  <span className="layout-eslogan">
    Anticipa. Opera. Avanza.
  </span>
</div>
```

Se mantuvo la separación entre estilos compartidos y estilos específicos de cada pantalla, evitando sustituir nuevamente archivos CSS completos.

### Resultado

Se recuperó el formato del perfil del coordinador y se corrigió la presentación del logotipo y el eslogan. La usuaria confirmó visualmente que el ajuste quedó resuelto en su entorno local. Se prepararon los comandos para registrar los cambios en Git y subirlos a la rama de coordinación. No fue necesario modificar la autenticación, el backend ni Supabase para solucionar este problema visual.

## 2026-12-09 · Aprendizaje de la conexión entre la API y Supabase

### Prompt o cambio

```text
Rol: Actúa como mentor de desarrollo full stack con experiencia en Node.js, Express, React y Supabase.

Contexto: Estoy implementando y probando el inicio de sesión de MILLA. Tengo experiencia en programación, pero estoy aprendiendo a integrar una interfaz web con un backend y una base de datos remota. El repositorio es compartido con mis compañeros y necesito entender cómo funciona la conexión antes de modificarla.

Objetivo: Explícame paso a paso cómo se comunica el frontend con la API, cómo consulta el backend los empleados registrados en Supabase y cómo se conserva la sesión del usuario.

Restricciones:
- Utilizar la arquitectura existente y no sustituir el sistema de autenticación.
- Diferenciar las variables de entorno del frontend y del backend.
- Mantener las claves privadas de Supabase exclusivamente en el servidor.
- No modificar ni reinicializar los datos compartidos para realizar pruebas.
- Explicar para qué sirve cada paso, no solamente entregar comandos.

Formato de salida: Presenta un diagrama del flujo de información, una explicación de la configuración local, pruebas por perfil y una guía para distinguir errores de conexión, autenticación y permisos.
```

### Qué salió mal

Durante la integración inicial era necesario distinguir si los problemas de acceso provenían de la interfaz, de la comunicación con la API, de la configuración de Supabase o de las credenciales. Una explicación genérica sobre bases de datos no era suficiente para configurar y probar el sistema existente. También era importante evitar confundir el acceso a Supabase desde el servidor con la autenticación de los usuarios de MILLA.

### Qué se corrigió

Se desglosó el proceso por capas: el frontend envía las credenciales a Express, el backend consulta los registros de empleados en Supabase y, si la validación es satisfactoria, genera un token de sesión. Se revisó la configuración de las variables de entorno, la URL de la API y el origen permitido por CORS. Las credenciales privadas permanecieron en el backend. Se explicó la diferencia entre trabajar con datos en memoria y trabajar con la base de datos compartida.

### Resultado

Se obtuvo una guía práctica para ejecutar los servidores locales y comprender el flujo de autenticación:

```text
React → API Express → Consulta a Supabase
      ← Token de sesión ← Validación de credenciales
```

Se realizaron pruebas locales de acceso para los tres perfiles y de los mensajes de error. Esto permitió comprender cómo se relacionan las interfaces, los servicios y la persistencia de datos, sin introducir otro sistema de autenticación. Las pruebas locales no constituyen una auditoría de seguridad ni garantizan por sí solas el funcionamiento del despliegue remoto.

## 2026-12-09 · Comprensión del código y del motor de riesgo desarrollado por el equipo

### Prompt o cambio

```text
Rol: Actúa como revisor de código y mentor técnico de un equipo que desarrolla una plataforma de mantenimiento de flotas.

Contexto: Mis compañeros avanzaron las interfaces de coordinación y taller, así como parte del backend de MILLA. Necesito comprender sus aportaciones para continuar el desarrollo sin duplicar funcionalidades. Dispongo de una copia del repositorio para revisar su estructura.

Objetivo: Explícame cómo funciona el código existente, desde la recepción de un reporte del operador hasta la evaluación de riesgo, su visualización en coordinación y el seguimiento de una orden de mantenimiento.

Restricciones:
- Basar la explicación en los archivos disponibles y distinguir lo implementado de lo propuesto.
- No modificar código ni datos durante la revisión.
- Explicar cómo intervienen los códigos de falla, los síntomas, las condiciones de operación y los datos faltantes.
- No interpretar el puntaje de riesgo como una probabilidad de falla validada.
- Identificar oportunidades de mejora compatibles con las aportaciones del equipo.

Formato de salida: Entrega un mapa de componentes y servicios, una explicación del flujo de datos, un ejemplo de evaluación, una descripción de los estados de mantenimiento y una lista priorizada de posibles mejoras.
```

### Qué salió mal

El avance paralelo del equipo hizo que algunas tareas previstas inicialmente ya estuvieran implementadas. Además, era necesario aclarar si el operador debía conocer los códigos de falla para enviar un reporte y cómo se relacionaban los reportes sucesivos con la prioridad de una unidad. No bastaba con conocer la apariencia del dashboard: se necesitaba comprender la lógica que alimentaba sus indicadores.

### Qué se corrigió

Se separaron los conceptos de reporte, evaluación de riesgo, unidad y servicio de mantenimiento. Se explicó el papel del motor de reglas y la diferencia entre riesgo y confianza de la evaluación. Se propuso mantener el código de falla como dato opcional cuando el operador no dispone de él, sin inventar valores ni eliminar la información de telemetría. También se discutió la limitación de evaluar únicamente el último reporte y la posibilidad de conservar las alertas pendientes de reportes anteriores.

### Resultado

Se obtuvo una visión funcional del sistema y se redefinieron las tareas propias para aprovechar los componentes existentes: reorganización del dashboard, búsqueda, paginación y revisión de la integración entre coordinación y taller. Se planteó incorporar un historial de reportes por unidad y consolidar las alertas vigentes sin sumar indiscriminadamente puntajes de reportes repetidos. Esta última mejora quedó como propuesta pendiente de implementación y validación conjunta; no se afirma que el motor ya gestione la resolución individual de múltiples reportes.

---

## Reflexión sobre el uso de IA

La IA se utilizó como apoyo para delimitar el problema, estructurar la solución, organizar el desarrollo, aprender a integrar servicios, comprender las aportaciones del equipo y diagnosticar errores. Las propuestas se contrastaron con las restricciones del hackathon, el código existente, los cambios registrados en Git y las pruebas visuales locales. Las decisiones de implementación y la validación del resultado permanecieron a cargo del equipo. No se atribuye a la IA la validación de un modelo predictivo ni la comprobación de funcionalidades que todavía requieren pruebas integrales.

## Reflexión sobre el uso de IA en la elaboración de la bitácora

La inteligencia artificial también se utilizó como herramienta de apoyo para estructurar, organizar y redactar esta bitácora, tomando como referencia las interacciones realizadas durante el desarrollo de MILLA.

La intención, el alcance, la selección de experiencias y el formato de presentación fueron definidos por el integrante del equipo, quien orientó a la IA para representar las distintas aplicaciones de esta tecnología durante el proyecto: planeación, diseño, programación, aprendizaje técnico, resolución de problemas, comprensión del trabajo colaborativo y documentación.

Los prompts presentados fueron reconstruidos y estructurados retrospectivamente a partir de las interacciones originales, con el propósito de comunicar de manera clara los objetivos, restricciones, correcciones y resultados del proceso.

Este ejercicio refleja una metodología de colaboración humano-IA, en la que la persona establece los objetivos, proporciona el contexto, cuestiona las respuestas, solicita ajustes y valida los resultados, mientras que la IA facilita la organización de la información y la ejecución de determinadas tareas.

La IA no sustituye el criterio, la creatividad ni la responsabilidad del equipo, sino que funciona como una herramienta complementaria para ampliar sus capacidades y facilitar el aprendizaje y el desarrollo tecnológico.