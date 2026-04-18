import { Badge } from "@/components/ui/badge";

export const formatDateTime = (startISO, endISO, openhouse=false) => {
  if (!startISO || !endISO) 
    return "N/A";
  const start = new Date(startISO);
  const end = new Date(endISO);
  const startdate = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const enddate = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const startTime = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' ', '');
  const endTime = end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' ', '');
  if (openhouse || startdate !== enddate) {
    return `${startdate}, ${startTime} – ${enddate}, ${endTime}`;
  }
  return `${startdate}, ${startTime}–${endTime}`;
};


export const StatusBadge = ({ status }) => {
  if (status === 'active')
    return <Badge variant="success">Active</Badge>;
  if (status === 'inactive')
    return <Badge variant="warning">Inactive</Badge>;
  if (status === 'closed')
    return <Badge variant="destructive">Closed</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
};

export const formatDate = (dateString, monthFormat = '2-digit') => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: monthFormat,
    day: '2-digit',
    year: 'numeric',
  });
};

export const formatAddress =(address, part = 'first', count = 3) => {
  if (!address) return '';

  const parts = address.split(',');

  if (part === 'first') {
    return parts.slice(0, count);
  } else if (part === 'last') {
    return parts.slice(-count);
  }

  return address;
}

export const formatPrice = (p) => new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", minimumFractionDigits: 0}).format(p);