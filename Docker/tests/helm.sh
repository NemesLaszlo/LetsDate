#!/usr/bin/env bash
# Checks the Helm chart without a cluster: lint, the objects with the default values and with the documented switches, the refusals, and what it
# tells the person who installs it.
#
# Usage: bash Docker/tests/helm.sh                      compares the default output with tests/default.yaml
#        bash Docker/tests/helm.sh --update             writes tests/default.yaml again, after an intended change of the default output
#        bash Docker/tests/helm.sh --objects <folder>   also writes the objects of some installations there, for a tool that knows the rules of
#                                                       Kubernetes, such as kubeconform
# Needs Helm 3 or 4. upgrade-guard.sh next to this file checks what an upgrade does to volumes, the password and the namespace.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
# helm.exe on Windows wants Windows paths
native() { if command -v cygpath > /dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi; }
chart="$(native "$here/../kubernetes-helm-chart")"
work="$(native "$(mktemp -d)")"
trap 'rm -rf "$work"' EXIT

update=""
objects=""
case "${1:-}" in
    "") ;;
    --update) update=yes ;;
    --objects) objects="${2:?--objects needs a folder}" ;;
    *) echo "Usage: bash Docker/tests/helm.sh [--update | --objects <folder>]" >&2; exit 2 ;;
esac

base=(--kube-version 1.35.0 --set app.image=example/app:1)
files=app.fileStorage.persistence
shared=(--set "app.replicationFactor=2,$files.accessMode=ReadWriteMany")

passed=0
failed=0
ok() { passed=$((passed + 1)); echo "ok    $1"; }
not_ok() { failed=$((failed + 1)); echo "FAIL  $1${2:+: $2}"; }

out="$work/out.yaml"
# The password of the database is another one each time.
render() {
    helm template shop "$chart" "${base[@]}" "$@" 2> "$work/error" | tr -d '\r' |
        sed -E 's/(POSTGRES_PASSWORD: "|Password=\\")[A-Za-z0-9]{32}/\1(random)/' > "$out"
}
# expect <description> <helm argument>... -- <text>...    every text is in the output; "!text" must not be there
expect() {
    local description=$1 arguments=() line
    shift
    while [ $# -gt 0 ] && [ "$1" != -- ]; do arguments+=("$1"); shift; done
    shift
    if ! render ${arguments[@]+"${arguments[@]}"}; then not_ok "$description" "$(cat "$work/error")"; return; fi
    for line in "$@"; do
        case "$line" in
            '!'*) if grep -Fq -- "${line#!}" "$out"; then not_ok "$description" "found: ${line#!}"; return; fi ;;
            *) if ! grep -Fq -- "$line" "$out"; then not_ok "$description" "not found: $line"; return; fi ;;
        esac
    done
    ok "$description"
}
refuse() { # <description> <part of the message> <helm argument>...
    local description=$1 message=$2
    shift 2
    if render "$@"; then not_ok "refuses: $description" "it was accepted"
    elif grep -Fq -- "$message" "$work/error"; then ok "refuses: $description"
    else not_ok "refuses: $description" "another message: $(cat "$work/error")"; fi
}
count() { # <description> <number> <regular expression>    in the output of the last render
    local found
    found=$(grep -Ec -- "$3" "$out")
    if [ "$found" = "$2" ]; then ok "$1"; else not_ok "$1" "$found instead of $2"; fi
}
same_as_default() { # <description> <helm argument>...
    local description=$1
    shift
    if render "$@" && cmp -s "$out" "$work/default"; then ok "$description"; else not_ok "$description" "$(cat "$work/error"; diff "$work/default" "$out" | head -5)"; fi
}
keep() { # <name>    the output of the last render, for the tool that knows the rules of Kubernetes
    [ -z "$objects" ] || cp "$out" "$objects/$1.yaml"
}
# settings <name> <sed expression>...    an appsettings.json with other values, as an argument for --set-file
settings() {
    local file="$work/$1.json" arguments=() expression
    shift
    for expression in "$@"; do arguments+=(-e "$expression"); done
    sed "${arguments[@]}" "$chart/appsettings.json" > "$file"
    if cmp -s "$file" "$chart/appsettings.json"; then not_ok "the settings for a test are not the ones of the chart" "$*"; fi
}
sqlite='s/"InternalDbType": "Postgres"/"InternalDbType": "Sqlite"/; s/"InternalDb": ""/"InternalDb": "Data Source=data\/database.db"/'
memory='s/"Type": "Redis"/"Type": "InMemory"/'
s3='s/"Type": "Physical"/"Type": "AmazonS3"/'
address='s/"PublicUrl": ""/"PublicUrl": "https:\/\/Shop.example.com:8443"/'
proxies='s/"TrustedProxies": \[\]/"TrustedProxies": ["10.244.0.0\/16"]/'
settings sqlite "$sqlite"
settings single "$sqlite" "$memory"
settings memory "$memory"
settings s3 "$s3"
settings web "$address" "$proxies"
web=(--set-file "appSettings=$work/web.json")

