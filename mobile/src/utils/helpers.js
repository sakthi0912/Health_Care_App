import { format, formatDistanceToNow, isToday, isTomorrow } from 'date-fns';

export const formatDate = (d) => { if (!d) return ''; const dt = new Date(d); return format(dt, 'dd MMM yyyy'); };
export const formatTime = (d) => { if (!d) return ''; return format(new Date(d), 'h:mm a'); };
export const formatDateTime = (d) => { if (!d) return ''; return format(new Date(d), 'dd MMM yyyy, h:mm a'); };
export const timeAgo = (d) => { if (!d) return ''; return formatDistanceToNow(new Date(d), { addSuffix: true }); };
export const friendlyDate = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  if (isToday(dt)) return `Today, ${format(dt, 'h:mm a')}`;
  if (isTomorrow(dt)) return `Tomorrow, ${format(dt, 'h:mm a')}`;
  return format(dt, 'EEE, dd MMM');
};
export const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
export const getInitials = (name) => name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) || '?';
