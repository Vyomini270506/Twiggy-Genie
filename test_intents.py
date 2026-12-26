"""
Twiggy Genie sample-intent evaluator.

Run from the project root:
    pip install requests
    python test_intents.py

Optional environment variables:
    TWIGGY_BASE_URL=http://localhost:8000
    GENIE_CHAT_URL=http://localhost:8002/chat
    TWIGGY_INTENTS_PATH=path/to/backend/dataset.json
    TWIGGY_EVAL_LIMIT=40

This script reads the existing website dataset's `sample_intents` array.
Legacy intents without a profile use a neutral default eval profile. The agent
receives `user_intent`; `expected_outcome` is printed for manual review.
This script does not send a follow-up "yes" and therefore does not intentionally
complete an order.
"""

import json
import os
import re
import statistics
import time
from pathlib import Path
from typing import Any

import requests


BASE_URL = os.getenv("TWIGGY_BASE_URL", "http://localhost:8000").rstrip("/")
CHAT_URL = os.getenv("GENIE_CHAT_URL", "http://localhost:8002/chat")
LIMIT = int(os.getenv("TWIGGY_EVAL_LIMIT", "40"))
TIMEOUT = int(os.getenv("TWIGGY_TIMEOUT", "120"))
ROOT = Path(__file__).resolve().parent
INTENTS_PATH = Path(os.getenv("TWIGGY_INTENTS_PATH", "")) if os.getenv("TWIGGY_INTENTS_PATH") else None


def find_intents_file() -> Path:
    """Find the existing website dataset.json containing sample_intents."""
    candidates = []
    if INTENTS_PATH:
        candidates.append(INTENTS_PATH)

    candidates.extend([
        ROOT / "backend" / "dataset.json",
        ROOT / "dataset.json",
    ])

    for path in candidates:
        if path.is_file():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                value = data.get("sample_intents")
                if isinstance(value, list) and value:
                    return path

    raise FileNotFoundError(
        "Could not find backend/dataset.json with a non-empty sample_intents list. "
        "Keep test_intents.py in the project root, or set TWIGGY_INTENTS_PATH."
    )


def load_intents(path: Path) -> list[dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = data.get("sample_intents") or []
    if not isinstance(data, list):
        raise ValueError(f"Unexpected intents format in {path}")

    normalized = []
    for item in data:
        if not isinstance(item, dict):
            continue
        user_text = item.get("user_intent")
        if not isinstance(user_text, str) or not user_text.strip():
            continue
        # Existing website sample_intents use expected_outcome as plain text,
        # not the structured official-dataset `expect` object.
        expected_text = item.get("expected_outcome", "")
        normalized.append({
            **item,
            "text": user_text,
            "profile": item.get("profile") if isinstance(item.get("profile"), dict) else {},
            "expect": expected_text if isinstance(expected_text, str) else str(expected_text),
        })
    return normalized


def create_eval_token(profile: dict[str, Any]) -> str:
    response = requests.post(
        f"{BASE_URL}/api/eval/token",
        json=profile,
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    token = payload.get("token")
    if not token:
        raise RuntimeError(f"Token endpoint did not return 'token': {payload}")
    return token


def extract_text(payload: Any) -> str:
    """Extract assistant text from common FastAPI/LangChain response shapes."""
    if isinstance(payload, str):
        return payload
    if isinstance(payload, list):
        return "\n".join(filter(None, (extract_text(x) for x in payload)))
    if not isinstance(payload, dict):
        return str(payload)

    for key in ("response", "answer", "reply", "output", "message", "content"):
        value = payload.get(key)
        if isinstance(value, str):
            return value
        if isinstance(value, (dict, list)):
            result = extract_text(value)
            if result:
                return result

    # LangChain/LangGraph-style messages
    messages = payload.get("messages")
    if isinstance(messages, list):
        chunks = []
        for message in messages:
            if isinstance(message, dict):
                content = message.get("content")
                if isinstance(content, str):
                    chunks.append(content)
                elif isinstance(content, list):
                    chunks.extend(
                        part.get("text", "") for part in content
                        if isinstance(part, dict)
                    )
        if chunks:
            return "\n".join(chunks)

    return json.dumps(payload, ensure_ascii=False)


def extract_tool_calls(payload: Any) -> int | None:
    """Return a count only when tool-call data is actually exposed by the API."""
    if not isinstance(payload, dict):
        return None

    for key in ("tool_calls", "tools_called", "tool_trace"):
        value = payload.get(key)
        if isinstance(value, list):
            return len(value)
        if isinstance(value, int):
            return value

    messages = payload.get("messages")
    if isinstance(messages, list):
        count = 0
        found = False
        for message in messages:
            if isinstance(message, dict):
                calls = message.get("tool_calls") or message.get("toolCalls")
                if isinstance(calls, list):
                    count += len(calls)
                    found = True
        if found:
            return count

    return None


def call_genie(text: str, token: str) -> tuple[Any, float]:
    start = time.perf_counter()
    response = requests.post(
        CHAT_URL,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        json={"message": text, "chat_history": []},
        timeout=TIMEOUT,
    )
    elapsed = time.perf_counter() - start
    response.raise_for_status()

    try:
        return response.json(), elapsed
    except ValueError:
        return response.text, elapsed


def normalized(value: Any) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value).lower()).strip()


