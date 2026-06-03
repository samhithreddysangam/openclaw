# AgriFriend - VPS Deployment Guide

## Prerequisites

- Ubuntu 22.04 LTS VPS (recommended: 2GB RAM, 2 CPU cores, 20GB SSD)
- Domain name (optional, for production)
- Docker & Docker Compose installed
- Git installed

## Quick Start (Docker)

### 1. Clone and Setup

```bash
git clone <your-repo-url> agrifriend
cd agrifriend
cp .env.template .env
```

### 2. Configure Environment

Edit `.env` with your values:

```bash
nano .env
```

**Required changes:**
- `JWT_SECRET` - Generate with: `openssl rand -hex 32`
- `DB_PASSWORD` - Change to a strong password
- `ADMIN_PASSWORD` - Change immediately after first login

> **No API keys needed!** AgriFriend uses Ollama with local models — everything runs on your own hardware.

> Models are auto-pulled on first startup via `scripts/ollama-pull.sh`.

### 3. Start Services

```bash
# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f

# Check status
docker-compose ps
```

### 4. Access Dashboard

- **Frontend:** http://your-server-ip:3000
- **Backend API:** http://your-server-ip:3001
- **Login:** admin@agrifriend.io / (your configured password)

## Manual Installation (Without Docker)

### 1. Install Dependencies

```bash
# Node.js 20+
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# PostgreSQL 16
sudo apt-get install -y postgresql postgresql-contrib

# PM2
npm install -g pm2

# ChromaDB (via pip)
pip install chromadb
```

### 2. Setup PostgreSQL

```bash
sudo -u postgres psql
CREATE DATABASE agrifriend;
CREATE USER agrifriend WITH PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE agrifriend TO agrifriend;
\c agrifriend
\i /path/to/backend/src/models/schema.sql
\q
```

### 3. Install Ollama & Start Services

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull required models (this may take a while depending on your internet)
ollama pull llama3.2
ollama pull znbang/bge:small-en-v1.5-q8_0
ollama pull llava

# Start ChromaDB
# Option 1: Using Chroma CLI
chroma run --path /data/chroma --port 8000

# Option 2: Using Docker
docker run -d --name chromadb -p 8000:8000 chromadb/chroma
```

### 4. Setup Backend

```bash
cd backend
cp ../.env.template .env
# Edit .env with your database credentials
npm install
npm run build
npm run migrate
pm2 start ecosystem.config.js --env production
```

### 5. Setup Frontend

```bash
cd frontend
cp ../.env.template .env
# Edit NEXT_PUBLIC_API_URL
npm install
npm run build
pm2 start npm --name "agrifriend-frontend" -- start
```

### 6. Configure Nginx (Production)

```nginx
# /etc/nginx/sites-available/agrifriend
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Uploads
    location /uploads/ {
        proxy_pass http://localhost:3001;
    }
}
```

## Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `OLLAMA_URL` | Ollama server URL | **Yes** | http://localhost:11434 |
| `OLLAMA_CHAT_MODEL` | LLM for chat/farming advice | No | llama3.2 |
| `OLLAMA_EMBED_MODEL` | Model for vector embeddings | No | znbang/bge:small-en-v1.5-q8_0 |
| `OLLAMA_VISION_MODEL` | Model for image analysis | No | llava |
| `DB_PASSWORD` | PostgreSQL password | **Yes** | - |
| `JWT_SECRET` | JWT signing secret | **Yes** | - |
| `ADMIN_EMAIL` | Admin login email | No | admin@agrifriend.io |
| `ADMIN_PASSWORD` | Admin login password | No | admin123 |
| `DB_HOST` | Database host | No | localhost |
| `DB_PORT` | Database port | No | 5432 |
| `DB_NAME` | Database name | No | agrifriend |
| `DB_USER` | Database user | No | agrifriend |
| `CHROMA_URL` | ChromaDB URL | No | http://localhost:8000 |
| `FRONTEND_URL` | Frontend URL for CORS | No | http://localhost:3000 |
| `START_WHATSAPP` | Auto-start WhatsApp bot | No | false |
| `JWT_EXPIRY` | Token expiry time | No | 24h |

## WhatsApp Bot Setup

1. **Start the bot:** Set `START_WHATSAPP=true` in `.env` or run:
   ```bash
   curl -X POST http://localhost:3001/api/whatsapp/start
   ```

2. **Scan QR Code:** Check server logs:
   ```bash
   docker-compose logs -f backend
   # or
   pm2 logs agrifriend-backend
   ```

3. **QR Code in Terminal:** The QR code will appear in the logs. Scan it with your WhatsApp mobile app.

4. **Session Persistence:** Session data is stored in `wa_sessions/` folder. It persists across restarts.

## Monitoring & Management

### Docker Commands
```bash
# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart services
docker-compose restart backend

# Update services
docker-compose pull
docker-compose up -d --build

# Stop everything
docker-compose down
```

### PM2 Commands
```bash
# List processes
pm2 list

# View logs
pm2 logs agrifriend-backend

# Monitor resources
pm2 monit

# Restart
pm2 restart agrifriend-backend
```

### Backup & Restore

```bash
# Database backup
docker-compose exec postgres pg_dump -U agrifriend agrifriend > backup_$(date +%Y%m%d).sql

# Database restore
cat backup.sql | docker-compose exec -T postgres psql -U agrifriend agrifriend
```

## Troubleshooting

### WhatsApp Connection Issues
1. Delete session folder: `rm -rf wa_sessions/`
2. Restart backend
3. Scan new QR code
4. Ensure phone has stable internet

### Database Connection Issues
1. Check PostgreSQL is running: `docker-compose ps postgres`
2. Check logs: `docker-compose logs postgres`
3. Verify credentials in `.env`

### ChromaDB Issues
1. Check ChromaDB is running: `curl http://localhost:8000/api/v1/health`
2. Restart: `docker-compose restart chromadb`

### Ollama / AI Model Issues
1. Check Ollama is running: `curl http://localhost:11434/api/tags`
2. Verify models are pulled: `docker exec agrifriend-ollama ollama list`
3. Pull missing models: `docker exec agrifriend-ollama ollama pull <model-name>`
4. Restart: `docker-compose restart ollama`

**Ollama requires significant RAM:**
- llama3.2 (3B): ~2.5GB RAM
- llava (7B): ~6GB RAM
- bge-small (embedding): ~500MB RAM

Recommended: 8GB+ RAM for all models to run simultaneously.

## Security Checklist

- [ ] Change default admin password
- [ ] Generate strong JWT_SECRET
- [ ] Enable HTTPS with Let's Encrypt
- [ ] Set restrictive firewall rules
- [ ] Use strong database password
- [ ] Keep NODE_ENV=production
- [ ] Disable WhatsApp bot if not needed
- [ ] Regular database backups
- [ ] Monitor safety logs regularly

## Performance Tuning

For production with many users:
- Increase PostgreSQL max connections
- Add Redis for caching
- Use CDN for uploaded images
- Enable PM2 cluster mode
- Set up monitoring with Grafana

## Support

- Documentation: https://agrifriend.io/docs
- Issues: GitHub Issues
- Email: support@agrifriend.io
