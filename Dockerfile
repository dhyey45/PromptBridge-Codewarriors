FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PROMPTBRIDGE_HOST=0.0.0.0 PROMPTBRIDGE_PORT=8765
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-hin tesseract-ocr-guj && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py ./
COPY static ./static
RUN useradd --system --uid 10001 --create-home promptbridge && chown -R promptbridge:promptbridge /app
USER promptbridge
EXPOSE 8765
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD python -c "import os,urllib.request; host=os.environ.get('PROMPTBRIDGE_ALLOWED_HOSTS','127.0.0.1:8765').split(',')[0]; req=urllib.request.Request('http://127.0.0.1:8765/api/health',headers={'Host':host}); urllib.request.urlopen(req,timeout=3)" || exit 1
CMD ["python", "server.py"]
