import { redirect } from 'next/navigation';

/** Redirige /auth/login vers la page de connexion (/) */
export default function AuthLoginPage() {
  redirect('/');
}
