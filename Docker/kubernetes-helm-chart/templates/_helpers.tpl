{{- /*
  THE SETTINGS OF THE APPLICATION
*/}}

{{- /* The text of appsettings.json: the value appSettings, or the file of the chart. */}}
{{- define "letsdate.appSettings" -}}
{{- .Values.appSettings | default (.Files.Get "appsettings.json") -}}
{{- end -}}

{{- /*
  The same as JSON that Helm can read. The application allows comments and a comma after the last entry, fromJson does not. Each pattern also
  matches whole texts in quotes and puts them back, so the // of an address is not taken for a comment.
*/}}
{{- define "letsdate.appSettingsJson" -}}
{{- $text := include "letsdate.appSettings" . -}}
{{- $text = regexReplaceAll `("(?:[^"\\]|\\.)*")|//[^\n]*|(?s:/\*.*?\*/)` $text "${1}" -}}
{{- regexReplaceAll `("(?:[^"\\]|\\.)*")|,(\s*[}\]])` $text "${1}${2}" -}}
{{- end -}}

{{- /* The host name that people type: app.hostName, or the host of HttpSettings.PublicUrl without the port. */}}
{{- define "letsdate.hostName" -}}
{{- $http := (include "letsdate.appSettingsJson" . | fromJson).HttpSettings | default dict -}}
{{- .Values.app.hostName | default (urlParse ($http.PublicUrl | default "")).hostname | lower -}}
{{- end -}}

{{- /*
  "true" when the application gets the login of the built-in PostgreSQL. A connection string in appsettings.json stays as it is.
*/}}
{{- define "letsdate.usesInternalDatabase" -}}
{{- $database := (include "letsdate.appSettingsJson" . | fromJson).ConnectionStrings | default dict -}}
{{- and (not .Values.internalDatabase.skipDeployment) (eq ($database.InternalDbType | toString | lower) "postgres") (empty $database.InternalDb) -}}
{{- end -}}

{{- /* The Secret with the login of the built-in PostgreSQL. */}}
{{- define "letsdate.dbSecret" -}}
{{- .Values.internalDatabase.settings.existingSecret | default .Values.advanced.db.secretName -}}
{{- end -}}

{{- /*
  The pull policy of the application image. A name without a registry would mean Docker Hub, where a stranger can own it, so it is never pulled.
*/}}
{{- define "letsdate.appPullPolicy" -}}
{{- contains "/" .Values.app.image | ternary .Values.global.imagePullPolicy "Never" -}}
{{- end -}}

{{- /* The Secrets with the login of the registry, or nothing. */}}
{{- define "letsdate.imagePullSecrets" -}}
{{- with .Values.global.imagePullSecrets }}
imagePullSecrets:
{{- range . }}
- name: {{ . }}
{{- end }}
{{- end }}
{{- end -}}

{{- /* For containers that need no special rights and write only into their volumes. */}}
{{- define "letsdate.containerSecurity" -}}
allowPrivilegeEscalation: false
runAsNonRoot: true
readOnlyRootFilesystem: true
capabilities:
  drop:
    - ALL
{{- end -}}

{{- /*
  KEEPING THE DATA

  Volume claims and the namespace carry the annotation helm.sh/resource-policy: keep, so helm uninstall and helm upgrade leave them alone.
  Somebody can have removed it from the live object, or an older chart did not write it yet. An upgrade that drops such an object would delete
  it, so the chart refuses that. The helpers below are called where the values leave the object out. They do nothing at the first installation,
  and lookup finds nothing in helm template and in a dry run on the client.
*/}}

{{- /* "true" when the live object belongs to this release and Helm would delete it. Arguments: root, object. */}}
{{- define "letsdate.notKept" -}}
{{- $annotations := (.object.metadata | default dict).annotations | default dict -}}
{{- $release := .root.Release -}}
{{- and (eq (get $annotations "meta.helm.sh/release-name") $release.Name)
        (eq (get $annotations "meta.helm.sh/release-namespace") $release.Namespace)
        (ne (get $annotations "helm.sh/resource-policy") "keep") -}}
{{- end -}}

{{- /*
  Refuses an upgrade that would delete a volume claim. Arguments: root, claim, deployment, service, data, values.
  The claim is read only when the running Deployment mounts it, or when the Deployment is missing but its Service still belongs to the release.
  An installation that never had the claim must not need the right to read claims.
*/}}
{{- define "letsdate.guardClaim" -}}
{{- if .root.Release.IsUpgrade -}}
{{- $nameSpace := .root.Values.nameSpace -}}
{{- $inUse := false -}}
{{- $deployment := lookup "apps/v1" "Deployment" $nameSpace .deployment -}}
{{- if $deployment -}}
{{- range $deployment.spec.template.spec.volumes -}}
{{- if eq (get (.persistentVolumeClaim | default dict) "claimName") $.claim -}}{{- $inUse = true -}}{{- end -}}
{{- end -}}
{{- else -}}
{{- $service := lookup "v1" "Service" $nameSpace .service -}}
{{- $inUse = eq (include "letsdate.notKept" (dict "root" .root "object" $service)) "true" -}}
{{- end -}}
{{- if $inUse -}}
{{- $claim := lookup "v1" "PersistentVolumeClaim" $nameSpace .claim -}}
{{- if eq (include "letsdate.notKept" (dict "root" .root "object" $claim)) "true" -}}
{{- fail (printf "This upgrade would delete the volume claim %s with %s, because %s changed. Nothing was changed yet. First run helm upgrade with this chart and your previous values, or run: kubectl annotate pvc %s -n %s helm.sh/resource-policy=keep. Helm then keeps the claim, and you can run this upgrade again (see \"Keeping the data\" in Wiki/Install-Kubernetes.md)." .claim .data .values .claim $nameSpace) -}}
{{- end -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{- /*
  "true" when the namespace gets the mark. Without a value for keepNameSpace a new namespace gets it, and an upgrade leaves a namespace without
  it as it is: adding it needs the right to change namespaces.
*/}}
{{- define "letsdate.keepNameSpace" -}}
{{- $keep := .Values.keepNameSpace | toString | lower -}}
{{- if or (eq $keep "true") (eq $keep "false") -}}
{{- $keep -}}
{{- else if .Release.IsUpgrade -}}
{{- $live := lookup "v1" "Namespace" "" .Values.nameSpace -}}
{{- $annotations := ($live.metadata | default dict).annotations | default dict -}}
{{- or (not $live) (eq (get $annotations "helm.sh/resource-policy") "keep") -}}
{{- else -}}
true
{{- end -}}
{{- end -}}

{{- /*
  Refuses an upgrade that would delete the namespace with everything in it. A release that is stored in the same namespace is not checked: that
  namespace was there before the release, and its user may lack the right to read it.
*/}}
{{- define "letsdate.guardNamespace" -}}
{{- if and .Release.IsUpgrade (ne .Release.Namespace .Values.nameSpace) -}}
{{- $live := lookup "v1" "Namespace" "" .Values.nameSpace -}}
{{- if eq (include "letsdate.notKept" (dict "root" . "object" $live)) "true" -}}
{{- fail (printf "This upgrade would delete the namespace %s with everything in it, because installNameSpace changed to false. Nothing was changed yet. First run helm upgrade with this chart, your previous values and keepNameSpace: true, or run: kubectl annotate namespace %s helm.sh/resource-policy=keep. Helm then keeps the namespace, and you can run this upgrade again (see \"Keeping the data\" in Wiki/Install-Kubernetes.md)." .Values.nameSpace .Values.nameSpace) -}}
{{- end -}}
{{- end -}}
{{- end -}}
