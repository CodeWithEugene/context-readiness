#!/usr/bin/env python3
"""Put the demo release back to its opening state before a take.

    JIRA_EMAIL=... JIRA_TOKEN=... python3 reset.py start     # every gap open
    JIRA_EMAIL=... JIRA_TOKEN=... python3 reset.py hidden    # the hidden blocker is done, off camera
"""
import base64, json, os, sys, urllib.parse, urllib.request

BASE = "https://one-atlas-dqzk.atlassian.net"
MAIN, BLOCKER, HIDDEN = "PLAT-33515", "PLAT-33516", "PLAT-33517"
AUTH = base64.b64encode(f"{os.environ['JIRA_EMAIL']}:{os.environ['JIRA_TOKEN']}".encode()).decode()


def call(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Basic " + AUTH, "Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            text = r.read().decode()
            return r.status, json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def move(key, category):
    _, issue = call("GET", f"/rest/api/3/issue/{key}?fields=status")
    if issue["fields"]["status"]["statusCategory"]["key"] == category:
        return
    _, t = call("GET", f"/rest/api/3/issue/{key}/transitions")
    target = next(x for x in t["transitions"] if x["to"]["statusCategory"]["key"] == category)
    print("move", key, category, call("POST", f"/rest/api/3/issue/{key}/transitions", {"transition": {"id": target["id"]}})[0])


def start():
    move(BLOCKER, "new")
    move(HIDDEN, "new")
    call("PUT", f"/rest/api/3/issue/{BLOCKER}/assignee", {"accountId": None})
    jql = f'project = PLAT AND summary ~ "Context Readiness follow up" AND issue in linkedIssues({MAIN})'
    _, found = call("GET", "/rest/api/3/search/jql?jql=" + urllib.parse.quote(jql) + "&fields=summary")
    for issue in (found or {}).get("issues", []):
        print("delete follow up", issue["key"], call("DELETE", f"/rest/api/3/issue/{issue['key']}")[0])
    _, comments = call("GET", f"/rest/api/3/issue/{MAIN}/comment?orderBy=created")
    for c in comments["comments"][1:]:
        print("delete comment", call("DELETE", f"/rest/api/3/issue/{MAIN}/comment/{c['id']}")[0])
    print("clear record", call("DELETE", f"/rest/api/3/issue/{MAIN}/properties/context-readiness")[0])


if __name__ == "__main__":
    {"start": start, "hidden": lambda: move(HIDDEN, "done")}[sys.argv[1]]()
