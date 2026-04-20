import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, 
  Users, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  Settings,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  LayoutDashboard,
  Calendar,
  Wallet,
  LogOut,
  Bell,
  User,
  ChevronDown,
  Search,
  ExternalLink,
  Moon,
  Sun,
  Plus,
  Filter,
  Eye,
  Edit,
  MoreVertical,
  ArrowUpRight,
  Download,
  Lock
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

type AppView = 'dashboard' | 'team' | 'cycles' | 'reports' | 'insights';
type PayrollStatus = 'Draft' | 'Review' | 'Approval_Pending' | 'Approved' | 'Processing' | 'Paid' | 'Closed';
type EmployeeStatus = 'Active' | 'Inactive' | 'Suspended';
type BlockerType = 'hard' | 'soft' | 'info';

interface Blocker {
  id: string;
  type: BlockerType;
  category: string;
  message: string;
  employeeId?: string;
}
interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: EmployeeStatus;
  salary: number;
  joinDate: string;
  avatar?: string;
}

interface PayrollCycle {
  id: string;
  period: string;
  status: PayrollStatus;
  deadline: string;
  creationDate: string;
  totalAmount: number;
  headcount: number;
  comparisonToPrevious: number; // Percent
}

interface FinancialReport {
  id: string;
  title: string;
  type: 'Tax' | 'Payroll' | 'Deductions' | 'Department';
  lastGenerated: string;
  format: 'PDF' | 'XLSX';
}

interface PayrollSummary {
  period: string;
  status: PayrollStatus;
  deadline: string;
  totalEmployees: number;
  totalAmount: number;
  deltaPercent: number;
}

interface Alert {
  id: string;
  type: 'critical' | 'warning';
  title: string;
  description: string;
  count?: number;
}

interface Activity {
  id: string;
  user: string;
  userInitials: string;
  action: string;
  target: string;
  timestamp: string;
}

interface Notification {
  id: string;
  title: string;
  time: string;
  unread: boolean;
}

interface WidgetDef {
  id: string;
  title: string;
  description: string;
  category: 'stat' | 'content' | 'action';
}

// --- Mock Data ---

const AVAILABLE_WIDGETS: WidgetDef[] = [
  { id: 'headcount-stat', title: 'Active Headcount', description: 'Real-time employee count', category: 'stat' },
  { id: 'gross-stat', title: 'Cycle Gross', description: 'Total gross payroll amount', category: 'stat' },
  { id: 'net-stat', title: 'Cycle Net Total', description: 'Calculated post-tax amount', category: 'stat' },
  { id: 'verification-stat', title: 'Verification Progress', description: 'Payroll record validation %', category: 'stat' },
  { id: 'critical-alerts', title: 'Critical Alerts', description: 'Compliance & high-priority errors', category: 'content' },
  { id: 'warnings-table', title: 'Adjustment Warnings', description: 'Pending flags & table view', category: 'content' },
  { id: 'approval-hub', title: 'Approval Hub', description: 'Workflow control panel', category: 'action' },
  { id: 'audit-log', title: 'Live Audit Feed', description: 'Real-time activity tracking', category: 'content' },
  { id: 'regulatory-update', title: 'Regulatory Updates', description: 'Compliance & tax changes', category: 'content' },
];

const MOCK_SUMMARY: PayrollSummary = {
  period: 'April 2026',
  status: 'Review',
  deadline: 'April 25, 2026',
  totalEmployees: 412,
  totalAmount: 1250400,
  deltaPercent: 12.5,
};

const MOCK_ALERTS: Alert[] = [
  {
    id: '1',
    type: 'critical',
    title: 'Missing Payment Details',
    description: '8 employees have no bank account information associated.',
    count: 8,
  },
  {
    id: '2',
    type: 'critical',
    title: 'Salary Anomaly Detected',
    description: 'Unusual 40% increase detected for Sales Department.',
  },
  {
    id: '3',
    type: 'warning',
    title: 'Pending Bonus Requests',
    description: '12 performance bonus requests awaiting HR head approval.',
    count: 12,
  },
  {
    id: '4',
    type: 'warning',
    title: 'Tax Code Updates',
    description: 'New government tax codes will be required for next period.',
  }
];

// --- Validation Logic & Blockers ---

const SYSTEM_BLOCKERS: Blocker[] = [
  { id: 'b1', type: 'hard', category: 'Finance', message: 'Missing bank account for 8 new employees' },
  { id: 'b2', type: 'hard', category: 'Compliance', message: 'Audit trail signature missing for Q1 bonuses' },
  { id: 'b3', type: 'soft', category: 'Salary', message: 'Unexpected salary increase (>15%) for "David Chen"' },
  { id: 'b4', type: 'info', category: 'Attendance', message: '4 employees have pending leave requests' },
];

const MOCK_ACTIVITY: Activity[] = [
  { id: '1', user: 'Sarah Miller', userInitials: 'SM', action: 'Uploaded', target: 'Commission Spreadsheet', timestamp: '10:45 AM' },
  { id: '2', user: 'James Wilson', userInitials: 'JW', action: 'Modified', target: 'Overtime entries (Sales)', timestamp: '9:12 AM' },
  { id: '3', user: 'System', userInitials: 'SY', action: 'Flagged', target: 'Anomaly in Engineering payroll', timestamp: '8:30 AM' },
  { id: '4', user: 'Elena Rodriguez', userInitials: 'ER', action: 'Approved', target: 'Temporary contract extensions', timestamp: 'Yesterday' },
];

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: '1', title: 'Payroll validation failed for 8 records', time: '12m ago', unread: true },
  { id: '2', title: 'Sarah Miller invited you to review bonuses', time: '1h ago', unread: true },
  { id: '3', title: 'System sync completed successfully', time: '3h ago', unread: false },
];

