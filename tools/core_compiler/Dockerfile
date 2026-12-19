ARG TOOLCHAIN
FROM ${TOOLCHAIN} AS compiler
COPY compiler.py /app/core_compiler.py
ENTRYPOINT ["python", "-B", "/app/core_compiler.py"]

FROM python:3.12-slim AS broker
COPY broker.py /broker.py
ENTRYPOINT ["python", "-B", "/broker.py"]
