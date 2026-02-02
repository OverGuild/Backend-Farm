#!/bin/bash
set -e

# Usage: ./deploy-remote.sh [prod|dev]
ENVIRONMENT=$1

if [ -z "$ENVIRONMENT" ]; then
    echo "Usage: ./deploy-remote.sh [prod|dev]"
    exit 1
fi

KEY="nim-10.pem"
HOST_URL="ec2-35-171-26-124.compute-1.amazonaws.com"
HOST="ubuntu@$HOST_URL"

if [ "$ENVIRONMENT" == "prod" ]; then
    DEST="~/backend-farm-prod"
elif [ "$ENVIRONMENT" == "dev" ]; then
    DEST="~/backend-farm-dev"
else
    echo "❌ Error: Invalid environment. Use 'prod' or 'dev'."
    exit 1
fi

# Colors
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}🚀 Preparing for Remote Deployment to $ENVIRONMENT ($HOST:$DEST)...${NC}"

# 0. Check Permissions
chmod 400 $KEY

# 1. Prepare Remote Directory
echo -e "${GREEN}📂 Ensuring remote directory exists...${NC}"
ssh -i $KEY -o StrictHostKeyChecking=no $HOST "mkdir -p $DEST"

# 2. Transfer Files (Code + .env)
echo -e "${GREEN}📦 Syncing files...${NC}"
rsync -avz -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude 'coverage' \
    --exclude '.github' \
    --exclude '.env' \
    . $HOST:$DEST

# 3. Execute Deployment on Remote
echo -e "${GREEN}🔧 Executing deploy.sh on remote server...${NC}"
ssh -i $KEY -o StrictHostKeyChecking=no $HOST "cd $DEST && chmod +x deploy.sh && ./deploy.sh $ENVIRONMENT"

echo -e "${GREEN}✅ Remote Deployment ($ENVIRONMENT) Triggered Successfully!${NC}"
