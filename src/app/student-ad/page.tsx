import type { Metadata } from 'next';
import { StudentAdClient } from '@/components/student-ad/StudentAdClient';

export const metadata: Metadata = {
  title: 'Passer une annonce — Campus Market UIDT',
  description:
    'Diffusez votre affiche 16:9 sur le carrousel principal de Campus Market UIDT pendant 5 jours pour 250 FCFA.',
};

export default function StudentAdPage() {
  return <StudentAdClient />;
}
