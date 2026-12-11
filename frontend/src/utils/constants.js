export const TICKET_CATEGORIES = [
  'Hardware',
  'Software',
  'Network',
  'Wi-Fi',
  'Printer',
  'Email',
  'Account Access',
  'Other',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const TICKET_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
