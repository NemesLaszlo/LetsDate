# Install on Kubernetes

Kubernetes runs programs on a group of computers, a **cluster**. It starts them, watches them, and replaces them when one breaks. LetsDate comes with
a **chart** for it: a set of templates from which the tool **Helm** makes everything that the cluster needs. The chart brings a database and a cache
along, so you need nothing else for the first start.

Take this way when you have a cluster already, and somebody who looks after it. For a single server, [Docker](Install-Docker.md) is less work and gives
the same application. [Which way to take](Install.md#which-way-to-take) compares them.

This page goes from the first try to an installation that other people use. The list of all values of the chart is in
[`Docker/README.md`](../Docker/README.md#every-value).

- [Before you start](#before-you-start)
- [The words of Kubernetes](#the-words-of-kubernetes)
- [Quick start](#quick-start)
- [Your files](#your-files)
- [Step 1: The namespace](#step-1-the-namespace)
- [Step 2: The image](#step-2-the-image)
- [Step 3: The database](#step-3-the-database)
- [Step 4: The cache](#step-4-the-cache)
- [Step 5: The settings of the application](#step-5-the-settings-of-the-application)
- [Step 6: Passwords and keys](#step-6-passwords-and-keys)
- [Step 7: Open it for others](#step-7-open-it-for-others)
- [Step 8: Several servers and resources](#step-8-several-servers-and-resources)
- [Step 9: Install and check](#step-9-install-and-check)
- [A whole example](#a-whole-example)
- [An update](#an-update)
- [Before real people use it](#before-real-people-use-it)
- [Update the built-in PostgreSQL](#update-the-built-in-postgresql)
- [Keeping the data](#keeping-the-data)
- [From Helm 3 to Helm 4](#from-helm-3-to-helm-4)
- [Remove it](#remove-it)
- [When something goes wrong](#when-something-goes-wrong)
- [In detail](#in-detail)
- [Sources](#sources)

![What the chart makes in the cluster: the servers, the database, the cache, the volumes and the way in](diagrams/install-kubernetes.png)

*Other people come in through a proxy with a certificate, and you can open a way of your own with `kubectl`. Below LetsDate is what it works with: its
settings, the pictures, the database and the cache.*

## Before you start

| What | Why |
|---|---|
| Kubernetes 1.30 or newer, and `kubectl` that may work with it | the cluster, and the tool that talks to it |
| [Helm](https://helm.sh/docs/intro/install/), best version 4 | installs the chart. Version 3 works too, and gets [no security fixes after February 10, 2027](https://helm.sh/blog/helm-v3-end-of-life) |
| Docker and Git on your computer | to build the image |
| a registry of your own, unless the cluster runs on your computer | a store for images, from which the cluster takes them |
| a storage class in the cluster (`kubectl get storageclass`) | it creates the volumes for the database and the pictures. Managed clusters, minikube and kind have one |
| an ingress controller or a Gateway | lets people in. Not needed for the first try |

Get the source code:

```bash
git clone --recurse-submodules https://github.com/NemesLaszlo/LetsDate.git
cd LetsDate
```

These two commands show whether you are ready. The first one has to name a `Server Version` of 1.30 or newer. The second one has to show a line with
`(default)`, because this storage class makes the volumes:

```bash
kubectl version
kubectl get storageclass
```

Each version of Helm 4 fits [four versions of Kubernetes](https://helm.sh/docs/topics/version_skew/): Helm 4.3 fits 1.34 to 1.37, Helm 4.2 fits 1.33 to
1.36, and Helm 4.1 fits 1.32 to 1.35.

## The words of Kubernetes

You can use this page without knowing Kubernetes well. These words come up again and again:

| Word | What it means |
|---|---|
| image, container | the image is a program with everything it needs, in one package. A container is an image that runs |
| node | one computer of the cluster |
| pod | the smallest thing that Kubernetes starts: here, one container and the short steps before it. Each server of LetsDate is a pod |
| Deployment | says how many pods there have to be, and starts a new one when one is gone |
| Service | one address inside the cluster for all pods of a kind. Pods come and go, the Service stays |
| volume, claim | a volume is a disk in the cluster, and a claim (PersistentVolumeClaim) asks for one. The data survives the pod |
| ConfigMap, Secret | settings that a pod reads. The Secret is for passwords, and fewer people may read it |
| namespace | a part of the cluster with a name of its own, here `letsdate-namespace` |
| Ingress, Gateway | two ways to let people in from outside, see [Step 7](#step-7-open-it-for-others) |
| release | what Helm calls an installation. Ours has the name `letsdate` |

## Quick start

With a cluster on your computer, such as minikube or kind, this is all. It starts LetsDate with its own database and cache. It is good for a look
around, and you can go on from there with the steps below.

1. Build the image, in the folder `LetsDate`:

   ```bash
   docker build -f Docker/Dockerfile -t letsdate:1 .
   ```

2. Give it to the cluster: `minikube image load letsdate:1`, or `kind load docker-image letsdate:1`.
3. Install the chart:

   ```bash
   cd Docker/kubernetes-helm-chart
   helm install letsdate . --set app.image=letsdate:1
   ```

   Helm answers with `STATUS: deployed`, and below it with the commands of the next steps.

4. Wait until it has started, and open a way that only your computer can use:

   ```bash
   kubectl rollout status deployment/letsdate-deployment -n letsdate-namespace
   kubectl port-forward service/letsdate 8080:80 -n letsdate-namespace
   ```

   The first command ends with `successfully rolled out`, after a minute or two. The second one says `Forwarding from 127.0.0.1:8080` and has to keep
   running. Ctrl+C ends it, and closes the way again.

5. Open `http://localhost:8080`, and create the administrator. [First start](First-Start.md) shows the form.

## Your files

For an installation that other people use, go through the steps below. They fill three files. Everything for Kubernetes is in the folder
`Docker/kubernetes-helm-chart`, and it has two files with an explanation of each line:

| File of the chart | What is in it |
|---|---|
| [`values.yaml`](../Docker/kubernetes-helm-chart/values.yaml) | what belongs to Kubernetes: the image, the volumes, the number of servers, the way in |
| [`appsettings.json`](../Docker/kubernetes-helm-chart/appsettings.json) | the settings of LetsDate: database, cache, files, mail, login, chat |

Do not change them. A new version of LetsDate brings new ones, and your changes would be in the way. Work with files of your own in the same folder:

1. Make an empty file `my-values.yaml`. It gets only what differs from `values.yaml`.
2. Make a copy of the settings. This one stays complete, and you change what you need in it:

   ```bash
   cp appsettings.json my-appsettings.json
   ```

3. Passwords go into neither of them, but into a Secret (Step 6).

![Two files go into the cluster with helm upgrade, the passwords as a Secret. LetsDate reads the file first, then the variables, which win](diagrams/kubernetes-settings.png)

*Helm brings `my-values.yaml` and `my-appsettings.json` into the cluster, and `kubectl` the passwords. LetsDate reads all of it when it starts. When a
setting is in the file and in the Secret, the Secret wins.*

Git and Helm ignore files that begin with `my-`, so they do not get into version control by accident. Keep a copy of them in a safe place.

## Step 1: The namespace

A **namespace** is a part of the cluster with a name of its own. The chart creates one:

```yaml
nameSpace: "letsdate-namespace"
installNameSpace: true
```

Set `installNameSpace` to `false` when the namespace exists already. That is the case when somebody else creates namespaces for you, or when you
create Secrets in it before the installation (Step 6):

```bash
kubectl create namespace letsdate-namespace
```

Nothing is made yet: you install in Step 9. Decide this before the installation. If the chart has created the namespace, read
[Keeping the data](#keeping-the-data) before you change it.

The commands in this guide use the name above. Helm keeps its own notes about the installation in the namespace `default`. That is why the `helm`
commands have no `-n`.

## Step 2: The image

Nobody publishes an image of LetsDate, so you build it, in the folder `LetsDate`, and push it to your registry:

```bash
docker build -f Docker/Dockerfile -t registry.example.com/letsdate:2.0.0 .
docker push registry.example.com/letsdate:2.0.0
```

```yaml
app:
  image: registry.example.com/letsdate:2.0.0
```

`docker push` ends with a line that begins with the tag and has a `digest`. If it says `denied` or `unauthorized`, run `docker login registry.example.com`
first.

Give each build a tag of its own, the part behind the colon. With the same tag again, the cluster goes on with the old image.

An image without a registry in its name, such as `letsdate:1`, is never downloaded. It has to be in the cluster already, as in the quick start.

**A registry with a login.** Create a Secret with the login, and name it:

```bash
kubectl create secret docker-registry registry-login -n letsdate-namespace \
  --docker-server=registry.example.com --docker-username=... --docker-password=...
```

```yaml
global:
  imagePullSecrets: [registry-login]
```

**A cluster without access to the internet.** Copy the other images into your registry too, and change `internalDatabase.image`,
`cacheSystem.image` and `busyboxImage`:

```bash
for image in postgres:19-alpine redis:8-alpine busybox:1.38.0; do
  docker pull $image
  docker tag $image registry.example.com/$image
  docker push registry.example.com/$image
done
```

## Step 3: The database

You have the choice between the PostgreSQL of the chart and a database of your own:

![On the left LetsDate with the PostgreSQL and the Redis of the chart, on the right with services outside of the cluster](diagrams/kubernetes-database-choice.png)

*As shipped, one cluster has everything. With services of your own, somebody else looks after the data, and makes the backups.*

| | Built-in PostgreSQL | Your own database |
|---|---|---|
| To set up | nothing | create the database, and write a Secret |
| When its computer breaks | it starts on another node, if the storage can follow. LetsDate is away until then | with a database service, a second server takes over |
| Backups | you make them | your database service makes them |
| A new major version | you move the data yourself | your database service does it |
| Good for | trying it out, small groups | everything that has to run all the time |

You can begin with the built-in one and [move later](#keeping-the-data).

### The built-in PostgreSQL

It is there without any setting: one server with a volume of 5 GB. It is good for a small installation and for trying things out.

The chart makes a random password and keeps it in the Secret `db-login`. The application gets its connection string from there. This shows the
password:

```bash
kubectl get secret db-login -n letsdate-namespace -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d
```

| What you want | What to do |
|---|---|
| a larger volume, another storage class | `internalDatabase.persistence` |
| a password of your own | `internalDatabase.settings.password`, before the first installation |
| no password in a values file | create the Secret yourself, and name it in `internalDatabase.settings.existingSecret`. `values.yaml` says which keys it needs |

**With Argo CD, Flux or `helm template`, use `existingSecret`.** Tools that only render the chart do not ask the cluster for the old password, so they
make a new one each time. The application could not log in with it.

**Change the password.** PostgreSQL takes its user, password and name of the database from the values only when it creates the database. Change the
password in the database first, then in your values, and start the servers again:

```bash
kubectl exec -n letsdate-namespace deploy/db-deployment -- psql -U letsdate -d letsdate -c "ALTER USER letsdate PASSWORD 'new-password';"
helm upgrade letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
kubectl rollout restart deployment/letsdate-deployment -n letsdate-namespace
```

The third command ends with `deployment "letsdate-deployment" restarted`. If LetsDate does not become ready afterwards, the password in your values is not
the one in the database. The log of the step that waits for the database says so, see [below](#when-something-goes-wrong).

**"Permission denied" in the log of the database** means that your storage does not give the volume to PostgreSQL, which happens with `hostPath`. Set
`internalDatabase.fixDataPermissions: true`.

### A database of your own

LetsDate works with PostgreSQL, SQL Server and MySQL. Create an empty database and a user for it, as in
[Several servers](Several-Servers.md), then:

1. In `my-values.yaml`:

   ```yaml
   internalDatabase:
     skipDeployment: true
   ```

2. In `my-appsettings.json`, choose the kind in `ConnectionStrings.InternalDbType`: `Postgres`, `MsSql` or `MySql`. Leave `InternalDb` empty.
3. Put the connection string into a Secret, under the name `ConnectionStrings__InternalDb` (Step 6). Switch on encryption in it:

   | Database | Add to the connection string |
   |---|---|
   | PostgreSQL | `SSL Mode=Require`, or `SSL Mode=VerifyFull` to check the certificate too |
   | SQL Server | `Encrypt=True;TrustServerCertificate=False` |
   | MySQL | `SslMode=Required`, or `SslMode=VerifyFull` to check the certificate too |

If people use the built-in database already, copy the data first, see [Keeping the data](#keeping-the-data).

### SQLite

A single server can also work with a file on its volume, as without Kubernetes. Set `InternalDbType` to `Sqlite` and `InternalDb` to
`Data Source=data/database.db` in `my-appsettings.json`, and `internalDatabase.skipDeployment` to `true`. The volume has to be a disk. SQLite breaks
on a network share (NFS, SMB).

## Step 4: The cache

The chart brings a Redis along, and `appsettings.json` uses it. Redis knows who is online, and brings chat messages from one server to the other. It
keeps nothing that has to last, so it has no volume.

For a Redis of your own, set `cacheSystem.skipDeployment: true`, and name it in `CacheSettings.RedisCacheSettings.Configuration`. If the address
contains a password, put the whole of it into a Secret instead, as `CacheSettings__RedisCacheSettings__Configuration`.

A single server also works without Redis. Set `CacheSettings.Type` to `InMemory`, and `cacheSystem.skipDeployment` to `true`.

## Step 5: The settings of the application

`my-appsettings.json` has all of them with an explanation, and [Settings](Settings.md) is the list with the background. The chart puts the file into
the pod. These matter on Kubernetes:

| Setting | What to know |
|---|---|
| `HttpSettings.PublicUrl` | the address that people type. Needed for mails and for Step 7 |
| `HttpSettings.TrustedProxies` | the addresses of the ingress controller, see Step 7 |
| `HttpSettings.Urls` | leave it. The chart relies on port 8080 |
| `EmailSettings` | your mail server. Its password goes into a Secret |
| `Serilog.MinimumLevel` | how much is in the log. `kubectl logs` shows it |
| paths | everything that LetsDate writes has to be below `data/`. The rest of the disk is read-only |

### Where the pictures are

`FileStorage.Type` decides it:

- **`Physical`, as shipped:** on the volume `filestore-claim` with 10 GB. `app.fileStorage.persistence` has its size and storage class. Use a class
  with encryption, and make backups, because there is only one copy.
- **A store outside of the cluster** (Amazon S3, Azure Blob Storage, MinIO, Google Cloud Storage, Box, SharePoint): several servers can use it. Fill
  in its section in `my-appsettings.json`, put its keys into a Secret, and set `app.fileStorage.persistence.enabled: false`.

On Google Kubernetes Engine, Google Cloud Storage needs no key. Set `app.fileStorage.gcpWorkloadIdentity.gcpServiceAccount`, and leave
`ClientEmail` and `PrivateKey` empty. `values.yaml` has the commands that allow it.

### Certificates of your own authority

If your mail server, your file storage or another server that LetsDate calls has a certificate from your own certificate authority, LetsDate does not
trust it yet. Give it the certificate of the authority, as a `.crt` file in PEM format:

```bash
kubectl create configmap company-ca -n letsdate-namespace --from-file=company-ca.crt
```

```yaml
customCaCerts:
  enabled: true
  configMapName: company-ca
```

This is for connections that LetsDate opens. The certificate of its own address belongs to Step 7.

## Step 6: Passwords and keys

**They do not belong into `my-appsettings.json` or `my-values.yaml`.** The chart puts the settings into a ConfigMap, and everybody who may look into
the namespace can read it there. The Kubernetes role `view` is enough for that, but not for reading Secrets. A **Secret** is the object of Kubernetes
for passwords and keys.

1. Write them into a file `secrets.env`, one in each line. The name of a setting has two underscores for each level:

   ```
   ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...;SSL Mode=Require
   CacheSettings__RedisCacheSettings__Configuration=redis.example.com:6380,password=...,ssl=true
   EmailSettings__SmtpPassword=...
   ```

   Write only the ones that you need. With the built-in database and cache, the first two are not needed.
2. Make the Secret, and delete the file:

   ```bash
   kubectl create secret generic letsdate-secrets -n letsdate-namespace --from-env-file=secrets.env
   rm secrets.env
   ```

3. Name it in `my-values.yaml`:

   ```yaml
   secrets:
     envFromSecret: letsdate-secrets
   ```

`kubectl describe secret letsdate-secrets -n letsdate-namespace` shows the names and the length of each value, and not the values themselves. Compare the
names: Kubernetes skips a name with a space or another strange sign without a message, and LetsDate does not know a misspelled one.

This is how the name of a setting becomes the name in the Secret:

| In `my-appsettings.json` | In the Secret |
|---|---|
| `ConnectionStrings.InternalDb` | `ConnectionStrings__InternalDb` |
| `CacheSettings.RedisCacheSettings.Configuration` | `CacheSettings__RedisCacheSettings__Configuration` |
| `FileStorage.AmazonS3.SecretKey` | `FileStorage__AmazonS3__SecretKey` |
| `EmailSettings.SmtpPassword` | `EmailSettings__SmtpPassword` |

A value in the Secret comes before the one in `my-appsettings.json`. When only the Secret changes, start the servers again, because they read it at
the start:

```bash
kubectl rollout restart deployment/letsdate-deployment -n letsdate-namespace
```

**Secrets with other names.** If a Secret exists already, and its keys are not names of settings, map each key:

```yaml
secrets:
  env:
    - name: ConnectionStrings__InternalDb
      secretName: database-login
      key: connection-string
```

### Passwords from a vault

A **vault** is a server that keeps passwords for many programs and writes down who read them, such as HashiCorp Vault, AWS Secrets Manager or Azure Key
Vault. If your company has one, do not copy passwords by hand. The [External Secrets Operator](https://external-secrets.io/) runs in the cluster, reads
the vault, and makes the Secret for you. The chart only needs its name. With HashiCorp Vault it goes like this:

1. Install the operator, once for the cluster:

   ```bash
   helm repo add external-secrets https://charts.external-secrets.io
   helm install external-secrets external-secrets/external-secrets -n external-secrets --create-namespace
   ```

2. Write the passwords into the vault:

   ```bash
   vault kv put secret/letsdate/database connection-string="Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=..."
   vault kv put secret/letsdate/mail password="..."
   ```

3. Tell the operator where the vault is, and how to log in there. Here it logs in with its own service account, the account of a program in the cluster.
   In the vault, a role `letsdate` has to allow the account `external-secrets` of the namespace `external-secrets` to read these two entries:

   ```yaml
   apiVersion: external-secrets.io/v1
   kind: ClusterSecretStore
   metadata:
     name: vault-backend
   spec:
     provider:
       vault:
         server: "https://vault.example.com"
         path: "secret"
         version: "v2"
         auth:
           kubernetes:
             mountPath: "kubernetes"
             role: "letsdate"
   ```

4. Say which entry of the vault becomes which setting:

   ```yaml
   apiVersion: external-secrets.io/v1
   kind: ExternalSecret
   metadata:
     name: letsdate-secrets
     namespace: letsdate-namespace
   spec:
     refreshInterval: 1h
     secretStoreRef:
       name: vault-backend
       kind: ClusterSecretStore
     target:
       name: letsdate-secrets
     data:
       - secretKey: ConnectionStrings__InternalDb
         remoteRef:
           key: letsdate/database
           property: connection-string
       - secretKey: EmailSettings__SmtpPassword
         remoteRef:
           key: letsdate/mail
           property: password
   ```

5. `kubectl get externalsecret -n letsdate-namespace` shows `SecretSynced`. Then name the Secret in `secrets.envFromSecret`, as above.

When a password changes in the vault, the Secret follows within an hour. LetsDate reads it at its next start.

For the injector of HashiCorp Vault and similar tools, which read annotations of the pods, there is `app.podAnnotations`.

## Step 7: Open it for others

**Create the administrator first.** The first visitor can do that, whoever it is. Install with Step 9, create the administrator through
`kubectl port-forward`, and come back here.

People reach LetsDate through a **proxy**, a web server that stands in front of it and has the certificate for HTTPS. In a cluster this is the
**ingress controller**, or the controller of a Gateway. It runs in pods like everything else, and your cluster probably has one already.

![The way of a request: browser, ingress controller, Service, LetsDate. Below each is the setting that belongs to it](diagrams/kubernetes-way-in.png)

*Each part of the way has one setting:*

1. `PublicUrl` in `my-appsettings.json` is the address that people type.
2. `tls` in `my-values.yaml` names the certificate. HTTPS ends at the proxy.
3. Sticky sessions are a setting of the proxy. They are only needed with [several servers](#step-8-several-servers-and-resources).
4. `TrustedProxies` in `my-appsettings.json` says which addresses are the proxy. LetsDate believes only them when they say who the visitor is.

There are three ways to choose from:

| You have | Take |
|---|---|
| an ingress controller in the cluster | [Ingress](#ingress), the usual way |
| a new cluster, or a Gateway already | the [Gateway API](#gateway-api), the successor of Ingress |
| neither of them, in a cloud | `app.serviceType: LoadBalancer`, see [Without both](#without-both) |

### The address and the proxy

Whichever way in you take, LetsDate needs two settings in `my-appsettings.json`:

```json
"PublicUrl": "https://letsdate.example.com",
"TrustedProxies": [ "10.244.0.0/16" ]
```

`PublicUrl` is the address that people type. `TrustedProxies` are the addresses of the pods of the ingress controller.
`kubectl get pods --all-namespaces --output wide` shows them. A pod gets a new address at each start, so most clusters need the range of all pods.

Everything in this range can claim to be any visitor. If it is the range of all pods, let only the ingress controller reach LetsDate, with a
NetworkPolicy, a firewall rule inside the cluster. This one is for a controller in the namespace `traefik`:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: letsdate-only-from-the-proxy
  namespace: letsdate-namespace
spec:
  podSelector:
    matchLabels:
      app: letsdate-pod
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: traefik
      ports:
        - protocol: TCP
          port: 8080
```

### Ingress

```yaml
advanced:
  ingress:
    enabled: true
    className: traefik           # one of "kubectl get ingressclass"
    tls:
      - hosts: [letsdate.example.com]
        secretName: letsdate-tls
```

If you have the certificate as two files, this makes the Secret:

```bash
kubectl create secret tls letsdate-tls -n letsdate-namespace --cert=letsdate.crt --key=letsdate.key
```

With [cert-manager](https://cert-manager.io/), add `cert-manager.io/cluster-issuer: "your-issuer"` to `advanced.ingress.annotations` instead. Without
`tls`, the controller or a load balancer in front of it has to have the certificate.

Large files arrive in pieces of 25 MB, and the chat keeps a request open for long. Controllers that read the `nginx.ingress.kubernetes.io` annotations
get 50 MB and 600 seconds from the chart. What the others need is in [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md).

**Traefik needs one setting for uploads over a slow connection.** It allows 60 seconds for a whole request, and a piece of 25 MB takes longer below
about 3.5 Mbit/s, which is common on a phone. The setting belongs to the Traefik of your cluster, so the chart cannot make it. If Traefik was
installed with its Helm chart, put this into the values of that chart, and run its `helm upgrade`:

```yaml
ports:
  websecure:
    transport:
      respondingTimeouts:
        readTimeout: 600s
```

`websecure` is the entry point for HTTPS. In another installation the setting is `entryPoints.websecure.transport.respondingTimeouts.readTimeout`.

**Do not start with ingress-nginx.** The project [ended in March 2026](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/) and gets no
more security fixes. Take another controller, or the Gateway API.

After `helm upgrade`, look whether the controller took the Ingress. An address appears under `ADDRESS` after a moment:

```bash
kubectl get ingress -n letsdate-namespace
```

```
NAME               CLASS     HOSTS                  ADDRESS        PORTS     AGE
letsdate-ingress   traefik   letsdate.example.com   203.0.113.10   80, 443   30s
```

Let the DNS name `letsdate.example.com` lead to this address, and open `https://letsdate.example.com`. If the address stays empty, `className` is not
the name of a controller that runs.

### Gateway API

The Gateway API is the successor of Ingress. You need version 1.2 or newer of it in the cluster, a controller for it, and a **Gateway** of your own.
That one has the address and the certificate, and has to accept routes from our namespace:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: public
  namespace: gateways
spec:
  gatewayClassName: your-class
  listeners:
    - name: https
      port: 443
      protocol: HTTPS
      tls:
        certificateRefs:
          - name: letsdate-tls
      allowedRoutes:
        namespaces:
          from: Selector
          selector:
            matchLabels:
              kubernetes.io/metadata.name: letsdate-namespace
```

The chart makes the route to LetsDate:

```yaml
advanced:
  gateway:
    enabled: true
    parentRefs:
      - name: public
        namespace: gateways
```

`kubectl describe httproute letsdate -n letsdate-namespace` shows whether the Gateway took it: `Accepted` and `ResolvedRefs` have to be `True`. Good
to know:

- The route and the Ingress can exist together. So you can move without a break: turn the route on, check it, change the DNS name, then turn the
  Ingress off.
- A request may take 600 seconds, as with the Ingress. A route has no setting for the size. If your controller has a limit, allow 50 MB there.
- The route does not send people from `http` to `https`. That takes a second route with a `RequestRedirect` filter.

### Without both

| `app.serviceType` | Who can reach it | When |
|---|---|---|
| `ClusterIP`, as shipped | only the cluster, and you with `kubectl port-forward` | behind an Ingress, a Gateway or a service mesh |
| `NodePort` | everybody who reaches a node, at a port from 30000 to 32767 | a test without an ingress controller |
| `LoadBalancer` | the address that your platform gives it | a cloud without an ingress controller |

`NodePort` and `LoadBalancer` have no HTTPS of their own, so passwords would travel unencrypted. Put something with a certificate in front. Do not take
them in addition to an Ingress: people could go around the proxy.

A load balancer usually gets an address on the internet. For one that only your own network can reach, add the line of your platform:

```yaml
app:
  serviceType: LoadBalancer
  serviceAnnotations:
    networking.gke.io/load-balancer-type: "Internal"                      # Google Kubernetes Engine
    # service.beta.kubernetes.io/aws-load-balancer-scheme: "internal"     # AWS
    # service.beta.kubernetes.io/azure-load-balancer-internal: "true"     # Azure
```

## Step 8: Several servers and resources

`app.replicationFactor` is the number of servers. The chart starts one, because the pictures are on a volume that only one node can use. For more, do
this first:

1. Keep a database server and Redis, as the chart has them.
2. Use a file storage outside of the cluster with `app.fileStorage.persistence.enabled: false`, or a storage class that several nodes can use, with
   `accessMode: ReadWriteMany`.
3. Turn on [sticky sessions](Proxies-and-Sticky-Sessions.md) in your ingress controller: a browser has to stay on one server.

```yaml
app:
  replicationFactor: 2
```

The chart refuses what does not fit together. It cannot see the sticky sessions. [Several servers](Several-Servers.md#kubernetes) has more about this.

**Resources.** `requests` is kept free for a container, and `limits` is the most it gets. Above the limit for the processor it gets slower. Above the
one for memory it is stopped and started again. As shipped, where `1000m` is one core:

| | Processor: request, limit | Memory: request, limit | Value |
|---|---|---|---|
| LetsDate, each server | 100m, 2000m | 256Mi, 1Gi | `app.resources` |
| PostgreSQL | 100m, 1000m | 256Mi, 1Gi | `internalDatabase.resources` |
| Redis | 50m, 500m | 64Mi, 512Mi | `cacheSystem.resources` |

**Nodes.** The servers are spread over different nodes if possible. `advanced.nodeConfiguration` puts the application, the database or the cache on
certain nodes. `values.yaml` has an example. If a firewall has to tell LetsDate apart from other programs, give it nodes of its own, because its
requests to the outside come from the address of the node.

## Step 9: Install and check

In the folder `Docker/kubernetes-helm-chart`:

```bash
helm install letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
```

Helm answers with the next commands. This one shows the pods:

```bash
kubectl get pods -n letsdate-namespace
```

```
NAME                                   READY   STATUS    RESTARTS   AGE
cache-deployment-7d9b66bb99-pvf47      1/1     Running   0          30s
db-deployment-bbddd84bc-jxdw5          1/1     Running   0          30s
letsdate-deployment-67f5b5689b-hmxvr   1/1     Running   0          30s
```

`letsdate-deployment` waits for the other two, so it shows `Init:0/2` at first. All have to become `Running` with `1/1`. With a database or a Redis of
your own, there are fewer. Then open it:

| Your way in | How |
|---|---|
| none yet | `kubectl port-forward service/letsdate 8080:80 -n letsdate-namespace`, then `http://localhost:8080` |
| Ingress or Gateway | the address in `PublicUrl` |
| `NodePort` | `kubectl get service letsdate -n letsdate-namespace` shows the port |
| `LoadBalancer` | the same command shows the address under `EXTERNAL-IP` |

Create the administrator, see [First start](First-Start.md).

## A whole example

A small company runs LetsDate for its members. It has a PostgreSQL service, a mail server, and a cluster with Traefik. The pictures stay on a volume,
because one server is enough.

1. The namespace comes first, because the Secrets have to be in it:

   ```bash
   kubectl create namespace letsdate-namespace
   ```

2. The passwords in `secrets.env`, and the Secret from it:

   ```
   ConnectionStrings__InternalDb=Host=db.example.com;Port=5432;Database=letsdate;Username=letsdate;Password=...;SSL Mode=Require
   EmailSettings__SmtpPassword=...
   ```

   ```bash
   kubectl create secret generic letsdate-secrets -n letsdate-namespace --from-env-file=secrets.env
   kubectl create secret tls letsdate-tls -n letsdate-namespace --cert=letsdate.crt --key=letsdate.key
   rm secrets.env
   ```

3. `my-values.yaml`:

   ```yaml
   installNameSpace: false
   app:
     image: registry.example.com/letsdate:2.0.0
     fileStorage:
       persistence:
         size: 50Gi
         storageClass: managed-csi
   internalDatabase:
     skipDeployment: true
   secrets:
     envFromSecret: letsdate-secrets
   advanced:
     ingress:
       enabled: false            # true after the administrator exists
       className: traefik
       tls:
         - hosts: [letsdate.example.com]
           secretName: letsdate-tls
   ```

4. These lines are different in `my-appsettings.json`. `InternalDbType` is `Postgres` already:

   ```json
   "PublicUrl": "https://letsdate.example.com",
   "TrustedProxies": [ "10.244.0.0/16" ]
   ```

   ```json
   "SmtpHost": "smtp.example.com",
   "SmtpPort": 587,
   "SmtpUser": "letsdate@example.com",
   "FromEmail": "letsdate@example.com"
   ```

5. Install, wait, and create the administrator at `http://localhost:8080`:

   ```bash
   helm install letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
   kubectl rollout status deployment/letsdate-deployment -n letsdate-namespace
   kubectl port-forward service/letsdate 8080:80 -n letsdate-namespace
   ```

6. Set `advanced.ingress.enabled: true` in `my-values.yaml`, and bring the change into the cluster:

   ```bash
   helm upgrade letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
   ```

   Helm ends with the address. Open `https://letsdate.example.com` on another computer, sign in, and upload a picture.
7. Go through [Before real people use it](#before-real-people-use-it).

## An update

After each change of `my-values.yaml` or `my-appsettings.json`, and for a new version of LetsDate, run:

```bash
helm upgrade letsdate . --values my-values.yaml --set-file appSettings=my-appsettings.json
```

**Always name both files.** Without them, `helm upgrade` takes the values of the chart again, and your settings are gone from the cluster. Your files are
not changed, so the right command brings everything back.

![Five steps: helm upgrade checks the values, the old server stops, the new one waits for the database, updates the tables, and is ready](diagrams/kubernetes-upgrade.png)

*What happens then:*

1. The chart checks your values. If something does not fit, it says so, and nothing was changed.
2. With the volume of one node, the old server stops first. It finishes the requests that are running.
3. The new server waits for PostgreSQL and Redis.
4. It updates the tables of the database, if the new version needs that.
5. When `/health/ready` answers, people reach it again. This usually takes less than a minute. Until then, and for a moment
   longer, the proxy can answer `503`.

With several servers, a new one starts first, and an old one stops when the new one is ready. So there is always one that answers.

For a new version of LetsDate there is more to do before this command:

1. Make a [backup](Upgrade-and-Backup.md#kubernetes). An old version cannot use the database any more after a new one has updated it.
2. Get the new version with `git pull` and `git submodule update --init`, and build the image with a new tag, as in Step 2.
3. Write the tag into `my-values.yaml`.
4. Compare the new `appsettings.json` with yours. Copy new settings into yours when you want to change them. Without that, LetsDate uses their defaults.
5. Run the command above, and look at the page.

[Upgrade and backup](Upgrade-and-Backup.md) has the same for the other ways, and what to do when you want to go back.

## Before real people use it

- [ ] The administrator exists, and has a good password.
- [ ] People reach it by HTTPS only.
- [ ] `HttpSettings.PublicUrl` and `HttpSettings.TrustedProxies` are set, and only the proxy can reach the pods.
- [ ] No password is in `my-appsettings.json` or `my-values.yaml`.
- [ ] Only people who look after LetsDate may look into the namespace. `kubectl auth can-i get secrets -n letsdate-namespace --as <user>` asks for one
  user.
- [ ] The storage class encrypts the volumes. A database service is set up, if LetsDate has to run all the time.
- [ ] There is a [backup](Upgrade-and-Backup.md), and you have tried to restore it.
- [ ] Mails arrive, if you set a mail server.
- [ ] With several servers: sticky sessions work, and a message from one browser arrives in another.
- [ ] The network plugin supports NetworkPolicy, or nobody else uses the cluster. Otherwise every pod can reach Redis, which has no password.

## Update the built-in PostgreSQL

For a small update, such as 19.1 to 19.2, write the exact version into `internalDatabase.image`, and run `helm upgrade`. **A new major version, such
as 19 to 20, does not start on the old data.** Dump the data with the old version, and read it in with the new one:

1. Stop LetsDate, and write the database into a file:

   ```bash
   kubectl scale deployment/letsdate-deployment --replicas=0 -n letsdate-namespace
   kubectl exec -n letsdate-namespace deploy/db-deployment -- pg_dump -U letsdate -d letsdate --no-owner > letsdate.sql
   ```

   Look into the file before you go on. It has to end with `PostgreSQL database dump complete`.
2. Delete the database with its volume. **This cannot be undone:**

   ```bash
   kubectl delete deployment db-deployment -n letsdate-namespace
   kubectl delete pvc postgres-data-claim -n letsdate-namespace
   ```

3. Set the new `internalDatabase.image`, and run `helm upgrade` with `--set app.replicationFactor=0` in addition.
4. Read the file in, when `db-deployment` is ready:

   ```bash
   kubectl exec -i -n letsdate-namespace deploy/db-deployment -- psql -U letsdate -d letsdate -v ON_ERROR_STOP=1 < letsdate.sql
   ```

5. Run `helm upgrade` without the addition. LetsDate starts with the old data.

## Keeping the data

![Uninstalling removes the pods, Services and settings. The volumes, the password and the namespace stay](diagrams/kubernetes-kept.png)

*After `helm uninstall`, the data is still there. Only you can delete it.*

`helm uninstall` and `helm upgrade` never delete the volumes, the password of the built-in database, and the namespace that the chart created. They
have the mark `helm.sh/resource-policy: keep`.

| You want to | What happens to the data |
|---|---|
| change from the built-in to another database | the volume stays, and the new database is empty. Copy the data first, with the [database commands](Command-Line.md) or `pg_dump` |
| change from the volume to another file storage | the volume stays. Copy the pictures first |
| install again after `helm uninstall` | with the same name `letsdate`, Helm takes over the volumes and the password |
| install again with another name | Helm refuses it, because the volumes belong to the old name |

**If somebody has removed the mark**, the chart refuses an upgrade that would delete a volume or the namespace, and says so. This sets it again:

```bash
kubectl annotate pvc postgres-data-claim filestore-claim -n letsdate-namespace helm.sh/resource-policy=keep
kubectl annotate namespace letsdate-namespace helm.sh/resource-policy=keep
```

**If the volume of the database is there, but not the Secret `db-login`**, the chart refuses to go on, because PostgreSQL still has the old password.
Set it in `internalDatabase.settings.password`, or delete the volume if nobody needs it.

### From version 1 of the chart

The chart in `Docker/helm` was version 1. In version 2, all names and values are new, so it cannot update the old installation. Your data stays where
it is, and the new installation uses it:

1. Make a [backup](Upgrade-and-Backup.md).
2. Remove the old installation. Its volume `letsdate-data` stays:

   ```bash
   helm uninstall letsdate --namespace letsdate
   ```

3. Name the old namespace and the old volume in `my-values.yaml`:

   ```yaml
   nameSpace: letsdate
   installNameSpace: false
   app:
     image: registry.example.com/letsdate:2.0.0
     fileStorage:
       persistence:
         existingClaim: letsdate-data
   internalDatabase:
     skipDeployment: true
   ```

4. Copy your old settings into `my-appsettings.json`. For the database in the volume, choose [SQLite](#sqlite).
5. Install as in Step 9. In the commands of this page, the namespace is `letsdate` for you.

## From Helm 3 to Helm 4

Helm 3 gets no security fixes after February 10, 2027. Helm 4 takes over an installation as it is: nothing has to be converted, and the data stays.

1. Make a [backup](Upgrade-and-Backup.md#kubernetes), as before each change.
2. `kubectl version` shows the version of your cluster as `Server Version`. Take a Helm 4 that fits it, see [Before you start](#before-you-start).
3. [Install it](https://helm.sh/docs/intro/install/) on each computer that runs Helm for LetsDate. `helm version` has to show `v4`.
4. Run the same `helm upgrade` as always, and look at the pods.

One thing is different for installations that were made with Helm 4. They notice when somebody changed something by hand, for example with
`kubectl edit`, and an upgrade can stop with `conflict occurred while applying object`. The message names the field. Write the value that you want
into `my-values.yaml`, and run the upgrade once with `--force-conflicts` in addition. Nothing is lost by that.

## Remove it

```bash
helm uninstall letsdate
```

Helm answers with what it kept:

```
These resources were kept due to the resource policy:
[PersistentVolumeClaim] postgres-data-claim
[PersistentVolumeClaim] filestore-claim
[Secret] db-login
[Namespace] letsdate-namespace
```

The volumes, the password and the namespace stay. This deletes them. **The database and the pictures are gone then, and nothing brings them back:**

```bash
kubectl delete namespace letsdate-namespace
```

If you created the namespace yourself and it has other things in it, delete only the parts of LetsDate:

```bash
kubectl delete pvc postgres-data-claim filestore-claim -n letsdate-namespace
kubectl delete secret db-login letsdate-secrets -n letsdate-namespace
```

## When something goes wrong

If Helm says `The chart refuses these values:`, nothing was changed. Below it is a line for each problem, with what to set instead.

If a pod does not start, its state says where to look:

![The states of a pod from Pending to Running 1/1, and the command that helps at each of them](diagrams/kubernetes-pod-states.png)

*`kubectl get pods -n letsdate-namespace` shows the state. The commands below are in the same order.*

```bash
kubectl describe pods -l app=letsdate-pod -n letsdate-namespace
kubectl logs deployment/letsdate-deployment -n letsdate-namespace -c wait-for-db
kubectl logs deployment/letsdate-deployment -n letsdate-namespace
```

These are the most common ones:

| What you see | What to do |
|---|---|
| `ErrImageNeverPull` or `ImagePullBackOff` | the cluster does not have the image, or cannot get it from the registry. Look at the name and the tag in `app.image`, and at the login in `global.imagePullSecrets` |
| `Pending` for more than a minute | there is often no storage for a volume. `kubectl get storageclass` shows the classes, and `storageClass` has to name one of them |
| `PostgreSQL is running but refused the login` in the log of `wait-for-db` | the password in your values is not the one in the database, see [the built-in PostgreSQL](#the-built-in-postgresql) |
| `mkdir: can't create directory '/var/lib/postgresql/pgdata': Permission denied` in the log of `db-deployment` | set `internalDatabase.fixDataPermissions: true` |
| `The application cannot start: ...` in the log of LetsDate | the line names the setting and the reason |
| everything is `Running`, and the browser shows `502`, `503` or `404` | the proxy does not reach LetsDate: `kubectl get ingress` has to show your host name and a class that exists |

[Troubleshooting](Troubleshooting.md#kubernetes) has all of them, and [those of LetsDate itself](Troubleshooting.md#the-application-does-not-start).

## In detail

### What the chart makes

| Object | Name | What it is |
|---|---|---|
| Namespace | `letsdate-namespace` | the part of the cluster for everything below |
| Deployment, Service | `letsdate-deployment`, `letsdate` | the servers, and their address inside the cluster |
| ServiceAccount | `letsdate-deployment-sa` | the identity of the servers, without a token for the Kubernetes API |
| ConfigMap | `letsdate-config` | `appsettings.json` |
| Deployment, Service, Secret | `db-deployment`, `db`, `db-login` | the built-in PostgreSQL and its password |
| Deployment, Service | `cache-deployment`, `cache` | the built-in Redis |
| PersistentVolumeClaim | `postgres-data-claim`, `filestore-claim` | the volumes of the database and of the application |
| NetworkPolicy | `db-deployment-ingress`, `cache-deployment-ingress` | only pods of this namespace reach the database and the cache |
| Ingress, HTTPRoute | `letsdate-ingress`, `letsdate` | the ways in, when they are turned on |

The names are under `advanced` in `values.yaml`.

### Connections

For the people who look after the network. Requests **to** LetsDate come through the proxy only. LetsDate itself opens connections **to** its database, the
mail server and so on. Kubernetes allows all of them, unless somebody has locked them. Then two things are needed: a rule that allows the connection, and
a way from the cluster to the other network, for example to a mail server in the office.

Inside the cluster:

| From | To | Port |
|---|---|---|
| ingress controller or Gateway | the servers of LetsDate | 8080 |
| other pods | the Service `letsdate` | 80, `advanced.app.servicePort` |
| the servers | PostgreSQL, Redis | 5432, 6379 |

From the servers to the outside, only what you use:

| To | Port |
|---|---|
| DNS | 53 |
| a database of your own | 5432 PostgreSQL, 1433 SQL Server, 3306 MySQL |
| a Redis of your own | 6379, or 6380 with encryption |
| the mail server | 587, 465 or 25 |
| the file storage, sign-in with a provider | 443 |
| a directory (LDAP) | 636, or 389 |

From outside, these connections have the address of the node and not that of the pod. So a firewall there has to allow the nodes, or
[nodes of its own](#step-8-several-servers-and-resources) for LetsDate.

The chart makes no rules for outgoing connections. If yours have to be locked, this allows LetsDate only what it needs. Remove the lines that you do not
use, and add the ports of the table that are missing:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: letsdate-outgoing
  namespace: letsdate-namespace
spec:
  podSelector:
    matchLabels:
      app: letsdate-pod
  policyTypes: [Egress]
  egress:
    - ports:                                # DNS
        - { protocol: UDP, port: 53 }
        - { protocol: TCP, port: 53 }
    - to:                                   # the built-in PostgreSQL
        - podSelector:
            matchLabels:
              app: db-pod
      ports:
        - { protocol: TCP, port: 5432 }
    - to:                                   # the built-in Redis
        - podSelector:
            matchLabels:
              app: cache-pod
      ports:
        - { protocol: TCP, port: 6379 }
    - ports:                                # the mail server, a file storage, sign-in with a provider
        - { protocol: TCP, port: 587 }
        - { protocol: TCP, port: 443 }
```

### Who runs in the containers

| Container | User | Image |
|---|---|---|
| LetsDate | 1654 | yours |
| PostgreSQL, `wait-for-db` | 70 | `postgres:19-alpine` |
| Redis | 999 | `redis:8-alpine` |
| `wait-for-cache` | 65534 | `busybox:1.38.0` |
| `fix-db-permissions`, only with `fixDataPermissions` | 0 (root), with no right but `CHOWN` | `busybox:1.38.0` |

No container can write to its own disk, only into its volumes, and none has special rights. So the pods fit the Pod Security Standard `restricted`,
except with `fixDataPermissions`. The user of PostgreSQL is the one of the Alpine images; those on Debian have another one.

### The start, the checks and the stop

| | What Kubernetes does |
|---|---|
| Start | `wait-for-db` waits until the database takes the login. `wait-for-cache` waits up to a minute for Redis. Then LetsDate has `app.startSeconds`, 600 seconds, to start |
| Gets requests | while `/health/ready` answers. Not while the database is away |
| Starts it again | after a minute without an answer of `/health/live` |
| Stop | 5 seconds until the ingress controller knows, then up to 30 seconds for running requests |

With a volume for one node, an update stops the old server before it starts the new one, and LetsDate is away for a moment. Otherwise the new server
starts first.

### The logs

`kubectl logs` shows them. The files in `/app/data/Logs` are gone with the pod, unless `app.logs.existingClaim` names a volume of yours, see
[Several servers](Several-Servers.md#a-log-folder-for-each-node).

### A certificate for the login keys

LetsDate keeps the keys that protect the login cookies in the database. If you want them encrypted there, give it a certificate:

```bash
kubectl create secret generic letsdate-key -n letsdate-namespace --from-file=key.pfx
```

```yaml
secrets:
  files: [letsdate-key]
```

In `my-appsettings.json`, set the path `/etc/letsdate/letsdate-key/key.pfx` in `LoginSettings.KeyCertificate.Path`. The password of the file goes into
your Secret as `LoginSettings__KeyCertificate__Password`. Keep a copy of the certificate with your backup.

## Sources

- [Using Helm](https://helm.sh/docs/intro/using_helm/)
- Kubernetes: [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/),
  [volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/),
  [network policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/),
  [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/),
  [the end of ingress-nginx](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/)
- [Gateway API](https://gateway-api.sigs.k8s.io/), [External Secrets Operator](https://external-secrets.io/)