echo "== the default values"
if output=$(helm lint --strict "$chart" 2>&1); then ok "helm lint"; else not_ok "helm lint" "$output"; fi
render || not_ok "helm template" "$(cat "$work/error")"
keep default
cp "$out" "$work/default"
# The ConfigMap is appsettings.json, which changes for other reasons than the chart. Empty lines differ between the versions of Helm.
awk '/^---$/ { separator = $0; next } /^# Source: / { skip = /config\.yaml$/ } separator != "" { if (!skip) print separator; separator = "" } !skip' "$out" |
    sed -e 's/checksum\/config: .*/checksum\/config: (checksum)/' -e '/^ *$/d' > "$work/snapshot"
if [ -n "$update" ]; then cp "$work/snapshot" "$here/default.yaml"; fi
if diff <(tr -d '\r' < "$here/default.yaml") "$work/snapshot" > "$work/diff"; then
    ok "the output is the stored one (default.yaml)"
else
    not_ok "the output is the stored one (default.yaml)" "$(cat "$work/diff")"
fi
count "every container may write only into its volumes" "$(grep -c '^ *image: ' "$out")" 'readOnlyRootFilesystem: true'
count "no pod gets a token for the Kubernetes API" 3 '^      automountServiceAccountToken: false$'
expect "an image without a registry is never downloaded" --set app.image=letsdate:1 -- 'imagePullPolicy: Never'
count "but the others are" 4 'imagePullPolicy: IfNotPresent'

echo "== volumes and namespace"
expect "all claims and the namespace" -- 'kind: Namespace' 'name: postgres-data-claim' 'name: filestore-claim'
count "each is kept by helm uninstall, and the password of the database too" 4 '^    helm\.sh/resource-policy: keep$'
expect "installNameSpace: false" --set installNameSpace=false -- '!kind: Namespace'
render --set keepNameSpace=false
count "keepNameSpace: false leaves out the mark of the namespace only" 3 'resource-policy: keep'
same_as_default "keepNameSpace: true on a new installation" --set keepNameSpace=true
expect "a database without a volume" --set internalDatabase.persistence.enabled=false -- '!postgres-data-claim' 'emptyDir: {}'
expect "a database on a claim of the operator" --set internalDatabase.persistence.existingClaim=mine -- '!name: postgres-data-claim' 'claimName: mine'
expect "size, storage class and access mode of the database" --set internalDatabase.persistence.size=7Gi,internalDatabase.persistence.storageClass=gp3,internalDatabase.persistence.accessMode=ReadWriteMany \
    -- 'storage: 7Gi' 'storageClassName: gp3' '- ReadWriteMany'
expect "files on a claim of the operator" --set $files.existingClaim=mine -- '!name: filestore-claim' 'claimName: mine'
expect "files without a volume" --set $files.enabled=false -- '!filestore-claim'
expect "files shared by several servers" "${shared[@]}" --set $files.storageClass=nfs,$files.size=3Gi \
    -- 'name: filestore-claim' '- ReadWriteMany' 'storageClassName: nfs' 'storage: 3Gi' 'replicas: 2' 'type: RollingUpdate'
keep shared
expect "a volume for one node: the old server stops first" -- 'type: Recreate' '!type: RollingUpdate'
expect "a volume for the log files" --set app.logs.existingClaim=logs -- 'claimName: logs' 'mountPath: /app/data/Logs'
expect "an upgrade without a cluster is not refused" --is-upgrade --set internalDatabase.skipDeployment=true,secrets.envFromSecret=all,installNameSpace=false,$files.enabled=false -- 'kind: Deployment'

