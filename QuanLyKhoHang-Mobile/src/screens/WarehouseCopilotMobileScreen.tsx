import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  Platform,
  Vibration,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { copilotMobileApi, CopilotChatResponse } from '../api/copilotMobileApi';

interface Props {
  onBack: () => void;
}

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenText?: string;
  actionType?: string;
  actionData?: any;
  toolExecutions?: any[];
  time: string;
}

const VOICE_CHIPS = [
  'Kiểm tra vị trí kệ hàng của mã SP-002',
  'Kho còn bao nhiêu cái iPhone 15 Pro Max màu titan?',
  'Kiểm tra máy có IMEI 358912345678901 xem lịch sử thế nào?',
  'Những mặt hàng nào đang sắp hết?',
  'Tình hình nhập xuất tháng này thế nào? Đã chốt sổ chưa?',
  'Tạo phiếu xuất cho khách Viettel Post gồm 5 máy iPhone 15 và 10 sạc 20W',
  'Tại sao tôi không xuất được đơn PXK-001?',
];

export default function WarehouseCopilotMobileScreen({ onBack }: Props) {
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: '1',
      role: 'assistant',
      text:
        'Xin chào! Tôi là **Warehouse Copilot** — Trợ lý Giọng nói Rảnh tay cho nhân viên kho.\n\nKhi bạn đang bận bốc dỡ hàng hóa hoặc kiểm đếm pallet, chỉ cần chạm nút Micro để hỏi vị trí kệ, tra cứu tồn kho, truy vết IMEI hoặc yêu cầu tạo dự thảo phiếu xuất.',
      spokenText:
        'Xin chào, tôi là Warehouse Copilot. Bạn có thể bấm nút mic để hỏi vị trí kệ hàng hoặc tồn kho bất kỳ lúc nào.',
      time: 'Vừa xong',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const scrollViewRef = useRef<any>(null);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  // Text to speech for mobile / web
  const speakText = (text: string) => {
    if (!autoSpeak) return;

    if (Platform.OS === 'web' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#`_\[\]()]/g, '').trim();
      if (!clean) return;

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'vi-VN';
      utterance.rate = 1.05;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputText;
    if (!query.trim() || isLoading) return;

    if (Platform.OS !== 'web') {
      Vibration.vibrate(30);
    }

    const newMsg: MessageItem = {
      id: Date.now().toString(),
      role: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const res: CopilotChatResponse = await copilotMobileApi.chat(query.trim());

      const aiMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: res.replyText || 'Đã xử lý thông tin.',
        spokenText: res.spokenText,
        actionType: res.actionType,
        actionData: res.actionData,
        toolExecutions: res.toolExecutions,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);

      if (res.spokenText) {
        speakText(res.spokenText);
      }
    } catch (err: any) {
      const errMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: '⚠️ Không thể kết nối với máy chủ AI: ' + (err.message || 'Kiểm tra IP backend'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicrophoneTap = () => {
    if (Platform.OS === 'web') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        if (isListening) {
          setIsListening(false);
          return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'vi-VN';
        recognition.onstart = () => setIsListening(true);
        recognition.onresult = (event: any) => {
          setIsListening(false);
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            handleSendMessage(transcript);
          }
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        recognition.start();
        return;
      }
    }

    // Fallback or demo prompt on mobile
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
      handleSendMessage('Kho còn bao nhiêu cái iPhone 15 Pro Max màu titan?');
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#f8fafc" />
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle}>Warehouse Copilot</Text>
            <View style={styles.badgeOnline}>
              <View style={styles.pulseDot} />
              <Text style={styles.badgeOnlineText}>RẢNH TAY</Text>
            </View>
          </View>
          <Text style={styles.headerSub}>Trợ lý Giọng nói Kho Thông Minh</Text>
        </View>

        <TouchableOpacity
          style={[styles.ttsButton, autoSpeak && styles.ttsButtonActive]}
          onPress={() => {
            if (autoSpeak && Platform.OS === 'web' && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel();
            }
            setAutoSpeak(!autoSpeak);
          }}
          activeOpacity={0.7}
        >
          <Ionicons
            name={autoSpeak ? 'volume-high' : 'volume-mute'}
            size={20}
            color={autoSpeak ? '#38bdf8' : '#64748b'}
          />
        </TouchableOpacity>
      </View>

      {/* QUICK VOICE CHIPS */}
      <View style={styles.chipsSection}>
        <Text style={styles.chipsLabel}>CHỌN NHANH LỆNH BỐC DỠ HÀNG:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {VOICE_CHIPS.map((chip, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.chipButton}
              onPress={() => handleSendMessage(chip)}
              activeOpacity={0.75}
            >
              <MaterialCommunityIcons name="microphone-outline" size={14} color="#38bdf8" />
              <Text style={styles.chipText}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* MESSAGES LIST */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.messageWrap,
              msg.role === 'user' ? styles.userWrap : styles.assistantWrap,
            ]}
          >
            <View
              style={[
                styles.bubble,
                msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              {/* Tool Execution Chip */}
              {msg.toolExecutions && msg.toolExecutions.length > 0 && (
                <View style={styles.toolList}>
                  {msg.toolExecutions.map((t, i) => (
                    <View key={i} style={styles.toolChip}>
                      <MaterialCommunityIcons name="wrench-outline" size={12} color="#818cf8" />
                      <Text style={styles.toolChipText}>{t.toolName}</Text>
                    </View>
                  ))}
                </View>
              )}

              <Text style={msg.role === 'user' ? styles.userText : styles.assistantText}>
                {msg.text}
              </Text>

              {/* Action Card for Draft Goods Issue */}
              {msg.actionType === 'DRAFT_GOODS_ISSUE' && msg.actionData && (
                <View style={styles.draftCard}>
                  <View style={styles.draftCardHeader}>
                    <Text style={styles.draftCardTitle}>
                      Mã: {msg.actionData.receiptCode}
                    </Text>
                    <View style={styles.draftCardBadge}>
                      <Text style={styles.draftCardBadgeText}>DỰ THẢO</Text>
                    </View>
                  </View>
                  <Text style={styles.draftCardSub}>
                    Khách: {msg.actionData.recipient} ({msg.actionData.items?.length || 0} mục)
                  </Text>
                  <View style={styles.draftCardAction}>
                    <Text style={styles.draftCardActionText}>
                      ĐÃ ĐỒNG BỘ VÀO HỆ THỐNG XUẤT KHO
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <Text style={styles.timeText}>{msg.time}</Text>
          </View>
        ))}

        {isLoading && (
          <View style={styles.loadingBubble}>
            <ActivityIndicator size="small" color="#38bdf8" />
            <Text style={styles.loadingText}>Copilot đang gọi hàm và tính toán...</Text>
          </View>
        )}
      </ScrollView>

      {/* HANDS-FREE VOICE HERO CONTROLLER */}
      <View style={styles.voiceHeroContainer}>
        <TouchableOpacity
          style={[styles.bigMicButton, isListening && styles.bigMicButtonActive]}
          onPress={handleMicrophoneTap}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name={isListening ? 'waveform' : 'microphone'}
            size={36}
            color="#ffffff"
          />
        </TouchableOpacity>
        <Text style={styles.micHintText}>
          {isListening
            ? 'Đang lắng nghe câu lệnh... Hãy nói lệnh kho'
            : 'Chạm mic để ra lệnh rảnh tay (STT & TTS)'}
        </Text>
      </View>

      {/* INPUT FORM (OPTIONAL TYPING) */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Nhập câu hỏi hoặc lệnh kho..."
          placeholderTextColor="#64748b"
          returnKeyType="send"
          onSubmitEditing={() => handleSendMessage()}
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={() => handleSendMessage()}
          disabled={!inputText.trim() || isLoading}
          activeOpacity={0.7}
        >
          <Ionicons name="send" size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1120',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backButton: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleBox: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#ffffff',
    marginRight: 8,
  },
  badgeOnline: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 4,
  },
  badgeOnlineText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#34d399',
  },
  headerSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  ttsButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#1e293b',
  },
  ttsButtonActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  chipsSection: {
    paddingVertical: 8,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  chipsLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  chipsScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipText: {
    fontSize: 11,
    color: '#cbd5e1',
    marginLeft: 6,
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 24,
  },
  messageWrap: {
    marginBottom: 14,
    maxWidth: '88%',
  },
  userWrap: {
    alignSelf: 'flex-end',
  },
  assistantWrap: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderBottomLeftRadius: 4,
  },
  userText: {
    fontSize: 13,
    color: '#ffffff',
    lineHeight: 18,
  },
  assistantText: {
    fontSize: 13,
    color: '#e2e8f0',
    lineHeight: 19,
  },
  timeText: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  toolList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  toolChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#a5b4fc',
    marginLeft: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  draftCard: {
    marginTop: 10,
    backgroundColor: '#0f172a',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4338ca',
  },
  draftCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  draftCardTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#818cf8',
  },
  draftCardBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  draftCardBadgeText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#fbbf24',
  },
  draftCardSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 6,
  },
  draftCardAction: {
    backgroundColor: '#1e1b4b',
    paddingVertical: 5,
    borderRadius: 6,
    alignItems: 'center',
  },
  draftCardActionText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#38bdf8',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#334155',
  },
  loadingText: {
    fontSize: 12,
    color: '#94a3b8',
    marginLeft: 8,
  },
  voiceHeroContainer: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  bigMicButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  bigMicButtonActive: {
    backgroundColor: '#e11d48',
    transform: [{ scale: 1.1 }],
  },
  micHintText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#0b1120',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#334155',
    marginRight: 8,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#334155',
  },
});
