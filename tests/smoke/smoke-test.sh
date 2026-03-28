#!/usr/bin/env bash
#
# Smoke test script for post-deployment verification.
# Tests health endpoint, auth flow, and a single todo CRUD cycle.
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

# Auth state
AUTH_TOKEN=""
CSRF_TOKEN=""
SMOKE_EMAIL="smoke-$(date +%s)@test.com"
SMOKE_PASSWORD="SmokeTest1"

##
# Run a single smoke test assertion.
# @param {string} test_name - Name of the test
# @param {string} actual - Actual value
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
echo "[1/7] Health Check"
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/health" 2>/dev/null || echo "000")
run_test "GET /health returns 200" "$HEALTH_STATUS" "200"

HEALTH_BODY=$(curl -s "$BASE_URL/health" 2>/dev/null || echo "{}")
HEALTH_OK=$(echo "$HEALTH_BODY" | grep -c '"ok"' || echo "0")
run_test "GET /health body contains status ok" "$HEALTH_OK" "1"

# --- Test 2: Register a user ---
echo ""
echo "[2/7] Register User"
REGISTER_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}" 2>/dev/null || echo -e "\n000")
REGISTER_BODY=$(echo "$REGISTER_RESPONSE" | head -n -1)
REGISTER_STATUS=$(echo "$REGISTER_RESPONSE" | tail -n 1)
run_test "POST /api/auth/register returns 201" "$REGISTER_STATUS" "201"

# Extract tokens from register response
AUTH_TOKEN=$(echo "$REGISTER_BODY" | grep -o '"accessToken":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -z "$AUTH_TOKEN" ]; then
  echo "  WARN: Could not extract access token from register response"
fi

# Get CSRF token via cookie
CSRF_RESPONSE=$(curl -s -c - "$BASE_URL/api/csrf-token" \
  -H "Authorization: Bearer $AUTH_TOKEN" 2>/dev/null || echo "")
CSRF_TOKEN=$(echo "$CSRF_RESPONSE" | grep -o '"csrfToken":"[^"]*"' | head -1 | cut -d'"' -f4)
CSRF_COOKIE=$(echo "$CSRF_RESPONSE" | grep 'csrf-token' | awk '{print $NF}' || echo "")

# If CSRF token not in body, use cookie value
if [ -z "$CSRF_TOKEN" ] && [ -n "$CSRF_COOKIE" ]; then
  CSRF_TOKEN="$CSRF_COOKIE"
fi

# --- Test 3: Create a todo (authenticated) ---
echo ""
echo "[3/7] Create Todo"
CREATE_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/todos" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "X-CSRF-Token: $CSRF_TOKEN" \
  -b "csrf-token=$CSRF_TOKEN" \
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

# --- Test 4: Read todos (authenticated) ---
echo ""
echo "[4/7] Read Todos"
READ_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/todos" \
  -H "Authorization: Bearer $AUTH_TOKEN" 2>/dev/null || echo "000")
run_test "GET /api/todos returns 200" "$READ_STATUS" "200"

# --- Test 5: Toggle todo (authenticated) ---
echo ""
echo "[5/7] Toggle Todo"
if [ "$TODO_ID" != "0" ]; then
  TOGGLE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE_URL/api/todos/$TODO_ID" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -H "X-CSRF-Token: $CSRF_TOKEN" \
    -b "csrf-token=$CSRF_TOKEN" 2>/dev/null || echo "000")
  run_test "PUT /api/todos/$TODO_ID returns 200" "$TOGGLE_STATUS" "200"
else
  FAIL_COUNT=$((FAIL_COUNT + 1))
  TOTAL_COUNT=$((TOTAL_COUNT + 1))
  RESULTS+=("FAIL: Toggle todo (skipped - no todo ID)")
  echo "  FAIL: Toggle todo (skipped - no todo ID)"
fi

# --- Test 6: Delete todo (authenticated) ---
echo ""
echo "[6/7] Delete Todo"
if [ "$TODO_ID" != "0" ]; then
  DELETE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE_URL/api/todos/$TODO_ID" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -H "X-CSRF-Token: $CSRF_TOKEN" \
    -b "csrf-token=$CSRF_TOKEN" 2>/dev/null || echo "000")
  run_test "DELETE /api/todos/$TODO_ID returns 204" "$DELETE_STATUS" "204"
else
  FAIL_COUNT=$((FAIL_COUNT + 1))
  TOTAL_COUNT=$((TOTAL_COUNT + 1))
  RESULTS+=("FAIL: Delete todo (skipped - no todo ID)")
  echo "  FAIL: Delete todo (skipped - no todo ID)"
fi

# --- Test 7: Unauthenticated access should be rejected ---
echo ""
echo "[7/7] Auth Enforcement"
UNAUTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/todos" 2>/dev/null || echo "000")
run_test "GET /api/todos without auth returns 401" "$UNAUTH_STATUS" "401"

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
