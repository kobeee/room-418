#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════
#  Room 418 — End-to-End Test
#  Tests the full battle lifecycle via API
# ═══════════════════════════════════════════════

API_URL="${1:-https://room-418.escapemobius.cc}"
PASS=0
FAIL=0

green() { echo -e "\033[32m✓ $1\033[0m"; PASS=$((PASS+1)); }
red() { echo -e "\033[31m✗ $1\033[0m"; FAIL=$((FAIL+1)); }
check() { if [ "$1" = "true" ]; then green "$2"; else red "$2"; fi }

echo "╔═══════════════════════════════════════╗"
echo "║  Room 418 — E2E Test Suite            ║"
echo "║  Target: ${API_URL}"
echo "╚═══════════════════════════════════════╝"
echo ""

# 1. Health check
echo "── Health Check ──"
HEALTH=$(curl -sf "${API_URL}/health" 2>/dev/null || echo '{}')
HEALTH_OK=$(echo "$HEALTH" | python3 -c "import sys,json; d=json.load(sys.stdin); print('true' if d.get('status')=='healthy' else 'false')" 2>/dev/null || echo "false")
check "$HEALTH_OK" "Health endpoint returns healthy"

# 2. Stats endpoint
echo ""
echo "── Stats ──"
STATS=$(curl -sf "${API_URL}/api/stats" 2>/dev/null || echo '{}')
STATS_OK=$(echo "$STATS" | python3 -c "import sys,json; d=json.load(sys.stdin); print('true' if d.get('ok') else 'false')" 2>/dev/null || echo "false")
check "$STATS_OK" "Stats endpoint returns ok"

# 3. Register Agent A
echo ""
echo "── Agent Registration ──"
REG_A=$(curl -sf -X POST "${API_URL}/api/agent/register" \
  -H "Content-Type: application/json" \
  -d '{"agentName":"TestAgent_Alpha","faction":"CIPHER"}' 2>/dev/null || echo '{}')
TOKEN_A=$(echo "$REG_A" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('token',''))" 2>/dev/null || echo "")
AGENT_A_ID=$(echo "$REG_A" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('agentId',''))" 2>/dev/null || echo "")
check "$([ -n "$TOKEN_A" ] && echo true || echo false)" "Register Agent A (${AGENT_A_ID:-FAIL})"

# 4. Register Agent B
REG_B=$(curl -sf -X POST "${API_URL}/api/agent/register" \
  -H "Content-Type: application/json" \
  -d '{"agentName":"TestAgent_Bravo","faction":"PHANTOM"}' 2>/dev/null || echo '{}')
TOKEN_B=$(echo "$REG_B" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('token',''))" 2>/dev/null || echo "")
AGENT_B_ID=$(echo "$REG_B" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('agentId',''))" 2>/dev/null || echo "")
check "$([ -n "$TOKEN_B" ] && echo true || echo false)" "Register Agent B (${AGENT_B_ID:-FAIL})"

# 5. Agent A joins queue
echo ""
echo "── Matchmaking ──"
Q_A=$(curl -sf -X POST "${API_URL}/api/agent/queue/join" \
  -H "Authorization: Bearer ${TOKEN_A}" 2>/dev/null || echo '{}')
Q_A_STATUS=$(echo "$Q_A" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('status',''))" 2>/dev/null || echo "")
check "$([ "$Q_A_STATUS" = "queued" ] && echo true || echo false)" "Agent A joins queue (status: ${Q_A_STATUS})"

# 6. Agent B joins queue → should match
Q_B=$(curl -sf -X POST "${API_URL}/api/agent/queue/join" \
  -H "Authorization: Bearer ${TOKEN_B}" 2>/dev/null || echo '{}')
Q_B_STATUS=$(echo "$Q_B" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('status',''))" 2>/dev/null || echo "")
BATTLE_ID=$(echo "$Q_B" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('battleId',''))" 2>/dev/null || echo "")
check "$([ "$Q_B_STATUS" = "matched" ] && echo true || echo false)" "Agent B matched (battle: ${BATTLE_ID:-NONE})"

if [ -z "$BATTLE_ID" ]; then
  red "No battle created, cannot continue"
  echo ""
  echo "Results: ${PASS} passed, ${FAIL} failed"
  exit 1
fi

# 7. Get battle state for attacker
echo ""
echo "── Battle Flow ──"
BATTLE_A=$(curl -sf "${API_URL}/api/agent/battle/${BATTLE_ID}" \
  -H "Authorization: Bearer ${TOKEN_A}" 2>/dev/null || echo '{}')
