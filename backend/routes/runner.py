from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from sandbox.executor import run_in_sandbox

router = APIRouter()


class RunCodeRequest(BaseModel):
    code: str
    lesson_id: str
    method: str
    path: str
    body: Optional[Dict[str, Any]] = None
    expected_output: Dict[str, Any]


class RouteInfo(BaseModel):
    method: str
    path: str


class RunCodeResponse(BaseModel):
    success: bool
    output: Any
    error: Optional[str]
    execution_time_ms: int
    passed: bool
    hint: Optional[str] = None
    routes: List[RouteInfo] = []


@router.post("", response_model=RunCodeResponse)
def execute_code(req: RunCodeRequest):
    result = run_in_sandbox(req.code, req.method, req.path, req.body)

    output = result.get("output")
    error = result.get("error")
    success = result.get("success", False)
    execution_time_ms = result.get("execution_time_ms", 0)
    routes = result.get("routes", [])

    passed = False
    hint = None

    if success and output is not None:
        if isinstance(output, dict):
            passed = True
            for k, v in req.expected_output.items():
                if k not in output or output[k] != v:
                    passed = False
                    break
        else:
            passed = output == req.expected_output

    # Generate helpful hints when the test fails
    if not passed:
        hint = _generate_hint(req, output, error, success, routes)

    return RunCodeResponse(
        success=success,
        output=output,
        error=error,
        execution_time_ms=execution_time_ms,
        passed=passed,
        hint=hint,
        routes=[RouteInfo(**r) for r in routes] if routes else [],
    )


def _generate_hint(
    req: RunCodeRequest,
    output: Any,
    error: Optional[str],
    success: bool,
    routes: list,
) -> str:
    """Genera pistas educativas según el tipo de fallo."""

    # Case 1: Sandbox/Docker error
    if not success and error:
        if "SyntaxError" in error:
            return "💡 Tu código tiene un error de sintaxis. Revisa paréntesis, comillas y la indentación."
        if "ImportError" in error or "ModuleNotFoundError" in error:
            return "💡 Estás importando un módulo que no está disponible. En el sandbox solo están disponibles fastapi, pydantic y las librerías estándar de Python."
        if "IndentationError" in error:
            return "💡 Revisa la indentación de tu código. Python es sensible a los espacios y tabulaciones."
        return "💡 Tu código lanzó un error al ejecutarse. Lee el mensaje de error arriba para identificar el problema."

    # Case 2: Code ran but returned 404 (no route defined)
    if success and isinstance(output, dict) and output.get("detail") == "Not Found":
        route_list = ""
        if routes:
            route_list = " Rutas que definiste: " + ", ".join(
                f'`{r["method"]} {r["path"]}`' for r in routes
            )
            route_list += "."
        return (
            f'💡 Tu API devolvió 404 "Not Found". El test busca la ruta '
            f"`{req.method} {req.path}` pero no existe en tu código.{route_list}"
        )

    # Case 3: Code ran but output doesn't match
    if success and output is not None:
        if isinstance(output, dict) and isinstance(req.expected_output, dict):
            missing_keys = [k for k in req.expected_output if k not in output]
            wrong_values = [
                k
                for k in req.expected_output
                if k in output and output[k] != req.expected_output[k]
            ]
            parts = []
            if missing_keys:
                parts.append(
                    f"💡 A tu respuesta le faltan estas claves: `{', '.join(missing_keys)}`."
                )
            if wrong_values:
                for k in wrong_values:
                    parts.append(
                        f"💡 La clave `{k}` tiene valor `{output[k]}` "
                        f"pero se esperaba `{req.expected_output[k]}`."
                    )
            if parts:
                return " ".join(parts)

        return f"💡 Tu respuesta no coincide con la esperada. Revisa que tu endpoint devuelva exactamente: {json.dumps(req.expected_output)}"

    # Case 4: No output at all
    if output is None and not error:
        return "💡 No se obtuvo respuesta del servidor. Asegúrate de que tu código define una app FastAPI con `app = FastAPI()` y al menos una ruta."

    return "💡 Algo no funcionó como se esperaba. Revisa tu código e intenta de nuevo."


# Need json for the fallback hint
import json
