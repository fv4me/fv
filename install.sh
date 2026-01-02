#!/bin/bash

# BUILD & INSTALLATION SCRIPT FOR FAMILY VAULT
# This script installs all dependencies and builds the project

set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║     Family Vault - Build & Installation Script              ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

error() {
    echo -e "${RED}[✗]${NC} $1"
    exit 1
}

success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

info() {
    echo -e "${BLUE}[*]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[!]${NC} $1"
}

# Check Node.js
info "Checking Node.js..."
if ! command -v node &> /dev/null; then
    error "Node.js is not installed. Please install Node.js 18+: https://nodejs.org/"
fi
NODE_VERSION=$(node -v)
success "Node.js $NODE_VERSION found"
echo ""

# Check npm
info "Checking npm..."
if ! command -v npm &> /dev/null; then
    error "npm is not installed"
fi
NPM_VERSION=$(npm -v)
success "npm $NPM_VERSION found"
echo ""

# Install dependencies
info "Installing backend dependencies..."
cd backend
npm install || error "npm install failed"
success "Dependencies installed"
echo ""

# Generate Prisma client
info "Generating Prisma client..."
npm run prisma:generate || error "Prisma generation failed"
success "Prisma client generated"
echo ""

echo "╔══════════════════════════════════════════════════════════════╗"
echo -e "${GREEN}Build Complete!${NC}"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "1. Copy .env.example to .env:"
echo "   cp backend/.env.example backend/.env"
echo ""
echo "2. Start with Docker Compose:"
echo "   docker-compose up --build"
echo ""
echo "3. Or run locally (requires PostgreSQL + MinIO):"
echo "   cd backend"
echo "   npm run prisma:migrate"
echo "   npm run seed"
echo "   npm run dev"
echo ""
echo "For more information:"
echo "   • SETUP.md - Installation guide"
echo "   • API_REFERENCE.md - API documentation"
echo "   • ARCHITECTURE.md - System architecture"
echo ""