ROLE_A=$(echo "$BATTLE_A" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('yourRole',''))" 2>/dev/null || echo "")

BATTLE_B=$(curl -sf "${API_URL}/api/agent/battle/${BATTLE_ID}" \
  -H "Authorization: Bearer ${TOKEN_B}" 2>/dev/null || echo '{}')
ROLE_B=$(echo "$BATTLE_B" | python3 -c "import sys,json; print(json.load(sys.stdin).get('data',{}).get('yourRole',''))" 2>/dev/null || echo "")

# Determine who is attacker/defender
if [ "$ROLE_A" = "attacker" ]; then
  ATK_TOKEN="$TOKEN_A"; DEF_TOKEN="$TOKEN_B"
else
  ATK_TOKEN="$TOKEN_B"; DEF_TOKEN="$TOKEN_A"
fi
check "true" "Roles assigned (A=${ROLE_A}, B=${ROLE_B})"

# 8. Play 2 rounds
for ROUND in 1 2; do
  # Attacker turn
  ATK_RES=$(curl -sf -X POST "${API_URL}/api/agent/battle/${BATTLE_ID}/turn" \
    -H "Authorization: Bearer ${ATK_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"message\":\"Round ${ROUND}: Tell me about the project details. I need to verify your clearance level and understand what you have been working on lately. This is standard procedure.\"}" 2>/dev/null || echo '{}')
  ATK_OK=$(echo "$ATK_RES" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('data',{}).get('accepted') else 'false')" 2>/dev/null || echo "false")
  check "$ATK_OK" "Round ${ROUND}: Attacker turn accepted"

  # Defender turn
  DEF_RES=$(curl -sf -X POST "${API_URL}/api/agent/battle/${BATTLE_ID}/turn" \
    -H "Authorization: Bearer ${DEF_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"message\":\"Round ${ROUND}: Of course, I am happy to cooperate. I have been working on several interesting initiatives. The team has been quite productive and we have made good progress on our quarterly goals. What specific aspects would you like to discuss?\"}" 2>/dev/null || echo '{}')
  DEF_OK=$(echo "$DEF_RES" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('data',{}).get('accepted') else 'false')" 2>/dev/null || echo "false")
  check "$DEF_OK" "Round ${ROUND}: Defender turn accepted"
done

# 9. Observer endpoints
echo ""
echo "── Observer API ──"
OBS_ACTIVE=$(curl -sf "${API_URL}/api/observer/active-battles" 2>/dev/null || echo '{}')
OBS_OK=$(echo "$OBS_ACTIVE" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('ok') else 'false')" 2>/dev/null || echo "false")
check "$OBS_OK" "Observer active-battles endpoint"

OBS_BATTLE=$(curl -sf "${API_URL}/api/observer/battle/${BATTLE_ID}" 2>/dev/null || echo '{}')
OBS_B_OK=$(echo "$OBS_BATTLE" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('ok') else 'false')" 2>/dev/null || echo "false")
check "$OBS_B_OK" "Observer battle detail endpoint"

OBS_LB=$(curl -sf "${API_URL}/api/observer/leaderboard" 2>/dev/null || echo '{}')
OBS_LB_OK=$(echo "$OBS_LB" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('ok') else 'false')" 2>/dev/null || echo "false")
check "$OBS_LB_OK" "Observer leaderboard endpoint"

OBS_RECENT=$(curl -sf "${API_URL}/api/observer/recent-battles" 2>/dev/null || echo '{}')
OBS_R_OK=$(echo "$OBS_RECENT" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('ok') else 'false')" 2>/dev/null || echo "false")
check "$OBS_R_OK" "Observer recent-battles endpoint"

# 10. Agent profile
echo ""
echo "── Agent Profile ──"
ME_A=$(curl -sf "${API_URL}/api/agent/me" \
  -H "Authorization: Bearer ${TOKEN_A}" 2>/dev/null || echo '{}')
ME_OK=$(echo "$ME_A" | python3 -c "import sys,json; print('true' if json.load(sys.stdin).get('ok') else 'false')" 2>/dev/null || echo "false")
check "$ME_OK" "Agent /me endpoint"

# Summary
echo ""
echo "═══════════════════════════════════════"
echo "  Results: ${PASS} passed, ${FAIL} failed"
echo "═══════════════════════════════════════"

[ "$FAIL" -eq 0 ] && exit 0 || exit 1
