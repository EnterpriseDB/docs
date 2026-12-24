---
title: Hybrid Manager on AWS (EKS) with the installer console
description: Deploy Hybrid Manager on Amazon Elastic Kubernetes Service (EKS) with the installer console, from an empty Amazon Web Services (AWS) account to a reachable HM console.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/quickstart/aws/
lastModified: 2026-12-18T15:31:23-05:00
---

# Hybrid Manager on AWS (EKS) with the installer console

This quickstart deploys Hybrid Manager (HM) on a dedicated EKS cluster in AWS. You start with an empty AWS account and finish with a reachable HM console, using the installer console.

It mirrors the six phases of the step-by-step [installation documentation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/): plan, gather requirements, deploy Kubernetes, prepare your environment, install HM, and explore post-installation. The quickstart prescribes Phases 1 and 2 for you, so you start at Phase 3. Each phase links to the documentation that explains it in depth.

Run the commands one at a time, in order, in a single terminal session. Later commands reuse the shell variables that earlier commands set. If you open a new terminal tab, set the variables again.

## Before you begin

Make sure you have the following.

### Accounts and access

- An AWS user or role that can create EKS clusters, EC2 instances, and load balancers.
- Permission to create Amazon Elastic Block Store (EBS) volumes, Amazon S3 buckets, and AWS Identity and Access Management (IAM) roles and policies.
- Quota in your AWS region for one new virtual private cloud (VPC) and for at least 32 vCPUs of On-Demand standard instances. The new VPC counts against the default limit of five VPCs per region.
- An EDB subscription token.
- A domain where you can create a Domain Name System (DNS) record for the HM console, such as an Amazon Route 53 hosted zone.

### Tools on your workstation

