import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import Icon from 'react-native-vector-icons/Feather';
import { chatAPI, openCustomerChat } from '../../services/api';
import { getData, STORAGE_KEYS } from '../../storage/asyncStorage';

export type InboxRouteParams = {
  customerId?: string;
  customerName?: string;
  orderCode?: string;
  conversationId?: string;
  autoMessage?: string;
};

type ConversationRow = {
  id: string;
  conversationId: string;
  participantId: string;
  participantName: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  orderId?: string;
};

type MessageRow = {
  id: string;
  senderId: string;
  text: string;
  time: string;
  isMe: boolean;
};

function formatListTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    if (sameDay) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

const MessagesScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const params: InboxRouteParams = route.params || {};

  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selected, setSelected] = useState<ConversationRow | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [inputText, setInputText] = useState('');
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const lastDeepLinkKeyRef = useRef<string | null>(null);

  useEffect(() => {
    (async () => {
      const user = await getData(STORAGE_KEYS.USER_INFO);
      if (user?.id) setMyUserId(String(user.id));
    })();
  }, []);

  const loadInbox = useCallback(async () => {
    setLoadingInbox(true);
    try {
      const res = await chatAPI.getConversations();
      if (res.success && Array.isArray(res.data)) {
        setConversations(
          res.data.map((c: any) => ({
            id: String(c.id),
            conversationId: c.conversationId || '',
            participantId: String(c.participantId),
            participantName: c.participantName || 'Customer',
            lastMessage: c.lastMessage || '',
            lastMessageTime: formatListTime(c.lastMessageTime),
            unreadCount: c.unreadCount || 0,
            orderId: c.orderId,
          }))
        );
      }
    } catch (e: unknown) {
      console.log('load inbox', e);
    } finally {
      setLoadingInbox(false);
    }
  }, []);

  const loadMessages = useCallback(
    async (conversationId: string, silent = false) => {
      if (!silent) setLoadingChat(true);
      try {
        const res = await chatAPI.getMessages(conversationId, { limit: 100 });
        const uid = myUserId || (await getData(STORAGE_KEYS.USER_INFO))?.id;
        if (res.success && Array.isArray(res.data)) {
          setMessages(
            res.data.map((m: any) => ({
              id: String(m.id),
              senderId: String(m.senderId),
              text: m.text,
              time: m.time || formatListTime(m.timestamp),
              isMe: uid != null && String(m.senderId) === String(uid),
            }))
          );
        }
        await chatAPI.markRead(conversationId);
      } catch (e: unknown) {
        console.log('load messages', e);
      } finally {
        if (!silent) setLoadingChat(false);
      }
    },
    [myUserId]
  );

  const openConversation = useCallback(
    async (row: ConversationRow) => {
      setSelected(row);
      await loadMessages(row.id);
    },
    [loadMessages]
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      const run = async () => {
        const { customerId, customerName, orderCode, conversationId, autoMessage } =
          route.params || {};

        if (!customerId && !conversationId) {
          setSelected(null);
          setMessages([]);
          lastDeepLinkKeyRef.current = null;
          await loadInbox();
          return;
        }

        await loadInbox();

        const linkKey = `${customerId || ''}:${conversationId || ''}:${autoMessage || ''}`;
        if (lastDeepLinkKeyRef.current === linkKey) return;
        lastDeepLinkKeyRef.current = linkKey;

        try {
          let convId = conversationId;
          if (!convId && customerId) {
            convId = await openCustomerChat({
              customerId,
              orderCode,
              autoMessage,
            });
          }
          if (!convId || cancelled) return;

          const row: ConversationRow = {
            id: convId,
            conversationId: '',
            participantId: customerId || '',
            participantName: customerName || 'Customer',
            lastMessage: autoMessage || '',
            lastMessageTime: 'Just now',
            unreadCount: 0,
            orderId: orderCode,
          };

          setSelected(row);
          await loadMessages(convId);
          await loadInbox();
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : 'Could not open chat';
          Alert.alert('Messages', msg);
          lastDeepLinkKeyRef.current = null;
        }
      };

      run();
      return () => {
        cancelled = true;
        setSelected(null);
        setMessages([]);
        lastDeepLinkKeyRef.current = null;
      };
    }, [
      route.params?.customerId,
      route.params?.conversationId,
      route.params?.autoMessage,
      route.params?.customerName,
      route.params?.orderCode,
      loadInbox,
      loadMessages,
    ])
  );

  useEffect(() => {
    if (!selected) {
      lastDeepLinkKeyRef.current = null;
    }
  }, [selected]);

  // Subscribe to real-time messages via Firestore listener
  useEffect(() => {
    if (!selected) return;

    const unsubscribe = chatAPI.subscribeMessages(selected.id, async (data: any[]) => {
      const uid = myUserId || (await getData(STORAGE_KEYS.USER_INFO))?.id;
      setMessages(
        data.map((m: any) => ({
          id: String(m.id),
          senderId: String(m.senderId),
          text: m.text,
          time: m.time || formatListTime(m.createdAt),
          isMe: uid != null && String(m.senderId) === String(uid),
        }))
      );
      setLoadingChat(false);

      try {
        await chatAPI.markRead(selected.id);
      } catch (e) {
        console.log('Error marking as read', e);
      }
    });

    return () => unsubscribe();
  }, [selected, myUserId]);

  const handleBackToInbox = () => {
    setSelected(null);
    setMessages([]);
    navigation.setParams({
      customerId: undefined,
      customerName: undefined,
      orderCode: undefined,
      conversationId: undefined,
      autoMessage: undefined,
    });
    loadInbox();
  };

  const sendMessage = async () => {
    if (!inputText.trim() || !selected || sending) return;
    const text = inputText.trim();
    setSending(true);
    setInputText('');
    try {
      const res = await chatAPI.sendMessage(selected.id, text);
      const uid = myUserId;
      const optimistic: MessageRow = {
        id: res.data?.id || Date.now().toString(),
        senderId: uid || 'me',
        text,
        time: res.data?.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isMe: true,
      };
      setMessages(prev => [...prev, optimistic]);
      await loadMessages(selected.id, true);
      await loadInbox();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to send';
      Alert.alert('Send failed', msg);
      setInputText(text);
    } finally {
      setSending(false);
    }
  };

  const renderInboxItem = ({ item }: { item: ConversationRow }) => (
    <TouchableOpacity style={styles.inboxItem} onPress={() => openConversation(item)}>
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>{item.participantName.charAt(0)}</Text>
        {item.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>
              {item.unreadCount > 9 ? '9+' : item.unreadCount}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.inboxContent}>
        <View style={styles.inboxHeader}>
          <Text style={styles.customerName}>{item.participantName}</Text>
          <Text style={styles.timeText}>{item.lastMessageTime}</Text>
        </View>
        {item.orderId ? (
          <Text style={styles.orderTag}>Order #{item.orderId}</Text>
        ) : null}
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage || 'No messages yet'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderChatMessage = ({ item }: { item: MessageRow }) => (
    <View
      style={[
        styles.messageWrapper,
        item.isMe ? styles.myMessageWrapper : styles.customerMessageWrapper,
      ]}
    >
      <View
        style={[
          styles.messageBubble,
          item.isMe ? styles.myMessageBubble : styles.customerMessageBubble,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            item.isMe ? styles.myMessageText : styles.customerMessageText,
          ]}
        >
          {item.text}
        </Text>
      </View>
      <Text style={styles.messageTime}>{item.time}</Text>
    </View>
  );

  if (!selected) {
    return (
      <View style={styles.container}>
        <CustomHeader title="Messages" showAvatar />
        {loadingInbox ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={conversations}
            keyExtractor={item => item.id}
            renderItem={renderInboxItem}
            contentContainerStyle={styles.inboxList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="message-square" size={48} color={COLORS.gray} />
                <Text style={styles.emptyText}>No customer chats yet</Text>
                <Text style={styles.emptySubtext}>
                  Chats appear when you accept an order and contact the customer.
                </Text>
              </View>
            }
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.chatHeader}>
        <TouchableOpacity onPress={handleBackToInbox} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <View style={styles.chatAvatar}>
            <Text style={styles.chatAvatarText}>{selected.participantName.charAt(0)}</Text>
          </View>
          <View>
            <Text style={styles.chatCustomerName}>{selected.participantName}</Text>
            {selected.orderId ? (
              <Text style={styles.chatOrderId}>Order #{selected.orderId}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {loadingChat ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderChatMessage}
            contentContainerStyle={styles.chatList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => {
              /* list stays at bottom on new messages when user scrolls manually if needed */
            }}
          />
        )}

        <View style={styles.inputArea}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Type a message..."
              value={inputText}
              onChangeText={setInputText}
              multiline
              editable={!sending}
            />
            <TouchableOpacity
              style={[styles.sendButton, sending && styles.sendDisabled]}
              onPress={sendMessage}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Icon name="send" size={20} color={COLORS.white} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  inboxList: { padding: SPACING.padding },
  inboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    elevation: 2,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  avatarText: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unreadText: { fontSize: 11, fontWeight: '700', color: COLORS.white },
  inboxContent: { flex: 1 },
  inboxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  customerName: { fontSize: 16, fontWeight: '700', color: COLORS.text.primary },
  timeText: { fontSize: 12, color: COLORS.text.secondary },
  orderTag: { fontSize: 11, color: COLORS.primary, marginBottom: 2, fontWeight: '600' },
  lastMessage: { fontSize: 14, color: COLORS.text.secondary },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  emptyText: { marginTop: 16, fontSize: 16, fontWeight: '700', color: COLORS.text.primary },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.padding,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  backButton: { padding: 8 },
  chatHeaderInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatAvatarText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
  chatCustomerName: { fontSize: 17, fontWeight: '700', color: COLORS.text.primary },
  chatOrderId: { fontSize: 12, color: COLORS.text.secondary, marginTop: 2 },
  placeholder: { width: 40 },
  chatList: { padding: SPACING.padding, paddingBottom: 20, flexGrow: 1 },
  messageWrapper: { marginBottom: 16, maxWidth: '80%' },
  myMessageWrapper: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  customerMessageWrapper: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  messageBubble: { padding: 12, borderRadius: 18, maxWidth: '100%' },
  myMessageBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  customerMessageBubble: { backgroundColor: COLORS.white, borderBottomLeftRadius: 4 },
  messageText: { fontSize: 15, lineHeight: 20 },
  myMessageText: { color: COLORS.white, fontWeight: '500' },
  customerMessageText: { color: COLORS.text.primary, fontWeight: '500' },
  messageTime: {
    fontSize: 11,
    color: COLORS.text.secondary,
    marginTop: 4,
    fontWeight: '500',
  },
  inputArea: {
    padding: SPACING.padding,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: '#F0F2F5',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F7FA',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    color: COLORS.text.primary,
    fontSize: 15,
    paddingTop: Platform.OS === 'ios' ? 10 : 5,
    paddingBottom: Platform.OS === 'ios' ? 10 : 5,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  sendDisabled: { opacity: 0.6 },
});

export default MessagesScreen;