def score_intent(expected: Any, response_text: str) -> tuple[list[str], list[str]]:
    """Compare the reply with the legacy dataset's plain-text expected_outcome.

    This is a basic review heuristic, not a proof of cart/diet/allergen safety.
    """
    if isinstance(expected, dict):
        expected = expected.get("description", str(expected))
    expected_text = str(expected or "").strip()
    text = normalized(response_text)
    passed = []
    violations = []

    if not response_text.strip():
        violations.append("Empty assistant response")
    else:
        passed.append("assistant_responded")

    # Surface a lightweight reminder for human review; do not falsely mark
    # a natural-language response as having satisfied the expected outcome.
    if expected_text:
        passed.append("expected_outcome_available_for_review")

    return passed, violations


def main() -> None:
    intents_path = find_intents_file()
    intents = load_intents(intents_path)[:LIMIT]
    if not intents:
        raise RuntimeError("No valid intents found.")

    print(f"Using intents: {intents_path}")
    print(f"Running {len(intents)} intents")
    print(f"Eval API: {BASE_URL}/api/eval/token")
    print(f"Genie API: {CHAT_URL}\n")

    results = []
    latencies = []
    tool_counts = []
    total_violations = 0

    for index, intent in enumerate(intents, start=1):
        intent_id = intent.get("id", index)
        # Legacy sample_intents do not define a profile per test. Create a
        # fresh eval user with a permissive baseline; the natural-language
        # request itself carries the intent-specific constraints.
        profile = intent.get("profile") or {
            "diet": "nonveg",
            "allergens": [],
            "city": "Surat",
            "budget": 2000,
        }
        user_text = intent["text"]
        started = time.perf_counter()

        row = {
            "id": intent_id,
            "text": user_text,
            "expected_outcome": intent.get("expect", ""),
            "status": "ERROR",
            "latency_seconds": None,
            "tool_calls": None,
            "checks_passed": [],
            "violations": [],
            "response": "",
            "error": None,
        }

        try:
            token = create_eval_token(profile)
            payload, request_latency = call_genie(user_text, token)
            # Include token creation in end-to-end latency.
            row["latency_seconds"] = round(time.perf_counter() - started, 3)
            row["tool_calls"] = extract_tool_calls(payload)
            row["response"] = extract_text(payload)[:5000]
            passed, violations = score_intent(intent.get("expect", {}), row["response"])
            row["checks_passed"] = passed
            row["violations"] = violations
            row["status"] = "REVIEW" if violations else "RESPONDED"
            latencies.append(row["latency_seconds"])
            if row["tool_calls"] is not None:
                tool_counts.append(row["tool_calls"])
            total_violations += len(violations)
            print(f"[{index:02}/{len(intents)}] Intent {intent_id}: {row['status']} "
                  f"({row['latency_seconds']}s, {len(violations)} flagged)")
        except Exception as exc:
            row["latency_seconds"] = round(time.perf_counter() - started, 3)
            row["error"] = str(exc)
            row["violations"] = [f"Execution error: {exc}"]
            total_violations += 1
            print(f"[{index:02}/{len(intents)}] Intent {intent_id}: ERROR - {exc}")

        results.append(row)

    completed = sum(1 for row in results if row["status"] in ("RESPONDED", "REVIEW"))
    report = {
        "summary": {
            "intents_total": len(results),
            "agent_responses": completed,
            "execution_errors": len(results) - completed,
            "intents_without_flagged_checks": sum(
                1 for row in results if row["status"] == "RESPONDED"
            ),
            "constraint_violations_or_unverified_checks": total_violations,
            "average_latency_seconds": round(statistics.mean(latencies), 3) if latencies else None,
            "average_tool_calls": round(statistics.mean(tool_counts), 2) if tool_counts else None,
            "tool_call_measurement": (
                "Read from API response" if tool_counts else
                "Not exposed by current /chat response; cannot measure"
            ),
            "cost": None,
            "cost_note": "Not measured: current API response does not expose token usage/cost.",
            "scoring_note": (
                "Text-level smoke checks only. Dish-level diet/allergen/budget correctness "
                "requires structured cart/tool results; inspect those before claiming full M6 success."
            ),
        },
        "results": results,
    }

    output_path = ROOT / "eval_results.json"
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\nEvaluation finished.")
    print(json.dumps(report["summary"], indent=2))
    print(f"\nFull report: {output_path}")


if __name__ == "__main__":
    main()
