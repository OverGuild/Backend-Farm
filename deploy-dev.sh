#!/bin/bash
set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🚀 Starting OverGuild DEV Backend Deployment...${NC}"
echo -e "${YELLOW}📍 Deploying to: dev.overguild.com (port 3001)${NC}"

# 1. Install Docker & Docker Compose (if not present)
if ! command -v docker &> /dev/null; then
    echo -e "${GREEN}📦 Installing Docker...${NC}"
    sudo apt-get update
    sudo apt-get install -y ca-certificates curl gnupg
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    echo \
      "deb [arch="$(dpkg --print-architecture)" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      "$(. /etc/os-release && echo "$VERSION_CODENAME")" stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt-get update
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
    echo -e "${GREEN}✅ Docker is already installed.${NC}"
fi

# 2. Install Nginx & Certbot
if ! command -v nginx &> /dev/null; then
    echo -e "${GREEN}📦 Installing Nginx & Certbot...${NC}"
    sudo apt-get update
    sudo apt-get install -y nginx certbot python3-certbot-nginx
else
    echo -e "${GREEN}✅ Nginx is already installed.${NC}"
fi

# 3. Configure Nginx for DEV subdomain
echo -e "${GREEN}🔧 Configuring Nginx for dev.overguild.com...${NC}"
sudo cp nginx-dev.conf /etc/nginx/sites-available/overguild-dev
sudo ln -sf /etc/nginx/sites-available/overguild-dev /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# 4. Start DEV Application with Docker Compose
echo -e "${GREEN}🐳 Starting DEV Application Containers...${NC}"

# Check for .env file
if [ ! -f .env.dev ]; then
    if [ -f .env ]; then
        echo -e "${YELLOW}⚠️  Using .env file (no .env.dev found)${NC}"
        cp .env .env.dev
    else
        echo -e "\033[0;31m❌ Error: .env file not found! Please ensure it is uploaded.\033[0m"
        exit 1
    fi
fi

# Build and start dev containers
DOCKER_BUILDKIT=1 docker compose -f docker-compose.dev.yml --env-file .env.dev up -d --build

# 5. SSL Certificate for dev subdomain
echo -e "${GREEN}🔒 Checking SSL Certificate for dev.overguild.com...${NC}"
if [ ! -d "/etc/letsencrypt/live/dev.overguild.com" ]; then
    echo -e "${GREEN}✨ Obtaining SSL Certificate for dev.overguild.com...${NC}"
    echo "⚠️  Please run the following command manually to finish SSL setup:"
    echo ""
    echo "    sudo certbot --nginx -d dev.overguild.com"
    echo ""
else
    echo -e "${GREEN}✅ SSL Certificate exists for dev.overguild.com.${NC}"
fi

echo -e "${GREEN}✅ DEV Deployment Complete!${NC}"
echo -e "Dev Web: https://dev.overguild.com"
echo -e "Dev WSS: wss://dev.overguild.com/game"
