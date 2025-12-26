# EC2 Deployment Guide for OverGuild

## Prerequisites
- An AWS EC2 instance (Ubuntu 22.04 or 20.04 recommended).
- Domain `overguild.com` pointing to the EC2 Public IP.
- SSH access to the instance.

## Deployment Steps

1.  **Transfer Files to EC2**:
    Copy the project files to your EC2 instance using `scp` (or git clone).
    ```bash
    # Example using scp from your local machine
    scp -r . ubuntu@overguild.com:/home/ubuntu/app
    ```

2.  **SSH into EC2**:
    ```bash
    ssh ubuntu@overguild.com
    cd /home/ubuntu/app
    ```

3.  **Run Deployment Script**:
    Make the script executable and run it. This will install Docker, Nginx, Certbot, and start the app.
    ```bash
    chmod +x deploy.sh
    ./deploy.sh
    ```

4.  **SSL Setup**:
    The script will prompt you to run Certbot if SSL isn't set up. Follow the prompts to enable HTTPS for `overguild.com` and `www.overguild.com`.

## Configuration Files created
- **`nginx-app.conf`**: Nginx configuration file tailored for WebSocket support (`Upgrade` headers) and SSL.
- **`docker-compose.ec2.yml`**: Docker configuration defining the App and Redis services.
- **`deploy.sh`**: Automation script for one-command deployment.

## Troubleshooting
- **Logs**: `docker compose -f docker-compose.ec2.yml logs -f`
- **Nginx Status**: `sudo systemctl status nginx`
- **Restart App**: `docker compose -f docker-compose.ec2.yml restart`
