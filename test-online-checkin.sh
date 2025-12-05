#!/bin/bash

API_URL="http://localhost:3000"

echo "======================================"
echo "  Online Check-in API Test Suite"
echo "======================================"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "\n${YELLOW}=== 1. Register User ===${NC}"
WALLET="0x$(openssl rand -hex 20)"
USERNAME="user_$(date +%s)"

REGISTER_RESPONSE=$(curl -s -X POST $API_URL/auth/register \
  -H "Content-Type: application/json" \
  -d "{
    \"walletAddress\": \"$WALLET\",
    \"username\": \"$USERNAME\",
    \"network\": \"sui\"
  }")

JWT_TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.accessToken')
USER_ID=$(echo $REGISTER_RESPONSE | jq -r '.user.id')

echo "User ID: $USER_ID"
echo "JWT Token: ${JWT_TOKEN:0:50}..."

echo -e "\n${YELLOW}=== 2. Get Active Events ===${NC}"
curl -s -X GET $API_URL/events/active | jq '.events[] | {id, name, location, startTime}'

echo -e "\n${YELLOW}=== 3. Create New Event ===${NC}"
EVENT_RESPONSE=$(curl -s -X POST $API_URL/events \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Event '$(date +%s)'",
    "description": "Test event for check-in",
    "location": "Bangkok, Thailand",
    "startTime": "'$(date -u -v+1d +%Y-%m-%dT%H:%M:%S.000Z)'",
    "endTime": "'$(date -u -v+1d -v+3H +%Y-%m-%dT%H:%M:%S.000Z)'"
  }')

EVENT_ID=$(echo $EVENT_RESPONSE | jq -r '.id')
echo "Created Event ID: $EVENT_ID"
echo $EVENT_RESPONSE | jq

echo -e "\n${YELLOW}=== 4. Online Check-in ===${NC}"
CHECKIN_RESPONSE=$(curl -s -X POST $API_URL/events/check-in \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"eventId\": \"$EVENT_ID\",
    \"verificationCode\": \"VERIFY123\"
  }")

echo $CHECKIN_RESPONSE | jq

SUCCESS=$(echo $CHECKIN_RESPONSE | jq -r '.success')
if [ "$SUCCESS" = "true" ]; then
  echo -e "${GREEN}✅ Check-in successful!${NC}"
else
  echo -e "${YELLOW}⚠️  Check-in failed (expected if event not active yet)${NC}"
fi

echo -e "\n${YELLOW}=== 5. Try Duplicate Check-in (Should Fail) ===${NC}"
curl -s -X POST $API_URL/events/check-in \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"eventId\": \"$EVENT_ID\",
    \"verificationCode\": \"VERIFY123\"
  }" | jq

echo -e "\n${YELLOW}=== 6. Check Inventory ===${NC}"
curl -s -X GET $API_URL/inventory \
  -H "Authorization: Bearer $JWT_TOKEN" | jq '.inventory[] | {itemType, amount}'

echo -e "\n${YELLOW}=== 7. Check Mission Progress ===${NC}"
MISSIONS=$(curl -s -X GET $API_URL/missions \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $MISSIONS | jq '.[] | select(.type == "DAILY_CHECKIN") | {type, progress, target, status}'

MISSION_ID=$(echo $MISSIONS | jq -r '.[] | select(.type == "DAILY_CHECKIN" and .status == "completed") | .id')

if [ ! -z "$MISSION_ID" ]; then
  echo -e "\n${YELLOW}=== 8. Claim Mission Reward ===${NC}"
  curl -s -X POST $API_URL/missions/$MISSION_ID/claim \
    -H "Authorization: Bearer $JWT_TOKEN" | jq
fi

echo -e "\n${GREEN}======================================"
echo "  Test Suite Complete"
echo "======================================${NC}"