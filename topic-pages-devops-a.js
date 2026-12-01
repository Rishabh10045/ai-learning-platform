// DevOps & Cloud subject (Dec 2026 gaps audit), part 1: Docker and Kubernetes for a Java backend engineer.
// Facts follow docs.docker.com, kubernetes.io, the Spring Boot reference and the JDK 21 java man page cited in docs.
import { makePage, section, source } from './topic-pages-format-v2.js';

export const devopsPagesA = {
  'devops-docker': makePage('devops-docker', {
    title: 'Docker for Java services',
    why: 'Most Java backend teams ship Spring Boot services as container images, so interviewers expect you to write a sensible Dockerfile, explain layers and caching, size the JVM inside a memory limit, and debug a container that was killed or never received its shutdown signal.',
    visual: 'Two boxes side by side: a big build stage with the JDK and Maven, and a small runtime stage that copies in only the extracted application layers. Arrows show which layers change on a code commit (only the top one) and which stay cached.',
    sections: [
      section('devops-docker-images', 'Images, layers and multi-stage builds',
        'An image is a stack of read-only layers; each Dockerfile instruction such as COPY or RUN creates one. Docker reuses a cached layer when the instruction and its inputs are unchanged, and rebuilds that layer and every layer after it when they change. So put rarely changing steps, like downloading dependencies, before frequently changing ones, like copying source code.',
        'A multi-stage build uses one stage with the full JDK and build tool to compile and package, and a second stage with only a JRE to run. Only what you COPY --from the build stage reaches the final image, which removes compilers, caches and source code. A smaller image pulls faster, starts faster on new nodes and has fewer packages with known vulnerabilities.',
        'Spring Boot jars can be extracted into layers: dependencies, Spring Boot loader, snapshot dependencies and application classes. The Spring Boot reference shows java -Djarmode=tools -jar application.jar extract --layers in the build stage, then one COPY per layer in the runtime stage. A code change then rebuilds only the small application layer while the large dependency layer stays cached.'),
      section('devops-docker-jvm', 'The JVM inside a container',
        'Modern JVMs, including JDK 21, detect the container\u2019s memory and CPU limits. By default the maximum heap is 25 percent of the available memory, which wastes most of a container that runs only the JVM. Setting -XX:MaxRAMPercentage=75 (or a value you have measured) gives the heap a larger share while leaving room for metaspace, thread stacks, direct buffers and the code cache.',
        'If total memory use crosses the container limit, the kernel kills the process with SIGKILL and the container exits with code 137, often shown as OOMKilled. A Java OutOfMemoryError is different: the heap is full but the process is still alive. Distinguishing the two tells you whether to raise the container limit, lower the heap share or fix a leak.',
        'Use the exec form of ENTRYPOINT, such as ENTRYPOINT ["java", "-jar", "app.jar"], so java runs as process 1 and receives SIGTERM directly. With the shell form, a shell becomes process 1 and may not forward the signal, so the JVM never runs its shutdown hooks and in-flight requests are cut off when the platform force-kills it.'),
      section('devops-docker-hygiene', 'Image hygiene and security',
        'Run as a non-root user created in the Dockerfile, so a compromised application cannot write to system paths in the container. Keep a .dockerignore that excludes target directories, .git and local secrets from the build context. Never bake secrets into image layers; even if a later layer deletes a file, it remains in the earlier layer and can be extracted.',
        'Pin base images to a specific version tag or digest so builds are reproducible, and rebuild regularly to pick up security patches. Scan images in CI for known vulnerabilities. Label images with the Git commit, and deploy by digest so every environment runs exactly the same bytes.',
        'Keep one main process per container and log to standard output, letting the platform collect logs. Health checks are usually defined by the orchestrator, for example Kubernetes probes calling Spring Boot Actuator health endpoints, rather than by a HEALTHCHECK instruction inside the image.')
    ],
    steps: ['Build stage: copy pom and download dependencies', 'Build stage: copy source and package the jar', 'Extract Spring Boot layers', 'Runtime stage: JRE base, non-root user, copy layers', 'Exec-form ENTRYPOINT with a measured MaxRAMPercentage'],
    mistakes: [
      'Copying the whole source tree before resolving dependencies, which defeats layer caching.',
      'Shipping the JDK, Maven cache and source code in the runtime image.',
      'Leaving the default 25 percent heap in a container that only runs the JVM.',
      'Using shell-form ENTRYPOINT so SIGTERM never reaches the JVM.',
      'Writing secrets into a layer and deleting them later.'
    ],
    failures: [
      'A service restarted every few hours with exit code 137 because heap plus thread stacks and direct buffers exceeded the container limit.',
      'Deployments dropped in-flight requests because the shell-form entrypoint did not forward SIGTERM and the JVM was killed after the grace period.',
      'A leaked cloud key was found in an old image layer even though the Dockerfile removed it in a later step.'
    ],
    tradeoffs: [
      ['Multi-stage build', 'Small runtime images and no build tools in production.', 'Very simple local experiments.', 'Single-stage image for local use only.'],
      ['Layered Spring Boot jar', 'Frequent deploys with large, stable dependencies.', 'Tiny apps where layers add little.', 'Copy the fat jar as one layer.'],
      ['MaxRAMPercentage', 'Heap should scale with the container limit.', 'You need an exact, fixed heap size.', 'Set -Xmx explicitly.']
    ],
    questions: [
      ['What is a Docker image layer?', 'A read-only filesystem change created by one Dockerfile instruction.', 'Layers are cached and shared between images. When an instruction or its inputs change, that layer and all later layers are rebuilt.', 'Do not describe an image as one big file.',
        ['What is a container in relation to an image?', 'A running instance with a thin writable layer on top of the image.'],
        ['Why does instruction order matter?', 'Changing an early layer invalidates the cache for every later one.']],
      ['Why use a multi-stage build for a Spring Boot service?', 'To build with the JDK and Maven but ship only a JRE and the application.', 'The final image omits compilers, caches and source code, so it is smaller and has a smaller attack surface. Only files copied from the build stage reach it.', 'Do not ship the build tools to production.',
        ['What does COPY --from do?', 'Copies files from an earlier stage into the current stage.'],
        ['Does it slow the build?', 'Not much, and the cached dependency layer usually makes rebuilds faster.']],
      ['How do you get good layer caching for Maven builds?', 'Copy the pom first and download dependencies, then copy the source.', 'Dependencies change rarely, so that layer stays cached while code changes rebuild only later layers. Extracting Spring Boot layers applies the same idea to the runtime image.', 'Do not COPY . . as the first step.',
        ['Which command resolves dependencies?', 'mvn dependency:go-offline or a first package run, depending on the setup.'],
        ['What are Spring Boot jar layers?', 'Dependencies, the Spring Boot loader, snapshot dependencies and application classes.']],
      ['What is the default maximum heap of a JVM in a container?', '25 percent of the memory available to the container.', 'JDK 21 reads the cgroup limit and applies MaxRAMPercentage, whose default is 25. Raising it to about 75 is common for a JVM-only container, after measuring non-heap memory.', 'Do not set the heap equal to the container limit.',
        ['What uses memory outside the heap?', 'Metaspace, thread stacks, code cache, direct buffers and GC structures.'],
        ['How do you check the effective heap?', 'Run java -XX:+PrintFlagsFinal -version inside the container and look at MaxHeapSize.']],
      ['A container exits with code 137. What happened?', 'It was killed with SIGKILL, usually by the out-of-memory killer.', 'Total process memory crossed the container limit, which is different from a Java OutOfMemoryError. Compare heap settings, thread counts and direct memory with the limit.', 'Do not only look for OutOfMemoryError in the logs.',
        ['How is 137 calculated?', '128 plus signal number 9.'],
        ['What would an OutOfMemoryError look like?', 'A Java stack trace while the process may continue or exit with its own code.']],
      ['Why should the ENTRYPOINT use exec form?', 'So java is process 1 and receives SIGTERM directly.', 'With shell form, a shell is process 1 and may not forward signals, so the JVM is killed after the grace period without shutdown hooks. Graceful shutdown in Spring Boot depends on receiving the signal.', 'Do not wrap java in a shell script without exec.',
        ['What if you need a startup script?', 'End it with exec java so java replaces the shell.'],
        ['What does Spring Boot do on SIGTERM?', 'Stops accepting new requests and lets in-flight ones finish within a timeout.']],
      ['How do you keep secrets out of images?', 'Inject them at runtime through the platform, never through image layers.', 'Deleted files remain in earlier layers and can be extracted by anyone with the image. Use environment variables or mounted secrets from the orchestrator, or BuildKit secret mounts during builds.', 'Do not COPY a .env file into the image.',
        ['What is a BuildKit secret mount?', 'A RUN option that exposes a secret to one build step without storing it in a layer.'],
        ['How do you catch leaks?', 'Secret scanning in CI and image scanning.']],
      ['Scenario: the image is 900 MB and deployments are slow. What do you change?', 'Multi-stage build, a JRE base image, a .dockerignore and layered jars.', 'Most of the size is usually the JDK, build caches and copied target folders. After the change, deploys transfer only the small application layer when code changes.', 'Do not just compress the image and keep its contents.',
        ['How do you see what takes space?', 'docker history or an image inspection tool.'],
        ['Is a distroless or slim base worth it?', 'Often, with care for debugging tools you lose.']],
      ['Scenario: rolling deploys drop a few requests each time. What do you check in the container?', 'Exec-form ENTRYPOINT and graceful shutdown handling.', 'If SIGTERM reaches the JVM, Spring Boot\u2019s graceful shutdown, enabled by default from Spring Boot 3.4, drains in-flight requests. The orchestrator must also stop routing traffic before the shutdown begins.', 'Do not raise timeouts without checking signal handling.',
        ['Which setting controls the drain time?', 'spring.lifecycle.timeout-per-shutdown-phase.'],
        ['What does Kubernetes add?', 'Readiness removal and a preStop delay before SIGTERM.']],
      ['Scenario: security asks why your container runs as root. What do you do?', 'Create a non-root user in the Dockerfile and switch to it with USER.', 'The JVM does not need root to listen on ports above 1024. Also make the filesystem read-only where possible and drop extra Linux capabilities in the orchestrator.', 'Do not argue that containers are isolated enough.',
        ['How do you bind to port 80 then?', 'Listen on 8080 and let the Service or load balancer map port 80.'],
        ['Where else is non-root enforced?', 'In the Kubernetes securityContext with runAsNonRoot.']]
    ],
    revision: [
      'Layers cache by instruction; order rarely changing steps first.',
      'Multi-stage: build with JDK, run with JRE.',
      'Spring Boot: extract --layers for cache-friendly images.',
      'Default heap is 25 percent of container memory; tune MaxRAMPercentage.',
      'Exit 137 means SIGKILL, usually out of memory.',
      'Exec-form ENTRYPOINT, non-root user, no secrets in layers.'
    ],
    docs: [source('Docker docs · Multi-stage builds', 'https://docs.docker.com/build/building/multi-stage/'), source('Spring Boot reference · Dockerfiles', 'https://docs.spring.io/spring-boot/reference/packaging/container-images/dockerfiles.html'), source('JDK 21 java command (MaxRAMPercentage)', 'https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html')]
  }),
  'devops-kubernetes': makePage('devops-kubernetes', {
    title: 'Kubernetes for backend developers',
    why: 'Even developers who never run a cluster are asked how their service behaves on Kubernetes: how it is deployed and rolled out, how probes decide when it gets traffic, what requests and limits do to the JVM, and how configuration and secrets reach the pod.',
    visual: 'A Deployment box owning a ReplicaSet with three pods. A Service with a stable name points only at pods whose readiness light is green. During a rollout one new pod appears, turns green, and then one old pod is removed.',
    sections: [
      section('devops-k8s-objects', 'Pods, Deployments and Services',
        'A Pod is the smallest deployable unit: one or more containers that share a network namespace and volumes, scheduled together on one node. You rarely create pods directly. A Deployment declares the desired number of replicas and the pod template, and manages ReplicaSets so that the right number of pods with the current template are running.',
        'A Service gives a stable virtual IP and DNS name to a changing set of pods selected by labels. ClusterIP exposes it inside the cluster, NodePort on each node\u2019s port, and LoadBalancer through a cloud load balancer. Ingress or the newer Gateway API route external HTTP traffic by host and path to Services.',
        'Pods are disposable. They can be rescheduled to another node at any time, get a new IP, and lose any local file not stored on a persistent volume. Design services to be stateless where possible and keep state in databases, caches or persistent volumes.'),
      section('devops-k8s-health', 'Probes, resources and graceful shutdown',
        'Readiness probes decide whether a pod receives traffic from Services; a failing readiness probe removes the pod from endpoints without restarting it. Liveness probes decide whether the container is restarted; a failing liveness probe kills it. Startup probes hold off the other probes until a slow-starting application, such as a large Spring Boot service, has started. Spring Boot Actuator exposes /actuator/health/liveness and /actuator/health/readiness for exactly this.',
        'Resource requests are what the scheduler reserves on a node; limits are the maximum. A container that exceeds its memory limit is killed (OOMKilled), while one that hits its CPU limit is throttled, which shows up as latency spikes rather than errors. Size the JVM heap from the memory limit, and be careful with tight CPU limits on JVMs that use several GC and JIT threads.',
        'On deletion, Kubernetes removes the pod from Service endpoints and sends SIGTERM, then waits terminationGracePeriodSeconds (30 by default) before SIGKILL. Because endpoint removal propagates asynchronously, a short preStop sleep helps avoid sending new requests to a pod that is already shutting down, and Spring Boot\u2019s graceful shutdown finishes in-flight work.'),
      section('devops-k8s-config', 'Configuration, rollouts and autoscaling',
        'ConfigMaps hold non-secret configuration and Secrets hold sensitive values; both can be exposed as environment variables or mounted files. Secrets are only base64-encoded by default, not encrypted, so cluster admins enable encryption at rest and restrict access with RBAC, or use an external secret manager. Mounted files can update without a restart, while environment variables need a new pod.',
        'A Deployment\u2019s rolling update replaces pods gradually, controlled by maxSurge and maxUnavailable, both 25 percent by default. New pods must pass readiness before old ones are removed, which is why a wrong readiness probe either blocks a rollout or lets broken pods take traffic. kubectl rollout undo returns to the previous ReplicaSet.',
        'The HorizontalPodAutoscaler changes the replica count based on metrics such as average CPU utilisation relative to requests, or custom metrics like queue depth. It works only if requests are set realistically. Cluster autoscalers add nodes when pods cannot be scheduled, which takes minutes, so scaling for sudden spikes still needs headroom.')
    ],
    steps: ['Deployment declares replicas and pod template', 'Scheduler places pods using resource requests', 'Startup then readiness probes pass; Service routes traffic', 'Rolling update adds new pods and removes old ones', 'On termination: remove from endpoints, SIGTERM, grace period'],
    mistakes: [
      'Using the same endpoint for liveness and readiness, including database checks in liveness.',
      'No requests set, so the scheduler and autoscaler cannot reason about load.',
      'Tight CPU limits on a JVM, causing throttling and latency spikes.',
      'Treating Secrets as encrypted by default.',
      'Storing uploads on the pod filesystem.'
    ],
    failures: [
      'A database outage made liveness probes fail, so Kubernetes restarted every pod in a loop and made recovery slower.',
      'A rollout stalled because readiness checked a dependency that the new version could not reach.',
      'P99 latency doubled after CPU limits were lowered, because the JVM was throttled during GC.'
    ],
    tradeoffs: [
      ['Separate liveness and readiness', 'Dependencies can fail without the process being broken.', 'Never; mixing them causes restart storms.', 'Liveness checks only the process itself.'],
      ['CPU limits', 'Strict multi-tenant fairness.', 'Latency-sensitive JVM services on dedicated nodes.', 'Set requests and leave CPU limits off or generous.'],
      ['Mounted config files', 'Config should change without restarts.', 'The app reads config only at startup.', 'Environment variables and a rollout.']
    ],
    questions: [
      ['What is the difference between a Pod and a Deployment?', 'A Pod runs containers; a Deployment manages replicas of a pod template and rollouts.', 'You declare the desired state in the Deployment and its ReplicaSets create and replace pods. Pods are disposable and can move between nodes.', 'Do not create bare pods for production services.',
        ['What does a ReplicaSet do?', 'Keeps a set number of pods matching a template running.'],
        ['What happens when a node dies?', 'The pods are recreated on other nodes by their controllers.']],
      ['What does a Service provide?', 'A stable name and virtual IP for a changing set of pods.', 'It selects pods by labels and routes only to ready ones. Clients use DNS like inventory.booking.svc.cluster.local instead of pod IPs.', 'Do not hard-code pod IPs.',
        ['What is ClusterIP?', 'The default Service type, reachable only inside the cluster.'],
        ['How does external traffic arrive?', 'Through a LoadBalancer Service, Ingress or the Gateway API.']],
      ['Explain readiness and liveness probes.', 'Readiness controls traffic; liveness controls restarts.', 'A failing readiness probe removes the pod from Service endpoints, while a failing liveness probe restarts the container. Spring Boot Actuator provides separate endpoints for each.', 'Do not put dependency checks in the liveness probe.',
        ['What is a startup probe for?', 'Slow-starting apps, so liveness does not kill them during startup.'],
        ['What should liveness check?', 'Only whether the process itself is healthy and responsive.']],
      ['What do resource requests and limits do?', 'Requests reserve capacity for scheduling; limits cap usage.', 'Exceeding the memory limit gets the container OOMKilled, while hitting the CPU limit throttles it. The autoscaler measures CPU against requests.', 'Do not leave requests unset.',
        ['What happens without a memory limit?', 'The pod can use node memory until the node is under pressure and evicts pods.'],
        ['How do you size the JVM?', 'Set MaxRAMPercentage relative to the memory limit after measuring.']],
      ['How does a rolling update work?', 'New pods start and pass readiness before old ones are removed, within maxSurge and maxUnavailable.', 'Both default to 25 percent. If new pods never become ready the rollout pauses, and kubectl rollout undo returns to the previous ReplicaSet.', 'Do not deploy with a readiness probe that always succeeds.',
        ['How do you watch a rollout?', 'kubectl rollout status deployment/name.'],
        ['What about database migrations?', 'Make them backward compatible so old and new pods can run together.']],
      ['How do you avoid dropped requests during shutdown?', 'Readiness removal, a short preStop delay, and graceful shutdown in the app.', 'Kubernetes removes the pod from endpoints and sends SIGTERM at roughly the same time, so a few seconds of preStop sleep lets routing catch up. Spring Boot then drains in-flight requests before the grace period ends.', 'Do not rely on SIGKILL timing.',
        ['What is the default grace period?', '30 seconds.'],
        ['Where is graceful shutdown configured?', 'server.shutdown=graceful, the default since Spring Boot 3.4, plus spring.lifecycle.timeout-per-shutdown-phase.']],
      ['Are Kubernetes Secrets encrypted?', 'Not by default; they are base64-encoded in etcd unless encryption at rest is enabled.', 'Protect them with encryption at rest, RBAC and limited access, or use an external secret manager with a sync controller. Base64 is an encoding, not encryption.', 'Do not commit Secret manifests with real values to Git.',
        ['How do pods consume Secrets?', 'As environment variables or mounted files.'],
        ['What is a common external option?', 'A cloud secret manager synced by a controller such as External Secrets.']],
      ['Scenario: pods restart in a loop during a database outage. What is wrong?', 'The liveness probe depends on the database.', 'Restarting cannot fix a database outage, and the restarts add load during recovery. Move the dependency check to readiness so pods stop taking traffic but stay alive.', 'Do not raise the failure threshold and leave the design.',
        ['What does Spring Boot include in liveness by default?', 'Application state only, not external dependencies.'],
        ['What should users see?', 'Fast errors or degraded responses from ready pods, if any.']],
      ['Scenario: latency spikes every few seconds but CPU usage looks low. What do you check?', 'CPU throttling caused by the CPU limit.', 'Average CPU can look low while the container is throttled in short bursts, often during GC. Check throttling metrics, then raise or remove the CPU limit and keep realistic requests.', 'Do not add replicas blindly.',
        ['Which metric shows throttling?', 'Container CPU throttled periods from cgroup metrics.'],
        ['Why do JVMs suffer more?', 'GC and JIT threads run in bursts that hit the quota.']],
      ['Scenario: traffic triples every evening. How do you scale?', 'A HorizontalPodAutoscaler on CPU or a request metric, plus node autoscaling with headroom.', 'HPA adds pods within a minute or so if nodes have room, while new nodes take minutes. Pre-scaling before the known peak avoids slow reactions.', 'Do not rely only on the cluster autoscaler for sudden spikes.',
        ['What does HPA need to work well?', 'Accurate resource requests and a metric that tracks load.'],
        ['How do you scale on queue depth?', 'Use custom or external metrics, for example through KEDA.']]
    ],
    revision: [
      'Deployment manages ReplicaSets; pods are disposable.',
      'Service gives a stable name to ready pods.',
      'Readiness controls traffic; liveness controls restarts.',
      'Memory over limit gets OOMKilled; CPU over limit gets throttled.',
      'Rolling update: maxSurge and maxUnavailable default 25 percent.',
      'Shutdown: endpoints removed, SIGTERM, 30 second grace by default.',
      'Secrets are base64, not encrypted, by default.'
    ],
    docs: [source('Kubernetes · Configure liveness, readiness and startup probes', 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/'), source('Kubernetes · Deployments', 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/'), source('Kubernetes · Resource management for pods and containers', 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'), source('Kubernetes · Secrets', 'https://kubernetes.io/docs/concepts/configuration/secret/')]
  })
};
