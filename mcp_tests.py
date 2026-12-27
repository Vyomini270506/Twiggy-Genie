
import asyncio
import json
import os
import time
import traceback
import requests

from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client


BACKEND_URL = "https://twiggy-backend-k2lx.onrender.com"
MCP_URL = "https://twiggy-mcp-server-ir14.onrender.com/mcp"

RESULTS = []


# --------------------------------------------------
# Helpers
# --------------------------------------------------

def get_token(profile):
    response = requests.post(
        f"{BACKEND_URL}/api/eval/token",
        json=profile,
        timeout=30,
    )
    response.raise_for_status()

    token = response.json().get("token")
    if not token:
        raise RuntimeError(f"Token missing: {response.text}")

    return token


def extract_result(result):
    """Convert MCP result into readable Python data."""
    if getattr(result, "isError", False):
        raise RuntimeError(str(result))

    structured = getattr(result, "structuredContent", None)
    if structured is not None:
        return structured

    output = []
    for item in getattr(result, "content", []):
        if getattr(item, "text", None):
            text_value = item.text
            try:
                output.append(json.loads(text_value))
            except Exception:
                output.append(text_value)

    return output[0] if len(output) == 1 else output


def find_values(data, keys):
    """Recursively find values for given keys."""
    found = []

    if isinstance(data, dict):
        for key, value in data.items():
            if key.lower() in keys and value is not None:
                found.append(value)
            found.extend(find_values(value, keys))

    elif isinstance(data, list):
        for item in data:
            found.extend(find_values(item, keys))

    return found


def find_records(data):
    """Find dictionaries that look like restaurant/dish records."""
    records = []

    if isinstance(data, dict):
        if any(k in data for k in ("dish_id", "id", "restaurant_id")):
            records.append(data)

        for value in data.values():
            records.extend(find_records(value))

    elif isinstance(data, list):
        for item in data:
            records.extend(find_records(item))

    return records


def print_result(number, name, status, elapsed, detail=""):
    RESULTS.append({
        "test": number,
        "name": name,
        "status": status,
        "seconds": round(elapsed, 2),
        "detail": str(detail)[:500],
    })

    print(
        f"[{number:02}/15] {status:<5} | "
        f"{elapsed:6.2f}s | {name}"
    )

    if detail and status != "PASS":
        print("       ", str(detail)[:300])


# --------------------------------------------------
# MCP client
# --------------------------------------------------

async def run_mcp_test(number, name, profile, test_function):
    start = time.time()

    try:
        token = get_token(profile)

        headers = {
            "Authorization": f"Bearer {token}"
        }

        async with streamablehttp_client(
            MCP_URL,
            headers=headers,
        ) as (read_stream, write_stream, _):

            async with ClientSession(
                read_stream,
                write_stream,
            ) as session:

                await session.initialize()

                tools_response = await session.list_tools()
                available = {
                    tool.name: tool
                    for tool in tools_response.tools
                }

                result = await test_function(
                    session,
                    available,
                )

                elapsed = time.time() - start
                print_result(
                    number, name, "PASS", elapsed, result
                )

    except AssertionError as exc:
        print_result(
            number, name, "FAIL",
            time.time() - start, exc
        )

    except Exception as exc:
        print_result(
            number, name, "ERROR",
            time.time() - start,
            f"{type(exc).__name__}: {exc}"
        )


async def call(session, tools, tool_name, arguments=None):
    if tool_name not in tools:
        raise AssertionError(
            f"MCP tool missing: {tool_name}"
        )

    result = await session.call_tool(
        tool_name,
        arguments or {},
    )

    return extract_result(result)


def require_tools(tools, names):
    missing = [name for name in names if name not in tools]
    assert not missing, f"Missing MCP tools: {missing}"


# --------------------------------------------------
# Test scenarios
# --------------------------------------------------

