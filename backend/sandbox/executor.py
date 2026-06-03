import docker
import io
import tarfile
import time
import json
import traceback
import requests


def run_in_sandbox(code: str, method: str, path: str, body: dict = None) -> dict:
    """
    Ejecuta el código del usuario en un contenedor Docker aislado.
    Usa put_archive para inyectar archivos de forma segura sin shell escaping.
    """
    try:
        client = docker.from_env()
    except Exception as e:
        return {
            "success": False,
            "output": None,
            "error": f"No se pudo conectar a Docker: {str(e)}",
            "execution_time_ms": 0,
        }

    # Ya no usamos blacklist. Confiamos en el aislamiento del contenedor.

    # Construir el payload de la petición de forma segura para evitar inyección
    req_data = {"method": method, "path": path, "body": body}
    req_json = json.dumps(req_data)

    # Construir el script runner que levanta uvicorn y hace la petición
    run_script = f"""
import threading
import time
import requests
import sys
import json
import uvicorn
from main import app

def run_server():
    uvicorn.run(app, host="127.0.0.1", port=8001, log_level="error")

server_thread = threading.Thread(target=run_server, daemon=True)
server_thread.start()

# Esperar a que el servidor inicie
time.sleep(1.5)

# Descubrir rutas registradas via OpenAPI
routes = []
try:
    openapi_resp = requests.get("http://127.0.0.1:8001/openapi.json", timeout=2)
    if openapi_resp.status_code == 200:
        openapi = openapi_resp.json()
        for path_str, methods in openapi.get("paths", {{}}).items():
            for method_str in methods:
                if method_str.upper() in ("GET", "POST", "PUT", "DELETE", "PATCH"):
                    routes.append({{"method": method_str.upper(), "path": path_str}})
except Exception:
    pass

print("-----ROUTES_START-----")
print(json.dumps(routes))
print("-----ROUTES_END-----")

# Datos inyectados de forma segura
req_data = json.loads({repr(req_json)})
method = req_data["method"]
url = f"http://127.0.0.1:8001{{req_data['path']}}"
body = req_data["body"]

try:
    if method == "GET":
        resp = requests.get(url, timeout=5)
    elif method == "POST":
        resp = requests.post(url, json=body, timeout=5)
    elif method == "PUT":
        resp = requests.put(url, json=body, timeout=5)
    elif method == "DELETE":
        resp = requests.delete(url, timeout=5)
    else:
        print(json.dumps({{"error": "Method not supported"}}))
        sys.exit(1)

    try:
        data = resp.json()
    except Exception:
        data = resp.text

    print("-----RESULT_START-----")
    print(json.dumps(data))
    print("-----RESULT_END-----")
except Exception as e:
    print("-----ERROR_START-----")
    print(str(e))
    print("-----ERROR_END-----")
    sys.exit(1)
"""

    start_time = time.time()
    container = None

    try:
        # Crear el archivo tar en memoria con main.py y run.py
        tar_stream = io.BytesIO()
        with tarfile.open(fileobj=tar_stream, mode="w") as tar:
            # main.py con el código del usuario
            main_data = code.encode("utf-8")
            main_info = tarfile.TarInfo(name="main.py")
            main_info.size = len(main_data)
            tar.addfile(main_info, io.BytesIO(main_data))

            # run.py con el script de ejecución
            run_data = run_script.encode("utf-8")
            run_info = tarfile.TarInfo(name="run.py")
            run_info.size = len(run_data)
            tar.addfile(run_info, io.BytesIO(run_data))

        tar_stream.seek(0)

        # Crear el contenedor (sin iniciar) con restricciones severas de seguridad
        container = client.containers.create(
            "learn-fastapi-sandbox:latest",
            command=["python", "run.py"],
            working_dir="/sandbox",
            network_mode="none",         # Sin acceso a internet ni a otras redes
            mem_limit="64m",             # Límite de memoria
            nano_cpus=int(0.5 * 1e9),    # 0.5 CPUs
            pids_limit=50,               # Prevenir bombas fork
            security_opt=["no-new-privileges:true"], # Evitar escalada de privilegios
            cap_drop=["ALL"],            # Sin capabilities de kernel
            user="sandboxuser",          # Usuario no-root (definido en sandbox.Dockerfile)
        )

        # Inyectar los archivos dentro del contenedor en el directorio temporal
        container.put_archive("/sandbox", tar_stream)

        # Iniciar el contenedor
        container.start()

        # Esperar a que termine (timeout generoso)
        container.wait(timeout=15)
        logs = container.logs().decode("utf-8")

        execution_time_ms = int((time.time() - start_time) * 1000)

        # Extraer rutas descubiertas
        routes = []
        if "-----ROUTES_START-----" in logs and "-----ROUTES_END-----" in logs:
            routes_str = (
                logs.split("-----ROUTES_START-----")[1]
                .split("-----ROUTES_END-----")[0]
                .strip()
            )
            try:
                routes = json.loads(routes_str)
            except Exception:
                pass

        # Parsear los logs del contenedor
        if "-----RESULT_START-----" in logs and "-----RESULT_END-----" in logs:
            result_str = (
                logs.split("-----RESULT_START-----")[1]
                .split("-----RESULT_END-----")[0]
                .strip()
            )
            try:
                result_data = json.loads(result_str)
                return {
                    "success": True,
                    "output": result_data,
                    "error": None,
                    "execution_time_ms": execution_time_ms,
                    "routes": routes,
                }
            except Exception:
                return {
                    "success": True,
                    "output": result_str,
                    "error": None,
                    "execution_time_ms": execution_time_ms,
                    "routes": routes,
                }
        elif "-----ERROR_START-----" in logs and "-----ERROR_END-----" in logs:
            err_str = (
                logs.split("-----ERROR_START-----")[1]
                .split("-----ERROR_END-----")[0]
                .strip()
            )
            return {
                "success": False,
                "output": None,
                "error": err_str,
                "execution_time_ms": execution_time_ms,
                "routes": routes,
            }
        else:
            return {
                "success": False,
                "output": None,
                "error": logs or "No se obtuvo respuesta del contenedor.",
                "execution_time_ms": execution_time_ms,
                "routes": routes,
            }

    except (requests.exceptions.ReadTimeout, requests.exceptions.ConnectionError):
        return {
            "success": False,
            "output": None,
            "error": "Timeout: el contenedor tardó demasiado.",
            "execution_time_ms": int((time.time() - start_time) * 1000),
            "routes": [],
        }
    except docker.errors.ContainerError as e:
        return {
            "success": False,
            "output": None,
            "error": e.stderr.decode("utf-8"),
            "execution_time_ms": int((time.time() - start_time) * 1000),
            "routes": [],
        }
    except Exception as e:
        return {
            "success": False,
            "output": None,
            "error": traceback.format_exc(),
            "execution_time_ms": int((time.time() - start_time) * 1000),
            "routes": [],
        }
    finally:
        if container:
            try:
                container.remove(force=True)
            except Exception:
                pass
