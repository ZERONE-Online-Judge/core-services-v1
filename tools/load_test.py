"""Measure OTP, shared sessions and mail throughput against a disposable stack."""

import argparse
import asyncio
import json
import os
import re
import secrets
import socket
import sys
import tempfile
import time
from collections import defaultdict
from email import policy
from email.parser import BytesParser
from pathlib import Path

import httpx


ROOT = Path(__file__).resolve().parents[1]
CLIENTS = ("contest", "editor", "problems")


class FakeSMTP:
    def __init__(self, delay):
        self.delay = delay
        self.events = defaultdict(asyncio.Event)
        self.delivered = {}
        self.duplicates = 0

    async def handle(self, reader, writer):
        recipient = None

        async def reply(message):
            writer.write(message + b"\r\n")
            await writer.drain()

        try:
            await reply(b"220 local test relay")
            while line := await reader.readline():
                command = line.strip()
                verb = command.upper()
                if verb.startswith(b"RCPT TO:"):
                    recipient = command.split(b"<", 1)[1].split(b">", 1)[0].decode().lower()
                    await reply(b"250 OK")
                elif verb == b"DATA":
                    await reply(b"354 End with a single dot")
                    lines = []
                    while (line := await reader.readline()) not in (b".\r\n", b""):
                        lines.append(line[1:] if line.startswith(b"..") else line)
                    message = BytesParser(policy=policy.default).parsebytes(b"".join(lines))
                    body = message.get_body(preferencelist=("plain",)).get_content()
                    code = re.search(r"인증 코드: (\d{6})", body)
                    await asyncio.sleep(self.delay)
                    self.duplicates += recipient in self.delivered
                    self.delivered[recipient] = (time.monotonic(), code[1] if code else None)
                    self.events[recipient].set()
                    await reply(b"250 Accepted in local test")
                elif verb == b"QUIT":
                    await reply(b"221 Bye")
                    break
                else:
                    await reply(b"250 OK")
        finally:
            writer.close()
            await writer.wait_closed()

    async def received(self, address):
        await self.events[address].wait()
        return self.delivered[address]


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def stats(seconds):
    ordered = sorted(seconds)
    return {
        "count": len(ordered),
        "p50_ms": round(1000 * ordered[int((len(ordered) - 1) * 0.50)], 1),
        "p95_ms": round(1000 * ordered[int((len(ordered) - 1) * 0.95)], 1),
        "p99_ms": round(1000 * ordered[int((len(ordered) - 1) * 0.99)], 1),
        "max_ms": round(1000 * ordered[-1], 1),
    }


