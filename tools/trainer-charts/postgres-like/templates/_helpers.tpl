{{/* The labels the simulator's chart gives every object and selects pods by. */}}
{{- define "training.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/* The image: a tag given as a number (--set image.tag=2.0) keeps its decimal point. */}}
{{- define "training.image" -}}
{{- $tag := .Values.image.tag -}}
{{- if kindIs "float64" $tag -}}{{- $tag = printf "%.1f" $tag -}}{{- end -}}
{{- if or (not .Values.image.repository) (not $tag) -}}{{- fail "image.repository and image.tag are required" -}}{{- end -}}
{{ .Values.image.repository }}:{{ $tag }}
{{- end -}}
