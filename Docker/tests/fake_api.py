"""A small stand-in for the Kubernetes API server: enough for helm install, upgrade and uninstall without a cluster.

It keeps the objects in memory, starts no pods and validates nothing. Used by upgrade-guard.sh.
Usage: python3 fake_api.py <file for the port number>

Control paths of the tests:
  /_reset                          forget all objects and rules
  /_deny?verb=get&resource=NAME    answer 403 to this verb on this resource, as RBAC does
  /_allow                          forget the 403 rules
  /_gateway                        add the Gateway API to the known API versions
  /_writes                         number of changes to other objects than the release records of Helm
"""
import json
import sys
import uuid
from base64 import b64encode
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

RESOURCES = {
    "v1": {"namespaces": "Namespace", "secrets": "Secret", "services": "Service", "configmaps": "ConfigMap",
           "serviceaccounts": "ServiceAccount", "persistentvolumeclaims": "PersistentVolumeClaim"},
    "apps/v1": {"deployments": "Deployment"},
    "networking.k8s.io/v1": {"ingresses": "Ingress", "networkpolicies": "NetworkPolicy"},
}
GATEWAY = "gateway.networking.k8s.io/v1"
VERBS = ["create", "delete", "get", "list", "patch", "update", "watch"]
state = {"objects": {}, "deny": set(), "gateway": False, "writes": 0, "applied": {}}


def versions():
    known = dict(RESOURCES)
    if state["gateway"]:
        known[GATEWAY] = {"httproutes": "HTTPRoute"}
    return known


def merge(target, patch):
    """A JSON merge patch. Lists are replaced, which is enough for what the chart changes."""
    for key, value in patch.items():
        if key.startswith("$"):
            continue
        if value is None:
            target.pop(key, None)
        elif isinstance(value, dict) and isinstance(target.get(key), dict):
            merge(target[key], value)
        else:
            target[key] = value
    return target


def remove_dropped(target, before, now):
    """Server-side apply, which Helm 4 uses: a field that was in the last apply and is not in this one goes away."""
    for key, value in before.items():
        if key not in now:
            target.pop(key, None)
        elif isinstance(value, dict) and isinstance(now[key], dict) and isinstance(target.get(key), dict):
            remove_dropped(target[key], value, now[key])


def fields(data):
    """The fields of a protobuf message that are texts, bytes or messages, as (number, bytes). Numbers in between are skipped."""
    position = 0

    def varint():
        nonlocal position
        value = shift = 0
        while True:
            byte = data[position]
            position += 1
            value |= (byte & 127) << shift
            shift += 7
            if byte < 128:
                return value

    while position < len(data):
        key = varint()
        length = varint()
        if key & 7 == 2:
            yield key >> 3, data[position:position + length]
            position += length


