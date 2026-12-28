#!/usr/bin/env python3
"""Local offline launcher for Debian_Guideline."""
import functools
import http.server
import os
import socketserver
import sys
import threading
import webbrowser

WEB_ROOT = "/usr/share/debian-guideline"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return


def main():
    if not os.path.isdir(WEB_ROOT):
        sys.stderr.write(f"Debian_Guideline web assets not found at {WEB_ROOT}\n")
        return 1

    handler = functools.partial(QuietHandler, directory=WEB_ROOT)
    socketserver.TCPServer.allow_reuse_address = True

    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        url = f"http://127.0.0.1:{port}/index.html"
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
        print(f"Debian_Guideline running at {url} (Press Ctrl+C to stop)")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
