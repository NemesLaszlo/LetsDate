#!/bin/sh
# Checks the chart without a cluster: what it makes, what it refuses, and what it tells the person who installs it.
#   Docker/helm/test.sh
# It needs Helm 3 or 4. Without it, a container does the same, here started in the folder of LetsDate:
#   docker run --rm --volume "$PWD/Docker/helm:/helm:ro" --entrypoint /helm/test.sh alpine/helm:4.3.3
# With a folder after the command, it writes the objects of some installations into it, for a tool that knows the rules of Kubernetes.

chart=$(dirname "$0")/letsdate
folder=$1
failed=0

ok() { printf 'ok      %s\n' "$1"; }
wrong() { printf 'WRONG   %s\n' "$1"; printf '%s\n' "$2" | sed 's/^/        /'; failed=$((failed + 1)); }

# The options of Helm are in one text, separated by spaces, so $1 has no quotes in all these functions.
# shellcheck disable=SC2086
render() { helm template letsdate "$chart" --namespace letsdate --kube-version 1.35.0 $1 2>&1; }

# notes <options>: the text after an installation. Helm 3 shows it only with a cluster, so a copy of the chart gets one more template that
# makes it part of the output.
copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
cp -R "$chart" "$copy/letsdate"
printf 'notes: |\n%s\n' '{{ include (print .Template.BasePath "/NOTES.txt") . | indent 2 }}' > "$copy/letsdate/templates/notes.yaml"
# shellcheck disable=SC2086
notes() { helm template letsdate "$copy/letsdate" --namespace letsdate --kube-version 1.35.0 --show-only templates/notes.yaml $1 2>&1; }

# has <what it proves> <text> <line that has to be in it>, and hasNot for the opposite. Spaces at the beginning of a line do not count.
has() { if printf '%s\n' "$2" | sed 's/^[ -]*//' | grep -qxF -- "$3"; then ok "$1"; else wrong "$1" "missing: $3"; fi; }
hasNot() { if printf '%s\n' "$2" | sed 's/^[ -]*//' | grep -qxF -- "$3"; then wrong "$1" "there is: $3"; else ok "$1"; fi; }

# says <what it proves> <text> <part of it>, and saysNot for the opposite.
says() { case $2 in *"$3"*) ok "$1" ;; *) wrong "$1" "missing: $3
$2" ;; esac; }
saysNot() { case $2 in *"$3"*) wrong "$1" "there is: $3" ;; *) ok "$1" ;; esac; }

# refuses <part of the reason> <options> <the same options with the fault corrected>. The second installation has to work, otherwise the
# first one could have been refused for something else.
refuses() {
    if out=$(render "$2"); then wrong "refused: $1" "accepted: $2"; else says "refused: $1" "$out" "$1"; fi
    if out=$(render "$3"); then ok "         and accepted when corrected"; else wrong "accepted: $3" "$out"; fi
}

# keep <name> <objects>: writes them into the folder of the command.
keep() { [ -z "$folder" ] || printf '%s\n' "$2" > "$folder/$1.yaml"; }

echo "The chart"
if out=$(helm lint --strict "$chart" 2>&1); then ok "helm lint"; else wrong "helm lint" "$out"; fi

echo "Without any value"
out=$(render "")
keep default "$out"
has "one server" "$out" "replicas: 1"
hasNot "no ingress" "$out" "kind: Ingress"
hasNot "no Secret of its own" "$out" "kind: Secret"
has "the file system is read-only" "$out" "readOnlyRootFilesystem: true"
has "not root" "$out" "runAsNonRoot: true"
has "a folder for temporary files" "$out" "mountPath: /tmp/letsdate"
has "which is empty at the start" "$out" "emptyDir:"
has "a volume for the data" "$out" "mountPath: /app/data"
has "that Helm never deletes" "$out" "helm.sh/resource-policy: keep"
has "the old server stops first, because of SQLite" "$out" "type: Recreate"
has "a wait before the stop" "$out" "preStop:"
has "of 5 seconds" "$out" "seconds: 5"
has "and 45 for the whole stop" "$out" "terminationGracePeriodSeconds: 45"
has "a check of the start" "$out" "startupProbe:"
has "a check before it gets requests" "$out" "path: /health/ready"
has "a check whether it hangs" "$out" "livenessProbe:"
has "no image of a stranger from Docker Hub" "$out" "imagePullPolicy: Never"

