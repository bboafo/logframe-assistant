import { getSiteSettings } from '@/lib/settings';
import ContactForm from './ContactForm';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const { contactEmail } = await getSiteSettings();
  return <ContactForm contactEmail={contactEmail} />;
}
