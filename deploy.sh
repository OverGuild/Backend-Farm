#!/bin/bash
set -e

# Usage: ./deploy.sh [prod|dev]
ENVIRONMENT=$1

if [ -z "$ENVIRONMENT" ]; then
    ENVIRONMENT="prod" # Default to prod if no argument provided
fi

if [ "$ENVIRONMENT" != "prod" ] && [ "$ENVIRONMENT" != "dev" ]; then
    echo "❌ Error: Invalid environment specified. Use 'prod' or 'dev'."
    exit 1
fi

# Configuration Variables
if [ "$ENVIRONMENT" == "prod" ]; then
    DOMAIN="api.overguild.com"
    WWW_DOMAIN=""
    DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
    ENV_FILE=".env"
    NGINX_CONF="nginx-app.conf"
    NGINX_SITE_NAME="overguild"
    PORT="3000"
    COLOR='\033[0;32m' # Green
    NAME_DISPLAY="PRODUCTION"
    CERTBOT_DOMAINS="-d $DOMAIN"
else
    DOMAIN="dev.overguild.com"
    WWW_DOMAIN="" # No www for dev usually
    DOCKER_COMPOSE_FILE="docker-compose.dev.yml"
    ENV_FILE=".env"
    NGINX_CONF="nginx-dev.conf"
    NGINX_SITE_NAME="overguild-dev"
    PORT="3001"
    COLOR='\033[1;33m' # Yellow
    NAME_DISPLAY="DEVELOPMENT"
    CERTBOT_DOMAINS="-d $DOMAIN"
fi

NC='\033[0m'

echo -e "${COLOR}🚀 Starting OverGuild $NAME_DISPLAY Backend Deployment...${NC}"
echo -e "${COLOR}📍 Domain: $DOMAIN | Port: $PORT${NC}"

# 1. Install Docker & Docker Compose (if not present)
if ! command -v docker &> /dev/null; then
    echo -e "${COLOR}📦 Installing Docker...${NC}"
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
    echo -e "${COLOR}✅ Docker is already installed.${NC}"
fi

# 2. Install Nginx & Certbot
if ! command -v nginx &> /dev/null; then
    echo -e "${COLOR}📦 Installing Nginx & Certbot...${NC}"
    sudo apt-get update
    sudo apt-get install -y nginx certbot python3-certbot-nginx
else
    echo -e "${COLOR}✅ Nginx is already installed.${NC}"
fi

# 3. Configure Nginx
# 3. Configure Nginx
echo -e "${COLOR}🔧 Configuring Nginx for $DOMAIN...${NC}"

# Always overwrite with fresh config from repo (Clean state)
sudo cp $NGINX_CONF /etc/nginx/sites-available/$NGINX_SITE_NAME
sudo ln -sf /etc/nginx/sites-available/$NGINX_SITE_NAME /etc/nginx/sites-enabled/

# Cleanup conflicting default/rogue configs
if [ -f /etc/nginx/sites-enabled/default ]; then
    sudo rm -f /etc/nginx/sites-enabled/default
fi

# For Prod: Remove Certbot-generated config file 'api.overguild.com' if it exists and differs from our site name 'overguild'
# This prevents the conflict where the rogue config points to the wrong port (3001)
if [ "$NGINX_SITE_NAME" == "overguild" ] && [ -f /etc/nginx/sites-enabled/api.overguild.com ]; then
     echo "Removing conflicting config: api.overguild.com"
     sudo rm -f /etc/nginx/sites-enabled/api.overguild.com
     sudo rm -f /etc/nginx/sites-available/api.overguild.com
fi

# Apply/Restore SSL if certs exist
if sudo certbot certificates | grep -q "$DOMAIN"; then
    echo -e "${COLOR}🔒 SSL Certs found. Applying to Nginx config...${NC}"
    # This re-injects the SSL directives into the fresh HTTP config
    sudo certbot --nginx -d $DOMAIN --non-interactive --redirect
else
    echo -e "${COLOR}⚠️ No SSL certs found. Site will run on HTTP. Run certbot manually if needed.${NC}"
fi
sudo ln -sf /etc/nginx/sites-available/$NGINX_SITE_NAME /etc/nginx/sites-enabled/
# Remove default if it exists (only on fresh install, careful not to delete other sites)
if [ -f /etc/nginx/sites-enabled/default ]; then
    sudo rm -f /etc/nginx/sites-enabled/default
fi
sudo nginx -t
sudo systemctl reload nginx

# 4. Start Application with Docker Compose
echo -e "${COLOR}🐳 Starting Application Containers ($ENVIRONMENT)...${NC}"

# Check for .env file
if [ ! -f $ENV_FILE ]; then
    echo -e "\033[0;31m❌ Error: $ENV_FILE file not found! Please ensure it is uploaded.\033[0m"
    exit 1
fi

# Build and start containers
# We use --env-file to ensure the correct env vars are loaded by compose
DOCKER_COMPOSE_CMD="sudo docker compose -f $DOCKER_COMPOSE_FILE --env-file $ENV_FILE"

# Build explicitly to ensure latest code is used (since we are not pushing images to registry in this workflow yet)
DOCKER_BUILDKIT=1 $DOCKER_COMPOSE_CMD up -d --build

# 5. SSL Certificate
echo -e "${COLOR}🔒 Checking SSL Certificate for $DOMAIN...${NC}"
if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    echo -e "${COLOR}✨ Obtaining SSL Certificate for $DOMAIN...${NC}"
    echo "⚠️  Please run 'sudo certbot --nginx $CERTBOT_DOMAINS' manually to finish SSL setup if not done."
else
    echo -e "${COLOR}✅ SSL Certificate exists.${NC}"
fi

echo -e "${COLOR}✅ $NAME_DISPLAY Deployment Complete!${NC}"
echo -e "Web: https://$DOMAIN"
echo -e "WSS: wss://$DOMAIN/game"
