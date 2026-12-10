"""Fill a missed GitHub Actions inventory sync slot from a separate scheduler."""

import argparse
import json
import subprocess
from datetime import datetime, timedelta, timezone


REPOSITORY = "renmotor-tw/renmotor-tw.github.io"
WORKFLOW = "main.yml"


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True, timeout=30)


def latest_slot(now):
    offset = timedelta(minutes=5)
    shifted = now - offset
    return shifted.replace(minute=(shifted.minute // 15) * 15, second=0, microsecond=0) + offset


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check without dispatching.")
    args = parser.parse_args()

    now = datetime.now(timezone.utc)
    slot = latest_slot(now)
    if now - slot < timedelta(minutes=5):
        print("WAIT_GRACE_PERIOD")
        return
    runs = json.loads(gh(
        "run", "list", "--repo", REPOSITORY, "--workflow", WORKFLOW,
        "--branch", "main", "--limit", "20",
        "--json", "databaseId,status,conclusion,createdAt",
    ))
    for run in runs:
        if run["status"] != "completed":
            print(f"RUN_ACTIVE {run['databaseId']}")
            return
        if run["conclusion"] == "success" and datetime.fromisoformat(run["createdAt"]) >= slot:
            print(f"SLOT_COVERED {run['databaseId']}")
            return

    current = [r for r in runs if datetime.fromisoformat(r["createdAt"]) >= slot]
    if len(current) >= 2:
        print("RETRY_LIMIT_REACHED")
        return
    if args.check:
        print(f"SYNC_DUE {slot.isoformat()}")
        return
    gh("workflow", "run", WORKFLOW, "--repo", REPOSITORY, "--ref", "main", "-f", "backup=true")
    print(f"BACKUP_DISPATCHED {slot.isoformat()}")


if __name__ == "__main__":
    main()