echo "== the built-in database and cache"
expect "a random password, and the connection string with it" -- 'POSTGRES_PASSWORD: "(random)"' \
    'Host=db;Port=5432;Database=letsdate;Username=\"letsdate\";Password=\"(random)\"'
expect "a password of the operator, with any character" --set-string 'internalDatabase.settings.password=a"b;c' --set internalDatabase.settings.dbName=other \
    -- 'POSTGRES_PASSWORD: "a\"b;c"' 'Database=other;Username=\"letsdate\";Password=\"a\"\"b;c\""'
expect "a Secret of the operator" --set internalDatabase.settings.existingSecret=mine -- '!kind: Secret' '            name: mine' '              name: mine'
expect "your own Secret comes after that of the chart, so it wins" --set secrets.envFromSecret=mine -- 'name: mine'
if [ "$(grep -A1 'secretRef:' "$out" | grep 'name:' | tr -d ' ')" = "$(printf 'name:db-login\nname:mine')" ]; then ok "in this order"; else not_ok "in this order"; fi
expect "an external database" --set internalDatabase.skipDeployment=true,secrets.envFromSecret=mine -- '!postgres-data-claim' '!name: db-deployment' '!wait-for-db' '!db-login' 'name: mine'
settings mssql 's/"InternalDbType": "Postgres"/"InternalDbType": "MsSql"/'
expect "another kind of database does not get the login of the built-in one" --set-file "appSettings=$work/mssql.json" --set secrets.envFromSecret=mine -- 'name: db-deployment'
count "it reads one Secret only" 1 'secretRef:'
expect "no built-in cache" --set cacheSystem.skipDeployment=true,secrets.envFromSecret=mine -- '!name: cache-deployment' '!wait-for-cache'
expect "a single server without both" --set-file "appSettings=$work/single.json" --set internalDatabase.skipDeployment=true,cacheSystem.skipDeployment=true \
    -- '!initContainers' '!kind: NetworkPolicy' '!kind: Secret' '"InternalDbType": "Sqlite"' 'type: Recreate'
keep single
expect "own images" --set busyboxImage=my/busybox:1,internalDatabase.image=my/postgres:16,cacheSystem.image=my/valkey:8,global.imagePullPolicy=Always --set 'global.imagePullSecrets={login}' \
    -- 'image: my/busybox:1' 'image: my/postgres:16' 'image: my/valkey:8' 'imagePullPolicy: Always' '!IfNotPresent' '!redis-server'
count "the login of the registry for each pod" 3 '^      - name: login$'
expect "Redis from your own registry keeps its arguments" --set cacheSystem.image=my/redis:8 -- '"redis-server"'
# The text belongs to the script in the chart, so the shell must not fill it in here.
# shellcheck disable=SC2016
expect "root step for the database folder" --set internalDatabase.fixDataPermissions=true -- 'fix-db-permissions' 'runAsUser: 0' 'private "$data/pgdata"'
keep root-step
expect "no network policies" --set internalServicesNetworkPolicy.enabled=false -- '!kind: NetworkPolicy'
cat > "$work/policy.yaml" << 'YAML'
internalServicesNetworkPolicy:
  extraIngress: [{ from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: backup } } }] }]
YAML
expect "others who may connect" -f "$work/policy.yaml" -- 'kubernetes.io/metadata.name: backup'
count "to both" 2 'metadata.name: backup'

echo "== Ingress"
ingress=("${web[@]}" --set advanced.ingress.enabled=true)
expect "off by default" -- '!kind: Ingress'
expect "the host name comes from the settings, without the port" "${ingress[@]}" -- '- host: shop.example.com' '!ingressClassName' 'proxy-body-size: 50m' 'proxy-read-timeout: "600"' 'proxy-send-timeout: "600"'
expect "another host name" "${ingress[@]}" --set app.hostName=other.example.com -- '- host: other.example.com'
expect "a class" "${ingress[@]}" --set advanced.ingress.className=traefik -- 'ingressClassName: traefik'
cat > "$work/ingress.yaml" << 'YAML'
advanced:
  ingress:
    annotations: { cert-manager.io/cluster-issuer: my-issuer, nginx.ingress.kubernetes.io/proxy-body-size: 200m }
    tls: [{ hosts: [shop.example.com], secretName: shop-tls }]
