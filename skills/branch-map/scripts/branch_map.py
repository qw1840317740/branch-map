#!/usr/bin/env python3
"""Render the current branch map and serve an optional auto-refreshing preview."""

import argparse
import hashlib
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import NamedTemporaryFile
import unicodedata
from urllib.parse import urlsplit


STATUSES = {
    # key: (shown text, fill, border, text color, border style)
    "current": ("正在聊", "#D9F3E7", "#28725A", "#1B313C", "solid"),
    "todo": ("还没聊", "#FFFFFF", "#A7BAC2", "#1B313C", "solid"),
    "testing": ("在试", "#FFFFFF", "#28725A", "#1B313C", "solid"),
    "candidate": ("新想法", "#FFFDF3", "#B08A2E", "#1B313C", "dashed"),
    "chosen": ("就这么办", "#D9F3E7", "#28725A", "#1B313C", "solid"),
    "parked": ("先放一放", "#EEF1F2", "#C3CED3", "#7A8C94", "dashed"),
    "rejected": ("不做了", "#EEF1F2", "#C3CED3", "#9AA8AE", "dotted"),
}


def width(char):
    return 2 if unicodedata.east_asian_width(char) in "WF" else 1


def wrap_text(text, limit=26):
    """Wrap mixed Chinese and Latin text by display width, with balanced line lengths."""
    text = " ".join(str(text).split())
    total = sum(width(char) for char in text)
    if total > limit:
        rows = -(-total // limit)
        limit = -(-total // rows) + 1
    lines, line, used = [], "", 0
    for char in text:
        if used + width(char) > limit and line:
            lines.append(line.strip())
            line, used = "", 0
        line += char
        used += width(char)
    if line.strip():
        lines.append(line.strip())
    return lines


def quote(text):
    """Quote plain text for a DOT label, with controlled line breaks."""
    lines = wrap_text(text, 22)
    return '"' + r"\n".join(line.replace("\\", r"\\").replace('"', r'\"') for line in lines) + '"'


def html_lines(text, limit, size, color, bold=False):
    body = "<BR/>".join(escape(line, quote=False) for line in wrap_text(text, limit))
    if bold:
        body = f"<B>{body}</B>"
    return f'<FONT POINT-SIZE="{size}" COLOR="{color}">{body}</FONT>'


def node_label(node, focus):
    """Title in plain words, then route ID and status, then one line of what is known."""
    node_id = node["id"]
    title = node.get("title") or node.get("label", "")
    if node_id == "ROOT":
        rows = [html_lines(title, 40, 15, "#FFFFFF", bold=True)]
    else:
        status = "current" if node_id == focus else node.get("status")
        shown = STATUSES[status][0] if status in STATUSES else (status or "")
        color = STATUSES.get(status, STATUSES["todo"])[3]
        rows = [html_lines(title, 26, 13, color, bold=True),
                html_lines(f"{node_id} · {shown}" if shown else node_id, 26, 9, "#7A8C94")]
        if node.get("note"):
            rows.append(html_lines(node["note"], 28, 10, "#47606B"))
    cells = "".join(f"<TR><TD>{row}</TD></TR>" for row in rows)
    return f'<<TABLE BORDER="0" CELLBORDER="0" CELLSPACING="0" CELLPADDING="2">{cells}</TABLE>>'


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
    for edge in edges:
        if edge["from"] not in ids or edge["to"] not in ids:
            raise ValueError(f"Edge {edge['from']} → {edge['to']} references a hidden or missing node.")
    routes = [edge["to"] for edge in edges if edge["from"] == "ROOT" and not edge.get("label")]

    lines = [
        "digraph map {",
        '  graph [bgcolor="#F3F7F7", pad=0.3, nodesep=0.45, ranksep=0.6, splines=true];',
        '  node [shape=box, style="rounded,filled", fontname="sans-serif",',
        '        fillcolor="#FFFFFF", color="#A7BAC2", margin="0.22,0.14"];',
        '  edge [color="#9DB3B8", arrowsize=0.6, fontname="sans-serif", fontsize=10, fontcolor="#375E86"];',
    ]
    for node in nodes:
        node_id = node["id"]
        attrs = [f"label={node_label(node, focus)}", f'URL="#route-{node_id}"', 'tooltip=""']
        if node_id == "ROOT":
            attrs += ['fillcolor="#183642"', 'color="#183642"']
        else:
            status = "current" if node_id == focus else node.get("status", "todo")
            _, fill, border, _, line = STATUSES.get(status, STATUSES["todo"])
            style = "rounded,filled" + ("" if line == "solid" else f",{line}")
            attrs += [f'fillcolor="{fill}"', f'color="{border}"', f'style="{style}"']
            if node_id == focus:
                attrs.append("penwidth=2.2")
        lines.append(f'  "{node_id}" [{", ".join(attrs)}];')
    if routes:
        # Keep sibling routes on one row so side links never look like parentage.
        lines.append("  { rank=same; " + " ".join(f'"{route}";' for route in routes) + " }")

    for edge in edges:
        source, target = edge["from"], edge["to"]
        label = edge.get("label")
        if label:
            # A link back into a main route must not push that route down a level.
            constraint = "false" if target in routes else "true"
            attrs = (f' [style=dashed, color="#375E86", penwidth=1.2, constraint={constraint},'
                     f' label={quote("  " + label + "  ")}]')
        else:
            attrs = ""
        lines.append(f'  "{source}" -> "{target}"{attrs};')
    return "\n".join([*lines, "}"])


def atomic_write(target, data):
    temporary = NamedTemporaryFile(dir=target.parent, delete=False)
    pending = Path(temporary.name)
    try:
        with temporary:
            temporary.write(data)
        pending.replace(target)
    finally:
        pending.unlink(missing_ok=True)


def render(model_path, directory):
    model = json.loads(model_path.read_text(encoding="utf-8"))
    source = graph_source(model).encode("utf-8")
    png = subprocess.run(
        ["dot", "-Tpng", "-Gdpi=144"], input=source, capture_output=True, check=True, timeout=30,
    ).stdout
    svg = subprocess.run(
        ["dot", "-Tsvg"], input=source, capture_output=True, check=True, timeout=30,
    ).stdout
    svg = svg[svg.index(b"<svg"):].decode("utf-8")
    topic = next(node.get("title") or node["label"] for node in model["nodes"] if node["id"] == "ROOT")
    template = Path(__file__).with_name("map-fragment.html").read_text(encoding="utf-8")
    revision = hashlib.sha256((template + topic + svg).encode("utf-8") + png).hexdigest()[:16]
    fields = {"MAP_REVISION": revision, "MAP_TOPIC": escape(topic, quote=True), "MAP_SVG": svg}
    fragment = re.sub(r"MAP_(?:REVISION|TOPIC|SVG)", lambda match: fields[match[0]], template).encode("utf-8")
    directory.mkdir(parents=True, exist_ok=True)
    # Keep earlier chat images stable and replace the preview only after rendering succeeds.
    snapshot = directory / f"map-{revision}.png"
    atomic_write(snapshot, png)
    atomic_write(snapshot.with_suffix(".html"), fragment)
    atomic_write(directory / "latest.png", png)
    atomic_write(directory / "latest-map.html", fragment)
    print(snapshot.resolve())


def serve(directory, host, port):
    page = Path(__file__).with_name("preview.html").read_bytes()

    class Preview(BaseHTTPRequestHandler):
        def do_GET(self):
            path = urlsplit(self.path).path
            if path == "/":
                self.send_bytes(page, "text/html; charset=utf-8")
            elif path in ("/latest.png", "/latest-map.html"):
                mime = "image/png" if path.endswith(".png") else "text/html; charset=utf-8"
                try:
                    data = (directory / path[1:]).read_bytes()
                except FileNotFoundError:
                    self.send_error(404)
                    return
                etag = '"' + hashlib.sha256(data).hexdigest() + '"'
                if self.headers.get("If-None-Match") == etag:
                    self.send_response(304)
                    self.send_header("ETag", etag)
                    self.end_headers()
                else:
                    self.send_bytes(data, mime, etag)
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
