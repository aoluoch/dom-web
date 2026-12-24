# DOM International Website

Official website for **David Owusu Ministries International** - "Maximizing Potentials, Raising Leaders."

## Overview

DOM International is an interdenominational religious organization led by Apostle David Owusu (IFP), with a global presence across 15+ countries. This website serves as the central hub for ministry information, educational programs, events, and community engagement.

## Features

### 🌍 Global Ministry Platform
- **Live Services**: Daily "Grace Hour: Strictly Prophetic" sessions
- **Multi-timezone Support**: Services accessible across EAT, SAST, BST, GMT, EDT, CDT
- **Global Presence**: Active in 15+ countries including Ghana, Nigeria, UK, US, Canada, and more

### 📚 DOM Institute
- **School of Strategic Planning**: Financial and strategic planning education
- **School of Purpose**: Life purpose discovery and development
- **School of Deliverance**: Spiritual deliverance ministry training
- **School of Prophets**: Prophetic ministry development

### 🎯 Core Sections
- **Home**: Hero section with live service information and global presence
- **About**: Organization mission, values, and leadership information
- **Departments**: Various ministry departments with detailed descriptions
- **Events**: Upcoming and past ministry events
- **Blog**: Articles, teachings, and ministry insights
- **Contact**: Contact information and inquiry forms
- **Membership**: Community membership registration

## Technology Stack

- **Frontend**: React 19.1.1 with TypeScript
- **Build Tool**: Vite 7.1.2
- **Styling**: Tailwind CSS 4.1.12
- **Routing**: React Router DOM 6.30.1
- **CMS**: Contentful for dynamic content management
- **Icons**: Lucide React
- **Rich Text**: Contentful Rich Text React Renderer

## Project Structure

```
DOM/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── Pages/         # Route components (Home, About, etc.)
│   │   ├── components/    # Reusable UI components
│   │   │   └── Institute/ # DOM Institute registration forms
│   │   ├── lib/          # Utilities (Contentful client)
│   │   └── assets/       # Static assets
│   ├── public/           # Public assets
│   └── package.json      # Dependencies and scripts
└── README.md            # This file
```

## Getting Started

### Prerequisites
- Node.js 18+ or 20.x
- npm 9.x or higher
- Contentful account with API keys

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd DOM
   ```

2. **Install dependencies**
   ```bash
   cd client
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the `client` directory:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   Navigate to `http://localhost:5173`

## Available Scripts

In the `client` directory:

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Content Management

The website uses **Contentful CMS** for dynamic content management:

### Content Types
- `about` - Organization information and mission
- `mission` - Mission statements and values
- `domInstitute` - Educational program details
- `blog` - Blog posts and articles
- `events` - Event listings and details
- `departments` - Ministry department information

### Content Flow
1. Content is created/updated in Contentful CMS
2. Website fetches content via Contentful API
3. Rich text content is rendered using React components
4. Images are optimized and served via Contentful CDN

## Institute portal and website messages (Supabase)

Public content stays in Contentful. Forms, applications, accounts and course progress live in Supabase.

- `supabase/migrations`: tables, row level security, private file storage
- `supabase/functions/admin`: the only code that uses the secret key (issues accounts, sends email)
- `supabase/functions/alert`: emails every active administrator when a form or application arrives (30 an hour at most)
- `src/portal`: student, teacher and administrator workspaces at `/portal`

Every access rule is enforced in the database. Staff see no records until they pass two-step verification.
Only the publishable key belongs in this app; never add the secret or `service_role` key.

### Create the first administrator

1. In Supabase, open Authentication > Users > Add user, and set your own email and password (tick "Auto confirm").
2. In the SQL editor run: `select private.make_admin('you@example.org', 'Your Name');`
3. Sign in at `/portal` and set up two-step verification. Create everyone else from People & access.

### Authentication settings to review in Supabase

