import sys, json, base64, urllib.request, urllib.error, pathlib
# usage: token via stdin, argv[1]=commit message
# Pushes all site files to tao-supporter/TikPatch (main) in a single commit.
FILES = ["index.html", "css/style.css", "js/core.js", "js/tweak-catalog.js",
         "js/tweak-dylib.js", "js/app.js", "push.py"]
# Old root-level paths removed in v0.0.06 folder reorganization.
DELETE = ["style.css", "core.js", "app.js", "tweak-catalog.js", "tweak-dylib.js"]
token = sys.stdin.read().strip()
msg = sys.argv[1] if len(sys.argv) > 1 else "Update TikPatch"
def req(method, url, data=None):
    r = urllib.request.Request(url, method=method,
        data=json.dumps(data).encode() if data else None,
        headers={"Authorization": "Bearer " + token,
                 "Accept": "application/vnd.github+json",
                 "X-GitHub-Api-Version": "2022-11-28",
                 "Content-Type": "application/json", "User-Agent": "muse"})
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.load(resp)
    except urllib.error.HTTPError as e:
        try: return e.code, json.load(e)
        except Exception: return e.code, {}
s, u = req("GET", "https://api.github.com/user")
if s != 200:
    print("auth failed", s); sys.exit(1)
owner = u["login"]
base = f"https://api.github.com/repos/{owner}/TikPatch"
s, ref = req("GET", base + "/git/ref/heads/main")
if s != 200:
    print("ref failed", s); sys.exit(1)
head_sha = ref["object"]["sha"]
s, head = req("GET", f"{base}/git/commits/{head_sha}")
base_tree = head["tree"]["sha"]
here = pathlib.Path(__file__).parent
tree = []
for name in FILES:
    content = (here / name).read_bytes()
    s, blob = req("POST", base + "/git/blobs",
                  {"content": base64.b64encode(content).decode(), "encoding": "base64"})
    if s not in (200, 201):
        print("blob failed", name, s); sys.exit(1)
    tree.append({"path": name, "mode": "100644", "type": "blob", "sha": blob["sha"]})
    print("blob", name, len(content))
for name in DELETE:
    tree.append({"path": name, "mode": "100644", "type": "blob", "sha": None})
s, new_tree = req("POST", base + "/git/trees", {"base_tree": base_tree, "tree": tree})
if s not in (200, 201):
    print("tree failed", s); sys.exit(1)
s, commit = req("POST", base + "/git/commits",
                {"message": msg, "tree": new_tree["sha"], "parents": [head_sha]})
if s not in (200, 201):
    print("commit failed", s); sys.exit(1)
s, res = req("PATCH", base + "/git/refs/heads/main", {"sha": commit["sha"]})
print("push", s, commit["sha"][:7], commit.get("html_url"))
