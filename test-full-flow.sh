#!/bin/bash
# test-daily-water-flow.sh
# Complete flow: Login → Plant → Daily Water (1 per day)

API_URL="http://localhost:3000"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo "======================================"
echo "  Daily Water System Test"
echo "======================================"

WALLET="0x4Cf518A19e83c4204f8BD73E4cff7fCE0efa42c5"

# ========================================
# Step 1: Login
# ========================================
echo -e "\n${YELLOW}=== Step 1: Login ===${NC}"
echo "Wallet: $WALLET"

LOGIN_RESPONSE=$(curl -s -X POST $API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d "{
    \"walletAddress\": \"$WALLET\"
  }")

echo $LOGIN_RESPONSE | jq

JWT_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
USER_ID=$(echo $LOGIN_RESPONSE | jq -r '.user.id')
USERNAME=$(echo $LOGIN_RESPONSE | jq -r '.user.username')

if [ "$JWT_TOKEN" = "null" ] || [ -z "$JWT_TOKEN" ]; then
  echo -e "${RED}❌ Login failed. User may not exist.${NC}"
  echo -e "${YELLOW}Try registering first with:${NC}"
  echo "curl -X POST $API_URL/auth/register -H 'Content-Type: application/json' -d '{\"walletAddress\": \"$WALLET\", \"username\": \"farmer_test\"}'"
  exit 1
fi

echo -e "${GREEN}✅ Login successful${NC}"
echo "User ID: $USER_ID"
echo "Username: $USERNAME"
echo "Token: ${JWT_TOKEN:0:50}..."

# ========================================
# Step 2: Get Garden Status
# ========================================
echo -e "\n${YELLOW}=== Step 2: Get Garden Status ===${NC}"

