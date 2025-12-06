#!/bin/bash

# test-full-flow.sh
# Complete test flow: Register → Login → Get Land → Offline Check-in → Plant → Harvest

API_URL="http://localhost:3000"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "======================================"
echo "  OverGuild Farm - Complete Test Flow"
echo "======================================"

# Generate unique wallet and username
WALLET="0x4Cf518A19e83c4204f8BD73E4cff7fCE0efa42c5"
USERNAME="farmer_$(date +%s)"

echo -e "\n${YELLOW}=== Step 1: Register User ===${NC}"
echo "Wallet: $WALLET"
echo "Username: $USERNAME"

REGISTER_RESPONSE=$(curl -s -X POST $API_URL/auth/register \
  -H "Content-Type: application/json" \
  -d "{
    \"walletAddress\": \"$WALLET\",
    \"username\": \"$USERNAME\"
  }")

echo $REGISTER_RESPONSE | jq

JWT_TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.accessToken')
USER_ID=$(echo $REGISTER_RESPONSE | jq -r '.user.id')

if [ "$JWT_TOKEN" = "null" ] || [ -z "$JWT_TOKEN" ]; then
  echo -e "${RED}❌ Registration failed${NC}"
  exit 1
fi

echo -e "${GREEN}✅ User registered successfully${NC}"
echo "User ID: $USER_ID"
echo "JWT Token: ${JWT_TOKEN:0:50}..."

# Step 2: Login (verify token works)
echo -e "\n${YELLOW}=== Step 2: Login (Verify) ===${NC}"

LOGIN_RESPONSE=$(curl -s -X POST $API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d "{
    \"walletAddress\": \"$WALLET\"
  }")

echo $LOGIN_RESPONSE | jq

NEW_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
LANDS_COUNT=$(echo $LOGIN_RESPONSE | jq -r '.user.landsCount')
PLANTS_COUNT=$(echo $LOGIN_RESPONSE | jq -r '.user.plantsCount')

echo -e "${GREEN}✅ Login successful${NC}"
echo "Lands: $LANDS_COUNT, Plants: $PLANTS_COUNT"

# Use new token
JWT_TOKEN=$NEW_TOKEN

# Step 3: Get Land (Garden)
echo -e "\n${YELLOW}=== Step 3: Get Land/Garden ===${NC}"