YAML
expect "certificate and annotations" "${ingress[@]}" -f "$work/ingress.yaml" -- 'secretName: shop-tls' \
    'cert-manager.io/cluster-issuer: my-issuer' 'proxy-body-size: 200m' '!proxy-body-size: 50m' 'proxy-send-timeout: "600"'
keep ingress
settings no-proxies "$address"
settings no-address "$proxies"
refuse "no address" "advanced.ingress.enabled is true, but HttpSettings.PublicUrl" --set-file "appSettings=$work/no-address.json" --set advanced.ingress.enabled=true
refuse "no proxies" "advanced.ingress.enabled is true, but HttpSettings.TrustedProxies" --set-file "appSettings=$work/no-proxies.json" --set advanced.ingress.enabled=true

echo "== Gateway API route"
gateway=("${web[@]}" --set "advanced.gateway.enabled=true,advanced.gateway.parentRefs[0].name=public,advanced.gateway.parentRefs[0].namespace=gateways")
expect "off by default" -- '!HTTPRoute'
expect "a route with the host name of the settings" "${gateway[@]}" -- 'kind: HTTPRoute' '!kind: Ingress' 'name: public' 'namespace: gateways' \
    'request: 600s' '- X-Forwarded-Host' 'type: PathPrefix' '- shop.example.com'
expect "next to the Ingress" "${gateway[@]}" --set advanced.ingress.enabled=true -- 'kind: HTTPRoute' 'kind: Ingress'
expect "host names of the route" "${gateway[@]}" --set "advanced.gateway.hostnames={a.example.com,b.example.com}" \
    -- '- a.example.com' '- b.example.com' '!- shop.example.com'
refuse "a route without a Gateway" "advanced.gateway.parentRefs is empty" "${web[@]}" --set advanced.gateway.enabled=true
refuse "a route without an address" "advanced.gateway.enabled is true, but HttpSettings.PublicUrl" --set "advanced.gateway.enabled=true,advanced.gateway.parentRefs[0].name=public"
refuse "a cluster without the Gateway API" "the Gateway API is not installed in this cluster" "${gateway[@]}" --api-versions apps/v1/Deployment
expect "a cluster with the Gateway API" "${gateway[@]}" --api-versions apps/v1/Deployment --api-versions gateway.networking.k8s.io/v1/HTTPRoute -- 'kind: HTTPRoute'

echo "== node settings"
cat > "$work/nodes.yaml" << 'YAML'
advanced:
  nodeConfiguration:
    appNodesConfiguration:
      nodeSelector: { role: shop }
      tolerations: [{ key: role, operator: Equal, value: shop, effect: NoSchedule }]
      affinity: { nodeAffinity: { requiredDuringSchedulingIgnoredDuringExecution: { nodeSelectorTerms: [{ matchExpressions: [{ key: disk, operator: Exists }] }] } } }
    dbNodesConfiguration: { nodeSelector: { role: data } }
    cacheNodesConfiguration: { nodeSelector: { role: cache } }
YAML
expect "node settings with an affinity" -f "$work/nodes.yaml" --set customCaCerts.enabled=true,customCaCerts.secretName=ca \
    -- 'role: shop' 'key: role' 'key: disk' 'role: data' 'role: cache' 'preferredDuringSchedulingIgnoredDuringExecution'
count "one affinity block with all of them" 1 '^      affinity:'
keep nodes
cat > "$work/spread.yaml" << 'YAML'
advanced:
  nodeConfiguration:
    appNodesConfiguration:
      affinity: { podAntiAffinity: { requiredDuringSchedulingIgnoredDuringExecution: [{ labelSelector: { matchLabels: { app: mine } }, topologyKey: zone }] } }
YAML
expect "a podAntiAffinity of the operator replaces the built-in one" -f "$work/spread.yaml" -- 'topologyKey: zone' '!kubernetes.io/hostname'
count "one affinity block" 1 '^      affinity:'
expect "node settings without an affinity keep the built-in one" --set advanced.nodeConfiguration.appNodesConfiguration.nodeSelector.role=shop -- 'role: shop' 'topologyKey: kubernetes.io/hostname'

