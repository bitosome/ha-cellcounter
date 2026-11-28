FROM python:3.13-alpine

ARG BUILD_ARCH=unknown
ARG BUILD_VERSION=dev

LABEL \
  io.hass.name="Cell Counter" \
  io.hass.description="Keyboard-driven haematology cell counter with audio feedback" \
  io.hass.arch="${BUILD_ARCH}" \
  io.hass.type="app" \
  io.hass.version="${BUILD_VERSION}" \
  org.opencontainers.image.source="https://github.com/bitosome/ha-cellcounter"

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
# Standard library only: no packages to install or keep patched.
COPY app/ /app/
EXPOSE 8099

HEALTHCHECK --interval=60s --timeout=5s --start-period=10s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8099/health', timeout=4)"]

CMD ["python", "/app/server.py"]
