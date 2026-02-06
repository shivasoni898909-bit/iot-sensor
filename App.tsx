
import React, { useState, useEffect, useCallback } from 'react';
import { Shield, LayoutDashboard, Database, Activity, Lock, LogOut, Bell, Menu, X, Cpu, AlertTriangle, ShieldCheck } from 'lucide-react';
import Dashboard from './components/Dashboard';
import DeviceRegistry from './components/DeviceRegistry';
import AIPredictions from './components/AIPredictions';
import Login from './components/Login';
import { IoTDevice, DeviceStatus, SecurityClassification, SensorData } from './types';

const INITIAL_DEVICES: IoTDevice[] = [
  {
    id: 'GS-102-ALPHA',
    name: 'Perimeter Sensor Array 04',
    type: 'Environmental',
    status: DeviceStatus.ONLINE,
    classification: SecurityClassification.SECRET,
    lastSeen: new Date().toISOString(),
    location: 'Sector 7G',
    sensors: []
  },
  {
    id: 'GS-55-BETA',
    name: 'HVAC Control Unit Main',
    type: 'Infrastructure',
    status: DeviceStatus.MAINTENANCE,
    classification: SecurityClassification.CONFIDENTIAL,
    lastSeen: new Date().toISOString(),
    location: 'Basement Level 2',
    sensors: []
  },
  {
    id: 'GS-99-OMEGA',
    name: 'Secure Vault Monitor',
    type: 'Security',
    status: DeviceStatus.CRITICAL,
    classification: SecurityClassification.TOP_SECRET,
    lastSeen: new Date().toISOString(),
    location: 'Vault Room 1',
    sensors: []
  }
];

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'devices' | 'ai'>('dashboard');
  const [devices, setDevices] = useState<IoTDevice[]>(INITIAL_DEVICES);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Simulate real-time data streaming
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      setDevices(prevDevices => 
        prevDevices.map(device => {
          const newSensorPoint: SensorData = {
            timestamp: new Date().toLocaleTimeString(),
            temperature: 20 + Math.random() * 40,
            vibration: 50 + Math.random() * 100,
            power: 200 + Math.random() * 50,
            humidity: 30 + Math.random() * 20
          };
          
          const updatedSensors = [...device.sensors, newSensorPoint].slice(-20);
          
          // Randomly change status to simulate live environment
          let newStatus = device.status;
          if (newSensorPoint.temperature > 50) newStatus = DeviceStatus.CRITICAL;
          else if (newSensorPoint.vibration > 130) newStatus = DeviceStatus.MAINTENANCE;
          else newStatus = DeviceStatus.ONLINE;

          return {
            ...device,
            status: newStatus,
            lastSeen: new Date().toISOString(),
            sensors: updatedSensors
          };
        })
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  const NavItem = ({ id, label, icon: Icon }: { id: typeof activeTab, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        activeTab === id 
          ? 'bg-blue-600 text-white shadow-lg' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon size={20} />
      <span className={`${!isSidebarOpen && 'hidden'} font-medium`}>{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden text-slate-100">
      {/* Sidebar */}
      <aside 
        className={`${
          isSidebarOpen ? 'w-64' : 'w-20'
        } bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 ease-in-out`}
      >
        <div className="p-6 flex items-center space-x-3 border-b border-slate-800">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Shield size={24} className="text-white" />
          </div>
          {isSidebarOpen && (
            <div className="overflow-hidden whitespace-nowrap">
              <h1 className="font-bold text-lg">GOV-SHIELD</h1>
              <p className="text-xs text-slate-500 font-mono">CORE OS v2.4</p>
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavItem id="dashboard" label="Command Center" icon={LayoutDashboard} />
          <NavItem id="devices" label="Device Registry" icon={Database} />
          <NavItem id="ai" label="AI Diagnostics" icon={Activity} />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={() => setIsAuthenticated(false)}
            className="w-full flex items-center space-x-3 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-900/10 rounded-lg transition-colors"
          >
            <LogOut size={20} />
            {isSidebarOpen && <span className="font-medium">Decommission Session</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-slate-900/50 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center space-x-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-slate-400 hover:text-white">
              <Menu size={20} />
            </button>
            <div className="flex items-center space-x-2 text-sm text-slate-400">
              <Lock size={14} className="text-emerald-500" />
              <span>SECURE PROTOCOL ACTIVE</span>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <div className="hidden md:flex flex-col items-end text-xs font-mono">
              <span className="text-slate-500">OPERATOR: ALPHA-9</span>
              <span className="text-blue-500">IP: 10.128.42.99</span>
            </div>
            <button className="relative text-slate-400 hover:text-white">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 border-2 border-slate-900 rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {activeTab === 'dashboard' && <Dashboard devices={devices} />}
          {activeTab === 'devices' && <DeviceRegistry devices={devices} />}
          {activeTab === 'ai' && <AIPredictions devices={devices} />}
        </div>

        {/* Security Footer Bar */}
        <footer className="h-10 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-8 text-[10px] font-mono text-slate-500">
          <div className="flex space-x-4">
            <span>U.S. GOV PROPERTY</span>
            <span>RESTRICTED ACCESS</span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span>SATELLITE LINK STABLE</span>
            </span>
            <span>{new Date().toISOString()}</span>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
