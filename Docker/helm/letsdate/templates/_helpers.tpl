{{- /* Parts that several templates use. All objects are called like the installation, .Release.Name. */}}

{{- /* The labels by which the Deployment and the Service find the pods. Kubernetes lets nobody change them after the installation. */}}
{{- define "letsdate.podLabels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- /* The labels of all objects. */}}
{{- define "letsdate.labels" -}}
{{ include "letsdate.podLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
{{- end }}

{{- /* "true" when something is kept in the volume, otherwise empty. */}}
{{- define "letsdate.usesVolume" -}}
{{- if or (eq .Values.database.type "Sqlite") (eq .Values.files.type "Physical") }}true{{ end }}
{{- end }}

{{- /*
  Writes nested settings as environment variables, one in each line: Section__Name: "value". Entries of a list have their number as the
  last part. It takes a list of two: the name so far, and the value.
*/}}
{{- define "letsdate.settings" -}}
{{- $name := index . 0 }}
{{- $value := index . 1 }}
{{- if kindIs "map" $value }}
{{- range $key, $item := $value }}
{{- include "letsdate.settings" (list (empty $name | ternary $key (printf "%s__%s" $name $key)) $item) }}
{{- end }}
{{- else if kindIs "slice" $value }}
{{- range $index, $item := $value }}
{{- include "letsdate.settings" (list (printf "%s__%d" $name $index) $item) }}
{{- end }}
{{- else if kindIs "string" $value }}
{{ $name }}: {{ $value | quote }}
{{- else if not (kindIs "invalid" $value) }}
{{- /* A number or true/false. toJson, because Helm would write a large number as 1e+07. */}}
{{ $name }}: {{ $value | toJson | quote }}
{{- end }}
{{- end }}