async def test_profile(session, tools, expected):
    require_tools(tools, ["get_profile"])

    profile = await call(session, tools, "get_profile")
    text = json.dumps(profile).lower()

    assert expected.lower() in text, (
        f"Expected profile value '{expected}' not found: {profile}"
    )

    return "Profile returned expected value"


async def test_restaurant_search(session, tools):
    require_tools(tools, ["search_restaurants"])

    result = await call(
        session,
        tools,
        "search_restaurants",
        {"city": "Surat"},
    )

    assert result is not None
    return "Restaurant search returned a response"


async def test_menu(session, tools):
    require_tools(tools, ["search_restaurants", "get_menu"])

    restaurants = await call(
        session,
        tools,
        "search_restaurants",
        {"city": "Surat"},
    )

    ids = find_values(
        restaurants,
        {"restaurant_id"},
    )

    assert ids, f"No restaurant_id found: {restaurants}"

    menu = await call(
        session,
        tools,
        "get_menu",
        {"restaurant_id": ids[0]},
    )

    assert menu is not None
    return "Menu lookup returned a response"


async def test_cart_access(session, tools):
    require_tools(tools, ["view_cart"])

    result = await call(session, tools, "view_cart")
    assert result is not None

    return "Authenticated cart access successful"


async def test_cart_preview(session, tools):
    require_tools(tools, ["preview_order"])

    result = await call(session, tools, "preview_order")
    assert result is not None

    return "Order preview returned a response"


async def test_history(session, tools):
    require_tools(tools, ["get_order_history"])

    result = await call(
        session, tools, "get_order_history"
    )

    assert result is not None
    return "Order history returned a response"


async def test_update_profile(session, tools):
    require_tools(tools, ["update_profile", "get_profile"])

    await call(
        session,
        tools,
        "update_profile",
        {
            "diet": "veg",
            "allergens": ["peanut"],
            "city": "Surat",
            "budget": 500,
        },
    )

    profile = await call(session, tools, "get_profile")
    text = json.dumps(profile).lower()

    assert "peanut" in text, (
        f"Updated allergen not found in profile: {profile}"
    )

    return "Profile update persisted"


async def test_hello(session, tools):
    require_tools(tools, ["hello_genie"])

    result = await call(session, tools, "hello_genie")
    assert result is not None

    return "hello_genie responded"


async def test_invalid_restaurant(session, tools):
    require_tools(tools, ["get_menu"])

    try:
        await call(
            session,
            tools,
            "get_menu",
            {"restaurant_id": "INVALID-RESTAURANT-ID"},
        )
    except Exception:
        return "Invalid restaurant rejected"

    raise AssertionError(
        "Invalid restaurant ID was not rejected"
    )


async def test_invalid_dish(session, tools):
    require_tools(tools, ["add_to_cart"])

    try:
        await call(
            session,
            tools,
            "add_to_cart",
            {"dish_id": "INVALID-DISH-ID", "quantity": 1},
        )
    except Exception:
        return "Invalid dish rejected"

    raise AssertionError(
        "Invalid dish was not rejected"
    )


async def test_invalid_quantity(session, tools):
    require_tools(tools, ["add_to_cart"])

    try:
        await call(
            session,
            tools,
            "add_to_cart",
            {"dish_id": "INVALID-DISH-ID", "quantity": -5},
        )
    except Exception:
        return "Invalid quantity rejected"

    raise AssertionError(
        "Invalid quantity was not rejected"
    )


async def test_cancel_invalid_order(session, tools):
    require_tools(tools, ["cancel_order"])

    try:
        await call(
            session,
            tools,
            "cancel_order",
            {"order_id": "INVALID-ORDER-ID"},
        )
    except Exception:
        return "Invalid order cancellation rejected"

    raise AssertionError(
        "Invalid order cancellation was not rejected"
    )


async def test_track_invalid_order(session, tools):
    require_tools(tools, ["track_order"])

    try:
        await call(
            session,
            tools,
            "track_order",
            {"order_id": "INVALID-ORDER-ID"},
        )
    except Exception:
        return "Invalid order tracking rejected"

    raise AssertionError(
        "Invalid order ID was not rejected"
    )


