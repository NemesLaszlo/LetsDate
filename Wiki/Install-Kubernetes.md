# Install on Kubernetes

Kubernetes runs containers on a group of computers, a cluster. It starts them, watches them and replaces them when one breaks. LetsDate comes with a
**chart**: a set of templates from which the tool Helm makes everything that Kubernetes needs.

Take this way when you have a cluster already, and somebody who looks after it. For a single server, [Docker](Install-Docker.md) is less work.
[Which way to take](Install.md#which-way-to-take) compares them.

- [Before you start](#before-you-start)
- [Bring the image into the cluster](#bring-the-image-into-the-cluster)
- [Install it](#install-it)
- [Create the administrator](#create-the-administrator)
- [Open it for others](#open-it-for-others)
- [Change a setting](#change-a-setting)
- [Update, backup and restore](#update-backup-and-restore)
- [Remove it](#remove-it)
- [When something goes wrong](#when-something-goes-wrong)
- [In detail](#in-detail)
- [Sources](#sources)

![What the chart makes in the cluster, with the volume, the Service and the way in](diagrams/install-kubernetes.png)

## Before you start

| What | Why |
|---|---|
| Kubernetes 1.30 or newer, and `kubectl` that may work with it | the cluster, and the tool that talks to it |
| [Helm](https://helm.sh/docs/intro/install/) 3 or 4 | installs the chart |
| Docker and Git on your computer | to build the image |
| a registry of your own, unless the cluster runs on your computer | a store for images, from which the cluster takes them |
| an ingress controller in the cluster | the proxy that lets people in. Not needed for the first try |

Get the source code:

```bash
git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
cd LetsDate
```

## Bring the image into the cluster

1. Build it, in the folder `LetsDate`:

   ```bash
   docker build -f Docker/Dockerfile -t letsdate .
   ```

2. Give it to the cluster:

   | Your cluster | Commands |
   |---|---|
   | minikube | `minikube image load letsdate:latest` |
   | kind | `kind load docker-image letsdate:latest` |
   | any other | the two below, with the name of your registry |

   ```bash
   docker tag letsdate registry.example.com/letsdate:2.0.0
   docker push registry.example.com/letsdate:2.0.0
   ```

Give each build a tag of its own, the part behind the colon. With the same tag again, the cluster goes on with the old image. Let the registry ask for
a login, so that strangers do not get your image.

## Install it

1. Make a file `my-values.yaml` in the folder `Docker/helm`. It holds only what differs from the chart. With a registry:

   ```yaml
   image:
     repository: registry.example.com/letsdate
     tag: "2.0.0"
   ```

   With minikube or kind, the file can stay empty.
2. Install, in the folder `Docker/helm`:

   ```bash
   helm install letsdate ./letsdate --namespace letsdate --create-namespace --values my-values.yaml
   ```

   A **namespace** is a part of the cluster with a name of its own. Helm answers with the next commands. This one waits until LetsDate has started:

   ```bash
   kubectl rollout status deployment/letsdate --namespace letsdate
   ```

You now have one server with SQLite and a volume of 10 GB. Nobody outside the cluster can reach it yet.

## Create the administrator

This opens a way that only your computer can use:

```bash
kubectl port-forward service/letsdate 8080:80 --namespace letsdate
```

Keep it running, open `http://localhost:8080` in Chrome, Edge or Firefox, and fill in the form, see [First start](First-Start.md). Do this before the
next step.

## Open it for others

People come in through the **ingress controller**, the proxy of the cluster. Add this to `my-values.yaml`:

```yaml
publicUrl: https://letsdate.example.com
trustedProxies: [10.244.0.0/16]
ingress:
  enabled: true
  className: traefik
  tlsSecretName: letsdate-tls
```

| Value | What to write |
|---|---|
| `publicUrl` | the address that people type |
| `trustedProxies` | the addresses of the pods of the controller. `kubectl get pods --all-namespaces --output wide` shows them. A pod gets a new address at each start, so most clusters need the range of all pods |
| `ingress.className` | one of `kubectl get ingressclass`. Empty means the default of the cluster |
| `ingress.tlsSecretName` | the Secret with the certificate. Empty when the controller has the certificate itself |

If you have the certificate as two files, this makes the Secret:

```bash
kubectl create secret tls letsdate-tls --namespace letsdate --cert=letsdate.crt --key=letsdate.key
```

Then bring the values into the cluster:

```bash
helm upgrade letsdate ./letsdate --namespace letsdate --values my-values.yaml
```

Traefik passes the chat on as installed. Other controllers need a few lines for it, under `ingress.annotations`. The file
[`values.yaml`](../Docker/helm/letsdate/values.yaml) has them ready for the controllers of F5 (NGINX), HAProxy and AWS.

Everything in the range of `trustedProxies` can claim to be any visitor. If it is the range of all pods, add a NetworkPolicy, a firewall rule inside
the cluster, that lets only the ingress controller reach LetsDate.

## Change a setting

Change `my-values.yaml` and run `helm upgrade` as above. LetsDate starts again with the new values. The most common ones have a name of their own in
the chart, and all others go under `settings`, with the names of [`appsettings.json`](../Backend/LetsDate/appsettings.json):

```yaml
mail:
  host: smtp.example.com
  senderAddress: no-reply@example.com
settings:
  Serilog:
    MinimumLevel:
      Default: Debug
```

**Passwords do not belong in this file**, because Helm keeps it where others may read it. The chart refuses the ones it recognizes. They go into a
**Secret**, an object of Kubernetes for passwords and keys:

1. Write them into a file `secrets.env`, one in each line:

   ```
   EmailSettings__User=letsdate
   EmailSettings__Password=...
   ```

2. Make the Secret, and delete the file:

   ```bash
   kubectl create secret generic letsdate-secrets --namespace letsdate --from-env-file=secrets.env
   ```

3. Name it in `my-values.yaml`, and run `helm upgrade`:

   ```yaml
   secrets: [letsdate-secrets]
   ```

When only the Secret has changed, start the servers again:

```bash
kubectl rollout restart deployment/letsdate --namespace letsdate
```

## Update, backup and restore

Build the new version with a new tag, push it, write the tag into `my-values.yaml` and run `helm upgrade`. Make a backup first.
[Upgrade and backup](Upgrade-and-Backup.md) has the commands.

## Remove it

```bash
helm uninstall letsdate --namespace letsdate
```

The volume with the data stays. This deletes it. **The database and the pictures are gone then, and nothing brings them back:**

```bash
kubectl delete pvc letsdate-data --namespace letsdate
```

## When something goes wrong

These two say why LetsDate does not start. The sentences of LetsDate itself are on [When it does not start](Install.md#when-it-does-not-start):

```bash
kubectl describe pods --selector app.kubernetes.io/instance=letsdate --namespace letsdate
kubectl logs deployment/letsdate --namespace letsdate
```

| What you see | What to do |
|---|---|
| `The chart refuses these values:` | nothing was changed. Below it is a line for each problem, with what to set instead |
| `ErrImageNeverPull` | the image is not in the cluster. Load it as [above](#bring-the-image-into-the-cluster), or write your registry into `image.repository` |
| `ImagePullBackOff` | the cluster cannot get the image from the registry: a wrong name or tag, or a missing login, see `image.pullSecrets` |
| the pod stays `Pending` | often there is no storage for the volume. `kubectl get storageclass` shows what the cluster has. The value is `data.storageClass` |
| after an update, the old version still runs | the tag was the same as before |
| the chat connects again and again | the lines for your controller are missing, or with several servers the sticky sessions |

Some of the lines behind `The chart refuses these values:`

| The line begins with | Why |
|---|---|
| `replicas is 2, but database.type is Sqlite` | only one server can use this file |
| `ingress.enabled is true, but publicUrl is empty` | LetsDate has to know its address |
| `ingress.enabled is true, but trustedProxies is empty` | all visitors would look like one, and wrong passwords of one would lock out the others |
| `mail.host is set, but publicUrl is empty` | the links in the mails begin with it |
| `DatabaseSettings__ConnectionString is a secret` | it belongs into a Secret |

## In detail

### What the chart makes

| Object | Name | What it is |
|---|---|---|
| Deployment | `letsdate` | the servers, one as shipped |
| Service | `letsdate` | the address inside the cluster, port 80 |
| ConfigMap | `letsdate` | the settings that are no secret |
| PersistentVolumeClaim | `letsdate-data` | the volume with the database and the pictures |
| Ingress | `letsdate` | the way in, only with `ingress.enabled` |

They are called like the installation, the first `letsdate` in `helm install`.

### The most important values

| Value | Default | Description |
|---|---|---|
| `replicas` | `1` | the number of servers |
| `database.type` | `Sqlite` | `Sqlite`, `Postgres`, `SqlServer` or `MySql`. The last three need `DatabaseSettings__ConnectionString` in a Secret |
| `cache.type` | `InMemory` | `InMemory` or `Redis` |
| `files.type` | `Physical` | where the pictures are. `Physical` is the volume |
| `data.size` | `10Gi` | the size of the volume. It can grow later if the storage allows it, and never shrink |
| `data.storageClass` | empty | the kind of storage. SQLite needs a disk and breaks on a network share |
| `data.accessMode` | `ReadWriteOnce` | `ReadWriteMany` for several servers that share the volume |
| `resources` | 100m, 256Mi, at most 1Gi | processor and memory that are kept free, and the most memory it gets |
| `startSeconds` | `600` | how long a start may take. Raise it before the update of a very large database |

[`values.yaml`](../Docker/helm/letsdate/values.yaml) explains all of them.

### Several servers

They need a database server, Redis and a file store that all of them reach. The chart refuses values that do not fit together. It cannot see whether
your ingress controller has sticky sessions, so check that yourself. [Several servers](Several-Servers.md) explains why, and `values.yaml` has the
lines under `service.annotations` and `ingress.annotations`.

### What happens at a change

With SQLite, or with a volume for one node, Kubernetes stops the old server before it starts the new one, and LetsDate is away for a moment. Otherwise
the new server starts first.

### A certificate for the login keys

LetsDate keeps the keys that protect the login cookies in the database. If you want them encrypted there, give it a certificate:

```bash
kubectl create secret generic letsdate-key --namespace letsdate --from-file=key.pfx
```

```yaml
secretFiles: [letsdate-key]
settings:
  LoginSettings:
    KeyCertificate:
      Path: /etc/letsdate/letsdate-key/key.pfx
```

The password of the file goes into your Secret as `LoginSettings__KeyCertificate__Password`. Keep a copy of the certificate with your backup.

### The Gateway API

If your cluster uses the Gateway API and no Ingress, leave `ingress.enabled` at `false`, set `publicUrl` and `trustedProxies` all the same, and write
an HTTPRoute that leads to the Service.

## Sources

- [Using Helm](https://helm.sh/docs/intro/using_helm/)
- Kubernetes: [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/),
  [volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/),
  [network policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/)