GARDEN_RESPONSE=$(curl -s -X GET $API_URL/garden \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $GARDEN_RESPONSE | jq

LAND_ID=$(echo $GARDEN_RESPONSE | jq -r '.[0].landId')
PLANT_ID=$(echo $GARDEN_RESPONSE | jq -r '.[0].plant.id')
PLANT_STAGE=$(echo $GARDEN_RESPONSE | jq -r '.[0].plant.stage')

echo -e "${GREEN}✅ Garden retrieved${NC}"
echo "Land ID: $LAND_ID"
echo "Initial Plant ID: $PLANT_ID"
echo "Initial Plant Stage: $PLANT_STAGE"

# Step 4: Offline Check-in (Get Seeds)
echo -e "\n${YELLOW}=== Step 4: Offline Check-in (Get More Seeds) ===${NC}"

CHECKIN_RESPONSE=$(curl -s -X POST $API_URL/events/offline-check-in \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"code": "TESTCODE"}')

echo $CHECKIN_RESPONSE | jq

REWARD_TYPE=$(echo $CHECKIN_RESPONSE | jq -r '.reward.itemType')
REWARD_AMOUNT=$(echo $CHECKIN_RESPONSE | jq -r '.reward.amount')

if [ "$REWARD_TYPE" != "null" ]; then
  echo -e "${GREEN}✅ Check-in successful! Got: $REWARD_AMOUNT x $REWARD_TYPE${NC}"
else
  echo -e "${RED}❌ Check-in failed${NC}"
fi

# Step 5: Check Inventory
echo -e "\n${YELLOW}=== Step 5: Check Inventory ===${NC}"

INVENTORY_RESPONSE=$(curl -s -X GET $API_URL/inventory \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $INVENTORY_RESPONSE | jq '.inventory[] | {itemType, amount}'

SEED_COUNT=$(echo $INVENTORY_RESPONSE | jq '[.inventory[] | select(.itemType | startswith("SEED_"))] | length')
echo -e "${GREEN}Available seed types: $SEED_COUNT${NC}"

# Step 6: Harvest initial plant (if FRUIT stage)
echo -e "\n${YELLOW}=== Step 6: Check Initial Plant Stage ===${NC}"

if [ "$PLANT_STAGE" = "FRUIT" ]; then
  echo "Initial plant is ready to harvest!"
  
  HARVEST_RESPONSE=$(curl -s -X POST $API_URL/plant/$PLANT_ID/harvest \
    -H "Authorization: Bearer $JWT_TOKEN")
  
  echo $HARVEST_RESPONSE | jq
  
  FRUIT_YIELD=$(echo $HARVEST_RESPONSE | jq -r '.harvest.fruitYield')
  echo -e "${GREEN}✅ Harvested $FRUIT_YIELD fruits!${NC}"
  
elif [ "$PLANT_STAGE" = "SEED" ]; then
  echo "Initial plant is in SEED stage. Need to water it to grow."
  
  # Water the plant 15 times to reach FRUIT stage
  echo -e "\n${YELLOW}=== Watering Initial Plant to FRUIT Stage ===${NC}"
  
  for i in {1..15}; do
    echo "Watering... ($i/15)"
    WATER_RESPONSE=$(curl -s -X PATCH $API_URL/plant/$PLANT_ID/water \
      -H "Authorization: Bearer $JWT_TOKEN")
    
    NEW_STAGE=$(echo $WATER_RESPONSE | jq -r '.newStage')
    INTERACTIONS=$(echo $WATER_RESPONSE | jq -r '.interactions')
    
    echo "Stage: $NEW_STAGE, Interactions: $INTERACTIONS"
    
    if [ "$NEW_STAGE" = "FRUIT" ]; then
      echo -e "${GREEN}✅ Plant reached FRUIT stage!${NC}"
      break
    fi
    
    sleep 1
  done
  
  # Harvest after watering
  echo -e "\n${YELLOW}=== Harvesting Initial Plant ===${NC}"
  
  HARVEST_RESPONSE=$(curl -s -X POST $API_URL/plant/$PLANT_ID/harvest \
    -H "Authorization: Bearer $JWT_TOKEN")
  
  echo $HARVEST_RESPONSE | jq
  
  FRUIT_YIELD=$(echo $HARVEST_RESPONSE | jq -r '.harvest.fruitYield')
  echo -e "${GREEN}✅ Harvested $FRUIT_YIELD fruits!${NC}"
fi

# Step 7: Plant New Seed
echo -e "\n${YELLOW}=== Step 7: Plant New Seed ===${NC}"

# Get first available seed type
SEED_TYPE=$(echo $INVENTORY_RESPONSE | jq -r '[.inventory[] | select(.itemType | startswith("SEED_"))] | .[0].itemType')

if [ "$SEED_TYPE" = "null" ] || [ -z "$SEED_TYPE" ]; then
  echo -e "${RED}❌ No seeds available to plant${NC}"
  exit 1
fi

# Extract seed type (remove SEED_ prefix)
PLANT_SEED_TYPE=$(echo $SEED_TYPE | sed 's/SEED_//')

echo "Planting seed type: $PLANT_SEED_TYPE"

PLANT_RESPONSE=$(curl -s -X POST $API_URL/plant/plant \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"landId\": \"$LAND_ID\",
    \"seedType\": \"$PLANT_SEED_TYPE\"
  }")

echo $PLANT_RESPONSE | jq

NEW_PLANT_ID=$(echo $PLANT_RESPONSE | jq -r '.plant.id')

if [ "$NEW_PLANT_ID" = "null" ] || [ -z "$NEW_PLANT_ID" ]; then
  echo -e "${RED}❌ Failed to plant seed${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Seed planted successfully!${NC}"
echo "New Plant ID: $NEW_PLANT_ID"

# Step 8: Water New Plant to FRUIT Stage
echo -e "\n${YELLOW}=== Step 8: Water New Plant (15 times to FRUIT) ===${NC}"

for i in {1..15}; do
  echo "Watering new plant... ($i/15)"
  
  WATER_RESPONSE=$(curl -s -X PATCH $API_URL/plant/$NEW_PLANT_ID/water \
    -H "Authorization: Bearer $JWT_TOKEN")
  
  STAGE=$(echo $WATER_RESPONSE | jq -r '.newStage')
  INTERACTIONS=$(echo $WATER_RESPONSE | jq -r '.interactions')
  STAGE_CHANGED=$(echo $WATER_RESPONSE | jq -r '.stageChanged')
  
  echo "Stage: $STAGE, Interactions: $INTERACTIONS"
  
  if [ "$STAGE_CHANGED" = "true" ]; then
    echo -e "${GREEN}🎉 Plant grew to $STAGE stage!${NC}"
  fi
  
  if [ "$STAGE" = "FRUIT" ]; then
    echo -e "${GREEN}✅ Plant reached FRUIT stage!${NC}"
    break
  fi
  
  sleep 1
done

# Step 9: Final Harvest
echo -e "\n${YELLOW}=== Step 9: Final Harvest ===${NC}"

FINAL_HARVEST_RESPONSE=$(curl -s -X POST $API_URL/plant/$NEW_PLANT_ID/harvest \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $FINAL_HARVEST_RESPONSE | jq

FINAL_YIELD=$(echo $FINAL_HARVEST_RESPONSE | jq -r '.harvest.fruitYield')
BASE_YIELD=$(echo $FINAL_HARVEST_RESPONSE | jq -r '.harvest.baseYield')
BONUS_YIELD=$(echo $FINAL_HARVEST_RESPONSE | jq -r '.harvest.bonusYield')

echo -e "${GREEN}✅ Harvested $FINAL_YIELD fruits (Base: $BASE_YIELD, Bonus: $BONUS_YIELD)${NC}"

# Step 10: Final Inventory Check
echo -e "\n${YELLOW}=== Step 10: Final Inventory Check ===${NC}"

FINAL_INVENTORY=$(curl -s -X GET $API_URL/inventory \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $FINAL_INVENTORY | jq '.inventory[] | {itemType, amount}'

TOTAL_FRUITS=$(echo $FINAL_INVENTORY | jq '[.inventory[] | select(.itemType == "FRUIT")] | .[0].amount // 0')
echo -e "${GREEN}Total fruits in inventory: $TOTAL_FRUITS${NC}"

# Step 11: Final Garden State
echo -e "\n${YELLOW}=== Step 11: Final Garden State ===${NC}"

FINAL_GARDEN=$(curl -s -X GET $API_URL/garden \
  -H "Authorization: Bearer $JWT_TOKEN")

echo $FINAL_GARDEN | jq

FINAL_PLANT=$(echo $FINAL_GARDEN | jq '.[0].plant')

if [ "$FINAL_PLANT" = "null" ]; then
  echo -e "${GREEN}✅ Land is empty and ready for new planting${NC}"
else
  echo -e "${YELLOW}⚠️  Land still has a plant${NC}"
fi

# Summary
echo -e "\n${GREEN}======================================"
echo "  Test Flow Complete! 🎉"
echo "======================================${NC}"
echo "Summary:"
echo "- User: $USERNAME"
echo "- Wallet: $WALLET"
echo "- Check-in reward: $REWARD_AMOUNT x $REWARD_TYPE"
echo "- Initial harvest: $FRUIT_YIELD fruits"
echo "- Final harvest: $FINAL_YIELD fruits"
echo "- Total fruits: $TOTAL_FRUITS"
echo "======================================"