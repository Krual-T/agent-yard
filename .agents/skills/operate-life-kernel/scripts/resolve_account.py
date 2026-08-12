#!/usr/bin/env python3
"""Resolve an explicitly selected Feishu account without relying on login state."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

import yaml


def resolve(accounts_path: Path, requested: str | None) -> dict[str, Any]:
    data = yaml.safe_load(accounts_path.read_text(encoding="utf-8")) or {}
    accounts = data.get("accounts")
    defaults = data.get("defaults")
    if not isinstance(accounts, dict):
        raise ValueError("accounts.yaml has no accounts mapping")
    account_name = requested
    if account_name is None and isinstance(defaults, dict):
        configured = defaults.get("command_center")
        account_name = str(configured) if configured else None
    if not account_name:
        choices = ", ".join(sorted(accounts))
        raise ValueError(f"command-center account is not configured; choose one of: {choices}")
    account = accounts.get(account_name)
    if not isinstance(account, dict):
        raise ValueError(f"unknown account: {account_name}")
    required = ("lark_profile", "app_id", "open_id")
    missing = [key for key in required if not account.get(key)]
    if missing:
        raise ValueError(f"account {account_name} is not automation-ready; missing: {', '.join(missing)}")
    return {
        "account": account_name,
        "profile": account["lark_profile"],
        "app_id": account["app_id"],
        "open_id": account["open_id"],
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--accounts", required=True)
    parser.add_argument("--account")
    args = parser.parse_args()
    try:
        value = resolve(Path(args.accounts), args.account)
    except (OSError, ValueError, yaml.YAMLError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(value, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
