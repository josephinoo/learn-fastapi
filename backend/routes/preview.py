import docker
import uuid
import time
import io
import tarfile
import threading
import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel

router = APIRouter()

# Registro en memoria: {preview_id: {container, ip, last_request, created_at}}
_previews: dict = {}
_lock = threading.Lock()

INACTIVITY_TIMEOUT = 180  # 3 minutos sin requests → matar el contenedor

class PreviewRequest(BaseModel):
    code: str


def _get_container_ip(container) -> str:
    """Obtiene la IP del contenedor dentro de la red Docker."""
    container.reload()
    networks = container.attrs["NetworkSettings"]["Networks"]
    for _, net_data in networks.items():
        ip = net_data.get("IPAddress", "")
        if ip:
            return ip
    raise RuntimeError("No se encontró IP del contenedor")


def _cleanup_preview(preview_id: str):
    """Elimina el contenedor y su registro."""
    with _lock:
        preview = _previews.pop(preview_id, None)
    if preview:
        try:
            preview["container"].remove(force=True)
        except Exception:
            pass


def _inactivity_watcher():
    """Hilo que mata los previews inactivos cada 30 segundos."""
    while True:
        time.sleep(30)
        now = time.time()
        to_kill = []
        with _lock:
            for pid, info in list(_previews.items()):
                if now - info["last_request"] > INACTIVITY_TIMEOUT:
                    to_kill.append(pid)
        for pid in to_kill:
            _cleanup_preview(pid)


# Iniciar hilo vigilante en background
_watcher_thread = threading.Thread(target=_inactivity_watcher, daemon=True)
_watcher_thread.start()


@router.post("/preview")
async def create_preview(req: PreviewRequest):
    """
    Crea un contenedor sandbox con la API del estudiante en modo live.
    Devuelve un preview_id para acceder a la API vía proxy.
    """
    try:
        client = docker.from_env()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"No se pudo conectar a Docker: {e}")

    preview_id = str(uuid.uuid4())

    # Script que levanta la API del estudiante en modo servidor
    start_script = f"""
import uvicorn
from main import app

# Inyectar root_path para que Swagger UI resuelva correctamente /openapi.json
app.root_path = "/api/preview/{preview_id}"

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001, log_level="error")
""".encode("utf-8")

    # Construir el tar en memoria con main.py y start.py
    tar_stream = io.BytesIO()
    with tarfile.open(fileobj=tar_stream, mode="w") as tar:
        main_data = req.code.encode("utf-8")
        main_info = tarfile.TarInfo(name="main.py")
        main_info.size = len(main_data)
        tar.addfile(main_info, io.BytesIO(main_data))

        start_info = tarfile.TarInfo(name="start.py")
        start_info.size = len(start_script)
        tar.addfile(start_info, io.BytesIO(start_script))

    tar_stream.seek(0)

    # Crear el contenedor CON red para poder hacer proxy
    container = client.containers.create(
        "learn-fastapi-sandbox:latest",
        command=["python", "start.py"],
        working_dir="/sandbox",
        mem_limit="128m",
        nano_cpus=int(0.5 * 1e9),
        pids_limit=80,
        security_opt=["no-new-privileges:true"],
        cap_drop=["ALL"],
        user="sandboxuser",
        network="learn-fastapi_default" # IMPORTANTE: Misma red que el API container
    )

    container.put_archive("/sandbox", tar_stream)
    container.start()

    # Esperar a que el servidor Uvicorn inicie
    time.sleep(2.5)

    try:
        ip = _get_container_ip(container)
    except Exception as e:
        container.remove(force=True)
        raise HTTPException(status_code=500, detail=f"No se pudo obtener IP del contenedor: {e}")

    with _lock:
        _previews[preview_id] = {
            "container": container,
            "ip": ip,
            "last_request": time.time(),
            "created_at": time.time(),
        }

    return {
        "preview_id": preview_id,
        "docs_url": f"/api/preview/{preview_id}/docs",
        "expires_in": INACTIVITY_TIMEOUT,
    }


@router.get("/preview/{preview_id}/_status")
def get_preview_status(preview_id: str):
    """Devuelve el estado del preview y el tiempo restante de inactividad."""
    with _lock:
        preview = _previews.get(preview_id)
    if not preview:
        raise HTTPException(status_code=404, detail="Preview no encontrado o ya expiró")
    
    elapsed = time.time() - preview["last_request"]
    remaining = max(0, INACTIVITY_TIMEOUT - elapsed)
    return {"alive": True, "remaining_seconds": int(remaining)}


@router.delete("/preview/{preview_id}/_kill")
def delete_preview(preview_id: str):
    """Elimina manualmente un preview (el usuario cierra el modal)."""
    _cleanup_preview(preview_id)
    return {"ok": True}


@router.api_route(
    "/preview/{preview_id}",
    methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
)
@router.api_route(
    "/preview/{preview_id}/{path:path}",
    methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
)
async def proxy_preview(preview_id: str, request: Request, path: str = ""):
    """
    Proxy transparente hacia la API del estudiante corriendo en el sandbox.
    Redirige cualquier request a http://{container_ip}:8001/{path}
    """
    with _lock:
        preview = _previews.get(preview_id)

    if not preview:
        raise HTTPException(status_code=404, detail="Preview no encontrado o ya expiró")

    # Actualizar timestamp de último acceso (reinicia el timer de inactividad)
    with _lock:
        if preview_id in _previews:
            _previews[preview_id]["last_request"] = time.time()

    ip = preview["ip"]
    target_url = f"http://{ip}:8001/{path}"
    if request.url.query:
        target_url += f"?{request.url.query}"

    async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as http_client:
        try:
            body = await request.body()
            # Filtrar headers que no deben redirigirse
            fwd_headers = {
                k: v for k, v in request.headers.items()
                if k.lower() not in ("host", "content-length", "transfer-encoding")
            }

            resp = await http_client.request(
                method=request.method,
                url=target_url,
                content=body,
                headers=fwd_headers,
            )

            return Response(
                content=resp.content,
                status_code=resp.status_code,
                headers={
                    k: v for k, v in resp.headers.items()
                    if k.lower() not in ("transfer-encoding", "content-encoding")
                },
                media_type=resp.headers.get("content-type"),
            )
        except httpx.ConnectError:
            raise HTTPException(status_code=502, detail="El contenedor sandbox no responde. ¿La API está bien definida?")
        except httpx.TimeoutException:
            raise HTTPException(status_code=504, detail="Timeout: El sandbox tardó mucho en responder.")
        except Exception as e:
            error_msg = str(e) or repr(e)
            raise HTTPException(status_code=502, detail=f"Error de proxy: {error_msg}")
