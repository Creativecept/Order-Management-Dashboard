// Historical sample records. Unknown fields remain null rather than invented.
const ORDER_DATA = [
  {
    id: 'ORD-2024-8734', customer: 'Sarah Johnson', amount: 28450,
    ordered: '2024-12-18', delivery: 'Est. Delivery: Dec 22, 2024',
    status: 'Shipped', priority: 'Unknown', payment: 'Paid',
    tracking: 'FDX 1234567890', email: 'sarah.johnson@email.com',
    phone: '+1 (555) 123-4567', since: 'March 2023',
    customerStats: { orders: 24, spent: 384750, average: 16031 },
    timeline: [
      { title: 'Order Confirmed', time: 'December 18, 2024 at 10:30 AM', state: 'completed', icon: 'check' },
      { title: 'Payment Processed', time: 'December 18, 2024 at 10:35 AM', state: 'completed', icon: 'check' },
      { title: 'Order Packed', time: 'December 19, 2024 at 2:15 PM', state: 'completed', icon: 'check' },
      { title: 'Shipped with FedEx', time: 'December 20, 2024 at 8:00 AM', state: 'current', icon: 'local_shipping' },
      { title: 'Out for Delivery', time: 'Expected: December 22, 2024', state: '', icon: 'home' }
    ]
  },
  {
    id: 'ORD-2024-8733', customer: 'Michael Chen', amount: 15699,
    ordered: '2024-12-19', delivery: 'Processing', status: 'Processing'
  },
  {
    id: 'ORD-2024-8732', customer: 'Emma Rodriguez', amount: 52300,
    ordered: '2024-12-17', delivery: 'Est. Delivery: Dec 21, 2024', status: 'Shipped'
  },
  {
    id: 'ORD-2024-8731', customer: 'James Wilson', amount: 8999,
    ordered: '2024-12-19', delivery: 'Pending Fulfillment', status: 'Pending'
  },
  {
    id: 'ORD-2024-8730', customer: 'Lisa Anderson', amount: 41250,
    ordered: '2024-12-16', delivery: 'Delivered: Dec 20, 2024', status: 'Shipped'
  },
  {
    id: 'ORD-2024-8729', customer: 'David Martinez', amount: 19875,
    ordered: '2024-12-18', delivery: 'Order Cancelled', status: 'Cancelled'
  }
].map(order => ({ priority: 'Unknown', payment: 'Unknown', timeline: [], ...order }));
