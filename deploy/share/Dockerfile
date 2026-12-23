# Build from the repository root with -f deploy/share/Dockerfile
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fonts-noto-cjk \
    && rm -rf /var/lib/apt/lists/* && pip install --no-cache-dir Pillow==11.3.0
COPY deploy/share/tiers.json deploy/share/tiers.png zoj_sso/static/logo.png .
COPY deploy/share/catalog.py deploy/share/art.py deploy/share/service.py deploy/share/pages.txt ./
USER 65534:65534
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD python -c "from urllib.request import urlopen; urlopen('http://127.0.0.1:8098/health',timeout=4)"
CMD ["python","service.py"]
