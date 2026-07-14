# 🔧 KAAMGAR — On-Demand Service Booking Platform

**Kaamgar** ek on-demand home services marketplace hai jo customers ko verified local service workers (plumbers, electricians, carpenters, etc.) se connect karta hai.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Vanilla CSS |
| UI Icons | Lucide React |
| Auth | Supabase (email/password + Google OAuth) |
| Backend | Python 3, Flask, Flask-SQLAlchemy, Flask-CORS |
| Database | SQLite |

---

## 📁 Project Structure

```
kamghar/
├── backend/
│   ├── app.py       # Flask REST API server
│   ├── seed.py      # Database seeding script
│   └── instance/    # SQLite DB file (auto-generated)
├── src/
│   ├── components/
│   │   ├── AuthOnboarding.jsx    # Login, signup, Google OAuth, role selection
│   │   ├── CustomerDashboard.jsx # Customer view
│   │   ├── WorkerDashboard.jsx   # Worker view
│   │   ├── AdminDashboard.jsx    # Admin panel
│   │   ├── Navbar.jsx
│   │   └── VerifiedBadge.jsx
│   ├── context/
│   │   └── AuthContext.jsx       # Supabase auth state
│   ├── lib/                      # Supabase client setup
│   ├── App.jsx                   # Role-based routing
│   ├── main.jsx
│   ├── index.css
│   └── App.css
├── .env.example
├── .env
├── index.html
├── vite.config.js
└── package.json
```

---

## ⚙️ Getting Started

### Prerequisites
- **Node.js** v18+
- **Python** 3.9+
- Ek **Supabase** account (free tier kaam karta hai)

---

### 1. Repository Clone Karo

```bash
git clone https://github.com/your-username/kamghar.git
cd kamghar
```

---

### 2. Frontend Setup

```bash
npm install
```

`.env.example` ko `.env` mein copy karo aur Supabase keys fill karo:

```bash
# Windows
copy .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> Keys yahan se milegi: [Supabase Dashboard](https://supabase.com) → Your Project → Settings → API

---

### 3. Backend Setup

```bash
cd backend

python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install flask flask-sqlalchemy flask-cors
```

---

### 4. Database Seed Karo *(Optional)*

```bash
# backend/ folder se
python seed.py
```

Sample categories, workers aur services create ho jaate hain.

---

### 5. Backend Run Karo

```bash
# backend/ folder se
python app.py
```

Server: **http://localhost:5000**

---

### 6. Frontend Run Karo

```bash
# project root se
npm run dev
```

Dev server: **http://localhost:5173**

---

## 🌱 Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous (public) key |

---

## 📜 License

MIT License

