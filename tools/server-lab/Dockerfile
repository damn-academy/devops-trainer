# The server lab's gateway and controller: one static binary.
FROM golang:1.26 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /server-lab .

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /server-lab /server-lab
USER 65532
ENTRYPOINT ["/server-lab"]
