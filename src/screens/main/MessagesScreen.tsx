import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import Icon from 'react-native-vector-icons/Feather';
import { CustomerChat, MOCK_CUSTOMER_CHATS, ChatMessage } from '../../services/mockData';

const MessagesScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { customerId, customerName, autoMessage } = route.params || {};

  const [chats, setChats] = useState<CustomerChat[]>(MOCK_CUSTOMER_CHATS);
  const [selectedChat, setSelectedChat] = useState<CustomerChat | null>(null);
  const [inputText, setInputText] = useState('');

  // Handle navigation from Orders - open specific customer chat
  useEffect(() => {
    if (customerId) {
      const existingChat = chats.find(c => c.customerId === customerId);
      let targetChat: CustomerChat | null = null;
      
      if (existingChat) {
        targetChat = existingChat;
        setSelectedChat(existingChat);
      } else if (customerName) {
        // Create new chat for this customer
        const newChat: CustomerChat = {
          customerId: customerId,
          customerName: customerName,
          lastMessage: autoMessage || 'Start chatting...',
          lastMessageTime: 'Just now',
          unreadCount: 0,
          messages: []
        };
        targetChat = newChat;
        setChats(prev => [newChat, ...prev]);
        setSelectedChat(newChat);
      }

      // Send auto-generated confirmation message if provided
      if (autoMessage && targetChat) {
        const autoMsg: ChatMessage = {
          id: Date.now().toString(),
          text: autoMessage,
          sender: 'me',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: Date.now(),
        };

        const updatedChat = {
          ...targetChat,
          messages: [...targetChat.messages, autoMsg],
          lastMessage: autoMessage,
          lastMessageTime: 'Just now',
        };

        setChats(prev =>
          prev.map(c => (c.customerId === customerId ? updatedChat : c))
        );
        setSelectedChat(updatedChat);
      }
    }
  }, [customerId, customerName, autoMessage]);

  const handleSelectChat = (chat: CustomerChat) => {
    setSelectedChat(chat);
    navigation.setParams({ customerId: chat.customerId });
  };

  const handleBackToInbox = () => {
    setSelectedChat(null);
    navigation.setParams({ customerId: undefined, customerName: undefined });
  };

  const sendMessage = () => {
    if (!inputText.trim() || !selectedChat) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'me',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: Date.now(),
    };

    const updatedChat = {
      ...selectedChat,
      messages: [...selectedChat.messages, newMessage],
      lastMessage: inputText.trim(),
      lastMessageTime: 'Just now',
      unreadCount: 0,
    };

    setChats(prev =>
      prev.map(c => (c.customerId === selectedChat.customerId ? updatedChat : c))
    );
    setSelectedChat(updatedChat);
    setInputText('');
  };

  const renderInboxItem = ({ item }: { item: CustomerChat }) => (
    <TouchableOpacity
      style={styles.inboxItem}
      onPress={() => handleSelectChat(item)}
    >
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>{item.customerName.charAt(0)}</Text>
        {item.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{item.unreadCount}</Text>
          </View>
        )}
      </View>
      <View style={styles.inboxContent}>
        <View style={styles.inboxHeader}>
          <Text style={styles.customerName}>{item.customerName}</Text>
          <Text style={styles.timeText}>{item.lastMessageTime}</Text>
        </View>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderChatMessage = ({ item }: { item: ChatMessage }) => (
    <View
      style={[
        styles.messageWrapper,
        item.sender === 'me' ? styles.myMessageWrapper : styles.customerMessageWrapper,
      ]}
    >
      <View
        style={[
          styles.messageBubble,
          item.sender === 'me' ? styles.myMessageBubble : styles.customerMessageBubble,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            item.sender === 'me' ? styles.myMessageText : styles.customerMessageText,
          ]}
        >
          {item.text}
        </Text>
      </View>
      <Text style={styles.messageTime}>{item.time}</Text>
    </View>
  );

  // INBOX VIEW
  if (!selectedChat) {
    return (
      <View style={styles.container}>
        <CustomHeader title="Messages" showAvatar />
        <FlatList
          data={chats}
          keyExtractor={(item) => item.customerId}
          renderItem={renderInboxItem}
          contentContainerStyle={styles.inboxList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="message-square" size={48} color={COLORS.gray} />
              <Text style={styles.emptyText}>No messages yet</Text>
            </View>
          }
        />
      </View>
    );
  }

  // CHAT VIEW
  return (
    <View style={styles.container}>
      <View style={styles.chatHeader}>
        <TouchableOpacity onPress={handleBackToInbox} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <View style={styles.chatAvatar}>
            <Text style={styles.chatAvatarText}>
              {selectedChat.customerName.charAt(0)}
            </Text>
          </View>
          <Text style={styles.chatCustomerName}>{selectedChat.customerName}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <FlatList
        data={selectedChat.messages}
        keyExtractor={(item) => item.id}
        renderItem={renderChatMessage}
        contentContainerStyle={styles.chatList}
        showsVerticalScrollIndicator={false}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputArea}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Type a message..."
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
              <Icon name="send" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Inbox styles
  inboxList: {
    padding: SPACING.padding,
  },
  inboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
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
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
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
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  inboxContent: {
    flex: 1,
  },
  inboxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.text.secondary,
  },
  lastMessage: {
    fontSize: 14,
    color: COLORS.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.text.secondary,
  },
  // Chat header styles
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
  backButton: {
    padding: 8,
  },
  chatHeaderInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  chatCustomerName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  placeholder: {
    width: 40,
  },
  // Chat styles
  chatList: {
    padding: SPACING.padding,
    paddingBottom: 20,
  },
  messageWrapper: {
    marginBottom: 16,
    maxWidth: '80%',
  },
  myMessageWrapper: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  customerMessageWrapper: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 18,
    maxWidth: '100%',
  },
  myMessageBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  customerMessageBubble: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: COLORS.white,
    fontWeight: '500',
  },
  customerMessageText: {
    color: COLORS.text.primary,
    fontWeight: '500',
  },
  messageTime: {
    fontSize: 11,
    color: COLORS.text.secondary,
    marginTop: 4,
    fontWeight: '500',
  },
  // Input styles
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
});

export default MessagesScreen;