const MOCK_EMPLOYEES: Employee[] = [
  { id: '1', name: 'Jane Davenport', email: 'j.davenport@corp.com', role: 'Senior Admin', department: 'Operations', status: 'Active', salary: 92000, joinDate: '2022-03-12' },
  { id: '2', name: 'James Wilson', email: 'j.wilson@corp.com', role: 'Lead Developer', department: 'Engineering', status: 'Active', salary: 115000, joinDate: '2021-06-01' },
  { id: '3', name: 'Sarah Miller', email: 's.miller@corp.com', role: 'Marketing Manager', department: 'Marketing', status: 'Active', salary: 78000, joinDate: '2023-01-15' },
  { id: '4', name: 'Elena Rodriguez', email: 'e.rodriguez@corp.com', role: 'HR Specialist', department: 'Human Resources', status: 'Active', salary: 65000, joinDate: '2023-02-10' },
  { id: '5', name: 'David Chen', email: 'd.chen@corp.com', role: 'Frontend Engineer', department: 'Engineering', status: 'Active', salary: 95000, joinDate: '2022-11-20' },
  { id: '6', name: 'Marcus Bell', email: 'm.bell@corp.com', role: 'Sales rep', department: 'Sales', status: 'Suspended', salary: 55000, joinDate: '2024-01-05' },
];

const MOCK_CYCLES: PayrollCycle[] = [
  { id: 'c1', period: 'April 2026', status: 'Review', deadline: '2026-04-25', creationDate: '2026-04-01', totalAmount: 1250400, headcount: 412, comparisonToPrevious: 12.5 },
  { id: 'c2', period: 'March 2026', status: 'Paid', deadline: '2026-03-25', creationDate: '2026-03-01', totalAmount: 1111400, headcount: 408, comparisonToPrevious: 2.1 },
  { id: 'c3', period: 'February 2026', status: 'Paid', deadline: '2026-02-25', creationDate: '2026-02-01', totalAmount: 1088400, headcount: 405, comparisonToPrevious: 0.5 },
];

const MOCK_REPORTS: FinancialReport[] = [
  { id: 'r1', title: 'Monthly Gross/Net Summary', type: 'Payroll', lastGenerated: '2h ago', format: 'PDF' },
  { id: 'r2', title: 'Q1 Tax Compliance Report', type: 'Tax', lastGenerated: 'Yesterday', format: 'PDF' },
  { id: 'r3', title: 'Departmental Cost Breakdown', type: 'Department', lastGenerated: '2 days ago', format: 'XLSX' },
  { id: 'r4', title: 'Health Insurance Deductions', type: 'Deductions', lastGenerated: '1 week ago', format: 'XLSX' },
];

const INSIGHTS_DATA = [
  { month: 'Oct', cost: 950000, headcount: 380 },
  { month: 'Nov', cost: 980000, headcount: 385 },
  { month: 'Dec', cost: 1050000, headcount: 395 },
  { month: 'Jan', cost: 1088400, headcount: 405 },
  { month: 'Feb', cost: 1111400, headcount: 408 },
  { month: 'Mar', cost: 1250400, headcount: 412 },
];

// --- Components ---

function useClickOutside(ref: React.RefObject<HTMLElement>, handler: () => void) {
  useEffect(() => {
    const listener = (event: any) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      handler();
    };
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [ref, handler]);
}

