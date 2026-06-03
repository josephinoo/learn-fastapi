# Learn FastAPI - Plataforma Interactiva de Aprendizaje 🚀

Una plataforma educativa moderna para aprender **FastAPI**, donde puedes escribir código directamente en el navegador, ejecutarlo en un entorno seguro (sandbox) y recibir retroalimentación instantánea, incluyendo una previsualización interactiva de tu API mediante Swagger UI.

## ✨ Características Principales

*   **Editor de Código en Vivo**: Editor integrado en el navegador (basado en Monaco Editor/React) con resaltado de sintaxis para Python.
*   **Sandbox Seguro (Docker)**: El código de los estudiantes se ejecuta de manera segura en un contenedor efímero y altamente restringido (`network_mode=none`, `no-new-privileges`, `mem_limit`, etc.).
*   **Live API Preview**: Tras completar un ejercicio, levanta un contenedor en red y genera un túnel transparente, permitiendo al estudiante interactuar en vivo con el **Swagger UI** de su propia API de FastAPI.
*   **Evaluación de Ejercicios**: Verificación automática de la salida del código del estudiante contra las expectativas de cada lección.
*   **Interfaz Moderna (UI/UX)**: Diseño premium en Next.js utilizando Tailwind CSS v4, fuentes de Google Fonts (Hanken Grotesk, JetBrains Mono) y Material Symbols.
*   **Progreso Persistente**: Rastreo de lecciones completadas guardado en una base de datos local SQLite (con SQLModel).

## 🏗️ Arquitectura del Proyecto

El proyecto está dividido en dos servicios principales gestionados con Docker Compose:

1.  **Frontend (Next.js)**: 
    *   Ubicado en la carpeta `/frontend`.
    *   Maneja la UI interactiva, el editor de código, el modal de previsualización (iframe) y los paneles redimensionables.
    *   Expuesto en el puerto `3000`.

2.  **Backend (FastAPI)**: 
    *   Ubicado en la carpeta `/backend`.
    *   API REST que maneja el progreso del usuario, almacena el contenido de las lecciones, orquesta los contenedores Sandbox a través de la API de Docker de Python y redirige el tráfico (`proxy`) hacia los contenedores vivos.
    *   Expuesto en el puerto `8000`.

## 🚀 Cómo Empezar (Desarrollo Local)

### Prerrequisitos

*   **Docker** y **Docker Compose** instalados en tu sistema.

### Instalación y Ejecución

La manera más sencilla de levantar toda la aplicación es a través de Docker Compose. Este comando construirá tanto el Frontend, como el Backend y la imagen base para el entorno Sandbox.

```bash
# Clonar el repositorio
git clone <tu-repositorio>
cd learn-fastapi

# Levantar los contenedores en segundo plano y construir imágenes
docker-compose up -d --build
```

Una vez que el proceso finalice, la plataforma estará disponible en:
👉 **[http://localhost:3000](http://localhost:3000)**

*(Nota: Asegúrate de que el daemon de Docker esté corriendo. El Backend necesita acceso al socket de Docker para poder crear los contenedores Sandbox).*

## 🛑 Cómo detener la aplicación

Para detener la plataforma y limpiar los contenedores, ejecuta:

```bash
docker-compose down
```

## 🛠️ Tecnologías Utilizadas

*   **Frontend**: React 19, Next.js, Tailwind CSS v4, Monaco Editor.
*   **Backend**: Python 3.11, FastAPI, Uvicorn, SQLModel, Docker SDK for Python, HTTPX.
*   **Infraestructura**: Docker, Docker Compose, Alpine/Slim Images.

## 📝 Notas de Seguridad del Sandbox

El backend toma precauciones severas para ejecutar código arbitrario subido por los estudiantes:
- Sin acceso a internet por defecto.
- Ejecución con un usuario no root (`sandboxuser`).
- Límite estricto de PIDs (evita fork bombs).
- Límite de Memoria y CPU.
- Capabilities del Kernel removidas completamente (`cap_drop=["ALL"]`).
- Auto-destrucción y timeout programados.
