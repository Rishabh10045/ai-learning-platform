// DevOps & Cloud subject (Dec 2026 gaps audit), part 2: AWS core services, CI/CD and Git.
// Facts follow the AWS, GitHub Actions and git-scm documentation cited in docs.
import { makePage, section, source } from './topic-pages-format-v2.js';

export const devopsPagesB = {
  'devops-aws': makePage('devops-aws', {
    title: 'AWS core services for backend developers',
    why: 'Backend interviews in India often include "how would you deploy this on AWS?". The interviewer wants the right service for each job, IAM roles instead of keys, a sensible network layout, and an understanding of the delivery and consistency guarantees of S3, SQS and DynamoDB.',
    visual: 'A VPC with public subnets holding a load balancer and private subnets holding ECS tasks and an RDS database across two availability zones. Arrows go out to S3 and SQS, and each task wears a small IAM role badge instead of carrying keys.',
    sections: [
      section('devops-aws-compute', 'Compute: EC2, ECS, EKS and Lambda',
        'EC2 gives virtual machines that you patch and scale yourself, usually through Auto Scaling groups behind a load balancer. ECS runs containers with AWS-managed orchestration, either on EC2 instances you manage or on Fargate, where AWS runs the servers. EKS is managed Kubernetes, worth it when you need the Kubernetes ecosystem or portability, at the cost of more operational knowledge.',
        'Lambda runs functions on demand, scales automatically and bills per request and duration, with a maximum timeout of 15 minutes per invocation. Java cold starts can be slow, and Lambda SnapStart reduces them by restoring a snapshot of an initialised execution environment. Lambda suits event handlers, glue code and spiky low-volume APIs; steady high-volume services are often cheaper and more predictable on containers.',
        'A typical Spring Boot service runs as containers on ECS Fargate or EKS behind an Application Load Balancer, with health checks hitting Actuator endpoints. Choose based on the team\u2019s skills and the operational burden you can carry, not only on price.'),
      section('devops-aws-data', 'Storage and messaging: S3, RDS, DynamoDB, SQS and SNS',
        'S3 stores objects in buckets and, since December 2020, provides strong read-after-write consistency for PUTs and DELETEs. It is the default for files, backups and static assets, with presigned URLs to let clients upload or download directly. RDS runs managed relational databases such as PostgreSQL and MySQL, with Multi-AZ standby for failover and read replicas for read scaling.',
        'DynamoDB is a managed key-value and document store. Tables are partitioned by the partition key, so a well-distributed key is essential to avoid hot partitions. Reads are eventually consistent by default with an option for strongly consistent reads on the table, and global secondary indexes are eventually consistent.',
        'SQS standard queues deliver at least once and may reorder messages; FIFO queues preserve order within a message group and de-duplicate. A received message becomes invisible for the visibility timeout, and if it is not deleted in time it reappears, so consumers must be idempotent and the timeout must exceed processing time. A redrive policy moves messages that fail too many times to a dead-letter queue. SNS publishes to many subscribers, and SNS to several SQS queues is the usual fan-out pattern.'),
      section('devops-aws-security', 'IAM, VPC basics and CloudWatch',
        'IAM roles give temporary credentials to workloads: an instance profile for EC2, a task role for ECS, and IAM Roles for Service Accounts or EKS Pod Identity for Kubernetes pods. AWS\u2019s best practices recommend temporary credentials over long-term access keys and least-privilege policies that allow only the actions and resources the service needs.',
        'A VPC is your private network. Public subnets route to an internet gateway and usually hold load balancers; private subnets hold application tasks and databases and reach the internet, if needed, through a NAT gateway. Security groups are stateful firewalls attached to resources, for example allowing the database port only from the application\u2019s security group. VPC endpoints let private subnets reach S3 or SQS without going through NAT.',
        'CloudWatch collects logs, metrics and alarms. Send structured logs from containers, publish application metrics through Micrometer, and alarm on symptoms such as error rate and latency, plus queue age for SQS consumers. AWS X-Ray or OpenTelemetry collectors add distributed traces.')
    ],
    steps: ['Client → Application Load Balancer in public subnets', 'ALB → ECS Fargate tasks in private subnets', 'Task role grants access to S3 and SQS without keys', 'Tasks → RDS Multi-AZ in private subnets', 'CloudWatch logs, metrics and alarms watch it all'],
    mistakes: [
      'Putting access keys in environment variables or code instead of using roles.',
      'Placing databases in public subnets.',
      'An SQS visibility timeout shorter than processing time, causing duplicate processing.',
      'A DynamoDB partition key with few distinct values, causing hot partitions.',
      'Using Lambda for long-running or steady high-throughput work without checking cost and limits.'
    ],
    failures: [
      'Messages were processed twice because the SQS visibility timeout was 30 seconds and the job took 45.',
      'A leaked access key in a public repository was used to start expensive instances within hours.',
      'A DynamoDB table keyed by date throttled every morning because all writes hit one partition.'
    ],
    tradeoffs: [
      ['ECS Fargate', 'Containers without managing servers or Kubernetes.', 'You need Kubernetes features or portability.', 'EKS.'],
      ['Lambda', 'Event-driven, spiky, short tasks.', 'Steady high throughput or long jobs.', 'Containers on ECS or EKS.'],
      ['DynamoDB', 'Known access patterns at large scale.', 'Ad hoc queries and joins.', 'RDS PostgreSQL.']
    ],
    questions: [
      ['How should a service running on AWS get credentials?', 'Through an IAM role attached to its compute, which provides temporary credentials.', 'EC2 instance profiles, ECS task roles and EKS pod identities supply rotating credentials automatically. Long-term access keys in config are the most common cause of leaks.', 'Do not put access keys in application.yml.',
        ['What is least privilege?', 'Granting only the actions and resources the workload needs.'],
        ['How does the AWS SDK find role credentials?', 'Through its default credential provider chain.']],
      ['What is the difference between public and private subnets?', 'Public subnets route to an internet gateway; private subnets do not.', 'Load balancers live in public subnets, while application tasks and databases live in private ones. Private resources reach the internet, if needed, through a NAT gateway.', 'Do not give databases public IPs.',
        ['What is a security group?', 'A stateful firewall attached to resources such as instances or tasks.'],
        ['How can private subnets reach S3 without NAT?', 'Through a VPC gateway endpoint for S3.']],
      ['What does the SQS visibility timeout do?', 'Hides a received message from other consumers until it is deleted or the timeout expires.', 'If processing takes longer than the timeout, the message reappears and is processed again. Set it above the worst-case processing time and make consumers idempotent.', 'Do not assume SQS standard delivers exactly once.',
        ['What does a redrive policy do?', 'Moves messages that exceed a receive count to a dead-letter queue.'],
        ['When do you use FIFO queues?', 'When order within a message group and de-duplication matter.']],
      ['Is S3 strongly consistent?', 'Yes, S3 provides strong read-after-write consistency for PUTs and DELETEs since December 2020.', 'A read after a successful write returns the new object, and listings reflect it. That removed many old workarounds for eventual consistency.', 'Do not design around eventual consistency for S3 object reads today.',
        ['How do clients upload large files directly?', 'With presigned URLs and multipart upload.'],
        ['Is S3 a file system?', 'No, it is an object store with whole-object writes.']],
      ['When would you choose DynamoDB over RDS?', 'When access patterns are known, simple key-based and need large scale with low latency.', 'DynamoDB scales horizontally by partition key and needs design around queries up front. RDS is better for relational data, transactions across tables and ad hoc queries.', 'Do not pick DynamoDB and then need joins everywhere.',
        ['What causes hot partitions?', 'A partition key with few distinct values or skewed traffic.'],
        ['Are global secondary indexes strongly consistent?', 'No, GSI reads are eventually consistent.']],
      ['When is Lambda a good fit for Java?', 'Event-driven, spiky or low-volume work that finishes within 15 minutes.', 'Cold starts are the main concern for Java, which SnapStart reduces by restoring a snapshot. Steady high-throughput APIs are often cheaper on containers.', 'Do not run long batch jobs on Lambda.',
        ['What is the maximum Lambda timeout?', '15 minutes.'],
        ['What triggers Lambda?', 'API Gateway, SQS, S3 events, EventBridge schedules and more.']],
      ['How does SNS to SQS fan-out work?', 'One SNS topic publishes each message to several subscribed SQS queues.', 'Each consumer service gets its own queue with its own retries and dead-letter queue. A slow consumer does not block the others.', 'Do not let several services compete on one queue when each needs every message.',
        ['Can subscribers filter messages?', 'Yes, with SNS subscription filter policies.'],
        ['Why not SNS alone?', 'SQS adds buffering and retries for each consumer.']],
      ['Scenario: design the AWS deployment for a Spring Boot booking API.', 'ALB in public subnets, ECS Fargate tasks and RDS PostgreSQL Multi-AZ in private subnets, task roles for S3 and SQS, CloudWatch alarms.', 'Health checks use Actuator readiness, autoscaling follows CPU or request count, and secrets come from Secrets Manager. Across two availability zones, one zone failure leaves the service running.', 'Do not run a single instance in one zone for production.',
        ['Where do database credentials live?', 'In Secrets Manager, injected into the task at start.'],
        ['How do you deploy new versions?', 'Rolling or blue-green deployments of the ECS service.']],
      ['Scenario: duplicate emails are sent from an SQS consumer. What do you check?', 'Visibility timeout versus processing time, and idempotency of the consumer.', 'If the job outlives the timeout, the message is redelivered; standard queues can also deliver duplicates occasionally. Store a processed message id or use an idempotency key with the email provider.', 'Do not just increase the timeout and hope.',
        ['How can a consumer extend the timeout?', 'By calling ChangeMessageVisibility while working.'],
        ['Would FIFO solve it fully?', 'It de-duplicates within a window, but the consumer should still be idempotent.']],
      ['Scenario: an access key was committed to a public repo. What do you do?', 'Deactivate and delete the key immediately, check CloudTrail for misuse, and replace keys with roles.', 'Rotate any related secrets and review billing and resources created. Add secret scanning to CI to catch future leaks.', 'Do not just delete the commit; the key is already exposed.',
        ['Where do you see what the key did?', 'In CloudTrail logs.'],
        ['How do CI pipelines avoid keys?', 'With OIDC federation to assume a role.']]
    ],
    revision: [
      'IAM roles give temporary credentials; avoid access keys.',
      'Public subnets for load balancers; private for apps and databases.',
      'S3 is strongly consistent for reads after writes.',
      'SQS standard is at-least-once; set visibility timeout above processing time.',
      'DynamoDB: design the partition key; GSIs are eventually consistent.',
      'Lambda: up to 15 minutes; SnapStart helps Java cold starts.'
    ],
    docs: [source('AWS IAM · Security best practices', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html'), source('Amazon SQS · Visibility timeout', 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html'), source('Amazon S3 · Strong consistency', 'https://aws.amazon.com/s3/consistency/'), source('AWS Lambda · SnapStart', 'https://docs.aws.amazon.com/lambda/latest/dg/snapstart.html')]
  }),
  'devops-cicd': makePage('devops-cicd', {
    title: 'CI/CD pipelines',
    why: 'Interviewers ask how your code gets from a pull request to production because it reveals engineering maturity: automated tests and checks, building one artifact and promoting it, safe rollout strategies, database migrations that do not break running versions, and a fast rollback.',
    visual: 'A conveyor belt: a commit enters, passes build, test and scan gates, becomes one image with one digest, and that same image moves through staging and then production, where a canary slice of traffic tests it before the rest.',
    sections: [
      section('devops-cicd-pipeline', 'Pipeline stages and GitHub Actions',
        'Continuous integration runs on every push and pull request: compile, run unit and integration tests, run static analysis and dependency scanning, and build the artifact. Fast feedback matters, so put quick checks first and run slower suites in parallel. A red build blocks merging through branch protection rules.',
        'In GitHub Actions, a workflow file under .github/workflows defines triggers such as push and pull_request, jobs that run on runners, and steps that run commands or reusable actions. actions/setup-java can cache Maven or Gradle dependencies, and jobs can depend on each other with needs. Secrets are stored in the repository or environment settings and are masked in logs.',
        'For cloud access, prefer OpenID Connect federation: the workflow requests a short-lived token and assumes a cloud role, instead of storing long-lived keys as secrets. GitHub\u2019s security hardening guide documents this for AWS, Azure and Google Cloud.'),
      section('devops-cicd-delivery', 'Build once, promote, and roll out safely',
        'Build the container image once, tag it with the commit, and deploy the same image digest to staging and production. Rebuilding per environment can produce different bytes and hides bugs. Environment differences belong in configuration, not in the artifact. Continuous delivery keeps every main commit deployable; continuous deployment goes further and deploys automatically.',
        'Rolling updates replace instances gradually. Blue-green runs the new version beside the old and switches traffic at once, with instant rollback by switching back. Canary sends a small share of traffic to the new version and watches error rate and latency before increasing it. Feature flags separate deploying code from releasing a feature, so incomplete work can ship dark.',
        'Rollback must be fast and practiced: redeploy the previous digest, or switch traffic back in blue-green. Automate the decision where possible by comparing canary metrics with the baseline and aborting on regression.'),
      section('devops-cicd-migrations', 'Database migrations and pipeline hygiene',
        'During a rolling or canary deploy, old and new versions run at the same time against one database. Schema changes must therefore be backward compatible, using expand and contract: add a nullable column or new table first, deploy code that writes both, backfill, switch reads, and only later remove the old column. Tools like Flyway or Liquibase version and apply migrations, usually as a pipeline step before the app rollout.',
        'Keep pipelines reproducible: pin action versions, and pin build tool and base image versions. Cache dependencies but never cache build outputs between unrelated commits without keys. Make tests deterministic; a flaky test that is retried until green trains the team to ignore failures.',
        'Protect the path to production: required reviews, required status checks, environment protection rules with approvals for production, and audit logs of who deployed what. Measure lead time, deployment frequency, change failure rate and time to restore to see whether the pipeline helps.')
    ],
    steps: ['Push or pull request triggers the workflow', 'Build, test, analyse and scan in parallel jobs', 'Build one image and tag it with the commit', 'Deploy that digest to staging, then canary in production', 'Promote on healthy metrics or roll back automatically'],
    mistakes: [
      'Rebuilding the artifact separately for each environment.',
      'Storing long-lived cloud keys as CI secrets when OIDC is available.',
      'Dropping a column in the same release that stops using it.',
      'Retrying flaky tests until green instead of fixing them.',
      'No practiced rollback path.'
    ],
    failures: [
      'A release renamed a column in one migration; old pods still running during the rollout failed every query until the rollout finished.',
      'Production ran a different image than staging because the pipeline rebuilt it with a newer base image.',
      'A canary was promoted manually without looking at metrics and took down checkout for 20 minutes.'
    ],
    tradeoffs: [
      ['Canary', 'Risky changes with good metrics.', 'Very low traffic, where signals are noisy.', 'Blue-green with smoke tests.'],
      ['Blue-green', 'Instant switch and rollback.', 'Double capacity is too expensive.', 'Rolling update.'],
      ['Continuous deployment', 'Strong tests and monitoring.', 'Regulated releases needing approval.', 'Continuous delivery with a manual gate.']
    ],
    questions: [
      ['What is the difference between continuous integration, delivery and deployment?', 'CI tests every change; delivery keeps main always deployable; deployment ships every passing change automatically.', 'CI merges and verifies small changes often. Continuous delivery adds automated packaging and environments up to a manual release decision, while continuous deployment removes that manual step.', 'Do not call a nightly build continuous integration.',
        ['What blocks a merge?', 'Required status checks and reviews in branch protection.'],
        ['What makes delivery safe?', 'Automated tests, one artifact and fast rollback.']],
      ['What does a GitHub Actions workflow contain?', 'Triggers, jobs that run on runners, and steps inside each job.', 'Jobs run in parallel unless linked with needs, and steps run shell commands or reusable actions. Caching and matrices speed up builds across versions.', 'Do not put all checks in one serial job.',
        ['Where are workflow files stored?', 'Under .github/workflows in the repository.'],
        ['How are secrets exposed to steps?', 'Through the secrets context, masked in logs.']],
      ['Why build the artifact once and promote it?', 'So staging and production run exactly the same bytes.', 'Deploying one image digest everywhere means what you tested is what you ship. Configuration differs per environment, not the artifact.', 'Do not rebuild for production.',
        ['How do you identify the artifact?', 'By the image digest and the commit tag.'],
        ['Where does environment config come from?', 'Environment variables, config maps or a config service.']],
      ['Compare rolling, blue-green and canary deployments.', 'Rolling replaces gradually, blue-green switches all traffic at once, canary tests on a small slice first.', 'Rolling needs no extra capacity but mixes versions during the rollout. Blue-green gives instant rollback at double capacity, and canary limits the blast radius using live metrics.', 'Do not choose canary without metrics to judge it.',
        ['What do all three require?', 'Backward-compatible changes while versions overlap.'],
        ['Which gives the fastest rollback?', 'Blue-green, by switching traffic back.']],
      ['How do you run database migrations safely with rolling deploys?', 'Expand and contract: add first, migrate, switch, then remove later.', 'Old and new versions run together during the rollout, so each migration must work with both. Destructive changes happen only after no running version needs the old schema.', 'Do not rename or drop columns in the same release.',
        ['Which tools manage migrations?', 'Flyway or Liquibase.'],
        ['When do migrations run?', 'Usually as a pipeline step before the new version rolls out.']],
      ['How should CI authenticate to the cloud?', 'With OIDC federation to assume a short-lived role.', 'The workflow requests a token from GitHub, and the cloud provider trusts it for a specific repository and branch. No long-lived key is stored.', 'Do not store admin keys as repository secrets.',
        ['How do you restrict which workflows can assume the role?', 'Conditions on the token subject, such as repository and branch.'],
        ['What else should be protected?', 'Production environments with required approvals.']],
      ['What are feature flags for?', 'Separating deployment from release.', 'Code can be deployed turned off and enabled gradually for users or regions. Flags need cleanup, or they become permanent complexity.', 'Do not leave old flags in the code forever.',
        ['How do flags help rollback?', 'Turning off a flag is faster than redeploying.'],
        ['What is a risk of flags?', 'Untested combinations of flags.']],
      ['Scenario: a deploy broke production five minutes ago. What do you do first?', 'Roll back to the last known good version, then investigate.', 'Redeploy the previous digest or switch traffic back, confirm metrics recover, and communicate status. Root cause analysis happens after users are safe.', 'Do not debug in production while users fail.',
        ['What if the deploy included a migration?', 'Expand and contract makes the old version still compatible.'],
        ['How do you prevent a repeat?', 'Add the missing test or canary check found in the review.']],
      ['Scenario: the CI pipeline takes 40 minutes. How do you speed it up?', 'Cache dependencies, parallelise jobs, and run slow suites only where needed.', 'Split tests across parallel jobs, use Testcontainers reuse carefully, and avoid rebuilding unchanged modules. Measure each stage before optimising.', 'Do not delete tests to make it faster.',
        ['What gives the quickest win?', 'Dependency caching with setup-java.'],
        ['How do you handle flaky tests?', 'Quarantine, fix, and track them; do not auto-retry forever.']],
      ['Scenario: production must have an approval step. How do you add it in GitHub Actions?', 'Use an environment with required reviewers for the production deploy job.', 'The job pauses until an approver accepts, and the environment can hold its own secrets. The audit log records who approved.', 'Do not rely on people remembering to wait.',
        ['Can the environment limit branches?', 'Yes, deployment branch rules restrict which branches can deploy.'],
        ['Is that still continuous delivery?', 'Yes, every change is deployable; the release is manually approved.']]
    ],
    revision: [
      'CI on every push; branch protection blocks red builds.',
      'Build one image; promote the same digest.',
      'Rolling, blue-green, canary; always a rollback path.',
      'Expand and contract migrations for overlapping versions.',
      'OIDC instead of long-lived cloud keys.',
      'Feature flags separate deploy from release.'
    ],
    docs: [source('GitHub Docs · Workflow syntax for GitHub Actions', 'https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions'), source('GitHub Docs · Security hardening with OpenID Connect', 'https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect')]
  }),
  'devops-git': makePage('devops-git', {
    title: 'Git workflow and interview questions',
    why: 'Git questions test whether you can work safely in a shared repository: choosing merge or rebase, resolving conflicts, undoing mistakes without destroying others\u2019 work, and recovering lost commits. Interviewers often ask for the difference between revert and reset and when force-pushing is acceptable.',
    visual: 'Two branches diverging from main. Merge joins them with a new commit that has two parents; rebase lifts the feature commits and replays them on top of main as new commits with new hashes. A reflog list underneath remembers every position HEAD has visited.',
    sections: [
      section('devops-git-model', 'Commits, branches and workflows',
        'A commit is a snapshot of the project with a pointer to its parent commits, identified by a hash of its content. A branch is just a movable pointer to a commit, and HEAD points to the branch you have checked out. Because branches are cheap, teams create a short-lived branch per change and merge it through a pull request.',
        'Trunk-based development keeps branches short and merges to main often, using feature flags for unfinished work. GitFlow uses long-lived develop and release branches and suits scheduled releases but creates bigger merges. Most teams doing continuous delivery prefer trunk-based development with small pull requests.',
        'git fetch downloads remote commits without changing your branch; git pull is fetch plus merge, or fetch plus rebase with pull.rebase set. Knowing that pull can create merge commits explains many messy histories.'),
      section('devops-git-merge-rebase', 'Merge, rebase, squash and conflicts',
        'git merge combines histories with a merge commit that has two parents, preserving exactly what happened. git rebase replays your commits on top of another base, producing new commits with new hashes and a linear history. The Pro Git book\u2019s rule is not to rebase commits that exist outside your repository and that others may have based work on.',
        'Squash merging turns a pull request into one commit on main, which keeps main readable but loses the individual commits. Interactive rebase (git rebase -i) lets you reorder, squash, edit or drop your own commits before sharing them. After rebasing a branch you already pushed, update it with git push --force-with-lease, which refuses to overwrite remote work you have not seen.',
        'A conflict happens when both sides changed the same lines. Git marks the region with conflict markers; you edit the file to the correct result, git add it, and continue the merge or rebase. Run the tests after resolving, because a conflict-free merge can still be semantically wrong.'),
      section('devops-git-undo', 'Undoing changes: revert, reset, cherry-pick, reflog, bisect',
        'git revert creates a new commit that undoes an earlier one, which is safe on shared branches because history is not rewritten. git reset moves the current branch pointer: --soft keeps changes staged, --mixed (the default) keeps them in the working tree unstaged, and --hard discards them. Reset rewrites history, so use it on local, unshared work.',
        'git cherry-pick applies the change of a specific commit onto the current branch, useful for back-porting a fix to a release branch. git stash saves uncommitted work temporarily. git reflog records where HEAD and branch tips have been, so commits lost after a bad reset or rebase can usually be found and restored with a new branch.',
        'git bisect performs a binary search through history to find the commit that introduced a bug: mark a good and a bad commit, test each midpoint, and Git narrows it down in about log2(n) steps. It can run a test script automatically with git bisect run.')
    ],
    steps: ['Create a short-lived branch from main', 'Commit small changes and push', 'Rebase on main or merge main in, resolving conflicts', 'Open a pull request; CI and review pass', 'Merge or squash into main; delete the branch'],
    mistakes: [
      'Rebasing a shared branch and force-pushing over teammates\u2019 commits.',
      'Using git push --force instead of --force-with-lease.',
      'Using reset --hard on a shared branch to undo a release.',
      'Committing secrets and only deleting them in a later commit.',
      'Long-lived feature branches that drift far from main.'
    ],
    failures: [
      'A developer force-pushed a rebased main and erased two colleagues\u2019 merged commits; reflog on another clone recovered them.',
      'A bad release was undone with reset --hard and force-push, breaking everyone\u2019s local main; revert would have been safe.',
      'A month-old feature branch produced hundreds of conflicts at merge time and delayed the release.'
    ],
    tradeoffs: [
      ['Rebase', 'Clean linear history for local or personal branches.', 'Commits already shared with others.', 'Merge.'],
      ['Squash merge', 'Readable main with one commit per change.', 'Individual commits carry useful history.', 'Merge commit or rebase merge.'],
      ['Trunk-based development', 'Frequent small releases.', 'Strict scheduled releases with long stabilisation.', 'Release branches.']
    ],
    questions: [
      ['What is a branch in Git?', 'A movable pointer to a commit.', 'Creating a branch writes a small reference, so branches are cheap. Each new commit on the branch moves the pointer forward.', 'Do not describe a branch as a copy of the files.',
        ['What is HEAD?', 'A pointer to the current branch or commit.'],
        ['What is a detached HEAD?', 'HEAD pointing directly at a commit rather than a branch.']],
      ['What is the difference between fetch and pull?', 'fetch downloads remote commits; pull fetches and then merges or rebases.', 'fetch never changes your working branch, so it is safe to run anytime. pull integrates immediately and can create merge commits unless configured to rebase.', 'Do not run pull blindly on a branch with local work.',
        ['How do you make pull rebase by default?', 'git config pull.rebase true.'],
        ['How do you see what fetch brought?', 'git log HEAD..origin/main.']],
      ['Merge or rebase: what is the difference?', 'Merge adds a commit joining histories; rebase replays commits on a new base with new hashes.', 'Merge preserves the true history, while rebase gives a linear one. Never rebase commits others have built on.', 'Do not rebase shared branches.',
        ['Why do rebased commits get new hashes?', 'Their parent changed, and the hash covers the parent.'],
        ['What is a fast-forward merge?', 'Moving the branch pointer forward when no divergence exists.']],
      ['How do you resolve a merge conflict?', 'Edit the conflicted files to the correct result, git add them, and continue.', 'Git marks both versions with conflict markers. After resolving, run the tests, because code can merge cleanly and still be wrong.', 'Do not pick one side blindly to make the markers go away.',
        ['How do you abort a merge?', 'git merge --abort.'],
        ['How do you continue a rebase?', 'git rebase --continue after adding the resolved files.']],
      ['Revert or reset: which do you use to undo a bad commit on main?', 'Revert, because it adds a new undo commit without rewriting shared history.', 'Reset moves the branch pointer and rewrites history, which breaks everyone who already pulled. Reset is fine for local commits that were never pushed.', 'Do not reset --hard and force-push main.',
        ['What do reset --soft, --mixed and --hard keep?', 'Soft keeps changes staged, mixed keeps them unstaged, hard discards them.'],
        ['How do you revert a merge commit?', 'git revert -m 1 with the merge commit, choosing the mainline parent.']],
      ['Why prefer --force-with-lease over --force?', 'It refuses to overwrite remote commits you have not seen.', 'After a rebase you must force-push your branch, and the lease checks that the remote is still where you last fetched it. Plain --force can silently delete a teammate\u2019s push.', 'Do not force-push shared branches at all if you can avoid it.',
        ['When is force-pushing normal?', 'On your own feature branch after an interactive rebase.'],
        ['What protects main from force pushes?', 'Branch protection rules on the hosting platform.']],
      ['How do you recover a commit lost after a bad reset?', 'Find it in git reflog and create a branch at that hash.', 'The reflog records every position of HEAD and branch tips, so the commit still exists locally until garbage collection. git branch rescue <hash> restores access.', 'Do not panic and re-clone, which loses the local reflog.',
        ['How long do reflog entries last?', 'By default about 90 days for reachable entries and 30 days for unreachable ones.'],
        ['Does the remote have a reflog?', 'Not one you can usually access; recovery is local.']],
      ['Scenario: a hotfix on main must also go to the release branch. How?', 'Cherry-pick the fix commit onto the release branch.', 'Cherry-pick creates a new commit with the same change on the release branch. Resolve conflicts if the code diverged, and run the release branch tests.', 'Do not merge all of main into the release branch.',
        ['What does -x add?', 'A line noting the original commit hash.'],
        ['What if the fix spans several commits?', 'Cherry-pick a range, in order.']],
      ['Scenario: a bug appeared somewhere in the last 200 commits. How do you find the cause?', 'Use git bisect to binary search between a good and a bad commit.', 'About eight test steps cover 200 commits, since each halves the range. git bisect run can automate it with a test script that exits non-zero on failure.', 'Do not read 200 diffs by hand.',
        ['What do you do at a commit that cannot be tested?', 'git bisect skip.'],
        ['How do you finish?', 'git bisect reset returns to the original branch.']],
      ['Scenario: someone committed an API key and pushed it. What do you do?', 'Revoke and rotate the key first, then remove it from history if needed.', 'Once pushed, the key must be treated as leaked, regardless of history rewrites. Tools like git filter-repo can purge it, which requires coordination because it rewrites history.', 'Do not just add a commit deleting the file and move on.',
        ['How do you prevent it?', 'Pre-commit hooks and secret scanning on push.'],
        ['Why is rewriting history disruptive?', 'Every clone must re-sync to the new commits.']]
    ],
    revision: [
      'A branch is a pointer; HEAD is the current pointer.',
      'Merge preserves history; rebase rewrites it linearly.',
      'Never rebase or force-push shared commits; use --force-with-lease on your own branch.',
      'Revert on shared branches; reset for local work.',
      'Reflog recovers lost commits; bisect finds bad commits.',
      'Cherry-pick back-ports a fix.'
    ],
    docs: [source('git-scm · git-rebase', 'https://git-scm.com/docs/git-rebase'), source('git-scm · git-reflog', 'https://git-scm.com/docs/git-reflog'), source('Pro Git · Rebasing', 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing')]
  })
};
