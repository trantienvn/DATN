# Deploy on one VPS

Target: clean Ubuntu 24.04 with systemd, a public IP, SSH key, non-root sudo operator and repository access. Start with 2 vCPU and 4 GB RAM, space for builds, uploads and backups; size for actual exam traffic. You need an ACME contact email and a streaming, tool-capable OpenAI or compatible model key. No host Node.js, Nginx or PostgreSQL is required.

## 1. DNS and host protection

Create an A record pointing to the VPS. Without a domain, register a free DuckDNS hostname and update it when the IP changes. Publish AAAA only if IPv6 reaches this server. Verify public DNS, leave 80/443 free and disable CDN proxying for first deployment.

Put the operator's public key in `~/.ssh/authorized_keys` (directory mode 700, file 600). **Verify key login and sudo in another session first.** Keep the original session and provider console available. Restrict the provider firewall and host firewall to inbound TCP 22 (preferably admin IPs only), 80 and 443, IPv4 and IPv6. Allow outbound DNS, HTTPS and package downloads.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git ufw certbot curl openssl python3 cron
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
sudoedit /etc/ssh/sshd_config.d/00-icourses.conf
```

Set the following and run `sudo sshd -t && sudo systemctl reload ssh`. Verify effective settings with `sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication'` and reconnect before closing the original session.

```text
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
```

