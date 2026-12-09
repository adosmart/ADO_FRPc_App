FROM alpine:3.23 AS download
ARG FRP_VERSION=0.72.0
RUN apk add --no-cache curl ca-certificates
COPY frp-checksums.txt /tmp/frp-checksums.txt
WORKDIR /tmp
RUN set -eu; \
    case "$(uname -m)" in x86_64) arch=amd64 ;; aarch64) arch=arm64 ;; *) exit 1 ;; esac; \
    archive="frp_${FRP_VERSION}_linux_${arch}.tar.gz"; \
    curl --fail --location --retry 3 "https://github.com/fatedier/frp/releases/download/v${FRP_VERSION}/${archive}" -o "$archive"; \
    expected="$(awk -v file="$archive" '$2 == file {print $1}' frp-checksums.txt)"; \
    test -n "$expected"; \
    echo "$expected  $archive" | sha256sum -c -; \
    tar -xzf "$archive"; \
    mkdir /out; \
    cp "frp_${FRP_VERSION}_linux_${arch}/frpc" /out/frpc; \
    cp "frp_${FRP_VERSION}_linux_${arch}/LICENSE" /out/LICENSE

FROM python:3.13-alpine3.23
RUN apk add --no-cache ca-certificates
COPY --from=download /out/frpc /usr/local/bin/frpc
COPY --from=download /out/LICENSE /usr/share/licenses/frp/LICENSE
COPY *.py /app/
COPY web /app/web
LABEL io.hass.version="1.0.4" io.hass.type="addon" io.hass.name="ADO Smart Connect"
CMD ["python3", "-u", "/app/run.py"]
