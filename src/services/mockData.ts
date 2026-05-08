export const ISLAMABAD_AREAS = [
  'F-6', 'F-7', 'F-8', 'F-10', 'F-11',
  'G-6', 'G-7', 'G-8', 'G-9', 'G-10', 'G-11',
  'E-7', 'E-8', 'E-9', 'E-11',
  'I-8', 'I-9', 'I-10',
  'DHA Phase 1', 'DHA Phase 2',
  'Bahria Phase 7', 'Bahria Phase 8',
  'Gulberg Residencia', 'Bani Gala'
];

export type OrderStatus = 'new' | 'pending' | 'accepted' | 'processing' | 'completed';

export interface Order {
  id: string;
  customer: string;
  customerId: string;
  pickup: string;
  dropoff: string;
  price: string;
  time: string;
  status: OrderStatus;
  area: string;
  items?: string[];
  deliveryPrice?: string;
  deliveryTime?: string;
}

export const MOCK_ORDERS: Order[] = [
  {
    id: '1',
    customer: 'Sarah Khan',
    customerId: 'cust_1',
    pickup: 'KFC F-7',
    dropoff: 'E-11/3, Islamabad',
    price: '250',
    time: '30 mins',
    status: 'new',
    area: 'F-7',
    items: ['Zinger Burger', 'Fries', 'Coke']
  },
  {
    id: '2',
    customer: 'Ali Ahmed',
    customerId: 'cust_2',
    pickup: 'Hardees F-6',
    dropoff: 'G-10/4, Islamabad',
    price: '180',
    time: '20 mins',
    status: 'accepted',
    area: 'F-6',
    items: ['Beef Burger', 'Milkshake'],
    deliveryPrice: '150',
    deliveryTime: '25'
  },
  {
    id: '3',
    customer: 'Maria J.',
    customerId: 'cust_3',
    pickup: 'Tehzeeb Bakers',
    dropoff: 'F-8/1, Islamabad',
    price: '320',
    time: '45 mins',
    status: 'processing',
    area: 'G-9',
    items: ['Cake 2lbs', 'Pastries'],
    deliveryPrice: '200',
    deliveryTime: '40'
  },
  {
    id: '4',
    customer: 'Abdullah Malik',
    customerId: 'cust_4',
    pickup: 'McDonald\'s G-9',
    dropoff: 'I-8/3, Islamabad',
    price: '450',
    time: '35 mins',
    status: 'new',
    area: 'G-9',
    items: ['Big Mac Meal', 'Happy Meal', 'McFlurry']
  },
  {
    id: '5',
    customer: 'Fatima Hassan',
    customerId: 'cust_5',
    pickup: 'Pizza Hut F-10',
    dropoff: 'E-9/1, Islamabad',
    price: '1200',
    time: '50 mins',
    status: 'completed',
    area: 'F-10',
    items: ['Large Pizza', 'Wings', 'Garlic Bread'],
    deliveryPrice: '180',
    deliveryTime: '45'
  },
  {
    id: '6',
    customer: 'Ahmed Raza',
    customerId: 'cust_6',
    pickup: 'Burger King G-10',
    dropoff: 'G-10/2, Islamabad',
    price: '550',
    time: '25 mins',
    status: 'pending',
    area: 'G-10',
    items: ['Whopper Meal', 'Onion Rings', 'Coke']
  },
  {
    id: '7',
    customer: 'Sana Javed',
    customerId: 'cust_7',
    pickup: 'Subway G-10',
    dropoff: 'G-10/4, Islamabad',
    price: '380',
    time: '20 mins',
    status: 'accepted',
    area: 'G-10',
    items: ['Footlong Sandwich', 'Cookies'],
    deliveryPrice: '120',
    deliveryTime: '15'
  },
];

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'customer' | 'me';
  time: string;
  timestamp: number;
}

export interface CustomerChat {
  customerId: string;
  customerName: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export const MOCK_CUSTOMER_CHATS: CustomerChat[] = [
  {
    customerId: 'cust_1',
    customerName: 'Sarah Khan',
    lastMessage: 'Hey, where are you?',
    lastMessageTime: '10:00 AM',
    unreadCount: 1,
    messages: [
      { id: '1', text: 'Hey, where are you?', sender: 'customer', time: '10:00 AM', timestamp: Date.now() - 3600000 },
      { id: '2', text: 'I am at the pickup location. Getting your order now.', sender: 'me', time: '10:02 AM', timestamp: Date.now() - 3500000 },
    ]
  },
  {
    customerId: 'cust_2',
    customerName: 'Ali Ahmed',
    lastMessage: 'Thanks for the quick delivery!',
    lastMessageTime: 'Yesterday',
    unreadCount: 0,
    messages: [
      { id: '1', text: 'Your order has been picked up!', sender: 'me', time: '2:00 PM', timestamp: Date.now() - 86400000 },
      { id: '2', text: 'Thanks for the quick delivery!', sender: 'customer', time: '2:30 PM', timestamp: Date.now() - 84600000 },
    ]
  },
  {
    customerId: 'cust_4',
    customerName: 'Abdullah Malik',
    lastMessage: 'Please bring extra ketchup',
    lastMessageTime: '11:30 AM',
    unreadCount: 2,
    messages: [
      { id: '1', text: 'Hello, I have accepted your order', sender: 'me', time: '11:00 AM', timestamp: Date.now() - 1800000 },
      { id: '2', text: 'Great! How long will it take?', sender: 'customer', time: '11:15 AM', timestamp: Date.now() - 1500000 },
      { id: '3', text: 'About 30 minutes', sender: 'me', time: '11:20 AM', timestamp: Date.now() - 1200000 },
      { id: '4', text: 'Please bring extra ketchup', sender: 'customer', time: '11:30 AM', timestamp: Date.now() - 600000 },
    ]
  },
  {
    customerId: 'cust_5',
    customerName: 'Fatima Hassan',
    lastMessage: 'Order delivered successfully',
    lastMessageTime: '2 days ago',
    unreadCount: 0,
    messages: [
      { id: '1', text: 'I am outside your location', sender: 'me', time: '3:00 PM', timestamp: Date.now() - 172800000 },
      { id: '2', text: 'Coming in 2 minutes', sender: 'customer', time: '3:02 PM', timestamp: Date.now() - 172680000 },
      { id: '3', text: 'Order delivered successfully', sender: 'me', time: '3:05 PM', timestamp: Date.now() - 172500000 },
    ]
  },
];
