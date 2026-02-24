#!/bin/bash

# HWRA Forwarder Service Installation Script
# Run as: sudo bash install.sh

set -e

echo "🚀 Installing HWRA Forwarder Service"
echo "===================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo -e "${RED}❌ Please run as root: sudo bash install.sh${NC}"
  exit 1
fi

# Get the actual user (not root)
ACTUAL_USER="${SUDO_USER:-$USER}"
echo -e "${GREEN}✓${NC} Running as user: $ACTUAL_USER"

# Set working directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo -e "${GREEN}✓${NC} Working directory: $SCRIPT_DIR"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Install Node.js: curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
    exit 1
fi
echo -e "${GREEN}✓${NC} Node.js $(node --version) found"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓${NC} npm $(npm --version) found"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
cd "$SCRIPT_DIR"
sudo -u $ACTUAL_USER npm install
echo -e "${GREEN}✓${NC} Dependencies installed"

# Check .env file
if [ ! -f "$SCRIPT_DIR/.env" ]; then
    echo -e "${YELLOW}⚠️${NC} No .env file found"
    echo "Please create .env file from .env.example"
    echo "  cp .env.example .env"
    echo "  nano .env"
    exit 1
fi
echo -e "${GREEN}✓${NC} .env file found"

# Update systemd service file with correct paths
SERVICE_FILE="$SCRIPT_DIR/hwra-forwarder.service"
TEMP_SERVICE="/tmp/hwra-forwarder.service"

sed "s|User=ubuntu|User=$ACTUAL_USER|g" "$SERVICE_FILE" | \
sed "s|Group=ubuntu|Group=$ACTUAL_USER|g" | \
sed "s|WorkingDirectory=/home/ubuntu/.*|WorkingDirectory=$SCRIPT_DIR|g" | \
sed "s|EnvironmentFile=/home/ubuntu/.*/.env|EnvironmentFile=$SCRIPT_DIR/.env|g" | \
sed "s|ReadWritePaths=/home/ubuntu/.*|ReadWritePaths=$SCRIPT_DIR|g" \
> "$TEMP_SERVICE"

# Install systemd service
echo ""
echo "⚙️  Installing systemd service..."
cp "$TEMP_SERVICE" /etc/systemd/system/hwra-forwarder.service
systemctl daemon-reload
echo -e "${GREEN}✓${NC} Service installed"

# Enable service
echo ""
echo "🔧 Enabling service..."
systemctl enable hwra-forwarder.service
echo -e "${GREEN}✓${NC} Service enabled (will start on boot)"

# Start service
echo ""
echo "▶️  Starting service..."
systemctl start hwra-forwarder.service
sleep 2

# Check status
if systemctl is-active --quiet hwra-forwarder.service; then
    echo -e "${GREEN}✓${NC} Service is running"
else
    echo -e "${RED}❌ Service failed to start${NC}"
    echo "Check logs: journalctl -u hwra-forwarder.service -f"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Installation complete!${NC}"
echo ""
echo "Service commands:"
echo "  Check status:  sudo systemctl status hwra-forwarder"
echo "  View logs:     sudo journalctl -u hwra-forwarder -f"
echo "  Restart:       sudo systemctl restart hwra-forwarder"
echo "  Stop:          sudo systemctl stop hwra-forwarder"
echo ""
echo "Test forwarding:"
echo "  node test-hwra.js [device_imei]"
echo ""