def read_secret(data):
    """A Secret in the protobuf form of Kubernetes. Helm 3.19 and newer stores its release records like that, and everything else as JSON."""
    entry = lambda item: (item[1].decode(), item[2])
    secret = dict(fields(dict(fields(data[4:]))[2]))  # without "k8s\0" and the envelope
    metadata = {"labels": {}}
    for number, value in fields(secret[1]):
        if number in (1, 3):
            metadata["name" if number == 1 else "namespace"] = value.decode()
        elif number == 11:
            key, label = entry(dict(fields(value)))
            metadata["labels"][key] = label.decode()
    key, content = entry(dict(fields(secret[2])))
    return {"apiVersion": "v1", "kind": "Secret", "metadata": metadata, "type": secret[3].decode(),
            "data": {key: b64encode(content).decode()}}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def refuse(self, code, reason, message):
        self.reply(code, {"kind": "Status", "apiVersion": "v1", "status": "Failure", "reason": reason,
                          "message": message, "code": code})

    def discovery(self, path):
        known = versions()
        if path == "/version":
            return {"major": "1", "minor": "31", "gitVersion": "v1.31.0"}
        if path == "/api":
            return {"kind": "APIVersions", "versions": ["v1"]}
        if path == "/apis":
            groups = []
            for version in known:
                if "/" in version:
                    entry = {"groupVersion": version, "version": version.split("/")[1]}
                    groups.append({"name": version.split("/")[0], "versions": [entry], "preferredVersion": entry})
            return {"kind": "APIGroupList", "apiVersion": "v1", "groups": groups}
        for version, resources in known.items():
            if path == ("/apis/" if "/" in version else "/api/") + version:
                return {"kind": "APIResourceList", "apiVersion": "v1", "groupVersion": version, "resources": [
                    {"name": name, "singularName": "", "namespaced": name != "namespaces", "kind": kind, "verbs": VERBS}
                    for name, kind in resources.items()]}
        return None

    def handle_request(self, verb):
        url = urlsplit(self.path)
        query = parse_qs(url.query)
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else None
        if body and verb != "delete":
            body = read_secret(body) if body.startswith(b"k8s\0") else json.loads(body)
        if url.path == "/_reset":
            state.update(objects={}, deny=set(), gateway=False, writes=0, applied={})
            return self.reply(200, {})
        if url.path == "/_deny":
            state["deny"].add((query["verb"][0], query["resource"][0]))
            return self.reply(200, {})
        if url.path == "/_allow":
            state["deny"] = set()
            return self.reply(200, {})
        if url.path == "/_gateway":
            state["gateway"] = True
            return self.reply(200, {})
        if url.path == "/_writes":
            return self.reply(200, state["writes"])
        found = self.discovery(url.path)
        if found is not None:
            return self.reply(200, found)

        # /api/v1/namespaces/x/secrets/y, /apis/apps/v1/namespaces/x/deployments/y, /api/v1/namespaces/x
        parts = url.path.strip("/").split("/")
        version, rest = (parts[1], parts[2:]) if parts[0] == "api" else ("/".join(parts[1:3]), parts[3:])
        namespace = ""
        if len(rest) > 2 and rest[0] == "namespaces":
            namespace, rest = rest[1], rest[2:]
        resource, name = rest[0] if rest else "", rest[1] if len(rest) > 1 else ""
        if resource not in versions().get(version, {}):
            return self.refuse(404, "NotFound", "the server could not find the requested resource")
        if verb == "get" and not name:
            verb = "list"
        if (verb, resource) in state["deny"]:
            return self.refuse(403, "Forbidden", f'{resource} "{name}" is forbidden: User "tester" cannot {verb} '
                                                 f'resource "{resource}" in the namespace "{namespace or name}"')
        objects = state["objects"]
        if verb == "list":
            wanted = [part.split("=", 1) for part in query.get("labelSelector", [""])[0].split(",") if "=" in part]
            items = [o for (r, n, _), o in objects.items() if r == resource and n == namespace
                     and all(o["metadata"].get("labels", {}).get(k) == v for k, v in wanted)]
            return self.reply(200, {"kind": versions()[version][resource] + "List", "apiVersion": version,
                                    "metadata": {}, "items": items})
        if verb == "create":
            name = body["metadata"]["name"]
        key = (resource, namespace, name)
        applied = "apply-patch" in (self.headers.get("Content-Type") or "")
        if applied:
            if key in objects:
                remove_dropped(objects[key], state["applied"].get(key, {}), body)
            else:
                verb = "create"
            state["applied"][key] = json.loads(json.dumps(body))
        if verb == "create" and key in objects:
            return self.refuse(409, "AlreadyExists", f'{resource} "{name}" already exists')
        if verb != "create" and key not in objects:
            return self.refuse(404, "NotFound", f'{resource} "{name}" not found')
        if verb != "get" and resource != "secrets":
            state["writes"] += 1
        if verb == "create":
            body["metadata"].update(uid=str(uuid.uuid4()), resourceVersion="1")
            if namespace:
                body["metadata"]["namespace"] = namespace
            objects[key] = body
        elif verb == "update":
            objects[key] = body
        elif verb == "patch":
            merge(objects[key], body)
        elif verb == "delete":
            gone = objects.pop(key)
            state["applied"].pop(key, None)
            if resource == "namespaces":
                for other in [k for k in objects if k[1] == name]:
                    del objects[other]
            return self.reply(200, gone)
        if resource == "secrets":
            # A Secret takes plain text in stringData, and only shows it in data, as base64.
            plain = objects[key].pop("stringData", {})
            objects[key].setdefault("data", {}).update({k: b64encode(v.encode()).decode() for k, v in plain.items()})
        self.reply(201 if verb == "create" else 200, objects[key])

    def do_GET(self):
        self.handle_request("get")

    def do_POST(self):
        self.handle_request("create")

    def do_PUT(self):
        self.handle_request("update")

    def do_PATCH(self):
        self.handle_request("patch")

    def do_DELETE(self):
        self.handle_request("delete")


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        """Helm drops its connections when it ends. That is no error here."""


server = Server(("127.0.0.1", 0), Handler)
with open(sys.argv[1], "w", encoding="ascii") as port_file:
    port_file.write(str(server.server_port))
server.serve_forever()
