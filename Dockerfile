FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    SSO_DATABASE_PATH=/data/identity.sqlite3

WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && addgroup --system zoj \
    && adduser --system --ingroup zoj zoj \
    && install -d -o zoj -g zoj -m 0700 /data
COPY zoj_sso ./zoj_sso
COPY zoj_judge ./zoj_judge
COPY zoj_judge_formats ./zoj_judge_formats
COPY tools/__init__.py tools/check_cutover.py ./tools/

USER zoj
EXPOSE 8180 8182
CMD ["uvicorn", "zoj_sso.main:app", "--host", "0.0.0.0", "--port", "8180"]
