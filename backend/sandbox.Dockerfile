FROM python:3.11-slim

# Install only the necessary packages for running FastAPI code
RUN pip install --no-cache-dir fastapi uvicorn pydantic requests

# Create a non-root user
RUN useradd -m -s /bin/bash sandboxuser

# Create a clean directory for running code and give ownership to the new user
RUN mkdir /sandbox && chown sandboxuser:sandboxuser /sandbox

# Switch to the non-root user
USER sandboxuser
WORKDIR /sandbox

# The default command will be overridden by executor.py
CMD ["python", "run.py"]
