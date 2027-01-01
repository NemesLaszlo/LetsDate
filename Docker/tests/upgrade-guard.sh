#!/usr/bin/env bash
# Checks with Helm itself that no upgrade deletes a volume claim or the namespace, that helm uninstall keeps them, and that the random password of the
# built-in database stays the same.
# Helm talks to fake_api.py, a stand-in for the Kubernetes API on this computer. It gets its own kubeconfig and its own
# home folder, so it can never reach a real cluster. No pod starts.
#
# Usage: bash Docker/tests/upgrade-guard.sh
# Needs Helm 3 or 4, curl and Python 3. The first installation uses this chart without its keep annotations, like a release
# of an older chart. OLD_CHART=<folder> uses a real older chart instead.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
# helm.exe and python.exe on Windows want Windows paths
native() { if command -v cygpath > /dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi; }
python="$(command -v python3 || command -v python)"
"$python" -c 'import sys; sys.exit(sys.version_info < (3, 6))' 2> /dev/null || python="$(command -v python)"

namespace=letsdate-namespace
db_claim=postgres-data-claim
files_claim=filestore-claim
base=(--set app.image=example/app:1)
files_on=(--set app.fileStorage.persistence.enabled=true)
files_key=app.fileStorage.persistence

chart="$(native "$here/../kubernetes-helm-chart")"
work="$(native "$(mktemp -d)")"
server=""
trap '[ -z "$server" ] || kill "$server" 2> /dev/null; rm -rf "$work"' EXIT
export HOME="$work" USERPROFILE="$work" APPDATA="$work" TEMP="$work" KUBECACHEDIR="$work/cache"
unset KUBECONTEXT HELM_KUBECONTEXT HELM_NAMESPACE HELM_DRIVER

passed=0
failed=0
ok() { passed=$((passed + 1)); echo "ok    $1"; }
not_ok() { failed=$((failed + 1)); echo "FAIL  $1${2:+: $2}"; }

old="$work/old"
cp -r "${OLD_CHART:-$chart}" "$old"
grep -rl 'resource-policy: keep' "$old/templates" --include='*.yaml' | while read -r file; do
    sed -i '/helm.sh\/resource-policy: keep/d; s/^  annotations:$/  annotations: {}/' "$file"
done

"$python" "$(native "$here/fake_api.py")" "$work/port" &
server=$!
for _ in $(seq 1 50); do [ -s "$work/port" ] && break; sleep 0.2; done
[ -s "$work/port" ] || { echo "the stand-in for the Kubernetes API did not start"; exit 1; }
address="http://127.0.0.1:$(cat "$work/port")"
export KUBECONFIG="$work/kubeconfig"
cat > "$KUBECONFIG" << EOF
apiVersion: v1
kind: Config
clusters: [{ name: stand-in, cluster: { server: "$address" } }]
users: [{ name: tester, user: {} }]
contexts: [{ name: stand-in, context: { cluster: stand-in, user: tester } }]
current-context: stand-in
EOF

api() { curl -s --noproxy '*' "$address$1"; }
# Helm 4 writes the objects of a new release in another way ("server-side apply"). An old release keeps the way of Helm 3.
old_way=()
case "$(helm version --short)" in v4*) old_way=(--server-side=false) ;; esac
run_helm() { helm "$@" > "$work/output" 2>&1; }
install_old() { # <helm argument>...    a fresh cluster with a release of the old chart
    api /_reset > /dev/null
    run_helm install shop "$old" ${old_way[@]+"${old_way[@]}"} --disable-openapi-validation "${base[@]}" "$@" || not_ok "install the old chart" "$(cat "$work/output")"
}
upgrade() { run_helm upgrade shop "$chart" --disable-openapi-validation "${base[@]}" "$@"; }
claim() { api "/api/v1/namespaces/$namespace/persistentvolumeclaims/$1"; }
live() { case "$1" in namespace) api "/api/v1/namespaces/$namespace" ;; *) claim "$1" ;; esac; }
there() { live "$1" | grep -q '"uid"'; }
kept() { live "$1" | grep -q '"helm.sh/resource-policy": "keep"'; }

accepts() { # <description> <helm argument>...
    local description=$1
    shift
    if upgrade "$@"; then ok "$description"; else not_ok "$description" "$(cat "$work/output")"; fi
}
refuses() { # <description> <part of the message> <helm argument>...    and nothing may have changed
    local description=$1 message=$2 before
    shift 2
    before=$(api /_writes)
    if upgrade "$@"; then
        not_ok "refuses: $description" "it was accepted"
    elif ! grep -Fq -- "$message" "$work/output"; then
        not_ok "refuses: $description" "another message: $(cat "$work/output")"
    elif [ "$(api /_writes)" != "$before" ]; then
        not_ok "refuses: $description" "objects changed"
    else
        ok "refuses: $description"
    fi
}
mark() { # <path of the object>    what kubectl annotate does
    curl -s --noproxy '*' -X PATCH -d '{"metadata":{"annotations":{"helm.sh/resource-policy":"keep"}}}' "$address$1" > /dev/null
}
is_there() { if there "$1"; then ok "$1 is there $2"; else not_ok "$1 is there $2"; fi; }

