import React, { useEffect, useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { Camera, CameraOff, BrainCircuit, Activity } from 'lucide-react';

interface GeminiLiveManagerProps {
  onTensionUpdate: (tension: number, reason: string) => void;
}

const updateTensionTool: FunctionDeclaration = {
  name: 'updateTension',
  parameters: {
    type: Type.OBJECT,
    description: 'Update the tension level of the particle system based on hand gestures.',
    properties: {
      tension: {
        type: Type.NUMBER,
        description: 'A value between 0.0 (relaxed/closed) and 1.0 (tense/open/expanded).',
      },
      reason: {
        type: Type.STRING,
        description: 'Short description of the gesture observed (e.g., "Hands spread wide", "Fists closed").',
      }
    },
    required: ['tension', 'reason'],
  },
};

const SYSTEM_INSTRUCTION = `
You are a vision-based controller for a 3D particle system.
Your goal is to analyze the video stream of the user and control the "tension" of the system.

Rules:
1. Observe the user's hands and arms.
2. If hands are CLOSED, CLASPED, or CLOSE TO BODY -> Low Tension (0.0 - 0.3).
3. If hands are OPEN, SPREAD OUT, or ARMS WIDE -> High Tension (0.7 - 1.0).
4. Neutral or relaxed poses -> Medium Tension (0.4 - 0.6).
5. Call the 'updateTension' tool frequently (every time you detect a significant change or confirming state) to update the system.
6. Be responsive. 
`;

const GeminiLiveManager: React.FC<GeminiLiveManagerProps> = ({ onTensionUpdate }) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [currentGesture, setCurrentGesture] = useState<string>("Waiting for input...");
  
  const webcamRef = useRef<Webcam>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null); // Keep track of the session
  const frameIntervalRef = useRef<number | null>(null);

  const connectToGemini = async () => {
    try {
      setStatus('connecting');
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("API Key not found");

      const ai = new GoogleGenAI({ apiKey });
      
      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO], // We mostly care about tool calls, but audio is required modality
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: [updateTensionTool] }],
        },
        callbacks: {
          onopen: () => {
            console.log("Gemini Live Connected");
            setStatus('connected');
            startVideoStreaming(sessionPromise);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Handle Tool Calls
            if (msg.toolCall) {
              for (const call of msg.toolCall.functionCalls) {
                if (call.name === 'updateTension') {
                  const { tension, reason } = call.args as any;
                  onTensionUpdate(tension, reason);
                  setCurrentGesture(`${reason} (${(tension * 100).toFixed(0)}%)`);
                  
                  // Respond to tool call
                  sessionPromise.then(session => {
                    session.sendToolResponse({
                        functionResponses: {
                            id: call.id,
                            name: call.name,
                            response: { result: "OK" }
                        }
                    });
                  });
                }
              }
            }
          },
          onclose: () => {
            console.log("Gemini Live Closed");
            setStatus('idle');
            stopVideoStreaming();
          },
          onerror: (err) => {
            console.error("Gemini Live Error", err);
            setStatus('error');
            stopVideoStreaming();
          }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error(e);
      setStatus('error');
    }
  };

  const startVideoStreaming = (sessionPromise: Promise<any>) => {
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);

    // Create a canvas for resizing frames
    if (!videoCanvasRef.current) {
        videoCanvasRef.current = document.createElement('canvas');
        videoCanvasRef.current.width = 320; // Low res for speed
        videoCanvasRef.current.height = 240;
    }
    const canvas = videoCanvasRef.current;
    const ctx = canvas.getContext('2d');

    // Stream frames at ~2 FPS (every 500ms)
    frameIntervalRef.current = window.setInterval(() => {
        if (!webcamRef.current || !webcamRef.current.video || !ctx) return;
        
        const video = webcamRef.current.video;
        if (video.readyState !== 4) return;

        // Draw video to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64
        const base64 = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
        
        // Send to Gemini
        sessionPromise.then(session => {
             session.sendRealtimeInput({
                media: {
                    mimeType: 'image/jpeg',
                    data: base64
                }
             });
        }).catch(err => {
            console.error("Failed to send frame", err);
        });

    }, 500);
  };

  const stopVideoStreaming = () => {
    if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
    }
  };

  const toggleSession = () => {
    if (isActive) {
      // Clean up
      if (sessionRef.current) {
         // session.close() is not always directly exposed on the promise, 
         // but usually we can just stop sending and let it timeout or refresh page.
         // Ideally the SDK exposes a close method on the resolved session.
         sessionRef.current.then((s: any) => s.close && s.close());
      }
      stopVideoStreaming();
      setIsActive(false);
      setStatus('idle');
    } else {
      setIsActive(true);
      connectToGemini();
    }
  };

  return (
    <div className="absolute top-4 right-4 z-50 flex flex-col items-end gap-2">
      <div className="bg-black/80 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-2xl w-64">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BrainCircuit className={`w-5 h-5 ${status === 'connected' ? 'text-green-400' : 'text-gray-400'}`} />
            <span className="font-semibold text-sm">AI Vision Control</span>
          </div>
          <button 
            onClick={toggleSession}
            className={`p-2 rounded-full transition-colors ${isActive ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'}`}
          >
            {isActive ? <CameraOff size={18} /> : <Camera size={18} />}
          </button>
        </div>

        {/* Webcam Preview (Small) */}
        <div className="relative rounded-lg overflow-hidden bg-black aspect-video mb-3 border border-white/5">
            {isActive ? (
                <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ width: 320, height: 240, facingMode: "user" }}
                    className="w-full h-full object-cover opacity-80"
                />
            ) : (
                <div className="flex items-center justify-center h-full text-gray-500 text-xs">
                    Camera Off
                </div>
            )}
            {status === 'connecting' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                </div>
            )}
        </div>

        {/* Status Text */}
        <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-400">
                <span>Status</span>
                <span className={status === 'connected' ? 'text-green-400' : 'text-yellow-400'}>{status}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-400">
                <span>Gesture</span>
                <span className="text-blue-300 max-w-[120px] truncate">{currentGesture}</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default GeminiLiveManager;
