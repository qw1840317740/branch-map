#!/usr/bin/env python3
"""Render the current branch map and serve an optional auto-refreshing preview."""

import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import NamedTemporaryFile
from textwrap import wrap
from urllib.parse import urlsplit


def quote(text):
    """Quote plain text for a DOT label, with controlled line breaks."""
    lines = wrap(" ".join(text.split()), width=24)
    return '"' + r"\n".join(line.replace("\\", r"\\").replace('"', r'\"') for line in lines) + '"'


def graph_source(model):
    nodes = model["nodes"]
    edges = model["edges"]
    ids = [node["id"] for node in nodes]
    if "ROOT" not in ids or len(ids) != len(set(ids)) or any(
        not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", node_id) for node_id in ids
    ):
        raise ValueError("Give every node a unique ASCII ID and include ROOT.")
    focus = model.get("focus")
    if focus is not None and focus not in ids:
        raise ValueError("The focus must be visible in the current view.")

    lines = [
        "digraph map {",
        '  graph [bgcolor="#F3F7F7", pad=0.25, nodesep=0.35, ranksep=0.50, dpi=144];',
        '  node [shape=box, style="rounded,filled", fontname="sans-serif", fontsize=12,',
        '        fontcolor="#1B313C", fillcolor="#FFFFFF", color="#A7BAC2", margin="0.19,0.13"];',
        '  edge [color="#608381", arrowsize=0.65, fontname="sans-serif", fontsize=10, fontcolor="#334E69"];',
    ]
    for node in nodes:
        node_id = node["id"]
        label = node["label"] if node_id == "ROOT" else f"{node_id} · {node['label']}"
        attrs = [f"label={quote(label)}"]
        if node_id == "ROOT":
            attrs += ['fillcolor="#183642"', 'color="#183642"', 'fontcolor="#FFFFFF"']
        elif node_id == focus:
            attrs += ['fillcolor="#D9F3E7"', 'color="#28725A"', "penwidth=2"]
        lines.append(f'  "{node_id}" [{", ".join(attrs)}];')

    for edge in edges:
        source, target = edge["from"], edge["to"]
        if source not in ids or target not in ids:
            raise ValueError(f"Edge {source} → {target} references a hidden or missing node.")
        label = edge.get("label")
        attrs = f' [style=dashed, color="#375E86", label={quote(label)}]' if label else ""
        lines.append(f'  "{source}" -> "{target}"{attrs};')
    return "\n".join([*lines, "}"])


def render(model_path, directory):
    source = graph_source(json.loads(model_path.read_text(encoding="utf-8")))
    png = subprocess.run(
        ["dot", "-Tpng"], input=source.encode("utf-8"), capture_output=True, check=True, timeout=30,
    ).stdout
    directory.mkdir(parents=True, exist_ok=True)
    # Keep earlier chat images stable and replace the preview only after rendering succeeds.
    revision = hashlib.sha256(png).hexdigest()[:16]
    snapshot = directory / f"map-{revision}.png"
    for target in (snapshot, directory / "latest.png"):
        temporary = NamedTemporaryFile(dir=directory, delete=False)
        pending = Path(temporary.name)
        try:
            with temporary:
                temporary.write(png)
            pending.replace(target)
        finally:
            pending.unlink(missing_ok=True)
    print(snapshot.resolve())


def serve(directory, host, port):
    page = Path(__file__).with_name("preview.html").read_bytes()

    class Preview(BaseHTTPRequestHandler):
        def do_GET(self):
            path = urlsplit(self.path).path
            if path == "/":
                self.send_bytes(page, "text/html; charset=utf-8")
            elif path == "/latest.png":
                try:
                    data = (directory / "latest.png").read_bytes()
                except FileNotFoundError:
                    self.send_error(404)
                    return
                etag = '"' + hashlib.sha256(data).hexdigest() + '"'
                if self.headers.get("If-None-Match") == etag:
                    self.send_response(304)
                    self.send_header("ETag", etag)
                    self.end_headers()
                else:
                    self.send_bytes(data, "image/png", etag)
            else:
                self.send_error(404)

        def send_bytes(self, data, mime, etag=None):
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            if etag:
                self.send_header("ETag", etag)
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *_args):
            pass

    with ThreadingHTTPServer((host, port), Preview) as server:
        print(f"Branch Map preview on port {server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    draw = commands.add_parser("render")
    draw.add_argument("model", type=Path)
    draw.add_argument("directory", type=Path)
    preview = commands.add_parser("serve")
    preview.add_argument("directory", type=Path)
    preview.add_argument("--host", default="127.0.0.1")
    preview.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()

    try:
        if args.command == "render":
            render(args.model, args.directory)
        else:
            serve(args.directory.resolve(), args.host, args.port)
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        print(f"Branch Map: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