echo "== other switches"
expect "Service type and annotations" --set app.serviceType=LoadBalancer,app.serviceAnnotations.a=b -- 'type: LoadBalancer' 'a: b'
expect "pod annotations next to the checksum" --set app.podAnnotations.a=b -- '        a: b' 'checksum/config:'
render "${web[@]}"
if [ "$(grep checksum/config "$out")" != "$(grep checksum/config "$work/default")" ]; then ok "other settings start the servers again"; else not_ok "other settings start the servers again"; fi
expect "secrets" --set "secrets.envFromSecret=all,secrets.env[0].name=A__B,secrets.env[0].secretName=one,secrets.env[0].key=k,secrets.files[0]=keys" \
    -- 'name: all' 'name: A__B' 'key: k' 'mountPath: /etc/letsdate/keys' 'secretName: keys' 'defaultMode: 0440'
keep secrets
expect "other environment variables" --set 'app.extraEnv[0].name=TZ,app.extraEnv[0].value=UTC' -- 'name: TZ' 'name: SERVER_NAME'
expect "own certificate authorities" --set customCaCerts.enabled=true,customCaCerts.configMapName=ca -- 'merge-ca-certs' 'name: ca'
expect "the account for Google Cloud Storage" --set app.fileStorage.gcpWorkloadIdentity.gcpServiceAccount=a@b.iam.gserviceaccount.com -- 'iam.gke.io/gcp-service-account: a@b.iam.gserviceaccount.com'
expect "a longer start" --set app.startSeconds=3600 -- 'failureThreshold: 1800'
cat > "$work/names.yaml" << 'YAML'
nameSpace: mine
advanced:
  configmap: { name: n1 }
  app: { deploymentName: n2, podName: n3, containerName: n4, serviceName: n5, servicePort: 8123 }
  db: { deploymentName: n6, podName: n7, containerName: n8, serviceName: n9, secretName: n10 }
  cache: { deploymentName: n11, podName: n12, containerName: n13, serviceName: n14 }
YAML
expect "all names" -f "$work/names.yaml" -- 'name: n1' 'name: n2' 'app: n3' 'name: n4' 'name: n5' 'port: 8123' 'name: n6' 'app: n7' 'name: n8' 'name: n9' 'Host=n9;' 'name: n10' \
    'name: n11' 'app: n12' 'name: n13' 'name: n14' '!letsdate-namespace' '!letsdate-deployment' '!letsdate-pod' '!letsdate-config' '!db-' '!cache-'

