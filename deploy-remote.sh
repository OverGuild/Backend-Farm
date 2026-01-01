#!/bin/bash
set -e

KEY="nim-10.pem"
HOST="ubuntu@overguild.com"
DEST="~/backend-farm"

# Colors
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}🚀 Preparing for Remote Deployment...${NC}"

# 0. Check Permissions
chmod 400 $KEY

# 1. Transfer Files (Code + .env)
echo -e "${GREEN}📦 Syncing files to $HOST...${NC}"
rsync -avz -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude 'coverage' \
    --exclude '.github' \
    . $HOST:$DEST

# 2. Execute Deployment on Remote
echo -e "${GREEN}🔧 Executing deploy.sh on remote server...${NC}"
ssh -i $KEY -o StrictHostKeyChecking=no $HOST "cd $DEST && chmod +x deploy.sh && ./deploy.sh"

echo -e "${GREEN}✅ Remote Deployment Triggered Successfully!${NC}"