- Turn off "Allow new users to sign up". (Self-made accounts have no access, but there is no reason to allow them.)
- Minimum password length 12, and turn on leaked password protection if your plan has it.
- Site URL: your live address. Redirect URLs: `https://your-site/portal`.
- Custom SMTP, so "Forgot password" emails reach everyone.

### Edge Function secrets

Set these in Supabase > Edge Functions > Secrets. They never reach the browser.

| Secret | Value |
|---|---|
| `CONTENTFUL_SPACE_ID` | Contentful space ID. **The website shows no content without it.** |
| `CONTENTFUL_ACCESS_TOKEN` | Contentful Delivery API token |
| `RESEND_API_KEY` | Resend key with sending access only |
| `EMAIL_FROM` | `DOM Institute <admissions@your-verified-domain>` |
| `EMAIL_REPLY_TO` | Optional address for replies |
| `SITE_URL` | Live website address, used for links and the logo in emails |

Sign-in emails (password reset and security notices) are sent by Supabase Auth through Resend SMTP: see `supabase/templates/README.md`.

## Live Services

### Grace Hour: Strictly Prophetic
- **Schedule**: Monday to Sunday
- **Times**:
  - 10:00pm EAT (East Africa Time)
  - 9:00pm SAST (South Africa Standard Time)
  - 8:00pm BST (British Summer Time)
  - 7:00pm GMT (Greenwich Mean Time)
  - 3:00pm EDT (Eastern Daylight Time)
  - 2:00pm CDT (Central Daylight Time)
- **Platform**: Zoom (Meeting ID: 3091650498, Password: DOMHOUR)

### Sunday Services
- **Morning Service**: 9:30am EAT (with timezone equivalents)
- **Evening Service**: 10:00pm EAT (with timezone equivalents)

## Global Presence

DOM International operates in:
- 🇧🇼 Botswana
- 🇨🇦 Canada
- 🇩🇪 Germany
- 🇬🇭 Ghana
- 🇮🇳 India
- 🇰🇪 Kenya
- 🇳🇬 Nigeria
- 🇸🇱 Sierra Leone
- 🇿🇦 South Africa
- 🇻🇨 St Vincent
- 🇦🇪 UAE
- 🇬🇧 United Kingdom
- 🇺🇸 United States
- 🇿🇲 Zambia
- 🇿🇼 Zimbabwe

## 🚀 Production Deployment

### Available Scripts for Production

- `npm run test:ci` - Full CI test suite (type check, lint, build)
- `npm run build` - Build optimized production bundle
- `npm run preview` - Preview production build locally

### Deployment Options

#### 1. Netlify (Recommended)
```bash
# Connect your GitHub repository to Netlify
# Netlify will automatically build and deploy
# Configuration: netlify.toml
```

#### 2. Vercel
```bash
# Connect your GitHub repository to Vercel
# Vercel will automatically build and deploy
# Configuration: vercel.json
```

#### 3. Docker
```bash
# Build and run with Docker
docker build -t dom-web .
docker run -p 80:80 dom-web

# Or use docker-compose
docker-compose up -d
```

### Environment Variables for Production

Set these in your deployment platform:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
```

### CI/CD Pipeline

The project includes a comprehensive GitHub Actions workflow:

- **Automated Testing**: Type checking, linting, building
- **Multi-Node Testing**: Tests on Node.js 18.x and 20.x
- **Security Scanning**: npm audit and Snyk vulnerability checks
- **Performance Monitoring**: Lighthouse CI integration
- **Automated Deployment**: Staging and production deployments

### Performance & Security

- **Security Headers**: CSP, HSTS, X-Frame-Options
- **Asset Optimization**: Gzip compression, cache headers
- **Performance Monitoring**: Lighthouse CI with performance budgets
- **Health Checks**: Docker health checks and monitoring endpoints

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is proprietary software belonging to David Owusu Ministries International.

## Contact

- **Website**: [DOM International](https://davidowusuministries.co.uk/)
- **Email**: Contact through website contact form
- **Zoom Services**: Meeting ID 3091650498

---

*"Maximizing Potentials, Raising Leaders" - David Owusu Ministries International*