echo "== what it refuses"
refuse "several servers with SQLite" "app.replicationFactor is 2, but appsettings.json selects Sqlite" "${shared[@]}" --set-file "appSettings=$work/sqlite.json"
refuse "several servers with the cache in memory" "app.replicationFactor is 2, but appsettings.json selects the InMemory cache" "${shared[@]}" --set-file "appSettings=$work/memory.json"
refuse "several servers with a volume for one node" "persistence is a ReadWriteOnce volume" --set app.replicationFactor=2
refuse "several servers, each with files of its own" "each server would have files of its own" --set app.replicationFactor=2,$files.enabled=false
expect "several servers with an external file storage" --set-file "appSettings=$work/s3.json" --set app.replicationFactor=2,$files.enabled=false -- 'replicas: 2' 'type: RollingUpdate'
refuse "SQLite without a volume" "the database would be lost at every restart" --set-file "appSettings=$work/sqlite.json" --set $files.enabled=false
expect "SQLite without a volume, when it is wanted" --set-file "appSettings=$work/sqlite.json" --set $files.enabled=false,app.allowNonPersistentSqlite=true -- 'kind: Deployment'
refuse "an external database without a connection string" "there is no connection string for another database" --set internalDatabase.skipDeployment=true
expect "a connection string from a Secret with another name" --set "internalDatabase.skipDeployment=true,secrets.env[0].name=ConnectionStrings__InternalDb,secrets.env[0].secretName=one,secrets.env[0].key=k" -- 'key: k'
refuse "two sources for the password" "has both password and existingSecret" --set internalDatabase.settings.password=a,internalDatabase.settings.existingSecret=b
refuse "the address of the built-in Redis without it" "still uses the built-in Redis at cache:6379" --set cacheSystem.skipDeployment=true
settings mail 's/"SmtpHost": ""/"SmtpHost": "smtp.example.com"/'
refuse "mails without an address" "EmailSettings.SmtpHost is set in appsettings.json, but HttpSettings.PublicUrl is empty" --set-file "appSettings=$work/mail.json"
settings port 's/:8080"/:9090"/'
refuse "another port in the settings" "HttpSettings.Urls in appsettings.json has to contain" --set-file "appSettings=$work/port.json"
refuse "a checked setting in a Secret" "secrets.env sets cachesettings__type" --set "secrets.env[0].name=CacheSettings__Type,secrets.env[0].secretName=a,secrets.env[0].key=k"
refuse "a setting as a readable variable" "app.extraEnv sets EmailSettings__SmtpPassword" --set 'app.extraEnv[0].name=EmailSettings__SmtpPassword,app.extraEnv[0].value=x'
refuse "in small letters too" "app.extraEnv sets emailsettings__smtppassword" --set 'app.extraEnv[0].name=emailsettings__smtppassword,app.extraEnv[0].value=x'
refuse "certificate authorities without a source" "neither configMapName nor secretName" --set customCaCerts.enabled=true
echo '{ "HttpSettings": ' > "$work/broken.json"
refuse "settings that are no JSON" "appsettings.json is not valid JSON" --set-file "appSettings=$work/broken.json"
refuse "all problems at once (the first)" "selects Sqlite" --set-file "appSettings=$work/single.json" --set app.replicationFactor=2
if grep -Fq "selects the InMemory cache" "$work/error" && grep -Fq "is a ReadWriteOnce volume" "$work/error"; then ok "and the others"; else not_ok "and the others"; fi
# These come from values.schema.json, in the words of Helm.
refuse "a value that does not exist" "replicas" --set replicas=2
refuse "a wrong choice" "serviceType" --set app.serviceType=Ingress
refuse "a folder as the name of a Secret" "files" --set 'secrets.files[0]=../../app'

echo "== what it tells"
# Helm 3 shows the notes only with a cluster, so a copy of the chart gets one more template that makes them part of the output.
cp -r "$chart" "$work/told"
printf 'notes: |\n%s\n' '{{ include (print .Template.BasePath "/NOTES.txt") . | indent 2 }}' > "$work/told/templates/notes.yaml"
tells() { # <description> <helm argument>... -- <text>...    like expect
    local chart="$work/told"
    expect "$@"
}
only=(--show-only templates/notes.yaml)
tells "the administrator first, and how to get there" "${only[@]}" -- 'Create the administrator right after' 'kubectl port-forward service/letsdate 8080:80 -n letsdate-namespace' '!STICKY' '!WARNING'
tells "hurry when others can reach it already" "${only[@]}" "${ingress[@]}" -- 'Do it now' 'https://Shop.example.com:8443'
tells "after an upgrade only the address" "${only[@]}" "${ingress[@]}" --is-upgrade -- 'again, with the new values' 'https://Shop.example.com:8443' '!ADMINISTRATOR'
tells "sticky sessions with several servers" "${only[@]}" "${shared[@]}" -- 'STICKY SESSIONS'
settings sockets 's/"ServerSentEvents": true/"ServerSentEvents": false/; s/"LongPolling": true/"LongPolling": false/'
tells "but not when the chat only uses WebSockets" "${only[@]}" "${shared[@]}" --set-file "appSettings=$work/sockets.json" -- 'LetsDate is installed' '!STICKY'
tells "what a restart deletes" "${only[@]}" --set $files.enabled=false,internalDatabase.persistence.enabled=false -- 'the files of the members' 'the built-in database'
settings password 's/"SmtpPassword": ""/"SmtpPassword": "x"/'
tells "a password in the settings" "${only[@]}" --set-file "appSettings=$work/password.json" -- 'A PASSWORD OR KEY IN appsettings.json'
settings connection 's/"InternalDb": ""/"InternalDb": "Host=db;Password=x"/'
tells "a password in the connection string" "${only[@]}" --set-file "appSettings=$work/connection.json" -- 'A PASSWORD OR KEY IN appsettings.json'

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