echo "Several servers with everything"
several="--set replicas=2,database.type=Postgres,cache.type=Redis,files.type=AmazonS3"
web="--set publicUrl=https://letsdate.example.com,trustedProxies[0]=10.244.0.0/16"
out=$(render "$several $web --set ingress.enabled=true,ingress.tlsSecretName=letsdate-tls,mail.host=smtp.example.com \
    --set secrets[0]=letsdate-secrets,secretFiles[0]=letsdate-key \
    --set image.repository=registry.example.com/letsdate,settings.PhotoSettings.MaxUploadSize=10000000 \
    --set env[0].name=ConnectionStrings__InternalDb,env[0].valueFrom.secretKeyRef.name=database,env[0].valueFrom.secretKeyRef.key=url")
keep several "$out"
has "a data folder for what does not have to last" "$out" "mountPath: /app/data"
has "two servers" "$out" "replicas: 2"
has "the new server starts first" "$out" "type: RollingUpdate"
hasNot "no volume that has to be kept" "$out" "kind: PersistentVolumeClaim"
has "the host of the ingress is that of publicUrl" "$out" "host: letsdate.example.com"
has "the ingress lets the pieces of a large file through" "$out" "nginx.ingress.kubernetes.io/proxy-body-size: 50m"
has "and waits for an answer" "$out" 'nginx.ingress.kubernetes.io/proxy-read-timeout: "600"'
has "and for the server to take a piece" "$out" 'nginx.ingress.kubernetes.io/proxy-send-timeout: "600"'
own=$(render "$web --set ingress.enabled=true,ingress.annotations.mine=kept --set ingress.annotations.nginx\\.ingress\\.kubernetes\\.io/proxy-body-size=200m")
has "an own size wins" "$own" "nginx.ingress.kubernetes.io/proxy-body-size: 200m"
hasNot "and stands there once" "$own" "proxy-body-size: 50m"
has "the other own annotations are kept" "$own" "mine: kept"
has "next to the times of the chart" "$own" 'nginx.ingress.kubernetes.io/proxy-read-timeout: "600"'
has "the Secret is named" "$out" "name: letsdate-secrets"
has "the Secret with files too" "$out" "secretName: letsdate-key"
has "and it becomes a folder" "$out" "mountPath: /etc/letsdate/letsdate-key"
hasNot "and not made" "$out" "kind: Secret"
has "the proxies arrive" "$out" 'HttpSettings__TrustedProxies__0: "10.244.0.0/16"'
has "the image comes from the registry" "$out" "imagePullPolicy: IfNotPresent"
has "a setting with a large number arrives" "$out" 'PhotoSettings__MaxUploadSize: "10000000"'

echo "Several servers with a shared folder"
shared="--set replicas=2,database.type=Postgres,cache.type=Redis,data.accessMode=ReadWriteMany"
out=$(render "$shared")
keep shared "$out"
has "the new server starts first" "$out" "type: RollingUpdate"
has "the volume can be shared" "$out" "ReadWriteMany"
has "each server has a log file of its own, outside of it" "$out" "Serilog__WriteTo__1__Args__path: /tmp/letsdate/Logs/log-.txt"
hasNot "no volume for the log files" "$out" "mountPath: /app/data/Logs"
out=$(render "$shared --set logs.existingClaim=my-logs")
keep logs "$out"
has "the log files of all servers can have a volume of their own" "$out" "claimName: my-logs"
has "in the folder of the log files" "$out" "mountPath: /app/data/Logs"
has "where each one has a file with the name of its pod" "$out" "Serilog__WriteTo__1__Args__path: /app/data/Logs/log-%SERVER_NAME%-.txt"
has "and the pod knows its name" "$out" "fieldPath: metadata.name"
has "an own variable stays next to it" "$(render "--set logs.existingClaim=my-logs,env[0].name=TZ,env[0].value=UTC")" "name: TZ"
has "a disk for one node makes the old server stop first" "$(render "--set database.type=Postgres")" "type: Recreate"
hasNot "a volume that exists is not made again" "$(render "--set data.existingClaim=my-disk")" "kind: PersistentVolumeClaim"

