# FarmBiz 101 - Frontend UI

Modern web application for FarmBiz 101 Farm Management System.

## Technology Stack

- **React 18.2** - UI Framework
- **TypeScript** - Type-safe code
- **Vite 5** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP Client
- **React Toastify** - Notifications
- **Lucide React** - Icons

## Project Structure

```
src/
├── components/        # Reusable React components
│   ├── Layout.tsx
│   ├── Navbar.tsx
│   └── Sidebar.tsx
├── pages/            # Page components
│   ├── Login.tsx
│   ├── Register.tsx
│   ├── Dashboard.tsx
│   ├── Farms.tsx
│   ├── Projects.tsx
│   ├── Inventory.tsx
│   ├── Finance.tsx
│   └── Settings.tsx
├── services/         # API calls
│   └── api.ts
├── contexts/         # React contexts
│   └── AuthContext.tsx
├── types/            # TypeScript types
│   └── index.ts
├── styles/           # Global styles
│   └── index.css
├── App.tsx           # Main app
└── main.tsx          # Entry point
```

## Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Server runs at `http://localhost:3000`

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## Environment Variables

Create `.env.local`:

```env
VITE_API_URL=http://localhost:8080/api/v1
VITE_APP_NAME=FarmBiz 101
```

## Features

- ✅ User authentication (login/register)
- ✅ Dashboard with statistics
- ✅ Farm management
- ✅ Project tracking
- ✅ Inventory management
- ✅ Financial reports
- ✅ Settings page
- ✅ Responsive design
- ✅ Type-safe with TypeScript

## Deployment

### Vercel

```bash
npm install -g vercel
vercel
```

Set environment variables in Vercel dashboard.

## License

MIT
