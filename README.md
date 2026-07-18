# 🐊 Gator - RSS Feed Aggregator CLI

A command-line tool built with TypeScript, Node.js, and PostgreSQL to aggregate, store, and browse RSS feeds.

## 🚀 Prerequisites
- Node.js (v22.15.0)
- PostgreSQL (v16+)
- Git

## ⚙️ Setup Instructions
1. Clone the repository and run `npm install`.
2. Create `~/.gatorconfig.json` with your database URL:
   ```json
   {
     "db_url": "postgres://postgres:postgres@localhost:5432/gator?sslmode=disable",
     "current_user_name": ""
   }# gator-project