GARDEN=$(curl -s -X GET $API_URL/garden \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $GARDEN | jq

LAND_COUNT=$(echo $GARDEN | jq 'length')
echo -e "${BLUE}Total lands: $LAND_COUNT${NC}"

# Get first land
LAND_ID=$(echo $GARDEN | jq -r '.[0].landId')
PLANT_ID=$(echo $GARDEN | jq -r '.[0].plant.id')
PLANT_STAGE=$(echo $GARDEN | jq -r '.[0].plant.stage')
WATER_COUNT=$(echo $GARDEN | jq -r '.[0].plant.waterCount // 0')
DAILY_WATER_COUNT=$(echo $GARDEN | jq -r '.[0].watering.dailyWaterCount // 0')
DAILY_LIMIT=$(echo $GARDEN | jq -r '.[0].watering.dailyWaterLimit // 1')
WATERS_REMAINING=$(echo $GARDEN | jq -r '.[0].watering.watersRemainingToday // 0')

echo -e "${BLUE}Land ID: $LAND_ID${NC}"

if [ "$PLANT_ID" = "null" ]; then
  echo -e "${YELLOW}⚠️  No plant on land${NC}"
  NEED_TO_PLANT=true
else
  echo -e "${BLUE}Plant ID: $PLANT_ID${NC}"
  echo -e "${BLUE}Stage: $PLANT_STAGE${NC}"
  echo -e "${BLUE}Total Waters: $WATER_COUNT${NC}"
  echo -e "${BLUE}Daily Waters Used: $DAILY_WATER_COUNT/$DAILY_LIMIT${NC}"
  echo -e "${BLUE}Waters Remaining Today: $WATERS_REMAINING${NC}"
  NEED_TO_PLANT=false
fi

# ========================================
# Step 3: Check Inventory
# ========================================
echo -e "\n${YELLOW}=== Step 3: Check Inventory ===${NC}"

INVENTORY=$(curl -s -X GET $API_URL/inventory \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $INVENTORY | jq '.inventory[] | select(.itemType | startswith("SEED_") or .itemType == "FRUIT") | {itemType, amount}'

SEED_ALGAE=$(echo $INVENTORY | jq '[.inventory[] | select(.itemType == "SEED_ALGAE")] | .[0].amount // 0')
FRUITS=$(echo $INVENTORY | jq '[.inventory[] | select(.itemType == "FRUIT")] | .[0].amount // 0')

echo -e "${BLUE}SEED_ALGAE: $SEED_ALGAE${NC}"
echo -e "${BLUE}FRUITS: $FRUITS${NC}"

# ========================================
# Step 4: Get Seeds if Needed
# ========================================
if [ "$SEED_ALGAE" = "0" ] && [ "$NEED_TO_PLANT" = "true" ]; then
  echo -e "\n${YELLOW}=== Step 4: Get Seeds (Offline Check-in) ===${NC}"
  
  CHECKIN=$(curl -s -X POST $API_URL/events/offline-check-in \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"code": "TESTCODE"}')
  
  echo $CHECKIN | jq
  
  REWARD_TYPE=$(echo $CHECKIN | jq -r '.reward.itemType')
  REWARD_AMOUNT=$(echo $CHECKIN | jq -r '.reward.amount')
  
  echo -e "${GREEN}✅ Got: $REWARD_AMOUNT x $REWARD_TYPE${NC}"
  
  # Update seed count
  SEED_ALGAE=$(echo $CHECKIN | jq -r '.inventory[] | select(.itemType == "SEED_ALGAE") | .amount // 0')
fi

# ========================================
# Step 5: Plant Seed (if needed)
# ========================================
if [ "$NEED_TO_PLANT" = "true" ]; then
  echo -e "\n${YELLOW}=== Step 5: Plant ALGAE Seed ===${NC}"
  
  if [ "$SEED_ALGAE" = "0" ]; then
    echo -e "${RED}❌ No ALGAE seeds available${NC}"
    exit 1
  fi
  
  PLANT_RESPONSE=$(curl -s -X POST $API_URL/plant/plant \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"landId\": \"$LAND_ID\",
      \"seedType\": \"ALGAE\"
    }")
  
  echo $PLANT_RESPONSE | jq
  
  PLANT_ID=$(echo $PLANT_RESPONSE | jq -r '.plant.id')
  PLANT_STAGE=$(echo $PLANT_RESPONSE | jq -r '.plant.stage')
  
  if [ "$PLANT_ID" != "null" ]; then
    echo -e "${GREEN}✅ Planted ALGAE seed successfully${NC}"
    echo -e "${BLUE}Plant ID: $PLANT_ID${NC}"
    echo -e "${BLUE}Stage: $PLANT_STAGE${NC}"
  else
    echo -e "${RED}❌ Failed to plant seed${NC}"
    exit 1
  fi
  
  # Wait for digging phase to complete (1 hour for ALGAE)
  echo -e "${YELLOW}⏳ Waiting 2 seconds (simulating digging phase)...${NC}"
  sleep 2
  
  # Refresh garden to check stage
  GARDEN=$(curl -s -X GET $API_URL/garden -H "Authorization: Bearer $JWT_TOKEN")
  PLANT_STAGE=$(echo $GARDEN | jq -r '.[0].plant.stage')
  echo -e "${BLUE}Current stage: $PLANT_STAGE${NC}"
fi

# ========================================
# Step 6: Water Plant (Daily Limit Test)
# ========================================
echo -e "\n${YELLOW}=== Step 6: Daily Water Test ===${NC}"

if [ "$PLANT_STAGE" = "DIGGING" ]; then
  echo -e "${YELLOW}⚠️  Plant is still in DIGGING phase${NC}"
  echo -e "${YELLOW}In production, wait 1 hour for ALGAE to complete digging${NC}"
  echo -e "${YELLOW}Attempting to water anyway (should fail)...${NC}"
elif [ "$PLANT_STAGE" = "MATURE" ]; then
  echo -e "${YELLOW}⚠️  Plant is MATURE and ready to harvest${NC}"
  echo -e "${YELLOW}Attempting to water (should fail)...${NC}"
elif [ "$PLANT_STAGE" = "DEAD" ]; then
  echo -e "${RED}❌ Plant is DEAD${NC}"
  exit 1
fi

# Try to water
echo -e "\n${BLUE}Attempting first water...${NC}"

WATER1=$(curl -s -X PATCH $API_URL/plant/$PLANT_ID/water \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $WATER1 | jq

# Check if water was successful
STATUS_CODE=$(echo $WATER1 | jq -r '.statusCode // 200')

if [ "$STATUS_CODE" = "400" ]; then
  ERROR_MSG=$(echo $WATER1 | jq -r '.message')
  echo -e "${RED}❌ Water failed: $ERROR_MSG${NC}"
  
  if [[ "$ERROR_MSG" == *"Daily water limit"* ]]; then
    echo -e "${GREEN}✅ Daily limit is working correctly!${NC}"
    
    # Show when next water is available
    RESET_TIME=$(echo $GARDEN | jq -r '.[0].watering.resetsAt')
    echo -e "${BLUE}Next water available at: $RESET_TIME${NC}"
  fi
else
  # Water successful
  NEW_STAGE=$(echo $WATER1 | jq -r '.newStage')
  WATER_COUNT=$(echo $WATER1 | jq -r '.waterCount')
  DAILY_USED=$(echo $WATER1 | jq -r '.dailyProgress.watersUsedToday')
  DAILY_REMAINING=$(echo $WATER1 | jq -r '.dailyProgress.watersRemainingToday')
  STAGE_CHANGED=$(echo $WATER1 | jq -r '.stageChanged')
  
  echo -e "${GREEN}✅ Water successful!${NC}"
  echo -e "${BLUE}Stage: $NEW_STAGE (Changed: $STAGE_CHANGED)${NC}"
  echo -e "${BLUE}Total Waters: $WATER_COUNT${NC}"
  echo -e "${BLUE}Daily Used: $DAILY_USED/$DAILY_LIMIT${NC}"
  echo -e "${BLUE}Remaining Today: $DAILY_REMAINING${NC}"
  
  # Try second water (should fail - daily limit)
  echo -e "\n${BLUE}Attempting second water (should fail - daily limit)...${NC}"
  sleep 2
  
  WATER2=$(curl -s -X PATCH $API_URL/plant/$PLANT_ID/water \
    -H "Authorization: Bearer $JWT_TOKEN")
  
  echo $WATER2 | jq
  
  ERROR_MSG2=$(echo $WATER2 | jq -r '.message')
  
  if [[ "$ERROR_MSG2" == *"Daily water limit"* ]]; then
    echo -e "${GREEN}✅ Daily limit enforced correctly!${NC}"
    RESET_TIME=$(echo $WATER2 | jq -r '.message' | grep -oP '\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z')
    echo -e "${BLUE}Next water available: $RESET_TIME${NC}"
  else
    echo -e "${RED}❌ Second water should have been blocked${NC}"
  fi
fi

# ========================================
# Step 7: Final Garden Status
# ========================================
echo -e "\n${YELLOW}=== Step 7: Final Garden Status ===${NC}"

FINAL_GARDEN=$(curl -s -X GET $API_URL/garden \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $FINAL_GARDEN | jq '.[0] | {
  plant: {
    id: .plant.id,
    type: .plant.type,
    stage: .plant.stage,
    waterCount: .plant.waterCount,
    age: .plant.age
  },
  growth: .growth,
  watering: .watering,
  health: .health
}'

FINAL_STAGE=$(echo $FINAL_GARDEN | jq -r '.[0].plant.stage')
FINAL_WATERS=$(echo $FINAL_GARDEN | jq -r '.[0].plant.waterCount')
FINAL_DAILY=$(echo $FINAL_GARDEN | jq -r '.[0].watering.dailyWaterCount')
FINAL_REMAINING=$(echo $FINAL_GARDEN | jq -r '.[0].watering.watersRemainingToday')

# ========================================
# Summary
# ========================================
echo -e "\n${GREEN}======================================"
echo "  Test Summary"
echo "======================================${NC}"
echo "User: $USERNAME ($WALLET)"
echo "Plant Stage: $FINAL_STAGE"
echo "Total Waters: $FINAL_WATERS"
echo "Daily Waters Used: $FINAL_DAILY/$DAILY_LIMIT"
echo "Waters Remaining Today: $FINAL_REMAINING"
echo ""
echo -e "${BLUE}Growth Progress:${NC}"
echo "- Hạt (SEED): 0 waters"
echo "- Mầm (SPROUT): 3 waters"
echo "- Cây (GROWING): 8 waters"
echo "- Hoa (BLOOM): 12 waters"
echo "- Quả (MATURE): 15 waters"
echo ""
echo -e "${YELLOW}Daily Water System:${NC}"
echo "- Limit: 1 water per day"
echo "- Resets: Midnight (00:00)"
echo "- Auto-reset: When fetching garden"
echo "======================================"