echo "== switches that delete data, straight from the old chart"
install_old "${files_on[@]}"
refuses "internalDatabase.skipDeployment" "delete the volume claim $db_claim" "${files_on[@]}" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true
refuses "internalDatabase.persistence.enabled=false" "delete the volume claim $db_claim" "${files_on[@]}" --set internalDatabase.persistence.enabled=false
refuses "internalDatabase.persistence.existingClaim" "delete the volume claim $db_claim" "${files_on[@]}" --set internalDatabase.persistence.existingClaim=mine
refuses "the claim of the chart as existingClaim" "delete the volume claim $db_claim" "${files_on[@]}" --set internalDatabase.persistence.existingClaim=$db_claim
refuses "$files_key.enabled=false" "delete the volume claim $files_claim" "${files_on[@]}" --set $files_key.enabled=false
refuses "$files_key.existingClaim" "delete the volume claim $files_claim" "${files_on[@]}" --set $files_key.existingClaim=mine
refuses "installNameSpace=false" "delete the namespace $namespace" "${files_on[@]}" --set installNameSpace=false
refuses "another Deployment name together with the switch" "delete the volume claim $db_claim" "${files_on[@]}" \
    --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true,advanced.db.deploymentName=renamed
accepts "a dry run on the client is not refused" "${files_on[@]}" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true --dry-run

echo "== first the same values, then the switch"
accepts "upgrade with the same values" "${files_on[@]}"
if kept namespace; then not_ok "a namespace from an older chart is left as it is"; else ok "a namespace from an older chart is left as it is"; fi
refuses "installNameSpace=false after it" "delete the namespace $namespace" "${files_on[@]}" --set installNameSpace=false
accepts "upgrade with keepNameSpace: true" "${files_on[@]}" --set keepNameSpace=true
for object in namespace $db_claim $files_claim; do
    if kept "$object"; then ok "$object is marked to be kept"; else not_ok "$object is marked to be kept"; fi
done
accepts "then every switch at once" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true,$files_key.enabled=false,installNameSpace=false
for object in namespace $db_claim $files_claim; do is_there "$object" "after the switches"; done
accepts "the next upgrade with the switches" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true,$files_key.enabled=false,installNameSpace=false
accepts "back to the first values" "${files_on[@]}"

echo "== marked by hand, then the switch"
install_old "${files_on[@]}"
mark "/api/v1/namespaces/$namespace/persistentvolumeclaims/$db_claim"
accepts "an external database straight from the old chart" "${files_on[@]}" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true
is_there $db_claim "after the switch"

echo "== a user who may not change the namespace"
install_old "${files_on[@]}"
api "/_deny?verb=patch&resource=namespaces" > /dev/null
accepts "the first upgrade, without a new setting" "${files_on[@]}"
accepts "the next upgrade" "${files_on[@]}"
accepts "keepNameSpace: false" "${files_on[@]}" --set keepNameSpace=false
# Helm changes everything else and then calls the upgrade failed.
if upgrade "${files_on[@]}" --set keepNameSpace=true; then
    not_ok "keepNameSpace: true reports the missing right" "it was accepted"
elif grep -Fq 'cannot patch resource "namespaces"' "$work/output"; then
    ok "keepNameSpace: true reports the missing right"
else
    not_ok "keepNameSpace: true reports the missing right" "another message: $(cat "$work/output")"
fi
accepts "without the setting again" "${files_on[@]}"
install_old "${files_on[@]}"
mark "/api/v1/namespaces/$namespace"
api "/_deny?verb=patch&resource=namespaces" > /dev/null
accepts "the first upgrade, when the namespace was marked before it" "${files_on[@]}"
if kept namespace; then ok "the mark stays"; else not_ok "the mark stays"; fi
api /_allow > /dev/null
run_helm uninstall shop || not_ok "uninstall" "$(cat "$work/output")"
is_there namespace "after helm uninstall, because it was marked by hand"

echo "== upgrades that worked before still work"
install_old "${files_on[@]}" --set internalDatabase.persistence.enabled=false
accepts "a database without a volume" "${files_on[@]}" --set internalDatabase.persistence.enabled=false
install_old "${files_on[@]}" --set internalDatabase.persistence.existingClaim=mine,$files_key.existingClaim=mine
accepts "claims of the operator" "${files_on[@]}" --set internalDatabase.persistence.existingClaim=mine,$files_key.existingClaim=mine
accepts "claims of the operator, then an external database" "${files_on[@]}" --set secrets.envFromSecret=mine,internalDatabase.skipDeployment=true,$files_key.existingClaim=mine
no_data=(--set "secrets.envFromSecret=mine,internalDatabase.skipDeployment=true,$files_key.enabled=false")
install_old "${no_data[@]}"
api "/_deny?verb=get&resource=persistentvolumeclaims" > /dev/null
accepts "no volumes, and no right to read claims" "${no_data[@]}"

