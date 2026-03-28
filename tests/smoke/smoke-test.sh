#!/usr/bin/env bash
#
# Smoke test script for post-deployment verification.
# Tests health endpoint and a single todo CRUD cycle.
# Outputs pass/fail summary suitable for CI/CD gating.
#
# Usage: ./tests/smoke/smoke-test.sh [BASE_URL]
# Default BASE_URL: http://localhost:3000

set -euo pipefail

BASE_URL="${1:-http://localhost:3000}"
PASS_COUNT=0
FAIL_COUNT=0
TOTAL_COUNT=0
RESULTS=()

##
# Run a single smoke test assertion.
# @param {string} test_name - Name of the test
# @param {string} command - curl command to run (must output HTTP status code)
# @param {string} expected - Expected value to match against
##
run_test() {
  local test_name="$1"
  local actual="$2"
  local expected="$3"
  TOTAL_COUNT=$((TOTAL_COUNT + 1))

  if [ "$actual" = "$expected" ]; then
    PASS_COUNT=$((PASS_COUNT + 1))
    RESULTS+=("PASS: $test_name")
    echo "  PASS: $test_name"
  else
    FAIL_COUNT=$((FAIL_COUNT + 1))
    RESULTS+=("FAIL: $test_name (expected=$expected, actual=$actual)")
    echo "  FAIL: $test_name (expected=$expected, actual=$actual)"
  fi
}

echo "============================================"
echo " Smoke Test Suite"
echo " Target: $BASE_URL"
echo "============================================"
echo ""

# --- Test 1: Health endpoint ---
echo "[1/5] Health Check"
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/health" 2>/dev/null || echo "000")
run_test "GET /health returns 200" "$HEALTH_STATUS" "200"

HEALTH_BODY=$(curl -s "$BASE_URL/health" 2>/dev/null || echo "{}")
HEALTH_OK=$(echo "$HEALTH_BODY" | grep -c '"ok"' || echo "0")
run_test "GET /health body contains status ok" "$HEALTH_OK" "1"

# --- Test 2: Create a todo ---
echo ""
echo "[2/5] Create Todo"
CREATE_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/todos" \
  -H "Content-Type: application/json" \
  -d '{"text":"Smoke test todo"}' 2>/dev/null || echo -e "\n000")
CREATE_BODY=$(echo "$CREATE_RESPONSE" | head -n -1)
CREATE_STATUS=$(echo "$CREATE_RESPONSE" | tail -n 1)
run_test "POST /api/todos returns 201" "$CREATE_STATUS" "201"

# Extract the ID from the response
TODO_ID=$(echo "$CREATE_BODY" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
if [ -z "$TODO_ID" ]; then
  echo "  WARN: Could not extract todo ID from response"
  TODO_ID="0"
fi

# --- Test 3: Read todos ---
echo ""
echo "[3/5] Read Todos"
READ_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/todos" 2>/dev/null || echo "000")
run_test "GET /api/todos returns 200" "$READ_STATUS" "200"

# --- Test 4: Toggle todo ---
echo ""
echo "[4/5] Toggle Todo"
if [ "$TODO_ID" != "0" ]; then
  TOGGLE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE_URL/api/todos/$TODO_ID" 2>/dev/null || echo "000")
  run_test "PUT /api/todos/$TODO_ID returns 200" "$TOGGLE_STATUS" "200"
else
  FAIL_COUNT=$((FAIL_COUNT + 1))
  TOTAL_COUNT=$((TOTAL_COUNT + 1))
  RESULTS+=("FAIL: Toggle todo (skipped - no todo ID)")
  echo "  FAIL: Toggle todo (skipped - no todo ID)"
fi

# --- Test 5: Delete todo ---
echo ""
echo "[5/5] Delete Todo"
if [ "$TODO_ID" != "0" ]; then
  DELETE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE_URL/api/todos/$TODO_ID" 2>/dev/null || echo "000")
  run_test "DELETE /api/todos/$TODO_ID returns 204" "$DELETE_STATUS" "204"
else
  FAIL_COUNT=$((FAIL_COUNT + 1))
  TOTAL_COUNT=$((TOTAL_COUNT + 1))
  RESULTS+=("FAIL: Delete todo (skipped - no todo ID)")
  echo "  FAIL: Delete todo (skipped - no todo ID)"
fi

# --- Summary ---
echo ""
echo "============================================"
echo " SMOKE TEST SUMMARY"
echo "============================================"
echo " Total:  $TOTAL_COUNT"
echo " Passed: $PASS_COUNT"
echo " Failed: $FAIL_COUNT"
echo "============================================"
echo ""

for result in "${RESULTS[@]}"; do
  echo "  $result"
done

echo ""

if [ "$FAIL_COUNT" -gt 0 ]; then
  echo "RESULT: FAIL"
  exit 1
else
  echo "RESULT: PASS"
  exit 0
fi