echo "What it refuses"
refuses "database.type is Sqlite: only one server can use that file" \
    "$several --set database.type=Sqlite" "$several"
refuses "cache.type is InMemory: a server would not hear of the messages" \
    "$several --set cache.type=InMemory" "$several"
refuses "data.accessMode is ReadWriteOnce: servers on other nodes could not reach the files" \
    "$shared --set data.accessMode=ReadWriteOnce" "$shared"
refuses "ingress.enabled is true, but publicUrl is empty" \
    "--set ingress.enabled=true $web --set publicUrl=" "--set ingress.enabled=true $web"
refuses "ingress.enabled is true, but trustedProxies is empty" \
    "--set ingress.enabled=true $web --set trustedProxies=null" "--set ingress.enabled=true $web"
refuses "mail.host is set, but publicUrl is empty" \
    "--set mail.host=smtp.example.com" "--set mail.host=smtp.example.com,publicUrl=https://letsdate.example.com"
refuses "Set database.type instead" \
    "--set settings.ConnectionStrings.InternalDbType=Postgres" "--set settings.ConnectionStrings.Schema=letsdate"
refuses "Set cache.type instead" \
    "--set env[0].name=cachesettings__type,env[0].value=Redis" "--set env[0].name=Serilog__MinimumLevel__Default,env[0].value=Debug"
refuses "FileStorage__AmazonS3__SecretKey is a secret" \
    "--set files.type=AmazonS3,settings.FileStorage.AmazonS3.SecretKey=x" "--set files.type=AmazonS3,settings.FileStorage.AmazonS3.BucketName=x"
refuses "ConnectionStrings__InternalDb is a secret" \
    "--set env[0].name=ConnectionStrings__InternalDb,env[0].value=x" \
    "--set env[0].name=ConnectionStrings__InternalDb,env[0].valueFrom.secretKeyRef.name=x,env[0].valueFrom.secretKeyRef.key=x"
# These come from values.schema.json, in the words of Helm.
refuses "replica" "--set replica=2" "--set replicas=1"
refuses "publicUrl" "--set publicUrl=https://example.com/letsdate" "--set publicUrl=https://letsdate.example.com"
refuses "database" "--set database.type=postgres" "--set database.type=Postgres"
refuses "secretFiles" "--set secretFiles[0]=../../app" "--set secretFiles[0]=letsdate-key"

echo "What it tells"
out=$(notes "")
says "the installation is done" "$out" "LetsDate is installed"
says "create the administrator first" "$out" "Create the administrator right after the installation, before the application is reachable"
says "how to get there" "$out" "kubectl port-forward service/letsdate 8080:80 --namespace letsdate"
saysNot "nothing about sticky sessions with one server" "$out" "STICKY SESSIONS"
says "sticky sessions with several" "$(notes "$several")" "STICKY SESSIONS"
out=$(notes "$several --set chat.transports.serverSentEvents=false,chat.transports.longPolling=false")
says "one more installation with several" "$out" "LetsDate is installed"
saysNot "but nothing about them when the chat only uses WebSockets" "$out" "STICKY SESSIONS"
says "hurry when others can reach it already" "$(notes "$web --set ingress.enabled=true")" "Do it now"
out=$(notes "$web --set ingress.enabled=true --is-upgrade")
says "the address after an update" "$out" "https://letsdate.example.com"
saysNot "and nothing about the administrator" "$out" "ADMINISTRATOR"

if [ "$failed" -gt 0 ]; then echo "$failed checks failed."; exit 1; fi
echo "All checks passed."
