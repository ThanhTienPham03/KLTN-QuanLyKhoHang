import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  RotateCcw,
  Boxes,
  Database,
  Building2,
  FileText,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Maximize2,
  Minimize2,
  GripVertical,
} from 'lucide-react';
import { copilotApi, CopilotChatResponse, CopilotToolExecution } from '../../api/copilotApi';
import { useNavigate } from 'react-router-dom';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  spokenText?: string;
  actionType?: string;
  actionData?: any;
  toolExecutions?: CopilotToolExecution[];
  timestamp: string;
}

const DEFAULT_SUGGESTIONS = [
  'Kho còn bao nhiêu cái iPhone 15 Pro Max màu titan?',
  'Kiểm tra máy có IMEI 358912345678901 xem lịch sử thế nào?',
  'Tình hình nhập xuất tháng này thế nào? Đã chốt sổ chưa?',
  'Những mặt hàng nào đang sắp hết?',
  'Gợi ý số lượng đặt hàng kinh tế (EOQ) cho Chuột Logitech',
  'Tạo phiếu xuất cho khách Viettel Post gồm 5 máy iPhone 15 và 10 sạc 20W',
  'Tại sao tôi không xuất được đơn PXK-001?',
];

export default function WarehouseCopilot() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isDocked, setIsDocked] = useState(false); // Docked side-panel vs Floating card
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Xin chào! Tôi là Trợ lý Điều hành Kho (Warehouse Copilot) tích hợp trong hệ thống TechWMS Pro.\n\nTôi kết nối trực tiếp với cơ sở dữ liệu kho vận để hỗ trợ kiểm tra tồn kho theo thời gian thực, truy vết nguồn gốc IMEI/Serial, rà soát định mức an toàn, đề xuất số lượng đặt hàng tối ưu (EOQ) và tự động lập dự thảo phiếu xuất kho.',
      spokenText:
        'Xin chào, tôi là Trợ lý Điều hành Kho. Tôi sẵn sàng hỗ trợ nghiệp vụ kho của bạn.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);

  // Floating trigger button position & drag state (persisted)
  const [btnPos, setBtnPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('techwms_copilot_btn_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return {
            x: Math.min(Math.max(10, parsed.x), window.innerWidth - 130),
            y: Math.min(Math.max(10, parsed.y), window.innerHeight - 60),
          };
        }
      }
    } catch (_) {}
    return null;
  });

  // Chat window position (when floating & moved)
  const [windowPos, setWindowPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('techwms_copilot_window_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return {
            x: Math.min(Math.max(10, parsed.x), window.innerWidth - 300),
            y: Math.min(Math.max(10, parsed.y), window.innerHeight - 200),
          };
        }
      }
    } catch (_) {}
    return null;
  });

  const [isDraggingBtn, setIsDraggingBtn] = useState(false);
  const [isDraggingWindow, setIsDraggingWindow] = useState(false);

  const isDraggingBtnRef = useRef(false);
  const dragBtnStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const modalRef = useRef<HTMLDivElement>(null);
  const isDraggingWindowRef = useRef(false);
  const dragWindowStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  // Global Pointer Events for smooth mouse/touch dragging
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      // 1. Drag button
      if (isDraggingBtnRef.current) {
        const dx = e.clientX - dragBtnStartRef.current.startX;
        const dy = e.clientY - dragBtnStartRef.current.startY;
        if (!dragBtnStartRef.current.moved && Math.hypot(dx, dy) > 4) {
          dragBtnStartRef.current.moved = true;
          setIsDraggingBtn(true);
        }
        if (dragBtnStartRef.current.moved) {
          const newX = Math.min(Math.max(10, dragBtnStartRef.current.origX + dx), window.innerWidth - 130);
          const newY = Math.min(Math.max(10, dragBtnStartRef.current.origY + dy), window.innerHeight - 55);
          setBtnPos({ x: newX, y: newY });
        }
      }

      // 2. Drag window (when !isDocked)
      if (isDraggingWindowRef.current && modalRef.current) {
        const dx = e.clientX - dragWindowStartRef.current.startX;
        const dy = e.clientY - dragWindowStartRef.current.startY;
        if (!dragWindowStartRef.current.moved && Math.hypot(dx, dy) > 4) {
          dragWindowStartRef.current.moved = true;
          setIsDraggingWindow(true);
        }
        if (dragWindowStartRef.current.moved) {
          const modalWidth = modalRef.current.offsetWidth || 500;
          const modalHeight = modalRef.current.offsetHeight || 650;
          const newX = Math.min(Math.max(10, dragWindowStartRef.current.origX + dx), window.innerWidth - modalWidth - 10);
          const newY = Math.min(Math.max(10, dragWindowStartRef.current.origY + dy), window.innerHeight - modalHeight - 10);
          setWindowPos({ x: newX, y: newY });
        }
      }
    };

    const handlePointerUp = () => {
      if (isDraggingBtnRef.current) {
        if (dragBtnStartRef.current.moved) {
          setBtnPos((curr) => {
            if (curr) {
              try {
                localStorage.setItem('techwms_copilot_btn_pos', JSON.stringify(curr));
              } catch (_) {}
            }
            return curr;
          });
        }
        isDraggingBtnRef.current = false;
        setIsDraggingBtn(false);
      }

      if (isDraggingWindowRef.current) {
        if (dragWindowStartRef.current.moved) {
          setWindowPos((curr) => {
            if (curr) {
              try {
                localStorage.setItem('techwms_copilot_window_pos', JSON.stringify(curr));
              } catch (_) {}
            }
            return curr;
          });
        }
        isDraggingWindowRef.current = false;
        setIsDraggingWindow(false);
      }
    };

    const handleResize = () => {
      setBtnPos((prev) => {
        if (!prev) return null;
        return {
          x: Math.min(prev.x, window.innerWidth - 130),
          y: Math.min(prev.y, window.innerHeight - 60),
        };
      });
      setWindowPos((prev) => {
        if (!prev) return null;
        return {
          x: Math.min(prev.x, Math.max(10, window.innerWidth - 450)),
          y: Math.min(prev.y, Math.max(10, window.innerHeight - 300)),
        };
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleBtnPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    dragBtnStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    isDraggingBtnRef.current = true;
  };

  const handleBtnClick = (e: React.MouseEvent) => {
    if (dragBtnStartRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    setIsOpen(true);
  };

  const handleHeaderPointerDown = (e: React.PointerEvent) => {
    if (isDocked) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.button !== 0) return;
    if (!modalRef.current) return;

    const rect = modalRef.current.getBoundingClientRect();
    dragWindowStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    isDraggingWindowRef.current = true;
  };

  const handleHeaderDoubleClick = () => {
    if (isDocked) return;
    // Reset window position to default bottom-right
    setWindowPos(null);
    try {
      localStorage.removeItem('techwms_copilot_window_pos');
    } catch (_) {}
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Keyboard shortcut Ctrl+J / Cmd+J
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initialize SpeechRecognition if available
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'vi-VN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInput(transcript);
          handleSend(transcript);
        }
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, []);

  // Text-to-Speech
  const speakText = useCallback(
    (text: string) => {
      if (!voiceOutputEnabled || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const cleanText = text
        .replace(/[🟢✅⏳🏷️💵📍📦🔍📊📈⚠️💡📝👉🚫*#`_\[\]()]/g, '')
        .trim();
      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'vi-VN';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    },
    [voiceOutputEnabled]
  );

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Trình duyệt chưa kích hoạt Web Speech API.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      window.speechSynthesis.cancel();
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Lỗi nhận diện giọng nói:', err);
      }
    }
  };

  const handleSend = async (customText?: string) => {
    const textToSend = customText !== undefined ? customText : input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res: CopilotChatResponse = await copilotApi.chat(textToSend.trim(), historyPayload);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.replyText || 'Đã ghi nhận yêu cầu.',
        spokenText: res.spokenText,
        actionType: res.actionType,
        actionData: res.actionData,
        toolExecutions: res.toolExecutions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (res.suggestions && res.suggestions.length > 0) {
        setSuggestions(res.suggestions);
      }

      if (res.spokenText) {
        speakText(res.spokenText);
      }
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          'Không thể kết nối đến máy chủ kho vận: ' +
          (err.message || 'Vui lòng kiểm tra lại dịch vụ Backend.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDraftExport = (draftData: any) => {
    try {
      sessionStorage.setItem('techwms_pending_draft_issue', JSON.stringify(draftData));
    } catch {
      // ignore storage quota errors
    }
    navigate('/export');
    window.dispatchEvent(
      new CustomEvent('techwms_apply_draft_issue', {
        detail: draftData,
      })
    );
  };

  const handleOpenReorder = () => {
    navigate('/import');
  };

  const handleClearHistory = () => {
    window.speechSynthesis.cancel();
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Đã làm mới phiên hội thoại điều hành kho. Bạn cần hỗ trợ tra cứu nghiệp vụ gì?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <>
      {/* ================= DRAGGABLE LAUNCH TRIGGER ================= */}
      {!isOpen && (
        <button
          type="button"
          onPointerDown={handleBtnPointerDown}
          onClick={handleBtnClick}
          style={
            btnPos
              ? {
                  left: `${btnPos.x}px`,
                  top: `${btnPos.y}px`,
                  right: 'auto',
                  transform: 'none',
                }
              : {
                  right: 0,
                  top: '55%',
                  transform: 'translateY(-50%)',
                }
          }
          className={`fixed z-40 flex items-center space-x-2 pl-2 pr-2.5 py-2 bg-white/95 hover:bg-slate-50 text-slate-800 shadow-md hover:shadow-xl border border-slate-200 transition-shadow duration-150 cursor-grab active:cursor-grabbing select-none group touch-none ${
            !btnPos || btnPos.x > (typeof window !== 'undefined' ? window.innerWidth - 145 : 1000)
              ? 'rounded-l-xl border-r-0'
              : 'rounded-xl'
          } ${isDraggingBtn ? 'ring-2 ring-blue-500 shadow-xl opacity-95' : 'active:scale-95'}`}
          title="Kéo chuột để di chuyển vị trí • Bấm để mở Trợ lý Kho (Ctrl + J)"
        >
          <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
          <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm shrink-0">
            W
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs font-semibold text-slate-800 leading-tight">Trợ lý Kho</span>
            <span className="text-[10px] text-slate-500 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block mr-1" />
              <span>Sẵn sàng</span>
            </span>
          </div>
          <kbd className="hidden sm:inline-block ml-0.5 text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">
            Ctrl+J
          </kbd>
        </button>
      )}

      {/* ================= NATIVE ENTERPRISE WORKSPACE PANEL / DRAWER ================= */}
      {isOpen && (
        <div
          ref={modalRef}
          style={
            !isDocked && windowPos
              ? {
                  left: `${windowPos.x}px`,
                  top: `${windowPos.y}px`,
                  right: 'auto',
                  bottom: 'auto',
                }
              : undefined
          }
          className={`fixed z-50 flex flex-col bg-white border border-slate-200 shadow-2xl transition-all ${
            isDraggingWindow ? 'duration-0 select-none shadow-3xl ring-2 ring-blue-500/40' : 'duration-200'
          } ease-in-out ${
            isDocked
              ? 'top-0 right-0 h-full w-full sm:w-[500px] md:w-[540px] border-l border-slate-200 rounded-none'
              : 'bottom-4 right-4 sm:bottom-6 sm:right-6 w-[96vw] sm:w-[500px] md:w-[520px] h-[86vh] sm:h-[700px] max-h-[92vh] rounded-2xl overflow-hidden'
          }`}
        >
          {/* HEADER - CLEAN ENTERPRISE ERP STYLE */}
          <div
            onPointerDown={handleHeaderPointerDown}
            onDoubleClick={handleHeaderDoubleClick}
            className={`flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200 shrink-0 select-none ${
              !isDocked ? 'cursor-move' : ''
            }`}
            title={!isDocked ? 'Kéo để di chuyển cửa sổ • Nhấp đúp để đặt lại vị trí' : undefined}
          >
            <div className="flex items-center space-x-2.5">
              {!isDocked && (
                <GripVertical className="w-4 h-4 text-slate-400 -ml-1.5 hidden sm:block shrink-0" />
              )}
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm shrink-0">
                WMS
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-xs font-bold text-slate-900 tracking-tight">
                    Trợ Lý Điều Hành Kho
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
                    Trực tuyến
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-normal">
                  Hệ thống TechWMS Pro • Kết nối trực tiếp CSDL
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1 text-slate-500">
              {/* Reset History */}
              <button
                onClick={handleClearHistory}
                className="p-1.5 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Làm mới phiên hội thoại"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* TTS Voice Toggle */}
              <button
                onClick={() => {
                  if (voiceOutputEnabled) window.speechSynthesis.cancel();
                  setVoiceOutputEnabled(!voiceOutputEnabled);
                }}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  voiceOutputEnabled ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:bg-slate-100'
                }`}
                title={voiceOutputEnabled ? 'Tắt đọc âm thanh' : 'Bật đọc âm thanh'}
              >
                {voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Dock / Float Toggle */}
              <button
                onClick={() => setIsDocked(!isDocked)}
                className="p-1.5 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer hidden sm:inline-flex"
                title={isDocked ? 'Chuyển về dạng cửa sổ nổi' : 'Cố định thanh bên (Side Drawer)'}
              >
                {isDocked ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close */}
              <button
                onClick={() => {
                  window.speechSynthesis.cancel();
                  setIsOpen(false);
                }}
                className="p-1.5 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Đóng bảng điều khiển"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* CHAT MESSAGES BODY */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/70 scrollbar-thin scrollbar-thumb-slate-300">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm shadow-sm font-medium'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {/* SUBTLE AUDIT BADGE */}
                  {msg.toolExecutions && msg.toolExecutions.length > 0 && (
                    <div className="mb-2 pb-2 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="flex items-center space-x-1.5 text-slate-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Đối soát dữ liệu hệ thống thực tế ({msg.timestamp})</span>
                      </span>
                    </div>
                  )}

                  {/* SPECIALIZED ERP METRIC CARD: INVENTORY QUERY */}
                  {msg.actionType === 'INVENTORY_QUERY' && msg.actionData ? (
                    <div className="space-y-3">
                      <div>
                        <span className="text-[11px] text-slate-500 font-medium block">
                          Tồn kho hiện tại của:
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          {msg.actionData.name}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            ({msg.actionData.sku})
                          </span>
                        </h4>
                      </div>

                      {/* 3-KPI Metric Box */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                          <span className="text-[10px] text-slate-500 block uppercase tracking-wider font-medium">
                            Tổng tồn kho
                          </span>
                          <span className="text-base font-bold text-slate-900 block mt-0.5">
                            {msg.actionData.totalStock}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              {msg.actionData.unit || 'Cái'}
                            </span>
                          </span>
                        </div>

                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-center">
                          <span className="text-[10px] text-emerald-700 block uppercase tracking-wider font-semibold">
                            Có thể xuất
                          </span>
                          <span className="text-base font-bold text-emerald-700 block mt-0.5">
                            {msg.actionData.availableStock}{' '}
                            <span className="text-xs font-normal text-emerald-600">
                              {msg.actionData.unit || 'Cái'}
                            </span>
                          </span>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                          <span className="text-[10px] text-slate-500 block uppercase tracking-wider font-medium">
                            Chờ xuất
                          </span>
                          <span className="text-base font-bold text-slate-700 block mt-0.5">
                            {msg.actionData.pendingExport || 0}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              {msg.actionData.unit || 'Cái'}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Detail Table */}
                      <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/50 space-y-1.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Đơn giá niêm yết:</span>
                          <span className="font-semibold text-slate-800">
                            {msg.actionData.unitPrice
                              ? Number(msg.actionData.unitPrice).toLocaleString('vi-VN') + ' VNĐ'
                              : 'Theo phiếu nhập'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Vị trí lưu kho:</span>
                          <span className="font-medium text-slate-700">Khu vực Zone A (Kệ PRD)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Trạng thái kho:</span>
                          <span className="text-emerald-700 font-semibold">
                            {msg.actionData.availableStock > 0 ? 'Sẵn sàng xuất kho' : 'Tạm hết hàng khả dụng'}
                          </span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center space-x-2 pt-1">
                        <button
                          onClick={() => {
                            const draft = {
                              recipient: 'Khách hàng',
                              receiptCode: 'PXK-DRAFT-' + Date.now().toString().slice(-4),
                              note: 'Lập dự thảo từ Trợ lý Kho',
                              items: [
                                {
                                  productId: msg.actionData.productId,
                                  sku: msg.actionData.sku || msg.actionData.productCode,
                                  productName: msg.actionData.name,
                                  requestedQty: 1,
                                  availableStock: msg.actionData.availableStock,
                                  isAvailable: msg.actionData.availableStock >= 1,
                                },
                              ],
                            };
                            handleOpenDraftExport(draft);
                          }}
                          className="flex-1 py-1.5 px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-xs flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Lập dự thảo xuất kho</span>
                        </button>

                        <button
                          onClick={handleOpenReorder}
                          className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium text-xs flex items-center space-x-1 transition-colors cursor-pointer"
                          title="Tới phân hệ Nhập kho"
                        >
                          <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                          <span>Đề xuất nhập</span>
                        </button>
                      </div>
                    </div>
                  ) : msg.actionType === 'SERIAL_TRACE' && msg.actionData ? (
                    /* SPECIALIZED ERP CARD: SERIAL TRACE */
                    <div className="space-y-3">
                      <div>
                        <span className="text-[11px] text-slate-500 font-medium block">
                          Kết quả truy vết thiết bị:
                        </span>
                        <div className="flex items-center space-x-2 mt-0.5">
                          <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-900">
                            {msg.actionData.serialNumber}
                          </span>
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-semibold">
                            Sẵn sàng xuất kho
                          </span>
                        </div>
                      </div>

                      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/50 space-y-1.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Sản phẩm:</span>
                          <span className="font-semibold text-slate-800">
                            {msg.actionData.productName} ({msg.actionData.productCode})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Nhà cung cấp:</span>
                          <span className="font-medium text-slate-800">
                            {msg.actionData.supplierName || 'Không xác định'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Chứng từ nhập kho:</span>
                          <span className="font-mono text-slate-700">
                            {msg.actionData.receiptCode || 'PNK-SYSTEM'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Người phê duyệt:</span>
                          <span className="font-medium text-slate-800">
                            {msg.actionData.receiptConfirmedBy || 'Quản trị Viên Kho'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* STANDARD ENTERPRISE TEXT MESSAGE */
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {renderEnterpriseFormattedText(msg.content)}
                    </div>
                  )}

                  {/* SPECIALIZED ERP CARD: DRAFT GOODS ISSUE */}
                  {msg.actionType === 'DRAFT_GOODS_ISSUE' && msg.actionData && (
                    <div className="mt-3 bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <div className="flex items-center space-x-1.5">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <span className="font-bold text-slate-900 text-xs">
                            Dự Thảo Phiếu Xuất: {msg.actionData.receiptCode}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[10px] font-semibold">
                          Chờ phê duyệt
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">Đơn vị nhận hàng:</span>
                          <span className="font-semibold text-slate-800">
                            {msg.actionData.recipient}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Quy mô hàng hóa:</span>
                          <span className="font-semibold text-slate-800">
                            {msg.actionData.items?.length || 0} danh mục
                          </span>
                        </div>
                      </div>

                      {/* Items table */}
                      {msg.actionData.items && msg.actionData.items.length > 0 && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                          <table className="w-full text-[11px] text-left">
                            <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                              <tr>
                                <th className="py-1.5 px-2">Mặt hàng</th>
                                <th className="py-1.5 px-2 text-center">Yêu cầu</th>
                                <th className="py-1.5 px-2 text-center">Có sẵn</th>
                                <th className="py-1.5 px-2 text-right">Tình trạng</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {msg.actionData.items.map((item: any, iIdx: number) => (
                                <tr key={iIdx}>
                                  <td className="py-1.5 px-2 font-medium text-slate-800">
                                    {item.productName}
                                  </td>
                                  <td className="py-1.5 px-2 text-center font-bold">
                                    {item.requestedQty}
                                  </td>
                                  <td className="py-1.5 px-2 text-center text-slate-600">
                                    {item.availableStock}
                                  </td>
                                  <td className="py-1.5 px-2 text-right">
                                    <span
                                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        item.isAvailable
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-rose-50 text-rose-700'
                                      }`}
                                    >
                                      {item.isAvailable ? 'Đủ hàng' : 'Thiếu hàng'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <button
                        onClick={() => handleOpenDraftExport(msg.actionData)}
                        className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-colors cursor-pointer active:scale-95"
                      >
                        <span>Xem & Xác nhận duyệt phiếu xuất</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </div>
                  )}

                  {/* SPECIALIZED ERP CARD: REORDER / EOQ ALERT */}
                  {(msg.actionType === 'REORDER_SUGGESTION' || msg.actionType === 'LOW_STOCK_ALERT') && (
                    <div className="mt-3 bg-amber-50/70 rounded-xl border border-amber-200 p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-900 flex items-center">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mr-1.5" />
                          Đề Xuất Kế Hoạch Cung Ứng
                        </span>
                        <span className="text-[10px] font-medium text-amber-800">
                          Định mức an toàn
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-800">
                        Hệ thống đối soát dữ liệu xuất 30 ngày qua và tính toán số lượng đặt hàng kinh tế (EOQ).
                      </p>
                      <button
                        onClick={handleOpenReorder}
                        className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer active:scale-95"
                      >
                        <span>Tạo dự thảo phiếu nhập kho</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center space-x-2 text-slate-600 text-xs py-2 px-3.5 bg-white rounded-xl w-fit border border-slate-200 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                <span>Đang truy vấn cơ sở dữ liệu kho...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* QUICK ERP COMMAND SHORTCUTS */}
          <div className="px-4 py-2 bg-white border-t border-slate-200 shrink-0">
            <div className="text-[11px] font-medium text-slate-500 mb-1.5 flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mr-1.5" />
              Truy vấn nhanh theo nghiệp vụ:
            </div>
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
              {suggestions.slice(0, 5).map((sugg, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(sugg)}
                  className="text-[11px] whitespace-nowrap bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 px-3 py-1 rounded-lg transition-colors cursor-pointer font-medium"
                >
                  {sugg}
                </button>
              ))}
            </div>
          </div>

          {/* CLEAN ERP INPUT BAR */}
          <div className="p-3 bg-white border-t border-slate-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center space-x-2"
            >
              {/* Push-to-Talk Mic button */}
              <button
                type="button"
                onClick={toggleListening}
                className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-rose-50 text-rose-600 border-rose-300 animate-pulse'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
                title={isListening ? 'Đang nhận dạng... Bấm để dừng' : 'Bấm để nói (Voice Input)'}
              >
                {isListening ? <Mic className="w-4 h-4 text-rose-600" /> : <MicOff className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening
                    ? 'Đang nghe câu lệnh kho...'
                    : 'Nhập câu hỏi hoặc lệnh kho (ví dụ: "Kho còn bao nhiêu iPhone 15?")...'
                }
                disabled={isLoading}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-xl transition-colors shadow-sm cursor-pointer shrink-0"
                title="Gửi yêu cầu"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Clean ERP typography renderer: Clean bold, clean spec code, no messy symbols
 */
function renderEnterpriseFormattedText(text: string) {
  const parts = text.split('\n');
  return parts.map((line, lIdx) => {
    let cleanLine = line;

    // Clean up excessive emojis if any remain from raw responses
    cleanLine = cleanLine
      .replace(/[🟢✅⏳🏷️💵📍📦🔍📊📈⚠️💡📝👉🚫]/g, '')
      .trim();

    return (
      <React.Fragment key={lIdx}>
        <span dangerouslySetInnerHTML={{ __html: parseEnterpriseMarkdown(cleanLine) }} />
        {lIdx < parts.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseEnterpriseMarkdown(str: string): string {
  const escaped = escapeHtml(str);
  return escaped
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/\*(.*?)\*/g, '<span class="text-slate-600 italic">$1</span>')
    .replace(
      /`([^`]+)`/g,
      '<code class="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded font-mono text-[11px] border border-slate-200">$1</code>'
    );
}
