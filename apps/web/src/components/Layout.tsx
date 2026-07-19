import { NavLink, Outlet } from 'react-router-dom';
import { useConnection } from '../lib/queries';

function ThemeToggle(): JSX.Element {
  const toggle = (): void => {
    const dark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('reviewdeck-theme', dark ? 'dark' : 'light');
  };
  return (
    <button
      onClick={toggle}
      title="Toggle dark mode"
      className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      ◐
    </button>
  );
}

const navClass = ({ isActive }: { isActive: boolean }): string =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${
    isActive
      ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60'
  }`;

export default function Layout(): JSX.Element {
  const { data: connection } = useConnection();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
        <NavLink to="/" className="text-lg font-bold tracking-tight">
          Review<span className="text-blue-600">Deck</span>
        </NavLink>
        <nav className="flex gap-1">
          <NavLink to="/" end className={navClass}>
            Dashboard
          </NavLink>
          <NavLink to="/sessions" className={navClass}>
            Sessions
          </NavLink>
          <NavLink to="/settings" className={navClass}>
            Settings
          </NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {connection?.connected && connection.avatarUrl && (
            <img
              src={connection.avatarUrl}
              alt={connection.login}
              title={`Connected as ${connection.login}`}
              className="h-6 w-6 rounded-full"
            />
          )}
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