async def measure(args, root, relay, smtp_port):
    port = free_port()
    origin = f"http://127.0.0.1:{port}"
    keys = {name: secrets.token_hex(32) for name in CLIENTS}
    env = {key: value for key, value in os.environ.items() if not key.startswith("SSO_")}
    env.update({
        "PYTHONPATH": str(ROOT), "SSO_DATABASE_PATH": str(root / "identity.sqlite3"),
        "SSO_PUBLIC_ORIGIN": origin, "SSO_CLIENT_ORIGINS": json.dumps({name: origin for name in CLIENTS}),
        "SSO_CLIENT_SECRETS": json.dumps(keys), "SSO_SIGNING_KEY": secrets.token_hex(32),
        "SSO_SMTP_HOST": "127.0.0.1", "SSO_SMTP_PORT": str(smtp_port),
        "SSO_SMTP_FROM_EMAIL": "service@example.com", "SSO_SMTP_USE_TLS": "false",
        "SSO_MAIL_CONCURRENCY": str(args.mail_workers), "SSO_MAIL_POLL_SECONDS": "0.1",
    })
    processes = {}
    log = root / "stack.log"

    async def start(name, *command):
        with log.open("ab") as output:
            processes[name] = await asyncio.create_subprocess_exec(
                "taskset", "-c", args.cpus, sys.executable, "-m", *command,
                cwd=root, env=env, stdout=output, stderr=output,
            )

    headers = {"Cookie": ""}
    limits = httpx.Limits(max_connections=args.concurrency, max_keepalive_connections=args.concurrency)
    request_slots = asyncio.Semaphore(args.concurrency)
    timings = defaultdict(list)

    async with httpx.AsyncClient(base_url=origin, headers=headers, trust_env=False, limits=limits, timeout=30) as client:
        async def post(label, route, body, *, service=None, ip=None, status=200, method="POST", session=None):
            extra = {"Authorization": "Bearer " + keys[service]} if service else {"Origin": origin}
            if ip:
                extra["X-Forwarded-For"] = ip
            if session:
                extra["Cookie"] = "zoj_identity=" + session
            async with request_slots:
                start_time = time.monotonic()
                response = await client.request(method, route, json=body, headers=extra)
                timings[label].append(time.monotonic() - start_time)
            if response.status_code != status:
                raise RuntimeError(f"{label} returned HTTP {response.status_code}")
            return response

        async def login(index, *, warm=False):
            address = f"{'warm' if warm else 'user'}{index}@example.com"
            # Model at most 100 users sharing each venue egress address.
            ip = "198.19.0.1" if warm else f"198.18.{index // 25600}.{(index // 100) % 256}"
            started = time.monotonic()
            request = await post("otp_request", "/api/auth/otp/request", {"identifier": address}, ip=ip)
            challenge = request.json()["data"]["challenge_id"]
            delivered_at, code = await relay.received(address)
            timings["otp_to_relay"].append(delivered_at - started)
            verified = await post("otp_verify", "/api/auth/otp/verify", {"challenge_id": challenge, "code": code}, ip=ip)
            cookie = verified.cookies["zoj_identity"]
            if verified.json()["data"].get("handle_required"):
                handle = ("warm" if warm else "load") + str(index)
                await post("handle_register", "/api/account/profile", {"handle": handle}, method="PUT", session=cookie)
            if not warm:
                service = CLIENTS[index % len(CLIENTS)]
                opened = await post("session_open", f"/api/services/{service}/session", {
                    "session_token": cookie, "issue_access_token": service == "problems",
                }, service=service)
                if opened.json()["data"]["email"] != address:
                    raise RuntimeError("The service did not restore the authenticated account")
            timings["otp_to_signed_in"].append(time.monotonic() - started)
            return cookie

        async def establish(cookie):
            async def session(service):
                response = await post("session_open", f"/api/services/{service}/session", {
                    "session_token": cookie, "issue_access_token": service == "problems",
                }, service=service)
                return response.json()["data"]

            contest, _, problems = await asyncio.gather(*(session(service) for service in CLIENTS))
            return cookie, contest["session_id"], problems["access_token"], contest["account_id"]

        async def session_checks(accounts):
            async def shard(offset, step):
                for index in range(offset, args.checks, step):
                    cookie, session_id, token, expected = accounts[(index // len(CLIENTS)) % len(accounts)]
                    service = CLIENTS[index % len(CLIENTS)]
                    prefix = f"/api/services/{service}"
                    if service == "contest":
                        response = await post("contest_session", f"{prefix}/sessions/{session_id}/introspect", {}, service=service)
                    elif service == "editor":
                        response = await post("editor_session", f"{prefix}/session", {"session_token": cookie}, service=service)
                    else:
                        response = await post("problems_session", f"{prefix}/access-token/introspect", {"access_token": token}, service=service)
                    if response.json()["data"]["account_id"] != expected:
                        raise RuntimeError("The SSO returned a different account")

            started = time.monotonic()
            await asyncio.gather(*(shard(index, args.concurrency) for index in range(args.concurrency)))
            return time.monotonic() - started

        async def campaign_mail():
            async def enqueue(index):
                service = CLIENTS[index % len(CLIENTS)]
                recipient = f"campaign{index}@example.com"
                await post("mail_enqueue", f"/api/services/{service}/mail", {
                    "delivery_id": f"campaign-{index}", "recipient": recipient,
                    "subject": "대회 공지", "body_text": "메일 대기열 부하 테스트입니다.",
                }, service=service, status=202)

            await asyncio.gather(*(enqueue(index) for index in range(args.campaign)))

        try:
            await start(
                "sso", "uvicorn", "zoj_sso.main:app", "--host", "127.0.0.1", "--port", str(port),
                "--forwarded-allow-ips", "127.0.0.1", "--no-access-log",
            )
            for _ in range(100):
                try:
                    if (await client.get("/health")).status_code == 200:
                        break
                except httpx.ConnectError:
                    await asyncio.sleep(0.1)
            else:
                raise RuntimeError("Local SSO did not become healthy")
            await start("mail-worker", "zoj_sso.mail_worker")
            warm = await asyncio.gather(*(login(index, warm=True) for index in range(12)))
            accounts = await asyncio.gather(*(establish(cookie) for cookie in warm))
            timings.clear()
            await campaign_mail()
            remaining_campaign = sum(f"campaign{index}@example.com" not in relay.delivered for index in range(args.campaign))
            started = time.monotonic()
            check_task = asyncio.create_task(session_checks(accounts))
            bursts = asyncio.gather(*(login(index) for index in range(args.users)))
            campaign_done = asyncio.gather(*(relay.received(f"campaign{index}@example.com") for index in range(args.campaign)))
            _, check_seconds, _ = await asyncio.gather(bursts, check_task, campaign_done)
            expected = args.campaign + args.users + len(warm)
            if relay.duplicates or len(relay.delivered) != expected:
                raise RuntimeError(f"Unexpected deliveries: {len(relay.delivered)}/{expected}, duplicates={relay.duplicates}")
            return {
                "cpus": args.cpus, "smtp_delay_ms": args.smtp_delay_ms, "concurrency": args.concurrency,
                "mail_workers": args.mail_workers, "login_users": args.users, "campaign_messages": args.campaign,
                "campaign_pending_at_login_burst": remaining_campaign,
                "synthetic_deliveries": args.campaign + args.users, "delivery_duplicates": relay.duplicates,
                "burst_seconds": round(time.monotonic() - started, 2),
                "session_checks_per_second": round(args.checks / check_seconds, 1),
                "timings": {name: stats(samples) for name, samples in timings.items()},
            }
        except BaseException:
            if log.exists():
                print(log.read_text()[-5000:], file=sys.stderr)
            raise
        finally:
            for process in processes.values():
                if process.returncode is None:
                    process.terminate()
            await asyncio.gather(*(process.wait() for process in processes.values()))


async def run(args):
    relay = FakeSMTP(args.smtp_delay_ms / 1000)
    server = await asyncio.start_server(relay.handle, "127.0.0.1", 0)
    args.storage.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.storage, prefix="load-") as directory:
        async with server:
            return await asyncio.wait_for(measure(args, Path(directory), relay, server.sockets[0].getsockname()[1]), timeout=args.timeout)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cpus", default="0,2", help="Linux taskset CPU affinity for SSO and worker")
    parser.add_argument("--users", type=int, default=300)
    parser.add_argument("--campaign", type=int, default=300)
    parser.add_argument("--checks", type=int, default=12000)
    parser.add_argument("--concurrency", type=int, default=120)
    parser.add_argument("--smtp-delay-ms", type=int, default=80)
    parser.add_argument("--mail-workers", type=int, default=4)
    parser.add_argument("--timeout", type=int, default=180)
    parser.add_argument("--storage", type=Path, default=ROOT / "data")
    args = parser.parse_args()
    if min(args.users, args.campaign, args.checks, args.concurrency, args.timeout) < 1:
        parser.error("User, campaign, check, concurrency and timeout counts must be positive")
    if not 1 <= args.mail_workers <= 16 or args.smtp_delay_ms < 0:
        parser.error("Use 1 to 16 mail workers and a non-negative relay delay")
    print(json.dumps(asyncio.run(run(args)), indent=2))


if __name__ == "__main__":
    main()
