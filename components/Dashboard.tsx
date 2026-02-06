
import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { IoTDevice, DeviceStatus } from '../types';
import { ShieldAlert, Signal, Activity, Zap, Radio, Target, Crosshair, Map as MapIcon, Compass } from 'lucide-react';
import VoiceAgent from './VoiceAgent';

interface DashboardProps {
  devices: IoTDevice[];
}

const TacticalRadar: React.FC<{ devices: IoTDevice[] }> = ({ devices }) => {
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4">
      {/* Background Rings */}
      <div className="absolute w-4/5 aspect-square border border-slate-800 rounded-full"></div>
      <div className="absolute w-3/5 aspect-square border border-slate-800 rounded-full"></div>
      <div className="absolute w-2/5 aspect-square border border-slate-800 rounded-full"></div>
      <div className="absolute w-px h-full bg-slate-800/50"></div>
      <div className="absolute h-px w-full bg-slate-800/50"></div>

      {/* Sweeper */}
      <div 
        className="absolute w-1/2 h-1/2 bg-gradient-to-tr from-emerald-500/20 to-transparent origin-bottom-right rounded-tl-full"
        style={{ transform: `rotate(${angle}deg)`, top: '0', left: '0' }}
      ></div>

      {/* Assets on Radar */}
      {devices.map((device, i) => {
        // Pseudo-random deterministic positions for assets
        const dist = 30 + (i * 20) % 60;
        const deg = (i * 137.5) % 360;
        const x = 50 + Math.cos(deg * Math.PI / 180) * dist / 2.2;
        const y = 50 + Math.sin(deg * Math.PI / 180) * dist / 2.2;
        
        return (
          <div 
            key={device.id}
            className={`absolute w-2 h-2 rounded-full transition-all duration-1000 ${
              device.status === DeviceStatus.ONLINE ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 
              device.status === DeviceStatus.CRITICAL ? 'bg-red-500 shadow-[0_0_10px_#ef4444] animate-pulse' : 'bg-amber-500'
            }`}
            style={{ top: `${y}%`, left: `${x}%` }}
          >
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 whitespace-nowrap text-[6px] font-bold font-mono text-slate-500 uppercase tracking-tighter">
              {device.id.split('-').pop()}
            </div>
          </div>
        );
      })}
      
      <div className="absolute bottom-4 right-4 flex items-center space-x-2 text-[8px] font-mono text-slate-600 font-bold uppercase">
        <Compass size={10} className="animate-spin-slow" />
        <span>Tracking Active</span>
      </div>
    </div>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ devices }) => {
  const onlineCount = devices.filter(d => d.status === DeviceStatus.ONLINE).length;
  const alertCount = devices.filter(d => d.status === DeviceStatus.CRITICAL).length;
  const aggregatedData = devices[0]?.sensors || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Top HUD Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Assets Linked" value={devices.length} icon={Radio} color="blue" />
        <StatCard title="Secure Grid" value={onlineCount} icon={Target} color="emerald" />
        <StatCard title="Breach Alerts" value={alertCount} icon={Zap} color="red" />
        <StatCard title="Core Uptime" value="99.9%" icon={Activity} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Telemetry HUD */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-8 flex flex-col shadow-2xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4">
              <Crosshair className="text-slate-800 opacity-20" size={120} />
            </div>
            
            <div className="flex items-center justify-between mb-8 relative z-10">
              <div>
                <h2 className="text-2xl font-black text-white italic tracking-tighter">TELEMETRIC COMBAT FEED</h2>
                <p className="text-slate-500 text-xs font-mono uppercase tracking-[0.2em]">Spectral Signal Variance: Sector Alpha</p>
              </div>
              <div className="flex items-center space-x-6">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-600 font-mono">SIGNAL_STRENGTH</span>
                  <span className="text-blue-500 font-bold">100%</span>
                </div>
                <div className="w-10 h-10 border-2 border-blue-600/30 rounded-full flex items-center justify-center animate-spin-slow">
                  <ShieldAlert size={16} className="text-blue-500" />
                </div>
              </div>
            </div>

            <div className="h-[300px] w-full relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={aggregatedData}>
                  <defs>
                    <linearGradient id="colorVib" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="1 5" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="timestamp" stroke="#475569" fontSize={9} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '10px' }}
                  />
                  <Area type="step" dataKey="vibration" stroke="#3b82f6" fillOpacity={1} fill="url(#colorVib)" strokeWidth={3} />
                  <Area type="monotone" dataKey="temperature" stroke="#f43f5e" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tactical Map/Radar Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 flex flex-col shadow-2xl h-[300px] relative overflow-hidden group">
               <div className="flex items-center justify-between mb-4 z-10">
                 <h3 className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2">
                   <MapIcon size={14} className="text-blue-500" />
                   Sector Radar
                 </h3>
                 <span className="text-[10px] font-mono text-slate-500">AUTO_SCAN: ON</span>
               </div>
               <div className="flex-1 bg-black/40 rounded-2xl border border-slate-800/50">
                 <TacticalRadar devices={devices} />
               </div>
            </div>
            
            <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 flex flex-col shadow-2xl h-[300px]">
               <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
                 <ShieldAlert size={14} className="text-red-500" />
                 Active Threats
               </h3>
               <div className="space-y-4 overflow-y-auto custom-scrollbar pr-2">
                 {devices.filter(d => d.status === DeviceStatus.CRITICAL).map(d => (
                   <div key={d.id} className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl animate-pulse">
                     <div className="flex justify-between items-center text-red-500 text-[10px] font-bold mb-1">
                       <span>{d.id}</span>
                       <span>UNSTABLE</span>
                     </div>
                     <p className="text-[11px] text-slate-400">{d.name}</p>
                   </div>
                 ))}
                 {alertCount === 0 && (
                   <div className="h-full flex flex-col items-center justify-center text-slate-600 py-10">
                     <Target size={32} className="opacity-10 mb-2" />
                     <span className="text-[10px] font-bold uppercase tracking-widest">No Active Threats</span>
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>

        {/* Neural Link & Logs */}
        <div className="lg:col-span-4 space-y-8">
          <VoiceAgent devices={devices} />

          <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 flex flex-col shadow-2xl">
            <h2 className="text-sm font-bold text-white mb-6 flex items-center justify-between uppercase tracking-widest">
              <span>Security Perimeter</span>
              <span className="text-[10px] text-emerald-500 font-mono">LIVE_AUDIT</span>
            </h2>
            <div className="space-y-3 flex-1">
              {devices.map(device => (
                <div key={device.id} className="group relative overflow-hidden flex items-center space-x-4 p-3 rounded-xl bg-slate-800/20 border border-slate-800 hover:border-blue-500/50 transition-all cursor-crosshair">
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    device.status === DeviceStatus.ONLINE ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 
                    device.status === DeviceStatus.CRITICAL ? 'bg-red-500 animate-pulse shadow-[0_0_10px_#ef4444]' : 'bg-amber-500'
                  }`}></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter">{device.id}</span>
                      <span className="text-[9px] font-mono text-slate-600">{new Date(device.lastSeen).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-medium truncate group-hover:text-slate-300">{device.name}</p>
                  </div>
                </div>
              ))}
            </div>
            <button className="mt-6 w-full py-3 text-[10px] font-black text-blue-400 hover:bg-blue-600/10 transition-all uppercase tracking-[0.3em] border border-blue-500/20 rounded-xl shadow-inner">
              Declassify Logs
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }: any) => {
  const colorMap: any = {
    blue: 'text-blue-400 bg-blue-400/10 border-blue-400/20 shadow-blue-500/5',
    emerald: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20 shadow-emerald-500/5',
    red: 'text-red-400 bg-red-400/10 border-red-400/20 shadow-red-500/5',
    amber: 'text-amber-400 bg-amber-400/10 border-amber-400/20 shadow-amber-500/5',
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-sm rounded-3xl border border-slate-800 p-6 flex flex-col shadow-xl hover:translate-y-[-4px] transition-all duration-300 relative group overflow-hidden">
      <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <Icon size={120} />
      </div>
      <div className={`w-10 h-10 flex items-center justify-center rounded-xl mb-4 ${colorMap[color]}`}>
        <Icon size={20} />
      </div>
      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">{title}</p>
      <p className="text-3xl font-black text-white mt-1 italic">{value}</p>
    </div>
  );
};

export default Dashboard;
