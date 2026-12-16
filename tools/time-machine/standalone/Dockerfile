# The standalone Kubernetes Time Machine: the Time Machine pages of
# damn.academy (web/vite.time-machine.config.ts) and every published version
# build, served by nginx on port 8080 as a non-root user.
#
# Build from the root of the repository:
#   docker build -f tools/time-machine/standalone/Dockerfile -t k8s-time-machine .
#   docker buildx build --platform linux/amd64,linux/arm64 -f tools/time-machine/standalone/Dockerfile .
#
# Build arguments:
#   TM_SITE      the site to take the builds from (default https://damn.academy)
#   TM_VERSIONS  space-separated versions to include (default: every version)
#
# The two first stages run on the build machine's platform: the result is the
# same static files for every target platform. Base images come through
# mirror.gcr.io, Google's cache of Docker Hub images: Docker Hub refuses
# anonymous pulls from shared CI runners when they hit its rate limit.

FROM --platform=$BUILDPLATFORM mirror.gcr.io/library/alpine:3.22 AS builds
RUN apk add --no-cache bash curl jq zstd coreutils findutils
ARG TM_SITE=https://damn.academy
ARG TM_VERSIONS=
COPY tools/time-machine/standalone/fetch-builds.sh /usr/local/bin/fetch-builds.sh
RUN TM_SITE=$TM_SITE fetch-builds.sh /out $TM_VERSIONS \
 && find /out -type d -exec chmod 755 {} + && find /out -type f -exec chmod 644 {} + \
 && find /out/rv64 -name '*.json' -exec gzip -9 -n -k {} +

FROM --platform=$BUILDPLATFORM mirror.gcr.io/library/node:24-alpine AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY web/tsconfig.json web/time-machine.html web/vite.time-machine.config.ts ./
COPY web/src ./src
RUN npx vite build -c vite.time-machine.config.ts \
 && find dist-time-machine -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' \) -size +1k -exec gzip -9 -n -k {} +

FROM mirror.gcr.io/nginxinc/nginx-unprivileged:1.29-alpine
ARG VERSION=dev
ARG REVISION=unknown
LABEL org.opencontainers.image.title="Kubernetes Time Machine" \
      org.opencontainers.image.description="Every Kubernetes version since 2014 with a sandbox running its control plane in the browser" \
      org.opencontainers.image.source="https://github.com/damn-academy/devops-trainer" \
      org.opencontainers.image.url="https://github.com/damn-academy/k8s-time-machine" \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.version=$VERSION \
      org.opencontainers.image.revision=$REVISION
# The builds first: they are large and change less often than the pages.
COPY --from=builds /out/ /usr/share/nginx/html/
COPY --from=web /src/web/dist-time-machine/ /usr/share/nginx/html/
COPY tools/time-machine/standalone/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/headers.conf /etc/nginx/dt-headers.conf
EXPOSE 8080
