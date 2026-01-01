#!/bin/bash
set -e

# Colors
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}🚀 Starting OverGuild Backend Deployment...${NC}"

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

# 3. Configure Nginx
echo -e "${GREEN}🔧 Configuring Nginx...${NC}"
sudo cp nginx-app.conf /etc/nginx/sites-available/overguild
sudo ln -sf /etc/nginx/sites-available/overguild /etc/nginx/sites-enabled/
# Remove default if it exists
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# 4. Start Application with Docker Compose
echo -e "${GREEN}🐳 Starting Application Containers...${NC}"

# Check for .env file
if [ ! -f .env ]; then
    echo -e "\033[0;31m❌ Error: .env file not found! Please ensure it is uploaded.\033[0m"
    exit 1
fi

# Pull latest if using remote image (here we build local)
# docker compose -f docker-compose.ec2.yml pull
DOCKER_BUILDKIT=1 docker compose -f docker-compose.ec2.yml up -d --build

# 5. SSL Certificate (Interactive if first time)
echo -e "${GREEN}🔒 Checking SSL Certificate...${NC}"
if [ ! -d "/etc/letsencrypt/live/overguild.com" ]; then
    echo -e "${GREEN}✨ Obtaining SSL Certificate for overguild.com...${NC}"
    # Run certbot non-interactively if email provided, else interactive
    # Assuming user runs this manually or we use --register-unsafely-without-email for automation test
    # Ideally: sudo certbot --nginx -d overguild.com -d www.overguild.com
    echo "⚠️  Please run 'sudo certbot --nginx -d overguild.com -d www.overguild.com' manually to finish SSL setup if not done."
else
    echo -e "${GREEN}✅ SSL Certificate exists.${NC}"
fi

echo -e "${GREEN}✅ Deployment Complete!${NC}"
echo -e "Web: https://overguild.com"
echo -e "WSS: wss://overguild.com/game"
