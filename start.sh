#!/bin/bash
# ═══════════════════════════════════════════
#  NextSafar - Daily Startup Script
# ═══════════════════════════════════════════
ROOT="/var/www/nextsafar"
LOGS="$ROOT/logs"
mkdir -p "$LOGS"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'

echo -e "${CYAN}🚀 NextSafar Startup${NC}"

# 0) بررسی روشن بودن سرویس داکر
if ! docker info >/dev/null 2>&1; then
  echo -e "${YELLOW}⏳ Starting Docker service...${NC}"
  sudo systemctl start docker
  sleep 5
fi

# 1) زیرساخت: PostgreSQL + Redis
echo -e "${CYAN}[1/5] PostgreSQL + Redis...${NC}"
cd "$ROOT/infra/docker" && docker compose up -d

# 2) وردپرس + MySQL
echo -e "${CYAN}[2/5] WordPress (8080)...${NC}"
cd "$ROOT/apps/wordpress" && docker compose up -d

# 3) صبر تا دیتابیس آماده شود
echo -n "⏳ Waiting for PostgreSQL"
for i in {1..30}; do
  if docker exec nextsafar_postgres pg_isready -U nextsafar >/dev/null 2>&1; then
    echo -e " ${GREEN}✔ ready${NC}"; break
  fi
  echo -n "."; sleep 2
done

# 4) آزادسازی پورت‌ها
sudo fuser -k 3000/tcp 3001/tcp 3002/tcp >/dev/null 2>&1
sleep 2

# 5) استارت سرویس‌های Node.js در پس‌زمینه
echo -e "${CYAN}[3/5] API (3000)...${NC}"
cd "$ROOT/apps/api"
nohup pnpm start:dev > "$LOGS/api.log" 2>&1 &

echo -e "${CYAN}[4/5] Admin (3001)...${NC}"
cd "$ROOT/apps/admin"
PORT=3001 nohup pnpm dev > "$LOGS/admin.log" 2>&1 &

echo -e "${CYAN}[5/5] Web (3002)...${NC}"
cd "$ROOT/apps/web"
PORT=3002 nohup pnpm dev > "$LOGS/web.log" 2>&1 &

cd "$ROOT"
echo ""
echo -e "${GREEN}✅ All services started! (wait ~30s)${NC}"
echo "  🌐 WordPress : http://localhost:8080"
echo "  🚀 API       : http://localhost:3000/api/v1"
echo "  🎨 Admin     : http://localhost:3001"
echo "  🛍️  Web       : http://localhost:3002"
echo ""
echo -e "${YELLOW}Logs:${NC} tail -f $LOGS/api.log"
