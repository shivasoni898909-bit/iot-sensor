
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { Mic, MicOff, Terminal, Activity, Zap, ShieldAlert, Cpu, Lock, AlertTriangle, AudioLines } from 'lucide-react';
import { IoTDevice } from '../types';

// Optimized Audio Encoding (client-side)
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface VoiceAgentProps {
  devices: IoTDevice[];
}

const getFleetStatusFunction: FunctionDeclaration = {
  name: 'getFleetStatus',
  parameters: {
    type: Type.OBJECT,
    description: 'Get a summary of the current IoT fleet health and security status.',
    properties: {},
  },
};

const getDeviceDetailsFunction: FunctionDeclaration = {
  name: 'getDeviceDetails',
  parameters: {
    type: Type.OBJECT,
    description: 'Get detailed sensor information for a specific asset by ID.',
    properties: {
      deviceId: {
        type: Type.STRING,
        description: 'The identification code of the device (e.g., GS-102-ALPHA).',
      },
    },
    required: ['deviceId'],
  },
};

const initiateLockdownFunction: FunctionDeclaration = {
  name: 'initiateLockdown',
  parameters: {
    type: Type.OBJECT,
    description: 'Engage security lockdown for a specific sector or the entire facility.',
    properties: {
      sectorId: {
        type: Type.STRING,
        description: 'The sector to lock down (e.g., Sector 7G, Vault Room 1). If omitted, global lockdown is engaged.',
      },
      reason: {
        type: Type.STRING,
        description: 'The tactical reason for the lockdown.',
      }
    },
  },
};

