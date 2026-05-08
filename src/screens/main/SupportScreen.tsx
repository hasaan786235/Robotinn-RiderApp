import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, SPACING } from '../../theme';
import CustomHeader from '../../components/common/Header';
import CustomCard from '../../components/common/Card';
import Icon from 'react-native-vector-icons/Feather';

const SupportScreen = () => {
  const faqs = [
    {
      question: 'How do I start my shift?',
      answer: 'Go to the Dashboard and tap the toggle button to start accepting orders. Make sure your profile is complete before starting.',
    },
    {
      question: 'How do I update my profile?',
      answer: 'Go to Profile > Settings > Edit Profile to update your personal information, vehicle details, and working area.',
    },
    {
      question: 'How are earnings calculated?',
      answer: 'Earnings are calculated based on completed deliveries. You can view your earning history in the Earning History section.',
    },
    {
      question: 'What should I do if I face an issue with an order?',
      answer: 'Contact customer support through the Help & Support section or call our helpline for immediate assistance.',
    },
    {
      question: 'How do I change my working area?',
      answer: 'Update your primary area in Profile > Settings > Edit Profile. Changes will be reflected in new order assignments.',
    },
  ];

  const supportOptions = [
    { icon: 'phone', label: 'Call Support', sublabel: '+92 800 12345', color: COLORS.success },
    { icon: 'mail', label: 'Email Us', sublabel: 'support@robotinn.com', color: COLORS.primary },
    { icon: 'message-square', label: 'Live Chat', sublabel: 'Available 24/7', color: COLORS.warning },
  ];

  return (
    <View style={styles.container}>
      <CustomHeader title="Help & Support" showBack showAvatar />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <View style={styles.supportOptions}>
          {supportOptions.map((option, index) => (
            <TouchableOpacity key={index} style={styles.supportCard} activeOpacity={0.7}>
              <View style={[styles.iconCircle, { backgroundColor: option.color + '15' }]}>
                <Icon name={option.icon} size={20} color={option.color} />
              </View>
              <View style={styles.supportInfo}>
                <Text style={styles.supportLabel}>{option.label}</Text>
                <Text style={styles.supportSublabel}>{option.sublabel}</Text>
              </View>
              <Icon name="chevron-right" size={20} color={COLORS.gray} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>FAQs</Text>
        {faqs.map((faq, index) => (
          <CustomCard key={index} style={styles.faqCard}>
            <View style={styles.faqHeader}>
              <Icon name="help-circle" size={18} color={COLORS.primary} />
              <Text style={styles.faqQuestion}>{faq.question}</Text>
            </View>
            <Text style={styles.faqAnswer}>{faq.answer}</Text>
          </CustomCard>
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerText}>RobotInn Rider Support</Text>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.padding,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
    marginTop: 8,
  },
  supportOptions: {
    marginBottom: 20,
  },
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  supportInfo: {
    flex: 1,
  },
  supportLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  supportSublabel: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  faqCard: {
    marginBottom: 12,
    padding: 16,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginLeft: 8,
    flex: 1,
  },
  faqAnswer: {
    fontSize: 13,
    color: COLORS.text.secondary,
    lineHeight: 18,
  },
  footer: {
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  versionText: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 4,
  },
});

export default SupportScreen;