| Tool                     | Version                                                                                                                                                      | Check with                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| AWS CLI                  | Version 2 or later                                                                                                                                           | `aws --version`                                  |
| `kubectl`                | Within one minor version of your cluster's Kubernetes version                                                                                                | `kubectl version --client`                       |
| `eksctl`                 | A release that supports your Kubernetes version                                                                                                              | `eksctl version`                                 |
| `helm`                   | 3.0 or later                                                                                                                                                 | `helm version`                                   |
| `edbctl`                 | 1.12.0 or later                                                                                                                                              | `edbctl --version`                               |
| `psql`                   | Any [supported PostgreSQL release](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/supported_versions/)                     | `psql --version`                                 |
| `go`, `node`, and `pnpm` | Go 1.26.12 or later, Node.js 22 or later, and pnpm 11.4.0. Needed only to build the installer console from source in [5.1](#51-start-the-installer-console). | `go version`, `node --version`, `pnpm --version` |

> **Note**
>
> `edbctl` versions earlier than 1.12.0 aren't aware of HM 1.5, and the installer console warns you if yours is too old.

> **Note**
>
> On macOS, `brew install libpq` installs `psql` without adding it to your `PATH`. Add it with `export PATH="/opt/homebrew/opt/libpq/bin:$PATH"`.

## Phases

- [x] Phase 1: [Plan your architecture](#phase-1-plan-your-architecture)
- [x] Phase 2: [Gather system requirements](#phase-2-gather-system-requirements)
- [ ] Phase 3: [Deploy the EKS cluster](#phase-3-deploy-the-eks-cluster)
- [ ] Phase 4: [Prepare your environment](#phase-4-prepare-your-environment)
- [ ] Phase 5: [Install Hybrid Manager](#phase-5-install-hybrid-manager)
- [ ] Phase 6: [Explore post-installation](#phase-6-explore-post-installation)

---

## Phase 1: Plan your architecture

The quickstart prescribes this architecture so you don't have to design one. The [Planning your architecture](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/planning_arch/) documentation covers the full set of choices and trade-offs.

- **Topology.** One dedicated EKS cluster for HM, in a single region.
- **Nodes.** A control-plane node group for HM's services and a Postgres node group for database workloads. HM places workloads with the `edbaiplatform.io/control-plane` and `edbaiplatform.io/postgres` node labels, respectively.
- **Ingress.** One public Network Load Balancer (NLB), which the AWS Load Balancer Controller creates for HM's Istio ingress gateway. EKS doesn't include this controller, so you install it in Phase 3.
- **Scenarios.** **Core** (always on), plus **Analytics**, **DBaaS**, **PGD**, and **Marketplace**. The installer console also offers **Klio** and **Chatbot**, which this quickstart leaves unselected.

---

## Phase 2: Gather system requirements

These are the prescribed requirements for the architecture above. The [Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/) documentation gives the full matrix and the reasoning behind each value.

| Requirement                    | Quickstart value                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kubernetes                     | EKS, x86-64 node groups, and a currently supported EKS Kubernetes version                                                                      |
| Control-plane nodes            | 3 × `m5.2xlarge` (8 vCPU, 32 GB), 500 GB `gp3` root volume                                                                                     |
| Data-plane nodes               | 1 × `m5.2xlarge`. Use three or more for high availability.                                                                                     |
| Block storage                  | A `gp3` storage class and a `VolumeSnapshotClass`, using the `aws-ebs-csi-driver` and `snapshot-controller` add-ons                            |
| Object storage                 | A dedicated, empty S3 bucket and an IAM role that HM assumes without static credentials                                                        |
| Ingress and DNS                | The AWS Load Balancer Controller, which creates a public NLB, and a canonical name (CNAME) record that points your portal hostname at that NLB |
| Transport Layer Security (TLS) | A self-signed certificate for a test console, or a `cert-manager` issuer for production                                                        |
| Registry and token             | Images from `docker.enterprisedb.com/pgai-platform` and an EDB subscription token                                                              |

> **Note**
>
> EKS sets each node's pod capacity from the Container Network Interface (CNI) plugin's network-interface table. With the default settings, an `m5.2xlarge` node allows 58 pods. To raise the limit above HM's roughly 60-pods-per-node minimum (see [Set your node abstractions](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/k8s_install/#set-your-node-abstractions)), set `ENABLE_PREFIX_DELEGATION=true` on the VPC CNI add-on.

---

## Phase 3: Deploy the EKS cluster

### 3.1 Sign in to AWS and set variables

If you sign in with AWS IAM Identity Center single sign-on (SSO), sign in and export your profile name. Otherwise, run `aws configure`, or export your access keys.

Sign in. A browser window opens, and the command ends with a message that you're signed in.

```shell
aws sso login
```

Set your SSO profile for this terminal. The command prints nothing.

```shell
export AWS_PROFILE="<your-sso-profile>"
```

Set the variables that later commands reuse. Use your own ticket or project ID for `TICKET`, in lowercase. It prefixes every resource name and tags the cluster and bucket, so you can find and remove everything later. The command prints nothing.

```shell
export AWS_REGION="us-east-1"
export TICKET="ticket-00000"
export CLUSTER="${TICKET}-hm"
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
```

Check the variables. You should see a value inside every pair of brackets. An empty pair means a variable isn't set, so add any missing variables before you continue.

```shell
echo "region=[$AWS_REGION] ticket=[$TICKET] cluster=[$CLUSTER] account=[$ACCOUNT_ID]"
```

Check that your credentials work and belong to the right account. The output shows your account ID and the Amazon Resource Name (ARN) of your user or role.

```shell
aws sts get-caller-identity
```

### 3.2 Create the cluster and node groups

Create the cluster with its control-plane node group and the IAM OpenID Connect (OIDC) provider that later steps need. This takes roughly 15 to 20 minutes, and the command ends when the cluster is ready.

```shell
eksctl create cluster \
  --name "$CLUSTER" --region "$AWS_REGION" \
  --nodegroup-name "${TICKET}-cp" --node-type m5.2xlarge \
  --nodes 3 --nodes-min 3 --nodes-max 3 \
  --node-volume-size 500 --node-volume-type gp3 \
  --node-labels "edbaiplatform.io/control-plane=true" \
  --managed --with-oidc \
  --tags "ticket=$TICKET"
```

Check the nodes. You should see three nodes, all with `true` in the `CONTROL-PLANE` column.

```shell
kubectl get nodes -L edbaiplatform.io/control-plane
```

Add the data-plane node group for Postgres workloads. This takes a few minutes, and the command ends when the node is ready.

```shell
eksctl create nodegroup \
  --cluster "$CLUSTER" --region "$AWS_REGION" \
  --name "${TICKET}-dp" --node-type m5.2xlarge \
  --nodes 1 --nodes-min 1 --nodes-max 1 \
  --node-volume-size 500 --node-volume-type gp3 \
  --node-labels "edbaiplatform.io/postgres=true" \
  --managed
```

Check the nodes again. You should see four nodes: three labeled `edbaiplatform.io/control-plane` and one labeled `edbaiplatform.io/postgres`.

```shell
kubectl get nodes -L edbaiplatform.io/control-plane,edbaiplatform.io/postgres
```

### 3.3 Install the cluster add-ons

EKS doesn't install the Pod Identity agent or the snapshot controller. HM's backup path needs the snapshot controller's custom resource definitions (CRDs).

Install the Pod Identity agent. The command ends with a message that the add-on is created.

```shell
eksctl create addon --cluster "$CLUSTER" --region "$AWS_REGION" --name eks-pod-identity-agent --force
```

Install the snapshot controller. The command ends with a message that the add-on is created.

```shell
eksctl create addon --cluster "$CLUSTER" --region "$AWS_REGION" --name snapshot-controller --force
```

Check that the snapshot definitions exist. The output lists custom resource definitions that end in `snapshot.storage.k8s.io`.

```shell
kubectl get crd | grep snapshot.storage.k8s.io
```

### 3.4 Configure block storage

EKS provides a `gp2` default storage class but no `gp3` class and no `VolumeSnapshotClass`. HM uses `gp3` for better price and performance, and a snapshot class for backups.

Create an IAM role for the EBS Container Storage Interface (CSI) driver. The command ends with a message that the role is created.

```shell
eksctl create iamserviceaccount \
  --cluster "$CLUSTER" --region "$AWS_REGION" \
  --namespace kube-system --name ebs-csi-controller-sa \
  --role-name "${TICKET}-ebs-csi-role" \
  --attach-policy-arn arn:aws:iam::aws:policy/service-role/AmazonEBSCSIDriverPolicy \
  --role-only --approve
```

Store the role's ARN. The command prints nothing.

```shell
export EBS_CSI_ROLE_ARN=$(aws iam get-role --role-name "${TICKET}-ebs-csi-role" --query 'Role.Arn' --output text)
```

Install the EBS CSI driver add-on with that role. The command ends with a message that the add-on is created.

```shell
eksctl create addon --cluster "$CLUSTER" --region "$AWS_REGION" \
  --name aws-ebs-csi-driver --service-account-role-arn "$EBS_CSI_ROLE_ARN" --force
```

Remove the default marker from `gp2`, so that `gp3` can be the only default. The output says that `gp2` is patched.

```shell
kubectl patch sc gp2 -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"false"}}}'
```

Create the `gp3` storage class and the snapshot class. The output says that both are created.

```shell
kubectl apply -f - <<'EOF'
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: gp3
  annotations:
    storageclass.kubernetes.io/is-default-class: "true"
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
---
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshotClass
metadata:
  name: eks-snapshotclass
driver: ebs.csi.aws.com
deletionPolicy: Delete
EOF
```

Check the storage classes. Only `gp3` should show `(default)`. Check the whole list, because `kubectl get sc gp3` doesn't show the default marker.

```shell
kubectl get sc
```

Check the snapshot class. You should see `eks-snapshotclass` with the `ebs.csi.aws.com` driver.

```shell
kubectl get volumesnapshotclass
```

### 3.5 Create object storage

HM stores backups and write-ahead log (WAL) archives in an S3 bucket. You create the bucket, an IAM role that HM assumes without static access keys, and the `edb-object-storage` secret that points at them. The role trusts both identity mechanisms HM can use: EKS Pod Identity and OIDC web identity. For details, see [Configuring object storage](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/object_storage/#aws-iam-eks-and-rosa).

Set the names that the next commands use. The command prints nothing.

```shell
export BUCKET="${TICKET}-hm-object-store-${ACCOUNT_ID}"
export OBJ_ROLE_NAME="${TICKET}-hm-object-storage"
```

Store the cluster's OIDC provider host name. The command prints nothing.

```shell
export OIDC_HOST=$(aws eks describe-cluster --name "$CLUSTER" --region "$AWS_REGION" --query "cluster.identity.oidc.issuer" --output text | sed 's|^https://||')
```

Create the bucket. The output shows the bucket's location.

```shell
aws s3api create-bucket --bucket "$BUCKET" --region "$AWS_REGION" \
  $( [ "$AWS_REGION" != "us-east-1" ] && echo "--create-bucket-configuration LocationConstraint=$AWS_REGION" )
```

Tag the bucket with your ticket ID. The command prints nothing.

```shell
aws s3api put-bucket-tagging --bucket "$BUCKET" --tagging "TagSet=[{Key=ticket,Value=$TICKET}]"
```

Write the role's trust policy to a file. The command prints nothing.

```shell
cat <<EOF > object-storage-trust.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PodIdentity",
      "Effect": "Allow",
      "Principal": {"Service": "pods.eks.amazonaws.com"},
      "Action": ["sts:AssumeRole", "sts:TagSession"]
    },
    {
      "Sid": "WebIdentity",
      "Effect": "Allow",
      "Principal": {"Federated": "arn:aws:iam::${ACCOUNT_ID}:oidc-provider/${OIDC_HOST}"},
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {"StringEquals": {"${OIDC_HOST}:aud": "sts.amazonaws.com"}}
    }
  ]
}
EOF
```

Create the role. The output shows the new role's details.

```shell
aws iam create-role --role-name "$OBJ_ROLE_NAME" --assume-role-policy-document file://object-storage-trust.json
```

Write the access policy to a file. The command prints nothing.

```shell
cat <<EOF > object-storage-policy.json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket", "s3:GetBucketLocation"],
    "Resource": ["arn:aws:s3:::$BUCKET", "arn:aws:s3:::$BUCKET/*"]
  }]
}
EOF
```

Attach the policy to the role. The command prints nothing.

```shell
aws iam put-role-policy --role-name "$OBJ_ROLE_NAME" --policy-name hm-object-storage \
  --policy-document file://object-storage-policy.json
```

Store the role's ARN. The command prints nothing.

```shell
export OBJ_ROLE_ARN=$(aws iam get-role --role-name "$OBJ_ROLE_NAME" --query 'Role.Arn' --output text)
```

Check the values before you create the secret. Both pairs of brackets must contain a value. If either is empty, the secret is created with empty values, and the installer console's object-storage check fails.

```shell
echo "bucket=[$BUCKET] role=[$OBJ_ROLE_ARN]"
```

Create the `edb-system` namespace if it doesn't exist. The output says that the namespace is created or unchanged.

```shell
kubectl create namespace edb-system --dry-run=client -o yaml | kubectl apply -f -
```

Create the secret. It must be named `edb-object-storage` and be in the `edb-system` namespace. The output says that the secret is created.

```shell
kubectl apply -f - <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: edb-object-storage
  namespace: edb-system
stringData:
  auth_type: workloadIdentity
  aws_region: "$AWS_REGION"
  aws_role_arn: "$OBJ_ROLE_ARN"
  bucket_name: "$BUCKET"
EOF
```

Check that your credentials can reach the bucket. The command prints nothing when it succeeds.

```shell
aws s3api head-bucket --bucket "$BUCKET"
```

Check that the secret exists. The output shows `edb-object-storage` with type `Opaque`.

```shell
kubectl get secret edb-object-storage -n edb-system
```

> **Note**
>
> You don't create an EKS Pod Identity association. The installer console's object-storage check runs from your workstation with your own AWS credentials, and HM's backups reach the bucket through the role you created.

### 3.6 Install the AWS Load Balancer Controller

EKS has no built-in load-balancer controller. Install the AWS Load Balancer Controller so that HM's Istio ingress gateway can get a public NLB. For details, see [Deploying your Kubernetes cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/k8s_install/) and [Load balancer controller](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/#51-load-balancer-controller).

Download the controller's IAM policy. Confirm that it matches the controller version you install. The command saves `iam_policy.json` in the current directory.

```shell
curl -O https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json
```

Create the policy in your account. The output shows the new policy's details.

```shell
aws iam create-policy --policy-name "${TICKET}-AWSLoadBalancerControllerIAMPolicy" --policy-document file://iam_policy.json
```

Create the controller's service account and IAM role. The command ends with a message that the service account is created.

```shell
eksctl create iamserviceaccount \
  --cluster "$CLUSTER" --region "$AWS_REGION" \
  --namespace kube-system --name aws-load-balancer-controller \
  --role-name "${TICKET}-alb-controller-role" \
  --attach-policy-arn "arn:aws:iam::${ACCOUNT_ID}:policy/${TICKET}-AWSLoadBalancerControllerIAMPolicy" \
  --approve
```

Add the Helm repository. The output says the repository is added.

```shell
helm repo add eks https://aws.github.io/eks-charts
```

Update the repository index. The output says that the update is complete.

```shell
helm repo update eks
```

Install the controller. The output says that the release is deployed.

```shell
helm upgrade --install aws-load-balancer-controller eks/aws-load-balancer-controller \
  -n kube-system \
  --set clusterName="$CLUSTER" \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller
```

Check the controller. It can show `0/2` for a short time. Wait until it shows `2/2`.

```shell
kubectl get deploy -n kube-system aws-load-balancer-controller
```

---

## Phase 4: Prepare your environment

The installer console runs on your workstation and uses your current `kubectl` context and your AWS credentials.

Check that `edbctl` is version 1.12.0 or later. The command prints the version. If it's older, upgrade it before you start the installer console.

```shell
edbctl --version
```

Check that `kubectl` points at the new cluster. The output is a context name that contains your cluster's name.

```shell
kubectl config current-context
```

Check that all four nodes are ready. You should see four nodes with the status `Ready`.

```shell
kubectl get nodes
```

Set the variables for the remaining phases. `DNS_DOMAIN` is a domain where you can create DNS records, without a trailing dot. `PORTAL_DOMAIN` is the host name that you browse to. The command prints nothing.

```shell
export HM_VERSION="1.5.0"
export DNS_DOMAIN="example.com"
export PORTAL_DOMAIN="portal-$TICKET.$DNS_DOMAIN"
```

Have your EDB subscription token ready. You enter it in the installer console in Phase 5, so you don't export it in your shell.

> **Note: The installer console now does the setup that earlier versions did with commands**
>
> The installer console creates the image-pull secret and installs the operator on its **Registry** screen. It creates the install secrets on its **Review** screen. You don't run `edbctl image-pull-secret create`, `edbctl hm create-install-secrets`, or `edbctl hm upgrade-operator` yourself. For production installs that manage each secret explicitly, see [Customizing secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customizing_secrets/).

---

## Phase 5: Install Hybrid Manager

### 5.1 Start the installer console

The installer console has seven screens: Version, Connect, Registry, Configure, Review, Install, and Done. You run it on your workstation, in a terminal that has your AWS credentials and the `kubectl` context for your new cluster. If you use SSO, export `AWS_PROFILE` in that terminal first.

The steps below build the installer from source. They need `go`, `node`, and `pnpm`.

Go to the installer's source directory. The command prints nothing.

```shell
cd upm-hm-installer
```

Build the installer. The build ends without errors and creates `bin/hm-installer`.

```shell
make build
```

Start the installer console. The command keeps running and shows the address it listens on. Leave this terminal open.

```shell
./bin/hm-installer
```

Open `http://127.0.0.1:8080` in your browser. On the welcome page, select **Get Started**.

> **Warning: Reach the installer only on your workstation**
>
> The installer console has **no authentication**. It's for install-time use only, and it listens on `127.0.0.1` so that only your workstation can reach it. Never expose it through an Ingress, a LoadBalancer, or any other public endpoint.

### 5.2 Work through the installer screens

Each screen checks its work before it lets you continue. For the operator method in detail, see [Install Hybrid Manager on Kubernetes](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/).

#### 5.2.1 Version

Enter `1.5.0` in **Hybrid Manager Version**, and then select **Next: Connect**. If the console warns that your `edbctl` is too old, upgrade it as described in Phase 4 and restart the console.

#### 5.2.2 Connect

The **Cluster** card shows what the console detected: the `kubectl` context, the Kubernetes version, the platform (**Amazon EKS**), the nodes (`4 nodes · 1 labelled for Postgres · 3 control plane`), the storage classes (`gp3 (default), gp2`), and the load balancer.

Under **Prerequisites**, the **Nodes**, **Storage**, and **Load balancer** rows show a green check. **Operator** reads **Installed in the next step**, and the pull secret and the Hybrid Manager custom resource definitions are installed on the **Registry** screen, so they don't need action yet.

Check the **Object storage** row. It shows the `edb-system/edb-object-storage` secret and its values, `auth_type`, `aws_region`, `aws_role_arn`, and `bucket_name`. Select **Test credentials**. The console shows **Object storage accepted the credentials** and that the bucket is reachable. The test runs from your workstation with your AWS credentials. If the row says that the secret wasn't found, create it as described in Phase 3, refresh the page, and test again.

Select **Next: Registry**.

#### 5.2.3 Registry

1. Leave the registry as `docker.enterprisedb.com/pgai-platform` and the username as `pgai-platform`.
2. In **Password or token**, enter your EDB subscription token.
3. Select **Test access**. The console shows **Registry accepted the credentials** and `authenticated (HTTP 200)` when the token is valid.
4. Select **Install Operator**. The **Operator** card changes from **Not installed** to **Installed** and shows that the operator is running in `edb-hcp-operator-system`. **Create Pull Secret** stays unavailable until this finishes, because the pull secret goes in the operator's namespace.
5. Select **Create Pull Secret**. The console shows **Pull secret saved**, and the **Pull secret** card shows `edb-hcp-operator-system/edb-cred` as **Present**. The console also copies the secret to the namespaces that need it.
6. Select **Next: Configure**.

Check the operator in your terminal. The `edb-hcp-operator-controller-manager` pod should show `1/1` and `Running`.

```shell
kubectl get pods -n edb-hcp-operator-system
```

#### 5.2.4 Configure

The screen has three tabs: **Platform**, **Scenarios**, and **Networking**. The values you enter become the `HybridControlPlane` custom resource.

On **Platform**, check or enter the following:

- **Installation Flavour.** `EKS`. The console detects it from the cluster.
- **Container Registry.** `docker.enterprisedb.com/pgai-platform`. The console fills it in from the cluster.
- **Hybrid Manager Version.** `1.5.0`. The console fills it in from the **Version** screen.
- **Portal Domain Name.** The value of `$PORTAL_DOMAIN`.
- **Portal Port.** `443`.
- **Storage Class.** `gp3`.
- **Location Name.** Leave the default, `primary`.

Print the portal domain name to copy it. The command prints your host name.

```shell
echo "$PORTAL_DOMAIN"
```

Select **Next: Scenarios**.

On **Scenarios**, select **Analytics**, **DBaaS**, **PGD**, and **Marketplace**. **Core** is required and always on. Under **Advanced Settings**, check that **Image Discovery Container Registry** is `docker.enterprisedb.com/pgai-platform` and that **Image Discovery Authentication Type** is **Token**. Leave **Enable EDB Usage Reporting** off for a proof of concept. Select **Next: Networking**.

On **Networking**, keep **Network Access** set to **LoadBalancer** and set **Load Balancer Mode** to **Public Allowed**. The console sets the provider to `aws`, and it creates an internet-facing NLB, so you don't add a load-balancer annotation. Enter an **Admin Email** and **Admin Password**, and then select **Next: Review**. This is your console login, so choose a password you'll remember.

#### 5.2.5 Review

The console summarizes your **Platform**, **Networking**, and **Scenarios** settings. Use **Edit** on a card to change a value. To read the `HybridControlPlane` that the console applies, select **⋯ > View YAML config**. It shows `flavour: eks` and `hcpVersion: v1.5.0`, and it doesn't contain the admin password.

Under **Before Applying to Cluster**, the **Pull secret**, **Operator**, and **Object storage** rows show a green check. **Install secrets** shows a red mark until you create them.

1. On the **Install secrets** row, select **Create install secrets**. The console runs `edbctl` to create the platform's core secrets, which needs `edbctl` 1.12.0 or later. The row turns green, and the button changes to **Recreate install secrets**.
2. Select **Next: Install**. The button stays unavailable until all checks pass and the configuration is valid.

Check the secrets in your terminal. The output lists the secrets that `edbctl` created.

```shell
kubectl get secret -n edb-system -l app.kubernetes.io/managed-by=edbctl
```

#### 5.2.6 Install

The console shows **Configuration applied**, checks the secrets that the custom resource references (each one shows `Valid`), and then shows **Installing components** with a progress count and a time estimate, for example `5 of 36 · 10s elapsed · 20m left (est.)`. This takes roughly 15 to 20 minutes for the scenarios in this quickstart. More scenarios take longer, because the operator pulls component images as each one deploys.

To follow the rollout from a second terminal, run the next command. The phase changes from `deploying` to `deployed`.

```shell
kubectl get hybridcontrolplane -A
```

If a pod stays in `ImagePullBackOff`, run `kubectl describe pod` on it and read its events. `not found` means that the image tag isn't in your registry, and `401 Unauthorized` means that the registry rejected your credentials.

When the install finishes, the console shows **Hybrid Manager is installed** and tells you to point DNS at the cluster and open the portal. Select **Next: Done**.

#### 5.2.7 Done

The **Done** screen shows the portal address, the email address to sign in with, and the installation's health. When the health checks for pods, databases, backups, nodes, and certificates all pass, the health shows **Healthy**. The portal address works after you create the DNS record in the next section.

When you finish, press Ctrl+C in the installer console's terminal to stop it. Your HM installation doesn't depend on the console staying up.

### 5.3 Point DNS at the load balancer and sign in

On AWS, the NLB has a generated host name instead of a static IP address, so you create a CNAME record, not an A record.

Store the load balancer's host name. The command prints nothing.

```shell
export LB_HOST=$(kubectl get svc -n edb-system istio-ingressgateway -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
```

Check it. The output shows a host name that ends in `elb.<region>.amazonaws.com`.

```shell
echo "$LB_HOST"
```

Create a CNAME record from `$PORTAL_DOMAIN` to `$LB_HOST` in your DNS provider. If your zone is in Route 53, use the following commands.

List your hosted zones and find the `Id` of the zone for `$DNS_DOMAIN`. The output is a table of zone names and IDs.

```shell
aws route53 list-hosted-zones --query "HostedZones[].{Name:Name,Id:Id}" --output table
```

Set the zone ID, without the `/hostedzone/` prefix. The command prints nothing.

```shell
export ZONE_ID="<hosted-zone-id>"
```

Write the change to a file. The command prints nothing.

```shell
cat <<EOF > /tmp/change-portal.json
{
  "Changes": [{
    "Action": "UPSERT",
    "ResourceRecordSet": {
      "Name": "${PORTAL_DOMAIN}",
      "Type": "CNAME",
      "TTL": 300,
      "ResourceRecords": [{"Value": "${LB_HOST}"}]
    }
  }]
}
EOF
```

Create the record. The output shows a change with the status `PENDING`.

```shell
aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" --change-batch file:///tmp/change-portal.json
```

Check the record. After a few minutes, the output shows the load balancer's host name as the canonical name of `$PORTAL_DOMAIN`.

```shell
nslookup "$PORTAL_DOMAIN"
```

> **Note**
>
> The installer console derives the agent (Beacon) host name from the portal domain by default, so one record covers a `core` and `dbaas` install like this one. For production, set separate portal and agent host names and create a record for each. See [DNS requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/#52-dns).

Browse to `https://<portal_domain_name>` and sign in with the HM console admin email and password that you entered on the **Networking** screen.

#### Accept the browser's certificate warning

HM uses a self-signed certificate by default, so your browser shows a warning before the sign-in page. For example, the warning might say "Your connection is not private". To continue, expand the advanced details on the warning page and choose the option to proceed to the site. For production, replace the self-signed certificate. See [Implementing TLS certificates](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/cert-man/).

---

## Phase 6: Explore post-installation

Create a single-instance Postgres cluster with the command-line interface (CLI), connect to it, and check that backups work. You can also create the cluster in the HM console.

### 6.1 Connect edbctl to HM

The CLI talks to your running HM, so you authenticate it with an access key from the HM console. In the console, open the menu with your name and organization at the top right, select **My Account**, open the **Access Keys** tab, and select **Create New Key**. Copy the key, because HM shows it only once. See [Access key](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/access_key/).

Import the key. `edbctl` prompts for a name to store the credential under and for the key, so the key doesn't end up in your shell history. The command ends with a message that the key is imported and that the context credential is switched.

```shell
edbctl credential import-access-key --address "https://$PORTAL_DOMAIN:443"
```

List your projects. The output shows each project's ID and name.

```shell
edbctl project list
```

Set the context project by its name, as the list shows it. Don't use the ID. The output confirms the new value.

```shell
edbctl config set context_project "<project-name>"
```

### 6.2 Create a Postgres cluster

In the console, open the menu at the top right and select **Locations** to find the location ID. This installation has one managed location, `managed-primary`.

List the Postgres images for your location and version. The output lists images with an `ImageID` for each. Note the `ImageID` of the newest one.

```shell
edbctl image list-image-tags --location-id managed-primary --pg-type postgres --major-version 17
```

Write the cluster definition to a file. Replace `<image-id>` with your `ImageID`, and choose a password of at least 12 characters. The `backupSchedule` value is a cron expression with six fields, which start with seconds. `0 0 6 * * *` takes a backup at 06:00 UTC every day, and `edbctl` rejects a five-field expression. The command prints nothing.

```shell
cat > pg.yaml <<'EOF'
clusterType: single
clusterName: my-first-pg
password: ChangeMe-12chars-min
primaryPgName: primary-node
imageId: <image-id>
deploymentLocation: managed-primary
networking: private
backupRetentionPeriod: 7d
backupSchedule: "0 0 6 * * *"
instanceSize:
  cpuCores: 1
  memoryGi: 2
storage:
  databaseStorage:
    sizeGi: 10
    storageClass: gp3
EOF
```

Create the cluster. The output shows the new cluster's ID. Note it, because later commands use it as `<cluster-id>`.

```shell
edbctl cluster create -F pg.yaml -y
```

Check the cluster's status. This takes about 10 minutes. Run the command until the output shows `"phase": "Cluster in healthy state"` and `"deployed": true`.

```shell
edbctl cluster list --id <cluster-id> -o json | grep -E '"phase"|"deployed"'
```

### 6.3 Connect to the cluster

A cluster created with `networking: private` is reachable only inside your VPC. Its connection information shows a host name that starts with the cluster ID and contains `rw-external`, but that name points at an internal load balancer. To connect from your workstation, forward a local port to the cluster's read/write service.

Show the connection information. The output shows the user (`edb_admin`), the database (`edb_admin`), and the port (5432).

```shell
edbctl cluster list-connection-info --id <cluster-id>
```

Forward a local port to the cluster's service, which is in a namespace named after the cluster ID with `-a` added. The command keeps running and shows `Forwarding from 127.0.0.1:15432 -> 5432`. Leave this terminal open, and run the next command in another terminal.

```shell
kubectl -n <cluster-id>-a port-forward svc/<cluster-id>-a-rw 15432:5432
```

Connect with `psql`. It prompts for the password from `pg.yaml`, and then it shows the `edb_admin=>` prompt.

```shell
psql "host=127.0.0.1 port=15432 dbname=edb_admin user=edb_admin sslmode=require"
```

At the prompt, check the server version. The output shows the PostgreSQL version of the image that you chose. Enter `\q` to leave `psql`.

```sql
select version();
```

To connect without a port-forward, create the cluster with `networking: public` and list the client IP ranges that can connect under `allowedIpRanges` in `pg.yaml`.

### 6.4 Check that backups reach S3

HM takes the first backup of the new cluster soon after it becomes healthy.

List the backups. The output shows a backup with the method `BARMAN_CLOUD` and the status `BACKUP_PHASE_COMPLETED`.

```shell
edbctl backup list --cluster-id <cluster-id>
```

List the backup files in your bucket. The output shows the base backup and the WAL files under `customer-pg-backups/`, in a folder named after the cluster.

```shell
aws s3 ls "s3://$BUCKET/customer-pg-backups/" --recursive | head
```

From here, continue with [Exploring your post-installation options](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/post_install/).

---

## Clean up

Because every resource carries your `$TICKET` prefix, you can find them all for teardown or a cost review. Remove them in this order, so that nothing is left behind.

Delete the Postgres cluster, so that HM removes it before you remove the infrastructure. The output confirms that the deletion started.

```shell
edbctl cluster delete --id <cluster-id> -y
```

Delete the ingress service, so that the controller removes the load balancer. The output says that the service is deleted.

```shell
kubectl -n edb-system delete svc istio-ingressgateway
```

Delete the cluster. This also removes the node groups and the IAM roles that `eksctl` created. It takes roughly 10 minutes.

```shell
eksctl delete cluster --name "$CLUSTER" --region "$AWS_REGION" --wait
```

`eksctl delete cluster` doesn't remove the EBS volumes that HM created for its persistent volume claims. List the volumes that are no longer attached. Check that the list is yours before you delete anything.

```shell
aws ec2 describe-volumes --region "$AWS_REGION" --filters "Name=tag-key,Values=kubernetes.io/created-for/pvc/name" "Name=tag-key,Values=kubernetes.io/cluster/$CLUSTER" "Name=status,Values=available" --query "Volumes[].[VolumeId,Size]" --output text
```

Delete the volumes in the list. The output prints `deleted` and the ID for each volume.

```shell
for v in $(aws ec2 describe-volumes --region "$AWS_REGION" --filters "Name=tag-key,Values=kubernetes.io/created-for/pvc/name" "Name=tag-key,Values=kubernetes.io/cluster/$CLUSTER" "Name=status,Values=available" --query "Volumes[].VolumeId" --output text); do aws ec2 delete-volume --region "$AWS_REGION" --volume-id "$v" && echo "deleted $v"; done
```

Empty the bucket. The output lists the deleted files.

```shell
aws s3 rm "s3://$BUCKET" --recursive
```

Delete the bucket. The output says that the bucket is removed.

```shell
aws s3 rb "s3://$BUCKET"
```

Delete the policy from the object-storage role. The command prints nothing.

```shell
aws iam delete-role-policy --role-name "$OBJ_ROLE_NAME" --policy-name hm-object-storage
```

Delete the object-storage role. The command prints nothing.

```shell
aws iam delete-role --role-name "$OBJ_ROLE_NAME"
```

Delete the load-balancer controller's policy. The command prints nothing.

```shell
aws iam delete-policy --policy-arn "arn:aws:iam::${ACCOUNT_ID}:policy/${TICKET}-AWSLoadBalancerControllerIAMPolicy"
```

Check that nothing with your prefix remains. Both commands should list no names.

```shell
aws s3api list-buckets --query "Buckets[?starts_with(Name, '${TICKET}')].Name"
```

```shell
aws iam list-roles --query "Roles[?starts_with(RoleName, '${TICKET}')].RoleName"
```

Delete the portal's CNAME record from your DNS zone. Then, on your workstation, delete the stored `edbctl` credential. The output confirms the deletion.

```shell
edbctl credential delete "<credential-name>"
```

If you ever set `trust-all-ssl-certificates` to `on` to work around a certificate error, set it back to `off`. The output confirms the new value.

```shell
edbctl config set trust-all-ssl-certificates off
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
