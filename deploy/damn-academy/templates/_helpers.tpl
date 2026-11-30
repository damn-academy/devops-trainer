{{- define "da.labels" -}}
app.kubernetes.io/part-of: damn-academy
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
{{- end -}}
{{- define "da.selector" -}}
app.kubernetes.io/instance: {{ .root.Release.Name }}
app.kubernetes.io/name: {{ .name }}
{{- end -}}
{{/* image: repository:tag[@digest], the tag defaulting to the chart's appVersion. */}}
{{- define "da.image" -}}
{{ .image.repository }}:{{ .image.tag | default .root.Chart.AppVersion }}{{ with .image.digest }}@{{ . }}{{ end }}
{{- end -}}
{{- define "da.feedbackSecret" -}}{{ .Values.feedback.existingSecret | default (printf "%s-feedback" .Release.Name) }}{{- end -}}
{{- define "da.s3Secret" -}}{{ .Values.feedback.backup.s3.existingSecret | default (printf "%s-feedback-s3" .Release.Name) }}{{- end -}}
{{/* Where backups go: s3://bucket/prefix or the backup volume. */}}
{{- define "da.backupTarget" -}}
{{- with .Values.feedback.backup.s3 }}{{ if .bucket }}s3://{{ .bucket }}/{{ .prefix }}{{ else }}/backup{{ end }}{{ end -}}
{{- end -}}
{{- define "da.serverLab" -}}{{ if (index .Values "server-lab").enabled }}true{{ end }}{{- end -}}
{{- define "da.origins" -}}https://{{ .Values.host }},http://{{ .Values.host }}{{ range .Values.feedback.extraOrigins }},{{ . }}{{ end }}{{- end -}}
{{/* The S3 settings of backup and restore; nothing for a backup volume. */}}
{{- define "da.s3Env" -}}
{{- with .Values.feedback.backup.s3 }}
{{- if .bucket }}
- {name: S3_ENDPOINT, value: {{ .endpoint | default "https://s3.amazonaws.com" | quote }}}
- {name: S3_REGION, value: {{ .region | quote }}}
- {name: AWS_ACCESS_KEY_ID, valueFrom: {secretKeyRef: {name: {{ include "da.s3Secret" $ }}, key: AWS_ACCESS_KEY_ID}}}
- {name: AWS_SECRET_ACCESS_KEY, valueFrom: {secretKeyRef: {name: {{ include "da.s3Secret" $ }}, key: AWS_SECRET_ACCESS_KEY}}}
{{- else }}
[]
{{- end }}
{{- end }}
{{- end -}}
