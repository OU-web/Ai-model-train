"""Temporary converter: ui-pages HTML body -> JSX (markup copied 1:1, inline style -> style objects)."""
import json, re, sys
from html.parser import HTMLParser

VOID = {"br", "input", "img", "hr", "meta", "link", "wbr", "source"}
ATTR_MAP = {"class": "className", "for": "htmlFor", "tabindex": "tabIndex", "viewbox": "viewBox",
            "preserveaspectratio": "preserveAspectRatio", "readonly": "readOnly", "maxlength": "maxLength",
            "autocomplete": "autoComplete", "spellcheck": "spellCheck", "autofocus": "autoFocus"}
BOOL_ATTRS = {"disabled", "checked", "hidden", "readonly", "autofocus", "required", "selected", "multiple", "autoplay", "playsinline"}

class Node:
    def __init__(self, tag, attrs=None):
        self.tag = tag; self.attrs = attrs or []; self.children = []

class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.root = Node("#root"); self.stack = [self.root]
    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs); self.stack[-1].children.append(n)
        if tag not in VOID: self.stack.append(n)
    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, attrs))
    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]; return
    def handle_data(self, data):
        self.stack[-1].children.append(data)
    def handle_entityref(self, name): self.handle_data("&" + name + ";")
    def handle_charref(self, name): self.handle_data("&#" + name + ";")

def camel(prop):
    if prop.startswith("--"): return json.dumps(prop)
    if prop.startswith("-webkit-"): return "Webkit" + camel(prop[8:])[0].upper() + camel(prop[8:])[1:]
    parts = prop.split("-")
    return parts[0] + "".join(p[:1].upper() + p[1:] for p in parts[1:])

def style_obj(style):
    items = []
    for decl in style.split(";"):
        decl = decl.strip()
        if not decl: continue
        k, _, v = decl.partition(":")
        items.append(f"{camel(k.strip())}: {json.dumps(v.strip())}")
    return "{{" + ", ".join(items) + "}}"

def esc_text(s):
    return s.replace("{", "{'{'}").replace("}", "{'}'}").replace(">", "&gt;")

def attr(name, value):
    lname = name.lower()
    if lname.startswith("data-") or lname.startswith("aria-"):
        jname = lname
    else:
        jname = ATTR_MAP.get(lname, lname)
        if "-" in jname:
            jname = camel(jname)
    if value is None:
        return f"{jname}" if lname in BOOL_ATTRS else f'{jname}=""'
    if lname == "style":
        return f"style={style_obj(value)}"
    if '"' not in value and "{" not in value and "}" not in value and "\n" not in value:
        return f'{jname}="{value}"'
    return f"{jname}={{{json.dumps(value)}}}"

def emit(node, depth, out):
    ind = "  " * depth
    if isinstance(node, str):
        if node.strip() == "":
            if "\n" not in node and node != "":
                out.append(ind + '{" "}')
            return
        text = re.sub(r"[ \t]*\n[ \t]*", " ", node)
        out.append(ind + esc_text(text))
        return
    attrs = " ".join(attr(k, v) for k, v in node.attrs)
    head = node.tag + (" " + attrs if attrs else "")
    if not node.children and (node.tag in VOID or node.tag in {"circle", "path", "rect", "line", "ellipse", "polyline", "polygon", "stop", "use"}):
        out.append(f"{ind}<{head} />"); return
    if not node.children:
        out.append(f"{ind}<{head}></{node.tag}>"); return
    out.append(f"{ind}<{head}>")
    for c in node.children:
        emit(c, depth + 1, out)
    out.append(f"{ind}</{node.tag}>")

def main(src, dst):
    html = open(src, encoding="utf-8").read()
    t = Tree(); t.feed(html); t.close()
    body = next(n for n in walk(t.root) if isinstance(n, Node) and n.tag == "body")
    out = []
    for c in body.children:
        emit(c, 0, out)
    open(dst, "w", encoding="utf-8").write("\n".join(out) + "\n")

def walk(n):
    yield n
    for c in n.children:
        if isinstance(c, Node):
            yield from walk(c)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