function SidebarItem({ icon: Icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-300 ${active ? 'bg-emerald-500/10 text-emerald-500 font-semibold shadow-sm' : 'text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/5'}`}
    >
      <div className={`w-1.5 h-1.5 rounded-full transition-transform duration-300 ${active ? 'bg-emerald-500 scale-100' : 'bg-transparent scale-0'}`} />
      <Icon size={18} className={active ? 'text-emerald-500' : 'text-[var(--text-secondary)]'} />
      <span className="text-sm">{label}</span>
    </button>
  );
}

function StatCard({ title, value, subValue, delta, progress }: { title: string, value: string, subValue?: string, delta?: number, progress?: number }) {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="dashboard-card p-6 border border-transparent hover:border-emerald-500/30 transition-all duration-300"
    >
      <div className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-2">{title}</div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-brand-primary tracking-tight">{value}</span>
        {delta !== undefined && (
          <span className={`${delta > 0 ? 'text-rose-500' : 'text-emerald-500'} text-[10px] font-extrabold bg-${delta > 0 ? 'rose' : 'emerald'}-500/10 px-1.5 py-0.5 rounded`}>
            {delta > 0 ? '↑' : '↓'} {Math.abs(delta)}%
          </span>
        )}
      </div>
      {subValue && !progress && <div className="text-[11px] text-[var(--text-secondary)] mt-1 font-medium italic">{subValue}</div>}
      {progress !== undefined && (
        <div className="mt-4">
          <div className="flex justify-between items-center mb-1.5">
             <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">{progress}% Verified</span>
             <span className="text-[10px] font-bold text-emerald-500 uppercase">On Track</span>
          </div>
          <div className="w-full bg-slate-500/10 h-1.5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="bg-emerald-500 h-full" 
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

function BlockerItem({ blocker }: { blocker: Blocker }) {
  const styles = {
    hard: { bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-500', icon: AlertCircle },
    soft: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-500', icon: AlertTriangle },
    info: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-500', icon: CheckCircle2 }
  };
  const theme = styles[blocker.type];
  const Icon = theme.icon;

  return (
    <motion.div 
      whileHover={{ x: 4 }}
      className={`flex items-center gap-4 p-4 border rounded-2xl transition-all duration-300 bg-[var(--bg-surface)] ${theme.border} hover:bg-[var(--bg-main)]/30`}
    >
      <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-bold border ${theme.bg} ${theme.text}`}>
        <Icon size={20} />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-0.5">
           <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${theme.border} ${theme.text}`}>
             {blocker.category}
           </span>
           {blocker.type === 'hard' && <span className="text-[8px] font-black uppercase text-rose-600 bg-rose-600/10 px-1 rounded">Crucial Blocker</span>}
        </div>
        <p className="text-xs font-bold text-brand-primary leading-tight">{blocker.message}</p>
      </div>
      <button className="btn-secondary rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all">Resolve</button>
    </motion.div>
  );
}

function AlertCard({ alert }: { alert: Alert }) {
  const isCritical = alert.type === 'critical';
  return (
    <motion.div 
      whileHover={{ scale: 1.01 }}
      className={`flex items-start gap-4 p-4 border rounded-xl transition-all duration-300 cursor-pointer group bg-[var(--bg-surface)] ${isCritical ? 'border-rose-500/20 hover:border-rose-500/40' : 'border-[var(--border-subtle)] hover:border-emerald-500/40'}`}
    >
      <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-bold border transition-colors ${isCritical ? 'bg-rose-500/10 border-rose-500/20 text-rose-500' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
        {isCritical ? <AlertCircle size={18} /> : <AlertTriangle size={18} />}
      </div>
      <div className="flex-1">
        <div className="font-bold text-brand-primary leading-tight group-hover:text-emerald-500 transition-colors">{alert.title}</div>
        <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{alert.description}</p>
      </div>
      <ChevronRight size={14} className="text-[var(--text-secondary)] opacity-30 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
    </motion.div>
  );
}

function Dropdown({ isOpen, children, alignment = 'right', width = 'w-64' }: { isOpen: boolean, children: React.ReactNode, alignment?: 'left' | 'right', width?: string }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.98 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`absolute top-full mt-2 ${width} bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl z-50 p-2 overflow-hidden ${alignment === 'right' ? 'right-0' : 'left-0'}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('payroll-theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [widgetManagerOpen, setWidgetManagerOpen] = useState(false);
  const [activeWidgets, setActiveWidgets] = useState<string[]>(() => {
    const saved = localStorage.getItem('payroll-widgets');
    return saved ? JSON.parse(saved) : AVAILABLE_WIDGETS.map(w => w.id);
  });

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('payroll-widgets', JSON.stringify(activeWidgets));
  }, [activeWidgets]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('payroll-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('payroll-theme', 'light');
    }
  }, [darkMode]);

  useClickOutside(profileRef, () => setProfileOpen(false));
  useClickOutside(notifRef, () => setNotifOpen(false));

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const toggleWidget = (id: string) => {
    setActiveWidgets(prev => 
      prev.includes(id) ? prev.filter(w => w !== id) : [...prev, id]
    );
  };

  const moveWidget = (id: string, direction: 'up' | 'down') => {
    const index = activeWidgets.indexOf(id);
    if (index === -1) return;
    const newWidgets = [...activeWidgets];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex >= 0 && targetIndex < newWidgets.length) {
      [newWidgets[index], newWidgets[targetIndex]] = [newWidgets[targetIndex], newWidgets[index]];
      setActiveWidgets(newWidgets);
    }
  };

  const isWidgetActive = (id: string) => activeWidgets.includes(id);

  const exportCyclesToCSV = () => {
    const headers = ['ID', 'Period', 'Status', 'Deadline', 'Creation Date', 'Total Amount', 'Headcount', 'Comparison'];
    const rows = MOCK_CYCLES.map(cycle => [
      cycle.id,
      cycle.period,
      cycle.status,
      cycle.deadline,
      cycle.creationDate,
      cycle.totalAmount,
      cycle.headcount,
      `${cycle.comparisonToPrevious}%`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `payroll_cycles_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderDashboard = () => (
    <div className="p-8 flex-1 overflow-y-auto scroll-smooth space-y-8">
      {/* LEVEL 1: Critical System Status (Health Status) */}
      <section className="bg-emerald-950 rounded-2xl p-6 text-white shadow-2xl relative overflow-hidden group border border-emerald-500/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400 blur-[120px] opacity-10 -mr-48 -mt-48 group-hover:opacity-20 transition-all duration-700" />
        
        <div className="relative z-10 space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400/80 bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20 lowercase first-letter:uppercase">Health status</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-emerald-100">Live Monitor</span>
                </div>
              </div>
              
              <div>
                <h2 className="text-3xl font-black tracking-tight text-white mb-1 uppercase tracking-tighter">Cycle: {MOCK_SUMMARY.period}</h2>
                <p className="text-emerald-100/60 text-sm font-medium">Payment Deadline: <span className="text-white font-bold">{MOCK_SUMMARY.deadline}</span></p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-3 w-full md:w-auto">
              <button className="w-full md:w-auto px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-black rounded-xl shadow-2xl shadow-emerald-500/30 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 text-sm uppercase tracking-widest group">
                <CheckCircle2 size={18} className="group-hover:scale-110 transition-transform" /> Continue to Review
              </button>
            </div>
          </div>

          {/* Status Progress Path */}
          <div className="relative pt-4">
            <div className="absolute top-1/2 left-0 w-full h-px bg-white/10 -translate-y-1/2" />
            <div className="relative flex justify-between">
              {[
                { label: 'Draft', icon: FileText, finished: true, current: false },
                { label: 'Review', icon: Search, finished: false, current: true },
                { label: 'Approved', icon: CheckCircle2, finished: false, current: false },
                { label: 'Paid', icon: Wallet, finished: false, current: false },
              ].map((s, i) => (
                <div key={i} className="flex flex-col items-center gap-3 relative z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                    s.current ? 'bg-emerald-500 border-emerald-400 text-emerald-950 scale-110 shadow-lg shadow-emerald-500/40' : 
                    s.finished ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' :
                    'bg-emerald-950 border-white/10 text-white/30'
                  }`}>
                    <s.icon size={16} />
                    {s.finished && !s.current && <CheckCircle2 className="absolute -top-1 -right-1 text-emerald-400 bg-emerald-950 rounded-full" size={12} />}
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${s.current ? 'text-white' : 'text-white/40'}`}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LEVEL 2: Risks and Alerts (Severity-based) */}
      <section className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs font-black text-brand-primary uppercase tracking-[0.25em] flex items-center gap-2">
              <AlertCircle size={14} className="text-rose-500" /> Active Validation Blockers
            </h3>
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-extrabold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded uppercase">{SYSTEM_BLOCKERS.filter(a => a.type === 'hard').length} Required Fixes</span>
              <button className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest hover:underline">Run Validation Sync</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {SYSTEM_BLOCKERS.map(blocker => (
              <BlockerItem key={blocker.id} blocker={blocker} />
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* LEVEL 4: Operational Actions (Quick Access) */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-sm">
            <h3 className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.2em] mb-6 border-b border-[var(--border-subtle)] pb-2 flex items-center justify-between">
              Next Actions <TrendingUp size={12} className="text-emerald-500" />
            </h3>
            <div className="grid grid-cols-1 gap-2">
              <button className="dashboard-action-btn group flex items-center justify-between p-3 rounded-xl hover:bg-emerald-500/5 border border-transparent hover:border-emerald-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <FileText size={16} />
                  </div>
                  <span className="text-xs font-bold text-brand-primary group-hover:text-emerald-500 transition-colors">Review Full Payroll</span>
                </div>
                <ChevronRight size={14} className="text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-0.5" />
              </button>
              <button className="dashboard-action-btn group flex items-center justify-between p-3 rounded-xl hover:bg-emerald-500/5 border border-transparent hover:border-emerald-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <Users size={16} />
                  </div>
                  <span className="text-xs font-bold text-brand-primary group-hover:text-emerald-500 transition-colors">Manage Pending Changes</span>
                </div>
                <ChevronRight size={14} className="text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-0.5" />
              </button>
              <button className="dashboard-action-btn group flex items-center justify-between p-3 rounded-xl hover:bg-emerald-500/5 border border-transparent hover:border-emerald-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <BarChart3 size={16} />
                  </div>
                  <span className="text-xs font-bold text-brand-primary group-hover:text-emerald-500 transition-colors">Generate Compliance Reports</span>
                </div>
                <ChevronRight size={14} className="text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          <div className="bg-rose-500/5 border border-rose-500/10 rounded-2xl p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500 blur-3xl opacity-0 group-hover:opacity-10 transition-opacity" />
            <div className="flex items-center gap-2 text-rose-500 mb-2 relative z-10">
              <AlertCircle size={16} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">Compliance Lock</span>
            </div>
            <p className="text-[11px] text-brand-primary font-medium opacity-80 leading-relaxed relative z-10 italic">
              "Approval is currently restricted until bank details are provided for 8 new employees."
            </p>
          </div>
        </div>
      </section>

      {/* LEVEL 3: Financial Summary & Breakdown */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.25em]">Financial Overview & Period Impact</h3>
          <button className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest border-b border-transparent hover:border-emerald-500 transition-all">Download Gross Detail</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
           <StatCard title="Total Payroll Amount" value={`$${MOCK_SUMMARY.totalAmount.toLocaleString()}`} delta={MOCK_SUMMARY.deltaPercent} subValue="Including taxes & contributions" />
           <StatCard title="Active Employees" value={`${MOCK_SUMMARY.totalEmployees}`} delta={-1.2} subValue="Headcount for this period" />
           <StatCard title="Avg. Cost per Employee" value={`$${Math.round(MOCK_SUMMARY.totalAmount / MOCK_SUMMARY.totalEmployees).toLocaleString()}`} subValue="Adjusted with benefits" />
           <StatCard title="Verification Status" value="82%" progress={82} />
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <h4 className="text-xs font-black text-brand-primary uppercase tracking-tight">Period Cost Breakdown</h4>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold text-[var(--text-secondary)]">Salaries</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-[10px] font-bold text-[var(--text-secondary)]">Bonuses</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="text-[10px] font-bold text-[var(--text-secondary)]">Deductions</span>
              </div>
            </div>
          </div>
          
          <div className="relative pt-2">
            <div className="flex h-3 w-full rounded-full overflow-hidden mb-8 shadow-inner bg-slate-500/5">
              <motion.div initial={{ width: 0 }} animate={{ width: '70%' }} transition={{ duration: 1, delay: 0.2 }} className="bg-emerald-500" />
              <motion.div initial={{ width: 0 }} animate={{ width: '15%' }} transition={{ duration: 1, delay: 0.4 }} className="bg-emerald-400 border-x border-black/5" />
              <motion.div initial={{ width: 0 }} animate={{ width: '15%' }} transition={{ duration: 1, delay: 0.6 }} className="bg-rose-500" />
            </div>
            
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-[9px] font-black text-[var(--text-secondary)] uppercase tracking-widest mb-1">Base Salaries</p>
                <p className="text-lg font-bold text-brand-primary">$875,280</p>
                <p className="text-[10px] text-emerald-500 font-bold">+2.4% vs last cycle</p>
              </div>
              <div className="border-x border-[var(--border-subtle)] px-6">
                <p className="text-[9px] font-black text-[var(--text-secondary)] uppercase tracking-widest mb-1">Variable/Bonuses</p>
                <p className="text-lg font-bold text-brand-primary">$187,560</p>
                <p className="text-[10px] text-emerald-500 font-bold">+18% (Q1 Performance)</p>
              </div>
              <div className="pl-6">
                <p className="text-[9px] font-black text-[var(--text-secondary)] uppercase tracking-widest mb-1">Tax & Deductions</p>
                <p className="text-lg font-bold text-brand-primary">$187,560</p>
                <p className="text-[10px] text-[var(--text-secondary)]">Standard statutory rate</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LEVEL 5: Recent Activity (Audit Trail) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-[0.25em]">Audit Trail & System Transparency</h3>
          <button className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">View Full Logs</button>
        </div>
        
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-sm overflow-hidden divide-y divide-[var(--border-subtle)]">
          {MOCK_ACTIVITY.map((activity) => (
            <div key={activity.id} className="flex items-center justify-between p-4 hover:bg-emerald-500/5 transition-all group">
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-main)]/50 text-[var(--text-secondary)] flex items-center justify-center font-bold text-[10px] border border-[var(--border-subtle)] group-hover:bg-emerald-500/10 group-hover:text-emerald-500 group-hover:border-emerald-500/20 transition-all">
                  {activity.userInitials}
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-primary">
                    <span className="group-hover:text-emerald-500 transition-colors uppercase tracking-tight">{activity.user}</span>
                    <span className="mx-2 text-[var(--text-secondary)] font-normal">{activity.action}</span>
                    <span className="font-bold text-emerald-600/80">{activity.target}</span>
                  </p>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 uppercase tracking-tighter opacity-60">{activity.timestamp}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
                <span className="text-[9px] font-black text-emerald-600/60 uppercase tracking-widest">Verified</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderTeamView = () => (
    <div className="p-8 flex-1 overflow-y-auto scroll-smooth">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-primary tracking-tight">Team Management</h2>
          <p className="text-[var(--text-secondary)] text-sm">Centralized view of human resources and organizational structure.</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={16} />
            <input 
              type="text" 
              placeholder="Search directory..." 
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-10 pr-4 py-2 rounded-xl text-sm w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium text-brand-primary"
            />
          </div>
          <button className="btn-primary flex items-center justify-center gap-2 rounded-xl text-xs"><Plus size={16} /> Add Employee</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Staff', value: '412', delta: 2 },
          { label: 'New This Month', value: '12', sub: '8 pending onboarding' },
          { label: 'Avg Tenure', value: '2.4y', sub: '+0.5y vs 2025' },
          { label: 'Org Health', value: '98%', sub: '2 items to review' },
        ].map((s, i) => (
          <div key={i} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 rounded-2xl">
            <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-1">{s.label}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-brand-primary tracking-tight">{s.value}</p>
              {s.delta && <span className="text-[9px] font-bold text-emerald-500">↑ {s.delta}%</span>}
            </div>
            {s.sub && <p className="text-[10px] text-[var(--text-secondary)] mt-1 italic">{s.sub}</p>}
          </div>
        ))}
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex justify-between items-center bg-[var(--bg-main)]/30">
          <div className="flex gap-6">
            <button className="text-xs font-bold text-emerald-500 border-b-2 border-emerald-500 pb-1">All Employees</button>
            <button className="text-xs font-bold text-[var(--text-secondary)] pb-1 hover:text-[var(--text-primary)] transition-colors">By Department</button>
            <button className="text-xs font-bold text-[var(--text-secondary)] pb-1 hover:text-[var(--text-primary)] transition-colors">Contractors</button>
          </div>
          <button className="btn-secondary rounded-lg px-3 py-1.5 text-[10px]"><Filter size={12} /> Filter</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-main)]/10 text-[var(--text-secondary)] font-bold text-[10px] uppercase tracking-widest">
              <tr>
                <th className="py-4 px-6 text-left">Employee</th>
                <th className="py-4 px-6 text-left">Status</th>
                <th className="py-4 px-6 text-left">Role & Dept</th>
                <th className="py-4 px-6 text-left">Join Date</th>
                <th className="py-4 px-6 text-left">Salary</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {MOCK_EMPLOYEES.map(emp => (
                <tr key={emp.id} className="hover:bg-emerald-500/5 transition-all group">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-bold text-xs uppercase">
                        {emp.name.split(' ').map(n=>n[0]).join('')}
                      </div>
                      <div>
                        <p className="font-bold text-brand-primary group-hover:text-emerald-500 transition-colors uppercase tracking-tight text-xs">{emp.name}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`status-badge text-[9px] ${
                      emp.status === 'Active' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 
                      emp.status === 'Suspended' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 
                      'bg-slate-500/10 text-slate-500 border-slate-500/20'
                    }`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-xs font-bold text-brand-primary">{emp.role}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">{emp.department}</p>
                  </td>
                  <td className="py-4 px-6 text-xs text-[var(--text-secondary)]">{emp.joinDate}</td>
                  <td className="py-4 px-6 font-bold text-emerald-600 text-xs">${emp.salary.toLocaleString()}</td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-all" title="View Profile"><Eye size={16} /></button>
                      <button className="p-2 text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-all" title="Edit"><Edit size={16} /></button>
                      <button className="p-2 text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all" title="More"><MoreVertical size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderCyclesView = () => (
    <div className="p-8 flex-1 overflow-y-auto scroll-smooth">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-primary tracking-tight">Payroll Cycles</h2>
          <p className="text-[var(--text-secondary)] text-sm">Transactional core flow. Review, validate and approve payments.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={exportCyclesToCSV}
            className="btn-secondary flex items-center justify-center gap-2 rounded-xl text-xs"
          >
            <Download size={16} /> Export to CSV
          </button>
          <button className="btn-primary flex items-center justify-center gap-2 rounded-xl text-xs shadow-lg shadow-emerald-500/20">
            <Plus size={16} /> New Payroll Cycle
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8 space-y-6">
          <div className="bg-emerald-950 text-white rounded-2xl p-8 relative overflow-hidden border border-emerald-500/10 shadow-xl shadow-emerald-500/5">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400 blur-[100px] opacity-10 -mr-32 -mt-32" />
            <div className="flex justify-between items-start relative z-10">
              <div>
                <span className="status-badge bg-emerald-500/20 text-emerald-400 border-emerald-500/30 mb-4 inline-block">Active Draft</span>
                <h3 className="text-3xl font-bold tracking-tight">May 2026 Cycle</h3>
                <p className="text-emerald-300 text-sm mt-2 opacity-80">Deadline in 5 days (Apr 25th)</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Projected Total</p>
                <p className="text-4xl font-black">$1,288,500</p>
              </div>
            </div>
            <div className="mt-12 flex gap-4 relative z-10">
              <button className="flex-1 btn-primary bg-emerald-500 text-emerald-950 hover:bg-emerald-400 font-bold py-3"><CheckCircle2 size={18} /> Review Calculations</button>
              <button className="btn-secondary bg-white/5 border-white/10 text-white hover:bg-white/10 px-6 font-bold"><Lock size={16} /> Pre-payroll Preview</button>
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-6">Cycle History</h3>
            <div className="space-y-4">
              {MOCK_CYCLES.map(cycle => (
                <div key={cycle.id} className="flex items-center justify-between p-4 hover:bg-emerald-500/5 rounded-xl border border-[var(--border-subtle)] hover:border-emerald-500/20 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                      cycle.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}>
                      <Calendar size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-brand-primary">{cycle.period}</p>
                      <p className="text-[10px] text-[var(--text-secondary)]">Created {cycle.creationDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-12">
                    <div className="text-right">
                      <p className="text-xs font-bold text-brand-primary">${cycle.totalAmount.toLocaleString()}</p>
                      <p className="text-[9px] text-[var(--text-secondary)] uppercase font-bold tracking-widest">{cycle.headcount} Employees</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`status-badge text-[9px] ${cycle.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                        {cycle.status}
                      </span>
                      <button className="p-2 text-[var(--text-secondary)] hover:text-emerald-500 transition-colors opacity-0 group-hover:opacity-100"><ArrowUpRight size={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-6 border-b border-[var(--border-subtle)] pb-2 flex items-center justify-between">
              Core Transactions
              <TrendingUp size={14} className="text-emerald-500" />
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-end mb-2">
                  <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">Comparison vs Mar 2026</p>
                  <p className="text-sm font-bold text-rose-500 flex items-center gap-0.5">+12.5% <ArrowUpRight size={14}/></p>
                </div>
                <div className="h-1.5 bg-slate-500/10 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{width: '75%'}} />
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed italic">"A cycle increase of more than 10% was detected. This is primarily due to Q1 bonuses and 4 new hirings in Engineering."</p>
              <button className="w-full btn-secondary text-xs rounded-xl py-2.5">Detailed Comparison Report</button>
            </div>
          </div>

          <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-5">
             <div className="flex items-center gap-2 text-rose-500 mb-2">
               <AlertCircle size={16} />
               <span className="text-[10px] font-bold uppercase tracking-widest">Compliance Lock</span>
             </div>
             <p className="text-xs text-brand-primary opacity-80 leading-relaxed">System has flagged <span className="font-bold underline">8 records</span> with invalid social security formats. You cannot approve the cycle until these are resolved.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderReportsView = () => (
    <div className="p-8 flex-1 overflow-y-auto scroll-smooth">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-primary tracking-tight">Financial Reports</h2>
          <p className="text-[var(--text-secondary)] text-sm">Accounting Facts. 100% reliable data for auditing and fiscal control.</p>
        </div>
        <button className="btn-secondary border-dashed flex items-center gap-2"><Download size={16} /> Export Custom Range</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Fiscal Costs', value: '$842.2k', type: 'Tax' },
          { label: 'Employer Costs', value: '$1.25M', type: 'Payroll' },
          { label: 'Dept Deductions', value: '$210.5k', type: 'Dept' },
          { label: 'Audit Flags', value: '0', type: 'Audit' },
        ].map((stat, i) => (
          <div key={i} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 rounded-2xl">
            <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-2xl font-black text-brand-primary tracking-tight">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex justify-between items-center bg-[var(--bg-main)]/30">
            <div className="flex gap-6">
              <button className="text-xs font-bold text-emerald-500 border-b-2 border-emerald-500 pb-1">Operational Reports</button>
              <button className="text-xs font-bold text-[var(--text-secondary)] pb-1 hover:text-[var(--text-primary)] transition-colors">Management Reports</button>
              <button className="text-xs font-bold text-[var(--text-secondary)] pb-1 hover:text-[var(--text-primary)] transition-colors">Compliance Logs</button>
            </div>
            <button className="btn-secondary rounded-lg px-3 py-1.5 text-[10px]"><Filter size={12} /> Filter</button>
          </div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-main)]/10 text-[var(--text-secondary)] font-bold text-[10px] uppercase tracking-widest">
                <tr>
                  <th className="py-4 px-6 text-left">Report Name</th>
                  <th className="py-4 px-6 text-left">Category</th>
                  <th className="py-4 px-6 text-left">Last Generated</th>
                  <th className="py-4 px-6 text-left">Format</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {MOCK_REPORTS.map(rpt => (
                  <tr key={rpt.id} className="hover:bg-emerald-500/5 transition-all group">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                           <FileText size={16} />
                         </div>
                         <span className="font-bold text-brand-primary">{rpt.title}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 uppercase tracking-widest text-[9px] font-extrabold text-[var(--text-secondary)] opacity-60">{rpt.type}</td>
                    <td className="py-4 px-6 text-xs text-[var(--text-secondary)]">{rpt.lastGenerated}</td>
                    <td className="py-4 px-6">
                      <span className="bg-slate-500/10 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded uppercase">{rpt.format}</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                       <button className="btn-secondary rounded-lg text-[10px] font-bold p-2"><Download size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </div>
    </div>
  );

  const renderInsightsView = () => (
    <div className="p-8 flex-1 overflow-y-auto scroll-smooth">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-primary tracking-tight">Data Insights</h2>
          <p className="text-[var(--text-secondary)] text-sm">Interpretative intelligence. Turning numbers into actionable strategy.</p>
        </div>
        <div className="flex gap-2 p-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl">
           <button className="px-3 py-1.5 text-xs font-bold text-emerald-500 bg-emerald-500/10 rounded-lg">Last 6 Months</button>
           <button className="px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">1 Year</button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
           <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-sm overflow-hidden relative">
              <div className="flex justify-between items-center mb-10 relative z-10">
                <div>
                  <h3 className="text-sm font-bold text-brand-primary mb-1">Payroll Cost vs. Headcount</h3>
                  <p className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest">Tracking labor cost efficiency</p>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">Total Cost</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">Headcount</span>
                  </div>
                </div>
              </div>
              <div className="h-[350px] w-full relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={INSIGHTS_DATA}>
                    <defs>
                      <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" opacity={0.5} />
                    <XAxis 
                      dataKey="month" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 600}} 
                      dy={10}
                    />
                    <YAxis 
                      hide
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', borderRadius: '12px', fontSize: '12px'}}
                      labelStyle={{fontWeight: 'bold', marginBottom: '4px', color: 'var(--text-primary)'}}
                    />
                    <Area type="monotone" dataKey="cost" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorCost)" />
                    <Area type="monotone" dataKey="headcount" stroke="#10b981" strokeOpacity={0.3} strokeWidth={2} fillOpacity={0} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
           </div>
        </div>

        <div className="col-span-12 lg:col-span-5 space-y-6">
           <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
              <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-6">Automation & Anomalies</h3>
              <div className="space-y-4">
                 {[
                   { title: 'Salary Anomaly', desc: 'Engineering costs spiked by 18%. Verification required.', type: 'Warning', status: 'Pending Review' },
                   { title: 'Efficiency Milestone', desc: 'Average processing time dropped by 2.5 minutes per pay stub.', type: 'Insight', status: 'Achieved' },
                   { title: 'Projected Budget', desc: 'May cycle is projected to beat annual forecast by 1.2%.', type: 'Prediction' },
                 ].map((item, i) => (
                   <div key={i} className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl hover:border-emerald-500/20 transition-all cursor-pointer group">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-xs font-bold text-brand-primary uppercase tracking-tight group-hover:text-emerald-500 transition-colors">{item.title}</h4>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          item.type === 'Warning' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'
                        }`}>{item.type}</span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed italic">"{item.desc}"</p>
                   </div>
                 ))}
              </div>
           </div>

           <div className="bg-emerald-950 rounded-2xl p-6 relative overflow-hidden group border border-emerald-500/10">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400 blur-3xl opacity-10 -mr-16 -mt-16" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-4 flex items-center gap-2 relative z-10">
                <BarChart3 size={14} /> Efficiency Index
              </h3>
              <p className="text-4xl font-black text-white relative z-10 mb-2">94.2 <span className="text-xs font-bold text-emerald-400 tracking-normal opacity-80">/ 100</span></p>
              <p className="text-[10px] text-emerald-400/80 leading-relaxed font-bold relative z-10 uppercase tracking-widest">
                Highest operational performance in 12 months.
              </p>
           </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeView) {
      case 'team': return renderTeamView();
      case 'cycles': return renderCyclesView();
      case 'reports': return renderReportsView();
      case 'insights': return renderInsightsView();
      default: return renderDashboard();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background font-sans text-brand-primary">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[var(--bg-surface)] flex flex-col border-r border-[var(--border-subtle)] shrink-0 z-40">
        <div className="p-8 flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
             <Wallet className="text-white" size={20} />
          </div>
          <span className="font-bold text-brand-primary text-lg tracking-tight">PayRoll Pro</span>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeView === 'dashboard'} 
            onClick={() => setActiveView('dashboard')}
          />
          <SidebarItem 
            icon={Users} 
            label="Team Management" 
            active={activeView === 'team'} 
            onClick={() => setActiveView('team')}
          />
          <SidebarItem 
            icon={Calendar} 
            label="Payroll Cycles" 
            active={activeView === 'cycles'} 
            onClick={() => setActiveView('cycles')}
          />
          <SidebarItem 
            icon={FileText} 
            label="Financial Reports" 
            active={activeView === 'reports'} 
            onClick={() => setActiveView('reports')}
          />
          <SidebarItem 
            icon={BarChart3} 
            label="Data Insights" 
            active={activeView === 'insights'} 
            onClick={() => setActiveView('insights')}
          />
        </nav>
        
        <div className="p-6">
          <div className="bg-emerald-500/5 rounded-2xl p-4 border border-emerald-500/10 transition-all hover:bg-emerald-500/10">
             <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-1.5">Compliance Status</p>
             <div className="flex items-center gap-2">
                <CheckCircle2 size={12} className="text-emerald-500" />
                <span className="text-xs font-semibold text-brand-primary">All rules verified</span>
             </div>
             <button className="mt-3 w-full text-[10px] font-bold text-emerald-500 hover:text-emerald-400 flex items-center justify-center gap-1 uppercase tracking-widest transition-colors">
                Check Logs <ExternalLink size={10} />
             </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header Strip - Always Visible */}
        <header className="h-16 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between px-8 shrink-0 sticky top-0 z-40 bg-[var(--bg-surface)]/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-emerald-500 transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search records..." 
                className="pl-10 pr-4 py-2 bg-[var(--bg-main)] border-transparent border focus:bg-[var(--bg-surface)] focus:border-emerald-500/20 rounded-xl text-sm transition-all focus:ring-0 w-64 outline-none text-brand-primary"
              />
            </div>
            <div className="h-4 w-px bg-[var(--border-subtle)]" />
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-[var(--text-secondary)] uppercase tracking-wider">Payroll Period:</span>
              <span className="text-brand-primary border-b border-dashed border-[var(--border-subtle)]">{MOCK_SUMMARY.period}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
             {/* Widget Manager */}
             <div className="relative" ref={widgetRef}>
                <button 
                  onClick={() => setWidgetManagerOpen(!widgetManagerOpen)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl transition-all ${widgetManagerOpen ? 'bg-emerald-500/10 text-emerald-500' : 'text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/5'}`}
                  title="Customize Dashboard"
                >
                  <LayoutDashboard size={20} />
                  <span className="text-xs font-bold uppercase tracking-widest hidden lg:block">Widgets</span>
                </button>
                <Dropdown isOpen={widgetManagerOpen} width="w-80">
                  <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                    <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase">Customize Dashboard</h3>
                  </div>
                  <div className="max-h-[70vh] overflow-y-auto p-2 space-y-1">
                    {AVAILABLE_WIDGETS.map(widget => (
                      <div key={widget.id} className="flex items-center justify-between p-2 hover:bg-emerald-500/5 rounded-lg border border-transparent hover:border-emerald-500/10 group transition-all">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-bold text-brand-primary">{widget.title}</span>
                          <span className="text-[10px] text-[var(--text-secondary)]">{widget.description}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {isWidgetActive(widget.id) && (
                            <div className="flex items-center">
                               <button 
                                 onClick={() => moveWidget(widget.id, 'up')}
                                 className="p-1 text-[var(--text-secondary)] hover:text-emerald-500 transition-colors disabled:opacity-20"
                                 disabled={activeWidgets.indexOf(widget.id) === 0}
                               >
                                 <ChevronDown size={14} className="rotate-180" />
                               </button>
                               <button 
                                 onClick={() => moveWidget(widget.id, 'down')}
                                 className="p-1 text-[var(--text-secondary)] hover:text-emerald-500 transition-colors disabled:opacity-20"
                                 disabled={activeWidgets.indexOf(widget.id) === activeWidgets.length - 1}
                               >
                                 <ChevronDown size={14} />
                               </button>
                            </div>
                          )}
                          <button 
                            onClick={() => toggleWidget(widget.id)}
                            className={`w-8 h-4 rounded-full transition-colors relative flex items-center ${isWidgetActive(widget.id) ? 'bg-emerald-500' : 'bg-slate-500/20'}`}
                          >
                            <div className={`absolute w-3 h-3 bg-white rounded-full transition-transform ${isWidgetActive(widget.id) ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Dropdown>
             </div>

             <div className="h-6 w-px bg-[var(--border-subtle)] mx-2" />

             {/* Mode Toggle */}
             <button 
                onClick={toggleDarkMode}
                className="p-2.5 rounded-xl text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/5 transition-all"
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
             >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
             </button>

             {/* Notifications */}
             <div className="relative" ref={notifRef}>
                <button 
                  onClick={() => setNotifOpen(!notifOpen)}
                  className={`p-2.5 rounded-xl transition-all ${notifOpen ? 'bg-emerald-500/10 text-emerald-500' : 'text-[var(--text-secondary)] hover:text-emerald-500 hover:bg-emerald-500/5'}`}
                >
                  <Bell size={20} />
                  <span className="absolute top-2 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-[var(--bg-surface)]" />
                </button>
                <Dropdown isOpen={notifOpen}>
                  <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                    <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase">Recent Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {MOCK_NOTIFICATIONS.map(n => (
                      <button key={n.id} className="w-full p-3 text-left hover:bg-emerald-500/5 transition-colors flex gap-3 border-b border-[var(--border-subtle)] last:border-0 items-start">
                        <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${n.unread ? 'bg-emerald-500' : 'bg-transparent'}`} />
                        <div>
                          <p className={`text-xs ${n.unread ? 'font-bold text-brand-primary' : 'text-[var(--text-secondary)]'}`}>{n.title}</p>
                          <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">{n.time}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <button className="w-full py-2 text-[10px] font-bold text-emerald-500 hover:text-emerald-400 uppercase text-center mt-1">View All Notifications</button>
                </Dropdown>
             </div>

             <div className="h-6 w-px bg-[var(--border-subtle)] mx-2" />

             {/* Profile Avatar & Dropdown */}
             <div className="relative" ref={profileRef}>
                <button 
                  onClick={() => setProfileOpen(!profileOpen)}
                  className={`flex items-center gap-2 p-1.5 rounded-xl transition-all ${profileOpen ? 'bg-emerald-500/5' : 'hover:bg-emerald-500/5'}`}
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-bold text-xs border border-emerald-500/20">
                    JD
                  </div>
                  <div className="flex flex-col items-start px-0.5">
                    <span className="text-xs font-bold text-brand-primary px-1">Jane Davenport</span>
                    <span className="text-[9px] font-bold text-emerald-500 uppercase px-1 leading-none tracking-widest">Admin</span>
                  </div>
                  <ChevronDown size={14} className={`text-[var(--text-secondary)] transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                </button>
                <Dropdown isOpen={profileOpen}>
                  <div className="px-3 py-3 border-b border-[var(--border-subtle)] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">JD</div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-brand-primary truncate">Jane Davenport</p>
                      <p className="text-[10px] text-[var(--text-secondary)] truncate">j.davenport@corp.com</p>
                    </div>
                  </div>
                  <div className="py-2">
                    <button className="dropdown-item"><User size={16} /> My Account</button>
                    <button className="dropdown-item"><Settings size={16} /> Preferences</button>
                    <div className="h-px bg-[var(--border-subtle)] my-1 mx-2" />
                    <button className="dropdown-item text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"><LogOut size={16} /> Signing Out</button>
                  </div>
                </Dropdown>
             </div>
          </div>
        </header>

        {/* Main Content Area */}
        {renderContent()}
      </main>
    </div>
  );
}


