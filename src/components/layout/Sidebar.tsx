import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Map, 
  Target, 
  TrendingUp, 
  AlertTriangle, 
  Music,
  Volume2
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/heatmap', label: 'Heatmap', icon: Map },
  { path: '/hotspots', label: 'Hotspots', icon: Target },
  { path: '/forecast', label: 'Forecast', icon: TrendingUp },
  { path: '/anomalies', label: 'Anomalies', icon: AlertTriangle },
  { path: '/explorer', label: 'Audio Explorer', icon: Music },
];

const Sidebar = () => {
  return (
    <aside className="w-64 min-h-screen bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Volume2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground">Noise Analytics</h1>
            <p className="text-xs text-muted-foreground">UrbanSound Dashboard</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground'
                  )
                }
              >
                <item.icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-border">
        <div className="p-4 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">
            Dataset: UrbanSound
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            150 samples loaded
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
