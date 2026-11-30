import { AppProvider } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { AuthModal } from './components/modals/AuthModal';
import { KeyUnlockModal } from './components/modals/KeyUnlockModal';
import { OnboardingModal } from './components/modals/OnboardingModal';
import { TypingPracticeArena } from './components/typing/TypingPracticeArena';

export default function App() {
  return (
    <AppProvider>
      <AppShell />
      <TypingPracticeArena />
      <AuthModal />
      <OnboardingModal />
      <KeyUnlockModal />
    </AppProvider>
  );
}
