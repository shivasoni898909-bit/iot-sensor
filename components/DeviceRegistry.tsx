
import React, { useState } from 'react';
import { IoTDevice, DeviceStatus } from '../types';
// Added AlertTriangle to the imports to fix the "Cannot find name 'AlertTriangle'" error
import { Search, Filter, Shield, MoreHorizontal, Download, CheckCircle, AlertCircle, Construction, Power, Clock, AlertTriangle } from 'lucide-react';

interface DeviceRegistryProps {
  devices: IoTDevice[];
}

const DeviceRegistry: React.FC<DeviceRegistryProps> = ({ devices }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredDevices = devices.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusConfig = (status: DeviceStatus) => {
    switch (status) {
      case DeviceStatus.ONLINE:
        return {
          icon: CheckCircle,
          colorClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
          dotClass: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]',
          label: 'Active'
        };
      case DeviceStatus.CRITICAL:
        return {
          icon: AlertCircle,
          colorClass: 'text-red-500 bg-red-500/10 border-red-500/20 animate-pulse',
          dotClass: 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)]',
          label: 'Critical'
        };
      case DeviceStatus.MAINTENANCE:
        return {
          icon: Construction,
          colorClass: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
          dotClass: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]',
          label: 'Maintenance'
        };
      case DeviceStatus.OFFLINE:
      default:
        return {
          icon: Power,
          colorClass: 'text-slate-500 bg-slate-500/10 border-slate-500/20',
          dotClass: 'bg-slate-500',
          label: 'Offline'
        };
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Central Asset Registry</h2>
          <p className="text-slate-400 text-sm">Authorized personnel only. Audit trails active.</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text"
              placeholder="Search assets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 w-64"
            />
          </div>
          <button className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
            <Filter size={18} />
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium">
            <Download size={18} />
            <span>EXPORT</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl backdrop-blur-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800/30 text-slate-400 text-[10px] uppercase tracking-widest font-bold">
              <th className="px-6 py-4">Status & Health</th>
              <th className="px-6 py-4">Asset Identification</th>
              <th className="px-6 py-4">Classification</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4">Last Telemetry</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-slate-800">
            {filteredDevices.map(device => {
              const config = getStatusConfig(device.status);
              const StatusIcon = config.icon;
              
              return (
                <tr key={device.id} className="hover:bg-slate-800/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className={`inline-flex items-center space-x-2.5 px-3 py-1.5 rounded-lg border ${config.colorClass}`}>
                      <div className={`w-2 h-2 rounded-full ${config.dotClass}`}></div>
                      <StatusIcon size={14} className="stroke-[2.5px]" />
                      <span className="font-bold uppercase tracking-tight text-[11px]">{config.label}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-white font-bold group-hover:text-blue-400 transition-colors flex items-center space-x-2">
                        <span>{device.id}</span>
                        {device.status === DeviceStatus.CRITICAL && (
                          <AlertTriangle size={14} className="text-red-500 animate-bounce" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{device.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      device.classification.includes('TOP SECRET') ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                      device.classification.includes('SECRET') ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                      'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                    }`}>
                      <Shield size={10} />
                      <span>{device.classification}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 font-mono">
                    {device.location}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 text-slate-400 font-mono text-xs">
                      <Clock size={12} className="text-slate-600" />
                      <span>{new Date(device.lastSeen).toLocaleTimeString()}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-slate-500 hover:text-white transition-colors p-1 rounded hover:bg-slate-700">
                      <MoreHorizontal size={20} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredDevices.length === 0 && (
          <div className="p-12 text-center text-slate-500 italic">
            No matching assets found in the secure registry.
          </div>
        )}
      </div>
    </div>
  );
};

export default DeviceRegistry;