const VoiceAgent: React.FC<VoiceAgentProps> = ({ devices }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcription, setTranscription] = useState<{ role: string, text: string }[]>([]);
  const [volume, setVolume] = useState(0);
  const [systemAlert, setSystemAlert] = useState<string | null>(null);
  const [isLockedDown, setIsLockedDown] = useState(false);
  const [latency, setLatency] = useState(0);
  
  const sessionRef = useRef<any>(null);
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');
  
  const devicesRef = useRef(devices);
  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  const stopSession = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (audioContextInRef.current) audioContextInRef.current.close();
    if (audioContextOutRef.current) audioContextOutRef.current.close();
    setIsActive(false);
    setVolume(0);
    setLatency(0);
  };

  const startSession = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      audioContextInRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextOutRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const startTime = performance.now();

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setLatency(Math.round(performance.now() - startTime));
            
            const source = audioContextInRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextInRef.current!.createScriptProcessor(2048, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
              setVolume(Math.sqrt(sum / inputData.length) * 100);

              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };

              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextInRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription) {
              currentOutputTranscription.current += message.serverContent.outputTranscription.text;
            } else if (message.serverContent?.inputTranscription) {
              currentInputTranscription.current += message.serverContent.inputTranscription.text;
            }

            if (message.serverContent?.turnComplete) {
              const userText = currentInputTranscription.current;
              const aiText = currentOutputTranscription.current;
              if (userText || aiText) {
                setTranscription(prev => [...prev.slice(-8), { role: 'user', text: userText }, { role: 'ai', text: aiText }]);
              }
              currentInputTranscription.current = '';
              currentOutputTranscription.current = '';
            }

            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                let responseData: any = { status: "success" };
                
                if (fc.name === 'getFleetStatus') {
                  const critical = devicesRef.current.filter(d => d.status === 'critical').length;
                  responseData = {
                    totalAssets: devicesRef.current.length,
                    criticalAlerts: critical,
                    onlineAssets: devicesRef.current.filter(d => d.status === 'online').length
                  };
                } else if (fc.name === 'initiateLockdown') {
                  const sector = fc.args.sectorId || 'GLOBAL';
                  setIsLockedDown(true);
                  setSystemAlert(`LOCKDOWN INITIATED: ${sector}`);
                  responseData = { lockdownStatus: "ACTIVE", sector: sector, protocol: "OMEGA-7" };
                } else if (fc.name === 'getDeviceDetails') {
                  const dev = devicesRef.current.find(d => d.id === fc.args.deviceId);
                  responseData = dev ? { id: dev.id, status: dev.status, sensors: dev.sensors[dev.sensors.length - 1] } : { error: "Asset not found" };
                }

                sessionPromise.then(session => {
                  session.sendToolResponse({
                    functionResponses: [{
                      id: fc.id,
                      name: fc.name,
                      response: { result: responseData }
                    }]
                  });
                });
              }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && audioContextOutRef.current) {
              const ctx = audioContextOutRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }
            
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => {
                try { s.stop(); } catch(e) {}
              });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => stopSession(),
          onclose: () => stopSession(),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          tools: [{ functionDeclarations: [getFleetStatusFunction, getDeviceDetailsFunction, initiateLockdownFunction] }],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: 'You are Gov-Shield AI. Tactical missions assistant. Respond with extreme speed and military precision. Use tools to verify state before reporting. Maintain high-risk alert status for any critical assets.'
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Neural Uplink Failure:', err);
    }
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden group">
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.02),rgba(0,255,0,0.01),rgba(0,0,255,0.02))] bg-[length:100%_2px,3px_100%] opacity-20"></div>
      
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg transition-all ${
            isLockedDown ? 'bg-red-600 text-white animate-pulse' : 
            isActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_#10b98144]' : 'bg-slate-800 text-slate-500'
          }`}>
            {isLockedDown ? <Lock size={20} /> : <AudioLines size={20} />}
          </div>
          <div>
            <h3 className="text-white font-bold text-sm tracking-widest uppercase italic flex items-center gap-2">
              Neural Link v5.0
              {isActive && <span className="text-[7px] bg-emerald-500 px-1.5 rounded-full text-white animate-pulse">UPLINK_LIVE</span>}
            </h3>
            <p className="text-[10px] text-slate-500 font-mono tracking-tighter">LATENCY: {isActive ? `${latency}ms` : '---'} | BUFFER: 2048smp</p>
          </div>
        </div>
        <button 
          onClick={isActive ? stopSession : startSession}
          className={`px-4 py-2 rounded-xl flex items-center space-x-2 font-bold text-xs transition-all ${
            isActive ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-105 active:scale-95'
          }`}
        >
          {isActive ? <MicOff size={14} /> : <Mic size={14} />}
          <span>{isActive ? 'DISCONNECT' : 'INITIATE UPLINK'}</span>
        </button>
      </div>

      {systemAlert && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2">
          <AlertTriangle className="text-red-500 animate-pulse" size={16} />
          <span className="text-red-500 text-[9px] font-black uppercase tracking-widest">{systemAlert}</span>
          <button onClick={() => { setSystemAlert(null); setIsLockedDown(false); }} className="ml-auto text-[10px] text-slate-500 hover:text-white font-bold uppercase">Reset</button>
        </div>
      )}

      <div className="flex justify-center items-center py-4 relative">
        <div className={`absolute inset-0 flex items-center justify-center opacity-10 ${isActive ? 'animate-pulse' : ''}`}>
           <div className="w-full h-px bg-gradient-to-r from-transparent via-blue-500 to-transparent"></div>
        </div>
        
        <div className={`relative w-28 h-28 rounded-full flex items-center justify-center transition-all border-2 ${
          isActive ? 'bg-blue-500/5 border-blue-400/30 shadow-[0_0_50px_rgba(59,130,246,0.2)]' : 'bg-slate-900 border-slate-800'
        }`}>
          {isActive ? (
            <div className="flex items-end space-x-1 h-14">
              {[...Array(8)].map((_, i) => (
                <div 
                  key={i} 
                  className="w-1.5 bg-blue-400 rounded-sm transition-all" 
                  style={{ height: `${Math.max(10, volume * (0.2 + Math.random() * 1.5))}%`, opacity: 0.3 + (i * 0.1) }}
                ></div>
              ))}
            </div>
          ) : (
            <Zap size={32} className="text-slate-700 opacity-50" />
          )}
        </div>
      </div>

      <div className="mt-4 bg-black/40 border border-slate-800/50 rounded-xl p-4 h-48 overflow-y-auto custom-scrollbar font-mono scroll-smooth text-xs">
        <div className="flex items-center justify-between mb-3 border-b border-slate-800/50 pb-2">
          <div className="flex items-center space-x-2 text-blue-500 text-[8px] uppercase tracking-widest font-black">
            <Activity size={10} />
            <span>Neural Stream Transcription</span>
          </div>
          <div className="flex space-x-1">
            <div className={`w-1 h-1 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-800'}`}></div>
            <div className={`w-1 h-1 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-800'}`} style={{animationDelay: '0.1s'}}></div>
            <div className={`w-1 h-1 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-800'}`} style={{animationDelay: '0.2s'}}></div>
          </div>
        </div>
        
        <div className="space-y-4">
          {transcription.map((entry, i) => (
            <div key={i} className={`group p-2.5 rounded-lg border-l-2 transition-all ${entry.role === 'ai' ? 'bg-blue-500/5 text-blue-100 border-blue-500' : 'bg-slate-800/30 text-slate-300 border-slate-700'}`}>
              <div className="flex justify-between items-center mb-1 text-[7px] font-black uppercase tracking-widest">
                <span className={entry.role === 'ai' ? 'text-blue-500' : 'text-slate-500'}>{entry.role === 'ai' ? 'Gov-AI Response' : 'Operator Query'}</span>
                <span className="opacity-30 group-hover:opacity-100 transition-opacity">CH: 01</span>
              </div>
              <p className="leading-relaxed tracking-tight">{entry.text}</p>
            </div>
          ))}
          {isActive && transcription.length === 0 && (
            <div className="text-[10px] text-blue-500/40 animate-pulse italic flex items-center gap-2 h-full justify-center py-10 uppercase tracking-widest font-black">
               Awaiting Directive...
            </div>
          )}
        </div>
      </div>
      
      <div className="mt-4 flex gap-3">
        <div className="flex-1 bg-slate-800/20 border border-slate-800/40 rounded px-2.5 py-2 text-[7px] font-mono text-slate-600 uppercase flex items-center justify-between">
          <span>Signal Integrity</span>
          <span className="text-emerald-500 font-black">100%</span>
        </div>
        <div className="flex-1 bg-slate-800/20 border border-slate-800/40 rounded px-2.5 py-2 text-[7px] font-mono text-slate-600 uppercase flex items-center justify-between">
          <span>Data Encryption</span>
          <span className="text-blue-400 font-black">QUANTUM</span>
        </div>
      </div>
    </div>
  );
};

export default VoiceAgent;
