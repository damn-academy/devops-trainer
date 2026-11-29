{{- define "server-lab.name" -}}{{ .Release.Name }}{{- end -}}
{{- define "server-lab.spaceRole" -}}{{ .Release.Name }}-space{{- end -}}
{{- define "server-lab.labels" -}}
app.kubernetes.io/name: server-lab
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end -}}
{{- define "server-lab.selector" -}}
app.kubernetes.io/name: server-lab
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}
{{- define "server-lab.secret" -}}{{ .Values.auth.existingSecret | default (printf "%s-invites" .Release.Name) }}{{- end -}}
{{- define "server-lab.oidc" -}}{{ if .Values.auth.oidc.issuer }}true{{ end }}{{- end -}}