echo "== a namespace that the operator created"
own_namespace() { # <namespace of the release>
    api /_reset > /dev/null
    curl -s --noproxy '*' -d "{\"apiVersion\":\"v1\",\"kind\":\"Namespace\",\"metadata\":{\"name\":\"$namespace\"}}" "$address/api/v1/namespaces" > /dev/null
    run_helm install shop "$old" -n "$1" ${old_way[@]+"${old_way[@]}"} --disable-openapi-validation "${base[@]}" --set installNameSpace=false \
        || not_ok "install into an own namespace" "$(cat "$work/output")"
}
own_namespace "$namespace"
api "/_deny?verb=get&resource=namespaces" > /dev/null
accepts "the release in the same namespace, and no right to read it" -n "$namespace" --set installNameSpace=false
own_namespace default
accepts "the release in another namespace" --set installNameSpace=false
api "/_deny?verb=get&resource=namespaces" > /dev/null
# The one case that needs a right it did not need before: see "Keeping the data" in Wiki/Install-Kubernetes.md.
refuses "the release in another namespace, and no right to read the namespace" 'cannot get resource "namespaces"' --set installNameSpace=false

echo "== uninstall and install again"
api /_reset > /dev/null
run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" "${files_on[@]}" || not_ok "install" "$(cat "$work/output")"
accepts "an upgrade of a new installation keeps the mark" "${files_on[@]}"
run_helm uninstall shop || not_ok "uninstall" "$(cat "$work/output")"
for object in namespace $db_claim $files_claim; do is_there "$object" "after helm uninstall"; done
if api "/apis/apps/v1/namespaces/$namespace/deployments" | grep -q '"uid"'; then not_ok "the Deployments are gone"; else ok "the Deployments are gone"; fi
if run_helm install other "$chart" --disable-openapi-validation "${base[@]}" "${files_on[@]}"; then
    not_ok "another release name is refused"
else
    ok "another release name is refused"
fi
if run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" "${files_on[@]}"; then
    ok "the same release name takes the data over"
else
    not_ok "the same release name takes the data over" "$(cat "$work/output")"
fi

echo "== the password of the built-in database"
secret=/api/v1/namespaces/$namespace/secrets/db-login
password() { api "$secret" | sed -n 's/.*"POSTGRES_PASSWORD": "\([^"]*\)".*/\1/p' | base64 -d; }
same_password() { # <description>
    if [ -n "$first" ] && [ "$(password)" = "$first" ]; then ok "$1"; else not_ok "$1" "another password, or none"; fi
}
api /_reset > /dev/null
run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" || not_ok "install" "$(cat "$work/output")"
first=$(password)
if [[ "$first" =~ ^[A-Za-z0-9]{32}$ ]]; then ok "a random one with 32 characters"; else not_ok "a random one with 32 characters"; fi
accepts "an upgrade"
same_password "the password is the same after it"
run_helm uninstall shop || not_ok "uninstall" "$(cat "$work/output")"
same_password "and after helm uninstall"
run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" || not_ok "install again" "$(cat "$work/output")"
same_password "and after the next installation"
curl -s --noproxy '*' -X DELETE "$address$secret" > /dev/null
refuses "a new password for a database that exists already" "not the Secret db-login with its password"
accepts "the old password in the values" --set-string internalDatabase.settings.password="$first"
same_password "it is the old one again"
accepts "without it in the values again"
same_password "and it stays"
api /_reset > /dev/null
run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" || not_ok "install into a new cluster" "$(cat "$work/output")"
if [ -n "$(password)" ] && [ "$(password)" != "$first" ]; then ok "another installation has another password"; else not_ok "another installation has another password"; fi
run_helm uninstall shop || not_ok "uninstall" "$(cat "$work/output")"

echo "== Gateway API"
# A fresh cluster with the chart. Another appsettings.json has the address and the proxies that a route needs.
api /_reset > /dev/null
run_helm install shop "$chart" --disable-openapi-validation "${base[@]}" "${files_on[@]}" || not_ok "install" "$(cat "$work/output")"
sed -e 's/"PublicUrl": ""/"PublicUrl": "https:\/\/shop.example.com"/' -e 's/"TrustedProxies": \[\]/"TrustedProxies": ["10.244.0.0\/16"]/' \
    "$chart/appsettings.json" > "$work/web.json"
route=(--set-file "appSettings=$work/web.json" --set "advanced.gateway.enabled=true,advanced.gateway.parentRefs[0].name=public")
refuses "a route without the Gateway API in the cluster" "the Gateway API is not installed in this cluster" "${files_on[@]}" "${route[@]}"
api /_gateway > /dev/null
rm -rf "$KUBECACHEDIR"
accepts "a route with the Gateway API" "${files_on[@]}" "${route[@]}"

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