Install [Docker Engine and Compose plugin](https://docs.docker.com/engine/install/ubuntu/) from Docker's apt repository. Use a trusted operator with Docker access (`docker` group is root-equivalent). Verify `docker version` and `docker compose version` (v2.24+). Run `sudo systemctl enable --now docker cron`. Docker publishing can bypass UFW. Do not run the development stack here. Only `proxy` publishes ports. PostgreSQL uses a private internal network shared with the API only.

## 2. Configure and launch

```bash
sudo install -d -o "$USER" -g "$(id -gn)" /opt/icourses
git clone YOUR_REPOSITORY_URL /opt/icourses
cd /opt/icourses
umask 077
cp .env.example .env.prod
chmod 600 .env.prod
openssl rand -hex 32  # PostgreSQL
openssl rand -hex 32  # independent JWT signing key
nano .env.prod
```

Never commit `.env.prod`, copy it into images, print rendered Compose configuration in shared logs or put keys in Angular. Use a clean shell with no exported overrides such as `DOMAIN`, `POSTGRES_PASSWORD` or `COMPOSE_PROJECT_NAME`.

| Variable | Production setting |
| --- | --- |
| `DOMAIN` | Public hostname only, e.g. `exam.example.org` |
| `POSTGRES_PASSWORD` | First random hex value. Only initializes a fresh volume. |
| `DATABASE_URL` | `postgresql://icourses:HEX_PASSWORD@db:5432/icourses?schema=public` using that same first value |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Second random value and e.g. `8h` or `30m`. Rotation invalidates existing tokens. |
| `CORS_ORIGIN` | `https://exam.example.org` with your real hostname and no trailing slash |
| `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` | `openai`, model ID such as `gpt-4o-mini`, real private key. Use single quotes for literal `$` in Compose values. |
| `LLM_BASE_URL`, `LLM_ENDPOINT` | Blank for OpenAI or trusted HTTPS API root including `/v1`. `responses` or `chat` (Chat Completions). |
| `UPLOAD_MAX_MB`, `MAX_EXTRACTED_TEXT_LENGTH` | 1–10 MiB per file (default 10), default 200000 extracted characters. Nginx accepts 11 MiB including multipart overhead. |
| `LOGIN_RATE_LIMIT_PER_MINUTE`, `AGENT_RATE_LIMIT_PER_MINUTE`, `AUTOSAVE_RATE_LIMIT_PER_MINUTE` | Defaults 10/IP, 20/teacher, 60/submission. Keep autosave at least 60. Nginx additionally limits login to 10/min/IP with burst 5; plan for shared campus IPs. |
| `NODE_ENV`, `PORT` | Forced to `production`, `3000` by Compose. |

Substitute a real domain and contact email. Define `dc` again in each new shell from `/opt/icourses`.

```bash
domain=exam.example.org
bash scripts/deploy.sh "$domain" admin@example.org
dc() { docker compose --env-file .env.prod -f docker-compose.prod.yml "$@"; }
dc ps
curl -I "http://$domain/login"
curl -fsSI "https://$domain/teacher/classrooms"
curl -fsS "https://$domain/health"
sudo certbot renew --dry-run
systemctl list-timers certbot.timer
```

The script builds images, starts private services, checks secrets **before** `prisma migrate deploy`, waits for API health and runs temporary challenge-only Nginx via the proxy service. Host Certbot issues the first certificate using webroot. The normal proxy then serves that webroot, redirects other HTTP requests (308) and terminates HTTPS. Certbot's timer renews automatically. The installed deploy hook tests and reloads the `icourses-prod` proxy after renewal. Keep port 80 open. Check the browser certificate, SPA refresh and that ports 5432 and 3000 are not published. Do not run a second host Nginx.

## 3. Accounts and verification

No accounts are created automatically. For real use, provision an admin once, then create teachers and students through authenticated `POST /api/v1/users` as admin. Example with password through stdin, replacing the email:

```bash
read -rsp 'New admin password: ' pw; echo
printf %s "$pw" | dc exec -T api node --input-type=module -e '
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
const password = readFileSync(0, "utf8");
if (password.length < 20) throw Error("Use a longer password");
const db = new PrismaClient();
await db.user.create({data:{role:"ADMIN",fullName:"Administrator",email:process.argv[1],passwordHash:await argon2.hash(password)}});
await db.$disconnect();' admin@example.org
unset pw
```

### Demo

Only on a **dedicated demo instance** with restricted access. Never mix public credentials with real student data. Locally use `pnpm db:seed:demo --confirm-demo`. On the VPS the equivalent is:

```bash
dc exec -T api node /srv/database/seed-demo.mjs --confirm-demo
bash scripts/smoke.sh "https://$domain"
```

| Role | Email | Temporary password |
| --- | --- | --- |
| Teacher | `teacher@demo.example` | `DemoTeacher!2026` |
| 10 students | `student1@demo.example` through `student10@demo.example` | `DemoStudent!2026` |

Class **Số học cơ bản** (`DEMA2345`) contains three chapters, 50 approved questions across three types, `on-tap-so-hoc.txt` and a closed assignment with ten graded submissions. Reruns do not duplicate the dataset or reset changed passwords. Use **Thống kê** before publishing a new assignment. Change **all** demo passwords immediately after the defense (`PATCH /api/v1/auth/password`, Bearer token and JSON `currentPassword`, `newPassword` for each account), rotate the JWT secret and recreate the API, or retire the isolated instance. Do not leave public credentials active.

For normal production use an authorized test teacher instead of seeding:

```bash
export SMOKE_EMAIL=qa-teacher@example.org
read -rsp 'Test teacher password: ' SMOKE_PASSWORD; echo; export SMOKE_PASSWORD
bash scripts/smoke.sh "https://$domain"
unset SMOKE_PASSWORD SMOKE_EMAIL
```

Smoke creates a timestamped classroom and chat session, sends a billable prompt and leaves the records for inspection. It requires a text delta within five seconds, multiple deltas and completion. Verify in the browser too. Upload a 10 MiB text file to the test class. All containers rotate `json-file` logs at 10 MB, three files each. Inspect with `dc logs --tail=100 api proxy`.

## 4. Backup and restore

Run `bash scripts/backup.sh` and verify the output. Add this to the operator's `crontab -e` for 02:15 host time. Check cron errors and Docker access. The script writes a private custom-format dump atomically and prunes only dated dumps after success. Keep seven locally and copy encrypted backups off-host.

```cron
15 2 * * * cd /opt/icourses && /bin/bash scripts/backup.sh
```

`pg_dump` includes metadata and extracted text, **not uploaded files**. Save the storage volume alongside each dump, especially before upgrades. For a consistent pair pause writes outside active exams:

```bash
umask 077
dc stop proxy
dump=$(bash scripts/backup.sh)
dc exec -T api tar -C /srv/storage -czf - . > "$dump.storage.tgz"
dc start proxy
```

Retain and rotate matching file archives separately. Back up `.env.prod` independently in a secret store. `dc down` followed by `dc up -d --wait` reuses named volumes. **Never use `down -v` on a real deployment.**

Restore a trusted dump to a **new empty database** first. The script refuses populated targets and uses a single transaction. Replace the example filename:

```bash
dump=backups/icourses-YYYYMMDDTHHMMSSZ.dump
dc exec -T db createdb -U icourses restore_check
bash scripts/restore.sh "$dump" restore_check
dc exec -T db psql -U icourses -d restore_check -c 'SELECT count(*), avg(score) FROM "Submission" WHERE status = $$GRADED$$;'
```

For actual recovery, save a safety copy, stop traffic and ensure no other clients are connected. Preserve the old database and promote the verified copy, choosing unused names. Restore the matching storage archive into an empty volume on a replacement host, or after saving the existing files on the original host. Use the application revision matching the snapshot.

```bash
dc stop proxy api
dc exec -T db psql -U icourses -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE icourses RENAME TO icourses_before_recovery' \
  -c 'ALTER DATABASE restore_check RENAME TO icourses'
dc run --rm --no-deps -T --entrypoint tar api -C /srv/storage -xzf - < "$dump.storage.tgz"
dc up -d --wait
bash scripts/smoke.sh "https://$domain"
```

**Restore drill, 2026-12-12:** Docker Desktop Linux, isolated Compose project `icourses-check`, PostgreSQL 16.16. Applied initial migration, ran demo seed twice, dumped `icourses-20261212T003631Z.dump` with `backup.sh`, created empty `restore_check` and ran `restore.sh`. SQL verified 1 teacher, 10 students, 16 single-choice, 17 multiple-choice and 17 true/false approved questions, 1 document, 10 graded submissions (mean 6.4) and 100 answers. PASS. A separate `down`/`up` check retained 50 questions and the 419-byte document. Local TLS used a test certificate and simulated provider: first delta 0.042 s, completion 1.249 s. Upload 10,485,760 bytes returned 201; one byte larger returned 422. Public DNS, Let's Encrypt and live model latency still require verification on the target VPS.

## 5. Update and rollback

Schedule downtime outside exams, save a database/storage pair and record the current revision and environment. Review migrations and free disk space. Set smoke credentials as above for a non-demo instance.

```bash
cd /opt/icourses
git rev-parse HEAD
git pull --ff-only
dc build --pull
dc up -d --wait --force-recreate api web proxy
dc exec -T api /srv/node_modules/.bin/prisma migrate status --schema /srv/database/schema.prisma
bash scripts/smoke.sh "https://$domain"
```

The API entrypoint deploys migrations before startup; no `migrate dev`, reset or seed. Force recreation also re-renders the Nginx template. To roll back stop traffic, check out the recorded revision (`git switch --detach COMMIT`), restore compatible environment values, rebuild and start the services. Reverting code does not undo migrations. If incompatible, restore the verified pre-update database and files first; reconcile writes since that backup. Smoke-test before resuming traffic. Return to the deployment branch before the next pull.

## Troubleshooting

- **Certificate:** check DNS including stale AAAA, firewall, port 80, `sudo certbot certificates` and `/var/log/letsencrypt/letsencrypt.log`. Resolve the cause before retrying. Test `sudo certbot renew --dry-run` and `sudo /etc/letsencrypt/renewal-hooks/deploy/icourses-reload`.
- **Chat arrives all at once:** inspect the message POST in browser network tools. `dc exec -T proxy nginx -T` must show HTTP/1.1, cleared `Connection`, buffering/cache and gzip off, and a 30-minute read timeout. Bypass CDN buffering and check provider streaming. Response headers alone are not an event.
- **Migration failure:** inspect `dc ps`, `dc logs --tail=100 db api`, database host `db`, credentials and disk. Stop the restart loop with `dc stop api`. Run `dc run --rm --no-deps --entrypoint /srv/node_modules/.bin/prisma api migrate status --schema /srv/database/schema.prisma`. Back up before repair. Resolve failed migrations only after reconciling the actual schema with migration SQL. Never delete a volume to clear an error. Changing `POSTGRES_PASSWORD` alone does not rotate an existing password.
- **LLM errors:** verify model, endpoint, API root, outbound HTTPS, key permissions and quota. Check API status logs (401/403 credentials, 429 quota); never print keys or tokens. Recreate `api` after editing the env file.
- **413 / 422:** check proxy body size, configured file limit, file signature, extraction and write access for `node` to `/srv/storage/documents`. Scanned PDFs require OCR first.
