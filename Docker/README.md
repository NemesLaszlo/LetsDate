# Docker and Kubernetes

This folder has everything to run LetsDate in containers. A **container** is a program that runs shut off from the rest of the computer, with
everything it needs in one package, the **image**. Nobody publishes an image of LetsDate, so you build it from the source code with the `Dockerfile`
here.

There are two ways, and both run the same image:

- **Docker** runs it on one computer or server. Take this one if you are not sure.
- **Kubernetes** runs it on a group of computers, a cluster, and replaces what breaks. Take it when you have a cluster already.

This page is the reference for the files: what each one is for, and what every value does. The guides in the wiki lead through an installation from
the beginning to the end, and explain the background: [Docker](../Wiki/Install-Docker.md) and [Kubernetes](../Wiki/Install-Kubernetes.md).

- [What is in this folder](#what-is-in-this-folder)
- [Docker](#docker)
- [Kubernetes](#kubernetes)
  - [What you need](#what-you-need)
  - [Install it step by step](#install-it-step-by-step)
  - [Built-in or your own](#built-in-or-your-own)
  - [Every value](#every-value)
  - [The settings of the application](#the-settings-of-the-application)
  - [What the chart refuses](#what-the-chart-refuses)
  - [Upgrade](#upgrade)
  - [Uninstall, and what stays](#uninstall-and-what-stays)
  - [Test the chart](#test-the-chart)

## What is in this folder

| File or folder | What it is for |
|---|---|
| `Dockerfile` | how the image is built, for both ways |
| `compose.yaml`, `run.sh`, `run.ps1` | LetsDate on one computer, and the scripts that start it on Linux, macOS and Windows |
| `compose.demo.yaml` | adds invented members and pictures, for a look around |
| `compose.cluster.yaml`, `traefik/` | two servers with a proxy, PostgreSQL, Redis and a file store on one computer, to try out [several servers](../Wiki/Several-Servers.md) |
| `smoke.sh` | checks the two servers of `compose.cluster.yaml`: that they answer, and that one goes on when the other stops |
| `kubernetes-helm-chart/` | the chart for Kubernetes |
| `tests/` | the tests of the chart. They need no cluster |

Your own files never go into version control: `.env`, `settings.env`, `secrets.env` and everything in `kubernetes-helm-chart/` that begins with `my-`.

## Docker

In this folder:

```bash
./run.sh        # Linux, macOS, Git Bash
./run.ps1       # PowerShell on Windows
```

This builds the image, starts LetsDate, and prints its address, `http://localhost:5100`. Only the computer itself can open it. The settings, the
data, the proxy and the update are explained in [Install with Docker](../Wiki/Install-Docker.md).

## Kubernetes

A **chart** is a set of templates from which the tool **Helm** makes everything that Kubernetes needs: the servers, their address inside the
cluster, the volumes for the data. You write down what you want in two files, and Helm does the rest.

![What the chart makes in the cluster: the servers, the database, the cache, the volumes and the way in](../Wiki/diagrams/install-kubernetes.png)

*Above is the way in, below what LetsDate works with. PostgreSQL and Redis come with the chart, and can be replaced with your own.*

| File in `kubernetes-helm-chart/` | What is in it |
|---|---|
| `values.yaml` | what belongs to Kubernetes. [Every value](#every-value) is explained below |
| `appsettings.json` | the settings of LetsDate, set up for Kubernetes |
| `values.schema.json` | the form of each value. Helm refuses a misspelled name with it |
| `templates/` | what Helm makes of the values. You do not have to change anything here |

### What you need

- **Kubernetes 1.30 or newer**, and `kubectl` that may work with it. `kubectl version` shows the version of the cluster.
- **Helm.** Take version 4, because Helm 3 gets [no security fixes after February 10, 2027](https://helm.sh/blog/helm-v3-end-of-life). The chart works
  with both. Each Helm 4 fits [certain versions of Kubernetes](https://helm.sh/docs/topics/version_skew/): 4.3 fits 1.34 to 1.37, and 4.2 fits
  1.33 to 1.36.
- **Docker** on your computer, to build the image.
- **A registry of your own**, a store for images, unless the cluster runs on your computer.
- **A storage class**, which creates the volumes. `kubectl get storageclass` has to show one with `(default)`.

### Install it step by step

Run these commands in the folder `Docker/kubernetes-helm-chart`. The [guide](../Wiki/Install-Kubernetes.md) has the same way with all choices.

1. **Build the image and push it to your registry.** With a cluster on your computer, `minikube image load` or `kind load docker-image` takes the
   place of the push:

   ```bash
   docker build -f ../Dockerfile -t registry.example.com/letsdate:2.0.0 ../..
   docker push registry.example.com/letsdate:2.0.0
   ```

2. **Make your two files.** `my-values.yaml` holds only what differs from `values.yaml`, and `my-appsettings.json` is a complete copy:

   ```bash
   cp appsettings.json my-appsettings.json
   ```

   ```yaml
   # my-values.yaml
   app:
     image: registry.example.com/letsdate:2.0.0
   ```

3. **Install:**

   ```bash
   helm install letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
   ```

   Helm answers with `STATUS: deployed` and the next commands. If it says `The chart refuses these values:` instead, nothing was changed, and each
   line below says what to set.
4. **Wait until it runs.** The first start takes a minute or two, because PostgreSQL creates its database first:

   ```bash
   kubectl rollout status deployment/letsdate-deployment -n letsdate-namespace
   ```

   It ends with `successfully rolled out`.
5. **Create the administrator, before anybody else can open the page.** This makes a way that only your computer can use. Keep it running, and open
   `http://localhost:8080`:

   ```bash
   kubectl port-forward service/letsdate 8080:80 -n letsdate-namespace
   ```

6. **Open it for others**, with an Ingress or a Gateway and HTTPS: [Step 7 of the guide](../Wiki/Install-Kubernetes.md#step-7-open-it-for-others).

### Built-in or your own

![On the left LetsDate with the PostgreSQL and the Redis of the chart, on the right with services outside of the cluster](../Wiki/diagrams/kubernetes-database-choice.png)

*As shipped, the cluster has everything. With services of your own, somebody else looks after the data.*

| | Built-in | Your own |
|---|---|---|
| Database | PostgreSQL, one pod with a volume. It is away for a moment when it moves to another node, and you make the backups | PostgreSQL, SQL Server or MySQL, on a server or as a service of your cloud |
| Cache | Redis, one pod without a volume, because nothing in it has to last | any Redis |
| Pictures | a volume that one node can use | Amazon S3, Azure Blob Storage, MinIO, Google Cloud Storage, Box or SharePoint |
| Good for | trying it out, small groups | when it has to run all the time, and for several servers |

The built-in parts need no setting. This is for a database, a Redis and an S3 bucket of your own:

```yaml
# my-values.yaml
app:
  image: registry.example.com/letsdate:2.0.0
  fileStorage:
    persistence:
      enabled: false
internalDatabase:
  skipDeployment: true
cacheSystem:
  skipDeployment: true
secrets:
  envFromSecret: letsdate-secrets
```

In `my-appsettings.json`, set `ConnectionStrings.InternalDbType` to the kind of the database, and `FileStorage.Type` to `AmazonS3` with the name of the
bucket. The connection strings and the keys go into the Secret `letsdate-secrets`:

```bash
# secrets.env, one line for each setting, with two underscores for each level
ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...;SSL Mode=Require
CacheSettings__RedisCacheSettings__Configuration=redis.example.com:6380,password=...,ssl=true
FileStorage__AmazonS3__SecretKey=...
```

```bash
kubectl create namespace letsdate-namespace
kubectl create secret generic letsdate-secrets -n letsdate-namespace --from-env-file=secrets.env
```

Because the namespace is there before the installation now, `my-values.yaml` also needs `installNameSpace: false`.

### Every value

Each of them is in `values.yaml`, with a short comment. Write only those into `my-values.yaml` that you change. A name such as `app.fileStorage.persistence.size`
means levels in the file:

```yaml
app:
  fileStorage:
    persistence:
      size: 50Gi
```

#### Namespace

| Value | Default | What it does |
|---|---|---|
| `nameSpace` | `letsdate-namespace` | the namespace, a part of the cluster with a name of its own. Do not change it later: LetsDate would start in the new one with empty volumes |
| `installNameSpace` | `true` | whether the chart creates the namespace. `false` when it exists already, for example because you created Secrets in it first |
| `keepNameSpace` | empty | whether `helm uninstall` leaves the namespace, and the volumes in it. Empty: yes for a new one, and an upgrade does not change an existing one. `true`: an upgrade marks it too, which needs the right to change namespaces. With `false`, `helm uninstall` **deletes the namespace with all data** |

#### Images

| Value | Default | What it does |
|---|---|---|
| `app.image` | `letsdate:latest` | the image that you built. Example: `registry.example.com/letsdate:2.0.0`. A name without a registry is never downloaded, so it has to be in the cluster already. Give each build a new tag, otherwise the cluster goes on with the old one |
| `internalDatabase.image` | `postgres:19-alpine` | PostgreSQL, and the step that waits for it. A new major version cannot read the old data, see [the guide](../Wiki/Install-Kubernetes.md#update-the-built-in-postgresql) |
| `cacheSystem.image` | `redis:8-alpine` | Redis |
| `busyboxImage` | `busybox:1.38.0` | two small steps before the start |
| `global.imagePullPolicy` | `IfNotPresent` | when a node downloads an image. `IfNotPresent`: once. `Always`: asks the registry at each start, which then has to be reachable |
| `global.imagePullSecrets` | none | the Secrets with the login of your registry. Example: `[registry-login]` |

#### The application

| Value | Default | What it does |
|---|---|---|
| `app.replicationFactor` | `1` | the number of servers. More than one needs shared files and sticky sessions, see [Several servers](../Wiki/Several-Servers.md#kubernetes) |
| `app.serviceType` | `ClusterIP` | who reaches the Service. `ClusterIP`: only the cluster. `NodePort`: also a port of every node. `LoadBalancer`: also an address of your platform. The last two have no HTTPS |
| `app.serviceAnnotations` | none | notes on the Service for your platform, such as an internal load balancer, or sticky sessions for Traefik |
| `app.podAnnotations` | none | notes on the pods, for tools such as the injector of HashiCorp Vault |
| `app.hostName` | empty | the host name for the Ingress and the Gateway. Empty: the one of `HttpSettings.PublicUrl` in `appsettings.json` |
| `app.startSeconds` | `600` | how long a start may take. After that, Kubernetes starts the pod again. Raise it before the update of a very large database |
| `app.allowNonPersistentSqlite` | `false` | `true` allows SQLite without a volume. The database is gone at every restart then |
| `app.extraEnv` | none | environment variables that are no settings of LetsDate, such as `TZ`. Everybody who may look into the namespace can read them |
| `app.resources` | 256Mi and 100m, up to 1Gi and 2000m | what each server is guaranteed (`requests`) and gets at most (`limits`). Above its memory limit it is stopped and started again |

#### The files of the members

| Value | Default | What it does |
|---|---|---|
| `app.fileStorage.persistence.enabled` | `true` | a volume at `/app/data`, for the pictures and for a SQLite database. `false` only with a file storage outside of the cluster, otherwise the files are gone at every restart |
| `app.fileStorage.persistence.size` | `10Gi` | its size. Most storage classes can make a volume larger later, none can make it smaller |
| `app.fileStorage.persistence.storageClass` | empty | the kind of storage. Empty: the default one of the cluster. Examples: `gp3` on AWS, `managed-csi` on Azure, `premium-rwo` on Google Cloud |
| `app.fileStorage.persistence.accessMode` | `ReadWriteOnce` | `ReadWriteOnce`: one server. `ReadWriteMany`: several, and needs a class that can do it, such as NFS, EFS, Azure Files or Filestore |
| `app.fileStorage.persistence.existingClaim` | empty | the name of a volume claim of your own, in place of the one that the chart makes |
| `app.fileStorage.gcpWorkloadIdentity.gcpServiceAccount` | empty | Google Cloud Storage without a key on GKE: the e-mail of the Google service account. `values.yaml` has the commands that allow it |
| `app.logs.existingClaim` | empty | a volume claim of your own for the log files. Empty: they are gone with the pod, and `kubectl logs` shows what it wrote |

#### The built-in PostgreSQL

| Value | Default | What it does |
|---|---|---|
| `internalDatabase.skipDeployment` | `false` | `true`: no PostgreSQL is made. Needs the connection string of your own database in a Secret |
| `internalDatabase.fixDataPermissions` | `false` | `true`: a step that runs as root gives the volume to PostgreSQL. Only when its log says `Permission denied` |
| `internalDatabase.persistence.enabled` | `true` | `false`: the database is gone at every restart. Only for trying things out |
| `internalDatabase.persistence.size` | `5Gi` | the size of its volume |
| `internalDatabase.persistence.storageClass` | empty | as for the files of the members |
| `internalDatabase.persistence.accessMode` | `ReadWriteOnce` | one pod uses it, so this is enough |
| `internalDatabase.persistence.existingClaim` | empty | a volume claim of your own |
| `internalDatabase.settings.userName` | `letsdate` | the user of the database |
| `internalDatabase.settings.password` | empty | empty: a random one, which stays the same at every upgrade. PostgreSQL takes a new one only when it creates the database. [Change it](../Wiki/Install-Kubernetes.md#the-built-in-postgresql) in the database first |
| `internalDatabase.settings.existingSecret` | empty | a Secret of your own with the password, in place of the one above. Needed with Argo CD and `helm template`, which would make a new password each time |
| `internalDatabase.settings.dbName` | `letsdate` | the name of the database |
| `internalDatabase.resources` | 256Mi and 100m, up to 1Gi and 1000m | as for the application |

#### The built-in Redis

| Value | Default | What it does |
|---|---|---|
| `cacheSystem.skipDeployment` | `false` | `true`: no Redis is made. Name yours in `CacheSettings`, or choose `InMemory` there for a single server |
| `cacheSystem.resources` | 64Mi and 50m, up to 512Mi and 500m | as for the application |
| `internalServicesNetworkPolicy.enabled` | `true` | only pods of this namespace reach PostgreSQL and Redis. Redis has no password, so this is its protection. Works only if the network of your cluster supports NetworkPolicy, as Calico and Cilium do |
| `internalServicesNetworkPolicy.extraIngress` | none | others who may connect, such as a backup job in another namespace |

#### Settings, passwords and certificates

| Value | Default | What it does |
|---|---|---|
| `appSettings` | empty | the content of your `appsettings.json`. Always set it with `--set-file appSettings=my-appsettings.json`. Empty: the file of the chart |
| `secrets.envFromSecret` | empty | a Secret whose keys are names of settings, such as `EmailSettings__SmtpPassword` |
| `secrets.env` | none | single keys of Secrets with other names: `name` is the setting, `secretName` and `key` say where its value is |
| `secrets.files` | none | Secrets that LetsDate reads as files, such as a certificate. Each becomes the folder `/etc/letsdate/<name>` |
| `customCaCerts.enabled` | `false` | `true`: LetsDate also trusts certificates of your own authority, when it calls your mail server or file storage |
| `customCaCerts.configMapName` | empty | the ConfigMap with these certificates as `.crt` files |
| `customCaCerts.secretName` | empty | or a Secret. If both are set, the ConfigMap is used |

#### The way in

| Value | Default | What it does |
|---|---|---|
| `advanced.ingress.enabled` | `false` | people reach LetsDate through the ingress controller of the cluster. Needs `PublicUrl` and `TrustedProxies` in `appsettings.json` |
| `advanced.ingress.className` | empty | which controller, one of `kubectl get ingressclass`. Example: `traefik`. Empty: the default one |
| `advanced.ingress.annotations` | none | notes for your controller, such as the issuer of cert-manager. The chart adds 50 MB and 600 seconds for controllers that read `nginx.ingress.kubernetes.io` |
| `advanced.ingress.tls` | none | the host names, and the Secret with the certificate |
| `advanced.ingress.deploymentName` | `letsdate-ingress` | the name of the Ingress |
| `advanced.gateway.enabled` | `false` | a route for the Gateway API, the successor of Ingress. Needs version 1.2 or newer of it in the cluster |
| `advanced.gateway.parentRefs` | none | your Gateway. Example: `[{ name: public, namespace: gateways }]` |
| `advanced.gateway.hostnames` | none | empty: the same host name as the Ingress |

#### Names and nodes

Choose the names before the installation. Kubernetes does not change the label of a Deployment that exists.

| Value | Default | What it does |
|---|---|---|
| `advanced.configmap.name` | `letsdate-config` | the ConfigMap with `appsettings.json` |
| `advanced.app.deploymentName`, `advanced.app.podName`, `advanced.app.containerName`, `advanced.app.serviceName` | `letsdate-deployment`, `letsdate-pod`, `letsdate-container`, `letsdate` | the names for the application |
| `advanced.app.servicePort` | `80` | the port of the Service. LetsDate itself always listens on 8080 |
| `advanced.db.deploymentName`, `advanced.db.podName`, `advanced.db.containerName`, `advanced.db.serviceName` | `db-deployment`, `db-pod`, `db-container`, `db` | the names for PostgreSQL |
| `advanced.db.secretName` | `db-login` | the Secret with its password |
| `advanced.cache.deploymentName`, `advanced.cache.podName`, `advanced.cache.containerName`, `advanced.cache.serviceName` | `cache-deployment`, `cache-pod`, `cache-container`, `cache` | the names for Redis. `appsettings.json` has the last one too, in `CacheSettings` |
| `advanced.nodeConfiguration.appNodesConfiguration` | none | on which nodes LetsDate runs: `nodeSelector`, `affinity` and `tolerations` of Kubernetes. Its servers are spread over different nodes if possible |
| `advanced.nodeConfiguration.dbNodesConfiguration` | none | the same for PostgreSQL |
| `advanced.nodeConfiguration.cacheNodesConfiguration` | none | the same for Redis |

### The settings of the application

`kubernetes-helm-chart/appsettings.json` has the same settings as `Backend/LetsDate/appsettings.json`, and [Settings](../Wiki/Settings.md) explains them. These values
are different, because Kubernetes needs it:

| Setting | In the chart | Why |
|---|---|---|
| `ConnectionStrings.InternalDbType`, `InternalDb` | `Postgres`, empty | the built-in PostgreSQL. The chart enters its login |
| `CacheSettings.Type`, `RedisCacheSettings.Configuration` | `Redis`, `cache:6379` | the built-in Redis |
| `FileStorage.Physical.RootPath` | `data/FileStorage` | the volume is at `data`. The rest of the disk is read-only |
| `HttpSettings.Urls` | `http://+:8080` | the Service sends requests to this port. Leave it |
| `HttpSettings.PublicUrl`, `TrustedProxies` | empty | you fill them in when you open LetsDate for others |
| the log file | `data/Logs`, 5 files of up to 50 MB | each pod has its own, and there is little room |

### What the chart refuses

Some values would give an installation that does not work, or that loses data. The chart checks them before it changes anything, and names all
problems at once: what is wrong, why, and what to set.

| It refuses | Because |
|---|---|
| several servers with `Sqlite`, the `InMemory` cache, files without a shared place, or a volume for one node | they would not see the same data |
| `Sqlite` without a volume | the database would be gone at every restart |
| no built-in database, and no connection string for another one | LetsDate could not start |
| no built-in Redis, and `appsettings.json` still names it | nobody answers there |
| `password` and `existingSecret` at once | it is not clear which one counts |
| an Ingress, a Gateway or a mail server without `PublicUrl` | links and checks need the address |
| an Ingress or a Gateway without `TrustedProxies` | all visitors would look like one, and too many wrong passwords of one would lock out the others |
| `HttpSettings.Urls` without port 8080 | Kubernetes would not reach LetsDate |
| a Gateway without `parentRefs`, or a cluster without the Gateway API | nobody would take the route |
| settings of LetsDate in `app.extraEnv`, or the types of the database, the cache and the files in `secrets.env` | they would get past these checks, or show a password |
| `customCaCerts` without a source | there is nothing to add |
| an `appsettings.json` that is no valid JSON | LetsDate could not read it |
| an upgrade that would delete a volume or the namespace | the data would be gone, see below |
| a new installation on the volume of an old database whose password is gone | PostgreSQL keeps its old password, so nobody could log in |

The chart cannot see everything. It does not know whether your ingress controller has sticky sessions, and what is in your Secrets.

### Upgrade

After each change of one of your two files, and for a new version of LetsDate:

```bash
helm upgrade letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
```

**Name both files each time.** Without them, Helm takes the values of the chart again. Make a [backup](../Wiki/Upgrade-and-Backup.md#kubernetes) before a new version,
because it updates the tables of the database, and an old version cannot use them afterwards.

![Five steps: helm upgrade checks the values, the old server stops, the new one waits for the database, updates the tables, and is ready](../Wiki/diagrams/kubernetes-upgrade.png)

*With one server, LetsDate is away from step 2 to 5, usually for less than a minute. With several, there is always one that answers.*

With Helm 4, an upgrade stops with `conflict occurred while applying object` when somebody changed the same value by hand, for example with `kubectl scale`.
Write the value that you want into `my-values.yaml`, and add `--force-conflicts` once. [Troubleshooting](../Wiki/Troubleshooting.md#kubernetes) has the other
messages.

### Uninstall, and what stays

```bash
helm uninstall letsdate
```

![Uninstalling removes the pods, Services and settings. The volumes, the password and the namespace stay](../Wiki/diagrams/kubernetes-kept.png)

*The data stays until you delete it yourself.*

`helm install` with the same name takes the volumes over again, with everything in them. To delete the data as well, delete the namespace. **Nothing
brings it back then:**

```bash
kubectl delete namespace letsdate-namespace
```

[Keeping the data](../Wiki/Install-Kubernetes.md#keeping-the-data) explains the mark that protects the volumes, and what to do when it is missing.

### Test the chart

After a change of the chart, run these in this folder. They need Helm and Python, and no cluster:

```bash
bash tests/helm.sh             # what the chart makes and refuses
bash tests/upgrade-guard.sh    # that no upgrade deletes data, against a small stand-in for the API of Kubernetes
python tests/appsettings.py    # that the two appsettings.json fit together
python tests/readme.py         # that this page explains every value
```

`tests/default.yaml` is what the chart makes as shipped. After a change that is meant, `bash tests/helm.sh --update` writes it again. Look at the
difference before you commit it.
