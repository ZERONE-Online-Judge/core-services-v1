"""Private Unix socket to a fixed, networkless compiler. Never parse user code."""
import contextlib
import os
import re
import socketserver
import subprocess
import threading
import uuid

SOCKET = "/rpc/compile.sock"
IMAGE = os.environ["COMPILER_IMAGE"]
if not re.fullmatch("sha256:[a-f0-9]{64}", IMAGE):
    raise RuntimeError("Use an immutable compiler image")
slots = threading.BoundedSemaphore(8)


def remove(name):
    with contextlib.suppress(OSError, subprocess.TimeoutExpired):
        subprocess.run(["docker", "rm", "-f", name], capture_output=True, timeout=8)


class Handler(socketserver.BaseRequestHandler):
    def handle(self):
        conn = self.request
        if conn.recv(1) != b"B":
            return
        if not slots.acquire(blocking=False):
            conn.sendall(b"busy\n")
            return
        conn.setblocking(True)
        name = "zoj-compile-" + uuid.uuid4().hex
        try:
            # No bind mounts (including this socket), credentials, or network.
            args = ["docker", "run", "--name", name, "--rm", "-i", "--init",
                    "--network=none", "--read-only", "--user=65534:65534",
                    "--cap-drop=ALL", "--security-opt=no-new-privileges",
                    "--pids-limit=160", "--cpus=1", "--memory=3g", "--memory-swap=3g",
                    "--tmpfs=/tmp:rw,exec,nosuid,nodev,size=2048m,mode=1777",
                    "--ulimit", "fsize=671088640:671088640", "--ulimit", "core=0",
                    "--log-driver=none", "--env=HOME=/tmp", IMAGE]
            # stdin closes at the end of the request. The client verifies every
            # byte of the resulting archive before it can enter the cache.
            conn.sendall(b"ready\n")
            with subprocess.Popen(args, stdin=conn, stdout=conn, stderr=conn) as child:
                try:
                    child.wait(timeout=155)
                except subprocess.TimeoutExpired:
                    remove(name)
                    child.kill()
        finally:
            slots.release()


class Broker(socketserver.ThreadingUnixStreamServer):
    daemon_threads = True
    request_queue_size = 16

    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(8)
        return conn, addr


if __name__ == "__main__":
    with contextlib.suppress(FileNotFoundError):
        os.unlink(SOCKET)
    with Broker(SOCKET, Handler) as server:
        os.chmod(SOCKET, 0o600)
        server.serve_forever()
