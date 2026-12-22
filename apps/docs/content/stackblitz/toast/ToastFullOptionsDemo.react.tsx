import { ToastProvider } from '@/components/ui/react/toast';
import { toast } from '@/components/ui/toast-element';

function ShowToastButton() {
  function handleClick() {
    toast.show({
      title: 'Profile updated.',
      description: 'Your display name is now visible to collaborators.',
      type: 'success',
      duration: 8000,
    });
  }

  return (
    <button type="button" onClick={handleClick}>
      Show toast
    </button>
  );
}

export function App() {
  return (
    <ToastProvider>
      <ShowToastButton />
    </ToastProvider>
  );
}
