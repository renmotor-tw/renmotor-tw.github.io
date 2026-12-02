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
    slot = now.replace(minute=15 if now.minute < 45 else 45, second=0, microsecond=0)
    return slot - timedelta(minutes=30) if now < slot else slot


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check without dispatching.")
    args = parser.parse_args()

    now = datetime.now(timezone.utc)
    slot = latest_slot(now)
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

    if args.check:
        print(f"SYNC_DUE {slot.isoformat()}")
        return
    gh("workflow", "run", WORKFLOW, "--repo", REPOSITORY, "--ref", "main", "-f", "backup=true")
    print(f"BACKUP_DISPATCHED {slot.isoformat()}")


if __name__ == "__main__":
    main()
