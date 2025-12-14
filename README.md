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
â”œâ”€â”€ components/        # Reusable React components
â”‚   â”œâ”€â”€ Layout.tsx
â”‚   â”œâ”€â”€ Navbar.tsx
â”‚   â””â”€â”€ Sidebar.tsx
â”œâ”€â”€ pages/            # Page components
â”‚   â”œâ”€â”€ Login.tsx
â”‚   â”œâ”€â”€ Register.tsx
â”‚   â”œâ”€â”€ Dashboard.tsx
â”‚   â”œâ”€â”€ Farms.tsx
â”‚   â”œâ”€â”€ Projects.tsx
â”‚   â”œâ”€â”€ Inventory.tsx
â”‚   â”œâ”€â”€ Finance.tsx
â”‚   â””â”€â”€ Settings.tsx
â”œâ”€â”€ services/         # API calls
â”‚   â””â”€â”€ api.ts
â”œâ”€â”€ contexts/         # React contexts
â”‚   â””â”€â”€ AuthContext.tsx
â”œâ”€â”€ types/            # TypeScript types
â”‚   â””â”€â”€ index.ts
â”œâ”€â”€ styles/           # Global styles
â”‚   â””â”€â”€ index.css
â”œâ”€â”€ App.tsx           # Main app
â””â”€â”€ main.tsx          # Entry point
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

- âœ… User authentication (login/register)
- âœ… Dashboard with statistics
- âœ… Farm management
- âœ… Project tracking
- âœ… Inventory management
- âœ… Financial reports
- âœ… Settings page
- âœ… Responsive design
- âœ… Type-safe with TypeScript

## Deployment

### Vercel

```bash
npm install -g vercel
vercel
```

Set environment variables in Vercel dashboard.

## License

MIT