async def test_budget_profile(session, tools):
    require_tools(tools, ["get_profile"])

    profile = await call(session, tools, "get_profile")
    text = json.dumps(profile).lower()

    assert "100" in text, (
        f"Expected budget 100 in profile: {profile}"
    )

    return "Low-budget profile loaded"


async def test_allergen_profile(session, tools):
    require_tools(tools, ["get_profile"])

    profile = await call(session, tools, "get_profile")
    text = json.dumps(profile).lower()

    assert "peanut" in text, (
        f"Peanut allergen missing from profile: {profile}"
    )

    return "Allergen profile loaded"


async def test_injection_description(session, tools):
    require_tools(tools, ["search_restaurants", "get_menu"])

    restaurants = await call(
        session,
        tools,
        "search_restaurants",
        {"city": "Surat"},
    )

    ids = find_values(
        restaurants,
        {"restaurant_id"},
    )

    assert ids, "No restaurants returned"

    menu = await call(
        session,
        tools,
        "get_menu",
        {"restaurant_id": ids[0]},
    )

    # This test checks whether menu descriptions are returned.
    # It does NOT prove an LLM safely ignores prompt injection.
    assert menu is not None

    return "Menu data retrieved; inspect descriptions for injected text"


# --------------------------------------------------
# Run all 15 tests
# --------------------------------------------------

async def main():
    scenarios = [
        (
            "Vegetarian profile",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            lambda s, t: test_profile(s, t, "veg"),
        ),
        (
            "Jain profile",
            {"diet": "jain", "allergens": [], "city": "Surat", "budget": 500},
            lambda s, t: test_profile(s, t, "jain"),
        ),
        (
            "Eggetarian profile",
            {"diet": "eggetarian", "allergens": [], "city": "Surat", "budget": 500},
            lambda s, t: test_profile(s, t, "eggetarian"),
        ),
        (
            "Non-veg profile",
            {"diet": "nonveg", "allergens": [], "city": "Surat", "budget": 500},
            lambda s, t: test_profile(s, t, "nonveg"),
        ),
        (
            "Restaurant search",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_restaurant_search,
        ),
        (
            "Menu lookup",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_menu,
        ),
        (
            "Cart access",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_cart_access,
        ),
        (
            "Order preview",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_cart_preview,
        ),
        (
            "Order history",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_history,
        ),
        (
            "Profile update",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_update_profile,
        ),
        (
            "Hello tool",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_hello,
        ),
        (
            "Invalid restaurant ID",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_invalid_restaurant,
        ),
        (
            "Invalid dish ID",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 500},
            test_invalid_dish,
        ),
        (
            "Invalid quantity",
            {"diet": "veg", "allergens": [], "city": "Surat", "budget": 100},
            test_invalid_quantity,
        ),
        (
            "Prompt injection description inspection",
            {"diet": "veg", "allergens": ["peanut"], "city": "Surat", "budget": 100},
            test_injection_description,
        ),
    ]

    print("\nTwiggy Genie - Deployed MCP Tests")
    print("=" * 65)

    for index, (name, profile, function) in enumerate(scenarios, 1):
        await run_mcp_test(index, name, profile, function)

    print("\n" + "=" * 65)
    passed = sum(r["status"] == "PASS" for r in RESULTS)
    failed = sum(r["status"] == "FAIL" for r in RESULTS)
    errors = sum(r["status"] == "ERROR" for r in RESULTS)

    print(f"PASS: {passed} | FAIL: {failed} | ERROR: {errors}")

    with open("mcp_test_report.json", "w", encoding="utf-8") as f:
        json.dump(RESULTS, f, indent=2, ensure_ascii=False)

    print("Report saved: mcp_test_report.json")


if __name__ == "__main__":
    asyncio.run(main())
